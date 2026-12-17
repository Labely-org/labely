import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Check,
  X,
  Undo2,
  Wand2,
  Sparkles,
  Copy,
  Trash2,
  Lock,
  Unlock,
  Shapes,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import {
  Annotation,
  CanvasDisplaySettings,
  Category,
  ImageItem,
  OBBAnnotation,
  Point,
  PointAnnotation,
  PolygonAnnotation,
  PolylineAnnotation,
  RectAnnotation,
  ToolMode,
  ViewTransform,
} from '../types/annotation';
import {
  convertPolygonToRect,
  convertRectToPolygon,
  distance,
  findClosestEdge,
  getObbRotationHandle,
  getRectHandles,
  isPointInOBB,
  isPointInPolygon,
  isPointInRect,
  isPointNearPolyline,
  obbToCorners,
  rdpSimplify,
  ResizeHandle,
  resizeObbFromCorner,
} from '../utils/geometry';
import { segmentRegionFromSeed, snapRectToEdges } from '../utils/aiHeuristics';
import { uid } from '../utils/importFormats';

interface AnnotationCanvasProps {
  currentImage: ImageItem | null;
  categories: Category[];
  selectedCategoryId: string;
  toolMode: ToolMode;
  selectedAnnotationId: string | null;
  onSelectAnnotation: (id: string | null) => void;
  onAddAnnotation: (ann: Annotation) => void;
  onUpdateAnnotation: (ann: Annotation) => void;
  onDeleteAnnotation: (id: string) => void;
  onDuplicateAnnotation: (ann: Annotation) => void;
  onReassignAnnotationCategory: (annId: string, newClassId: string) => void;
  onBeforeMutate: () => void;
  displaySettings: CanvasDisplaySettings;
  transform: ViewTransform;
  onTransformChange: (t: ViewTransform) => void;
  containerSizeRef?: React.MutableRefObject<{ width: number; height: number }>;
}

function renderTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale: number
) {
  ctx.save();
  const inv = 1 / Math.max(0.15, scale);
  const fontSize = 11.5 * inv;
  ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
  const padX = 5 * inv;
  const padY = 3 * inv;
  const textWidth = ctx.measureText(text).width;
  const boxHeight = fontSize + padY * 2;
  const tagY = y - boxHeight < 2 ? y + 2 : y - boxHeight;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, tagY, textWidth + padX * 2, boxHeight, 3 * inv);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, tagY + boxHeight / 2);
  ctx.restore();
}

export const AnnotationCanvas: React.FC<AnnotationCanvasProps> = ({
  currentImage,
  categories,
  selectedCategoryId,
  toolMode,
  selectedAnnotationId,
  onSelectAnnotation,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onDuplicateAnnotation,
  onReassignAnnotationCategory,
  onBeforeMutate,
  displaySettings,
  transform,
  onTransformChange,
  containerSizeRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageElementRef = useRef<HTMLImageElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageLoadedTick, setImageLoadedTick] = useState(0);

  // Pointer & Multi-Touch State
  const activePointersRef = useRef<Map<number, { x: number; y: number; type: string }>>(new Map());
  const pinchStateRef = useRef<{ dist: number; midX: number; midY: number } | null>(null);
  const [isTouchInteracting, setIsTouchInteracting] = useState(false);

  // Cursor State (image-space & screen-space)
  const [mousePos, setMousePos] = useState<Point>({ x: 0, y: 0 });
  const [canvasMousePos, setCanvasMousePos] = useState<Point>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Point>({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = useState(false);

  // Creation State
  const [isDrawingRect, setIsDrawingRect] = useState(false);
  const [twoClickAnchor, setTwoClickAnchor] = useState<Point | null>(null);
  const [rectStart, setRectStart] = useState<Point>({ x: 0, y: 0 });
  const [activePolygonPoints, setActivePolygonPoints] = useState<Point[]>([]);
  const [activePolylinePoints, setActivePolylinePoints] = useState<Point[]>([]);
  const [activeLassoPoints, setActiveLassoPoints] = useState<Point[]>([]);

  // Magic Wand Live Tuning State
  const [wandTolerance, setWandTolerance] = useState(34);
  const [wandMode, setWandMode] = useState<'polygon' | 'rect'>('polygon');
  const [lastWandSeed, setLastWandSeed] = useState<{
    imageId: string;
    annId: string;
    seed: Point;
  } | null>(null);

  // Editing State
  const [isDraggingShape, setIsDraggingShape] = useState(false);
  const [dragStartImg, setDragStartImg] = useState<Point>({ x: 0, y: 0 });
  const [dragOrigAnn, setDragOrigAnn] = useState<Annotation | null>(null);
  const [activeHandle, setActiveHandle] = useState<ResizeHandle | null>(null);
  const [activeVertexIdx, setActiveVertexIdx] = useState<number | null>(null);
  const [obbCornerIdx, setObbCornerIdx] = useState<number | null>(null);
  const [isRotatingOBB, setIsRotatingOBB] = useState(false);
  const mutatedCurrentGestureRef = useRef(false);

  const selectedAnnotation =
    currentImage?.annotations.find((a) => a.id === selectedAnnotationId) || null;

  const getCat = useCallback(
    (classId: string) => categories.find((c) => c.id === classId) || categories[0],
    [categories]
  );

  const screenToImage = useCallback(
    (screenX: number, screenY: number): Point => ({
      x: (screenX - transform.offsetX) / transform.scale,
      y: (screenY - transform.offsetY) / transform.scale,
    }),
    [transform]
  );

  // Fit helper for current container
  const fitContainerToImage = useCallback(
    (imgW: number, imgH: number) => {
      const el = containerRef.current;
      if (!el) return;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      const scaleX = (cw * 0.88) / imgW;
      const scaleY = (ch * 0.88) / imgH;
      const initScale = Math.max(0.08, Math.min(scaleX, scaleY, 1.4));
      onTransformChange({
        scale: initScale,
        offsetX: (cw - imgW * initScale) / 2,
        offsetY: (ch - imgH * initScale) / 2,
      });
    },
    [onTransformChange]
  );

  // Track container resizes cleanly (e.g. phone rotation / drawer open)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      if (containerSizeRef) {
        containerSizeRef.current = { width: el.clientWidth, height: el.clientHeight };
      }
      setImageLoadedTick((t) => t + 1);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerSizeRef]);

  // Load Current Image
  useEffect(() => {
    if (!currentImage) {
      imageElementRef.current = null;
      offscreenCanvasRef.current = null;
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = currentImage.src;
    img.onload = () => {
      imageElementRef.current = img;
      // Prepare offscreen canvas for fast pixel-level wand & edge-snap
      const off = document.createElement('canvas');
      off.width = currentImage.width;
      off.height = currentImage.height;
      const offCtx = off.getContext('2d', { willReadFrequently: true });
      if (offCtx) {
        offCtx.drawImage(img, 0, 0, currentImage.width, currentImage.height);
        offscreenCanvasRef.current = off;
      }
      setActivePolygonPoints([]);
      setActivePolylinePoints([]);
      setActiveLassoPoints([]);
      setIsDrawingRect(false);
      setTwoClickAnchor(null);
      setLastWandSeed(null);
      fitContainerToImage(currentImage.width, currentImage.height);
      setImageLoadedTick((t) => t + 1);
    };
  }, [currentImage?.id, currentImage?.src]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track Spacebar for temporary Pan on desktop
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Track previous tool mode to clear transient points cleanly
  const [prevTool, setPrevTool] = useState<ToolMode>(toolMode);
  if (prevTool !== toolMode) {
    setPrevTool(toolMode);
    setIsDrawingRect(false);
    setTwoClickAnchor(null);
    setActivePolygonPoints([]);
    setActivePolylinePoints([]);
    setActiveLassoPoints([]);
  }

  // Finish Polygon / Polyline
  const finishPolygon = useCallback(() => {
    if (activePolygonPoints.length >= 3) {
      const newPoly: PolygonAnnotation = {
        id: `ann_poly_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'polygon',
        classId: selectedCategoryId,
        points: [...activePolygonPoints],
        closed: true,
      };
      onAddAnnotation(newPoly);
    }
    setActivePolygonPoints([]);
  }, [activePolygonPoints, selectedCategoryId, onAddAnnotation]);

  const finishPolyline = useCallback(() => {
    if (activePolylinePoints.length >= 2) {
      const newLine: PolylineAnnotation = {
        id: `ann_line_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'polyline',
        classId: selectedCategoryId,
        points: [...activePolylinePoints],
      };
      onAddAnnotation(newLine);
    }
    setActivePolylinePoints([]);
  }, [activePolylinePoints, selectedCategoryId, onAddAnnotation]);

  // Keyboard handlers for canvas-local operations
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'Enter') {
        if (activePolygonPoints.length >= 3) finishPolygon();
        if (activePolylinePoints.length >= 2) finishPolyline();
      } else if (e.key === 'Escape') {
        setActivePolygonPoints([]);
        setActivePolylinePoints([]);
        setActiveLassoPoints([]);
        setIsDrawingRect(false);
        setTwoClickAnchor(null);
        onSelectAnnotation(null);
      } else if (e.key === 'Backspace' && activePolygonPoints.length > 0) {
        e.preventDefault();
        setActivePolygonPoints((p) => p.slice(0, -1));
      } else if (e.key === 'Backspace' && activePolylinePoints.length > 0) {
        e.preventDefault();
        setActivePolylinePoints((p) => p.slice(0, -1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePolygonPoints, activePolylinePoints, finishPolygon, finishPolyline, onSelectAnnotation]);

  // Live Magic Wand Tolerance / Mode re-segmentation
  const rerunLastWand = useCallback(
    (newTol: number, newMode: 'polygon' | 'rect') => {
      if (
        !lastWandSeed ||
        !currentImage ||
        lastWandSeed.imageId !== currentImage.id ||
        !offscreenCanvasRef.current
      ) {
        return;
      }
      const offCtx = offscreenCanvasRef.current.getContext('2d', { willReadFrequently: true });
      if (!offCtx) return;
      const seg = segmentRegionFromSeed(
        offCtx,
        lastWandSeed.seed,
        currentImage.width,
        currentImage.height,
        newTol
      );
      if (!seg) return;

      const existing = currentImage.annotations.find((a) => a.id === lastWandSeed.annId);
      if (!existing) return;

      if (newMode === 'polygon') {
        const updated: PolygonAnnotation = {
          id: existing.id,
          classId: existing.classId,
          label: existing.label,
          locked: existing.locked,
          type: 'polygon',
          points: seg.polygon,
          closed: true,
        };
        onUpdateAnnotation(updated);
      } else {
        const updated: RectAnnotation = {
          id: existing.id,
          classId: existing.classId,
          label: existing.label,
          locked: existing.locked,
          type: 'rect',
          x: seg.bbox.x,
          y: seg.bbox.y,
          width: seg.bbox.width,
          height: seg.bbox.height,
        };
        onUpdateAnnotation(updated);
      }
    },
    [lastWandSeed, currentImage, onUpdateAnnotation]
  );

  // Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    if (cw <= 0 || ch <= 0) return;

    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cw, ch);

    // Subtle workspace backdrop + dot grid
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(transform.offsetX, transform.offsetY);
    ctx.scale(transform.scale, transform.scale);

    // 1. Draw Image with live display filters
    const img = imageElementRef.current;
    if (img && currentImage) {
      ctx.save();
      if ('filter' in ctx) {
        ctx.filter = `brightness(${displaySettings.brightness}%) contrast(${displaySettings.contrast}%) saturate(${displaySettings.saturation}%)`;
      }
      ctx.drawImage(img, 0, 0, currentImage.width, currentImage.height);
      ctx.restore();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2 / transform.scale;
      ctx.strokeRect(0, 0, currentImage.width, currentImage.height);
    }

    // 2. Draw Annotations
    if (currentImage && displaySettings.showAnnotations) {
      const inv = 1 / Math.max(0.15, transform.scale);
      currentImage.annotations.forEach((ann) => {
        if (ann.hidden) return;
        const isSelected = ann.id === selectedAnnotationId;
        if (displaySettings.focusSelected && selectedAnnotationId && !isSelected) {
          return;
        }

        const cat = getCat(ann.classId);
        const color = cat?.color || '#3b82f6';
        const alphaHex = Math.round((isSelected ? Math.min(0.45, displaySettings.opacity + 0.14) : displaySettings.opacity) * 255)
          .toString(16)
          .padStart(2, '0');

        ctx.lineWidth = (isSelected ? 2.5 : 1.75) * inv;
        ctx.strokeStyle = color;
        ctx.fillStyle = `${color}${alphaHex}`;

        const labelText = `${ann.label || cat?.name || 'Class'}${
          ann.confidence ? ` ${(ann.confidence * 100).toFixed(0)}%` : ''
        }${ann.locked ? ' 🔒' : ''}`;

        if (ann.type === 'rect') {
          ctx.beginPath();
          ctx.rect(ann.x, ann.y, ann.width, ann.height);
          ctx.fill();
          ctx.stroke();

          if (isSelected) {
            const handles = getRectHandles(ann);
            const hs = 8 * inv;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5 * inv;
            Object.values(handles).forEach((pt) => {
              ctx.fillRect(pt.x - hs / 2, pt.y - hs / 2, hs, hs);
              ctx.strokeRect(pt.x - hs / 2, pt.y - hs / 2, hs, hs);
            });
          }

          if (displaySettings.showLabels) {
            renderTag(ctx, labelText, ann.x, ann.y, color, transform.scale);
          }
        } else if (ann.type === 'polygon' && ann.points.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(ann.points[0].x, ann.points[0].y);
          for (let i = 1; i < ann.points.length; i++) {
            ctx.lineTo(ann.points[i].x, ann.points[i].y);
          }
          if (ann.closed) ctx.closePath();
          ctx.fill();
          ctx.stroke();

          if (isSelected) {
            // Draw midpoint insert handles (+)
            for (let i = 0; i < ann.points.length; i++) {
              const a = ann.points[i];
              const b = ann.points[(i + 1) % ann.points.length];
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              ctx.beginPath();
              ctx.arc(mx, my, 3.2 * inv, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255,255,255,0.65)';
              ctx.fill();
            }
          }

          ann.points.forEach((pt, vIdx) => {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, (isSelected ? 5 : 2.8) * inv, 0, Math.PI * 2);
            ctx.fillStyle = isSelected && activeVertexIdx === vIdx ? '#f59e0b' : isSelected ? '#ffffff' : color;
            ctx.fill();
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5 * inv;
            ctx.stroke();
          });

          if (displaySettings.showLabels && ann.points.length > 0) {
            renderTag(ctx, labelText, ann.points[0].x, ann.points[0].y, color, transform.scale);
          }
        } else if (ann.type === 'obb') {
          const corners = obbToCorners(ann);
          ctx.beginPath();
          ctx.moveTo(corners[0].x, corners[0].y);
          for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Center dot
          ctx.beginPath();
          ctx.arc(ann.cx, ann.cy, 3 * inv, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();

          if (isSelected) {
            const topMid = {
              x: (corners[0].x + corners[1].x) / 2,
              y: (corners[0].y + corners[1].y) / 2,
            };
            const rotHandle = getObbRotationHandle(ann, transform.scale);
            ctx.beginPath();
            ctx.moveTo(topMid.x, topMid.y);
            ctx.lineTo(rotHandle.x, rotHandle.y);
            ctx.strokeStyle = color;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(rotHandle.x, rotHandle.y, 5.5 * inv, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.stroke();

            const cs = 7.5 * inv;
            corners.forEach((c) => {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(c.x - cs / 2, c.y - cs / 2, cs, cs);
              ctx.strokeRect(c.x - cs / 2, c.y - cs / 2, cs, cs);
            });
          }

          if (displaySettings.showLabels) {
            renderTag(
              ctx,
              `${labelText} (${ann.angle.toFixed(0)}°)`,
              corners[0].x,
              corners[0].y,
              color,
              transform.scale
            );
          }
        } else if (ann.type === 'point') {
          ctx.beginPath();
          ctx.arc(ann.x, ann.y, (isSelected ? 7.5 : 5.5) * inv, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.lineWidth = 2 * inv;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();

          if (displaySettings.showLabels) {
            renderTag(ctx, labelText, ann.x + 8 * inv, ann.y, color, transform.scale);
          }
        } else if (ann.type === 'polyline' && ann.points.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(ann.points[0].x, ann.points[0].y);
          for (let i = 1; i < ann.points.length; i++) {
            ctx.lineTo(ann.points[i].x, ann.points[i].y);
          }
          ctx.stroke();

          ann.points.forEach((pt) => {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, (isSelected ? 4.8 : 3) * inv, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.stroke();
          });

          if (displaySettings.showLabels && ann.points.length > 0) {
            renderTag(ctx, labelText, ann.points[0].x, ann.points[0].y, color, transform.scale);
          }
        }
      });
    }

    // 3. Draw In-Progress Creations
    const activeCat = getCat(selectedCategoryId);
    const activeColor = activeCat?.color || '#3b82f6';
    const inv = 1 / Math.max(0.15, transform.scale);
    ctx.lineWidth = 2 * inv;
    ctx.strokeStyle = activeColor;
    ctx.fillStyle = `${activeColor}38`;

    if (isDrawingRect || twoClickAnchor) {
      const startPt = twoClickAnchor || rectStart;
      const rx = Math.min(startPt.x, mousePos.x);
      const ry = Math.min(startPt.y, mousePos.y);
      const rw = Math.abs(mousePos.x - startPt.x);
      const rh = Math.abs(mousePos.y - startPt.y);
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);

      // Dimension pill
      if (rw > 4 && rh > 4) {
        renderTag(ctx, `${Math.round(rw)} × ${Math.round(rh)} px`, rx, ry, activeColor, transform.scale);
      }
    }

    if (activePolygonPoints.length > 0) {
      ctx.beginPath();
      ctx.moveTo(activePolygonPoints[0].x, activePolygonPoints[0].y);
      for (let i = 1; i < activePolygonPoints.length; i++) {
        ctx.lineTo(activePolygonPoints[i].x, activePolygonPoints[i].y);
      }
      ctx.lineTo(mousePos.x, mousePos.y);
      ctx.stroke();

      // Highlight first point snap target
      activePolygonPoints.forEach((pt, idx) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (idx === 0 && activePolygonPoints.length >= 3 ? 6.5 : 4) * inv, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 && activePolygonPoints.length >= 3 ? '#10b981' : '#ffffff';
        ctx.fill();
        ctx.stroke();
      });
    }

    if (activePolylinePoints.length > 0) {
      ctx.beginPath();
      ctx.moveTo(activePolylinePoints[0].x, activePolylinePoints[0].y);
      for (let i = 1; i < activePolylinePoints.length; i++) {
        ctx.lineTo(activePolylinePoints[i].x, activePolylinePoints[i].y);
      }
      ctx.lineTo(mousePos.x, mousePos.y);
      ctx.stroke();

      activePolylinePoints.forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4 * inv, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.stroke();
      });
    }

    if (activeLassoPoints.length > 1) {
      ctx.beginPath();
      ctx.moveTo(activeLassoPoints[0].x, activeLassoPoints[0].y);
      for (let i = 1; i < activeLassoPoints.length; i++) {
        ctx.lineTo(activeLassoPoints[i].x, activeLassoPoints[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore(); // Restore View Transform

    // 4. Screen-space Crosshair Guidelines
    if (
      displaySettings.showCrosshair &&
      toolMode !== 'pan' &&
      !isPanning &&
      !spacePressed &&
      !isTouchInteracting
    ) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      ctx.beginPath();
      ctx.moveTo(canvasMousePos.x, 0);
      ctx.lineTo(canvasMousePos.x, ch);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, canvasMousePos.y);
      ctx.lineTo(cw, canvasMousePos.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 5. Touch Precision Magnifier Loupe (renders in opposite top corner while touching)
    if (
      isTouchInteracting &&
      img &&
      currentImage &&
      (isDrawingRect ||
        activeHandle !== null ||
        activeVertexIdx !== null ||
        obbCornerIdx !== null ||
        isRotatingOBB ||
        isDraggingShape ||
        activeLassoPoints.length > 0)
    ) {
      const loupeR = 54;
      const onLeftSide = canvasMousePos.x > cw / 2;
      const lx = onLeftSide ? loupeR + 14 : cw - loupeR - 14;
      const ly = loupeR + 14;

      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, loupeR, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = '#070b14';
      ctx.fillRect(lx - loupeR, ly - loupeR, loupeR * 2, loupeR * 2);

      const zoomMag = Math.max(2.0, transform.scale * 2.2);
      ctx.translate(lx - mousePos.x * zoomMag, ly - mousePos.y * zoomMag);
      ctx.scale(zoomMag, zoomMag);
      ctx.drawImage(img, 0, 0, currentImage.width, currentImage.height);
      ctx.restore();

      // Loupe border & center crosshair
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, loupeR, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#3b82f6';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx - 10, ly);
      ctx.lineTo(lx + 10, ly);
      ctx.moveTo(lx, ly - 10);
      ctx.lineTo(lx, ly + 10);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [
    currentImage,
    categories,
    selectedCategoryId,
    selectedAnnotationId,
    toolMode,
    isDrawingRect,
    twoClickAnchor,
    rectStart,
    mousePos,
    canvasMousePos,
    activePolygonPoints,
    activePolylinePoints,
    activeLassoPoints,
    transform,
    displaySettings,
    isPanning,
    spacePressed,
    isTouchInteracting,
    activeHandle,
    activeVertexIdx,
    obbCornerIdx,
    isRotatingOBB,
    isDraggingShape,
    getCat,
    imageLoadedTick,
  ]);

  // Wheel Zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const zoomFactor = e.deltaY < 0 ? 1.14 : 0.88;
    const newScale = Math.max(0.08, Math.min(35, transform.scale * zoomFactor));
    const newOffsetX = screenX - (screenX - transform.offsetX) * (newScale / transform.scale);
    const newOffsetY = screenY - (screenY - transform.offsetY) * (newScale / transform.scale);
    onTransformChange({ scale: newScale, offsetX: newOffsetX, offsetY: newOffsetY });
  };

  const commitHistoryOnce = () => {
    if (!mutatedCurrentGestureRef.current) {
      mutatedCurrentGestureRef.current = true;
      onBeforeMutate();
    }
  };

  // Unified Pointer Down (Mouse + Touch + Pen)
  const handlePointerDown = (e: React.PointerEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || !currentImage) return;

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture unsupported
    }

    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    activePointersRef.current.set(e.pointerId, { x: screenX, y: screenY, type: e.pointerType });

    if (e.pointerType === 'touch') {
      setIsTouchInteracting(true);
    }

    // Two-finger pinch/pan mode
    if (activePointersRef.current.size === 2) {
      // Cancel any accidental single-finger draw started right before 2nd finger touched
      setIsDrawingRect(false);
      setActiveLassoPoints([]);
      setIsDraggingShape(false);
      setActiveHandle(null);
      setActiveVertexIdx(null);
      setObbCornerIdx(null);
      setIsRotatingOBB(false);

      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      pinchStateRef.current = { dist, midX, midY };
      return;
    }

    if (activePointersRef.current.size > 2) return;

    setCanvasMousePos({ x: screenX, y: screenY });
    const imgPt = screenToImage(screenX, screenY);
    setMousePos(imgPt);
    mutatedCurrentGestureRef.current = false;

    // Pan with Middle Click, Alt+Click, Space+Drag, or Pan Tool
    if (e.button === 1 || toolMode === 'pan' || spacePressed || e.altKey) {
      setIsPanning(true);
      setPanStart({ x: screenX - transform.offsetX, y: screenY - transform.offsetY });
      return;
    }

    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const hitTolerance = (e.pointerType === 'touch' ? 22 : 11) / transform.scale;

    // Magic Wand Smart Segmentation
    if (toolMode === 'wand') {
      const off = offscreenCanvasRef.current;
      const offCtx = off?.getContext('2d', { willReadFrequently: true });
      if (offCtx) {
        const seg = segmentRegionFromSeed(
          offCtx,
          imgPt,
          currentImage.width,
          currentImage.height,
          wandTolerance
        );
        if (seg) {
          const annId = `ann_wand_${uid()}`;
          if (wandMode === 'polygon') {
            onAddAnnotation({
              id: annId,
              type: 'polygon',
              classId: selectedCategoryId,
              points: seg.polygon,
              closed: true,
            });
          } else {
            onAddAnnotation({
              id: annId,
              type: 'rect',
              classId: selectedCategoryId,
              x: seg.bbox.x,
              y: seg.bbox.y,
              width: seg.bbox.width,
              height: seg.bbox.height,
            });
          }
          setLastWandSeed({ imageId: currentImage.id, annId, seed: imgPt });
          return;
        }
      }
      return;
    }

    // Select & Full Geometry Editing
    if (toolMode === 'select') {
      if (selectedAnnotation && !selectedAnnotation.locked) {
        if (selectedAnnotation.type === 'rect') {
          const handles = getRectHandles(selectedAnnotation);
          for (const [key, pt] of Object.entries(handles)) {
            if (distance(imgPt, pt) <= hitTolerance) {
              setActiveHandle(key as ResizeHandle);
              return;
            }
          }
        } else if (selectedAnnotation.type === 'obb') {
          const rotHandle = getObbRotationHandle(selectedAnnotation, transform.scale);
          if (distance(imgPt, rotHandle) <= hitTolerance * 1.2) {
            setIsRotatingOBB(true);
            return;
          }
          const corners = obbToCorners(selectedAnnotation);
          for (let i = 0; i < corners.length; i++) {
            if (distance(imgPt, corners[i]) <= hitTolerance) {
              setObbCornerIdx(i);
              return;
            }
          }
        } else if (selectedAnnotation.type === 'polygon' || selectedAnnotation.type === 'polyline') {
          // 1. Check existing vertices
          for (let i = 0; i < selectedAnnotation.points.length; i++) {
            if (distance(imgPt, selectedAnnotation.points[i]) <= hitTolerance) {
              setActiveVertexIdx(i);
              return;
            }
          }
          // 2. Check edge midpoints to insert a new vertex
          const isClosed = selectedAnnotation.type === 'polygon';
          const closest = findClosestEdge(imgPt, selectedAnnotation.points, isClosed);
          if (closest && closest.dist <= hitTolerance * 0.85) {
            commitHistoryOnce();
            const nextPts = [...selectedAnnotation.points];
            nextPts.splice(closest.edgeIndex + 1, 0, closest.projected);
            onUpdateAnnotation({ ...selectedAnnotation, points: nextPts });
            setActiveVertexIdx(closest.edgeIndex + 1);
            return;
          }
        }
      }

      // Hit test shapes top-down
      let hitId: string | null = null;
      for (let i = currentImage.annotations.length - 1; i >= 0; i--) {
        const ann = currentImage.annotations[i];
        if (ann.hidden) continue;
        if (ann.type === 'rect' && isPointInRect(imgPt, ann)) {
          hitId = ann.id;
          break;
        } else if (ann.type === 'polygon' && isPointInPolygon(imgPt, ann.points)) {
          hitId = ann.id;
          break;
        } else if (ann.type === 'obb' && isPointInOBB(imgPt, ann)) {
          hitId = ann.id;
          break;
        } else if (ann.type === 'point' && distance(imgPt, ann) <= hitTolerance) {
          hitId = ann.id;
          break;
        } else if (ann.type === 'polyline' && isPointNearPolyline(imgPt, ann.points, hitTolerance)) {
          hitId = ann.id;
          break;
        }
      }

      onSelectAnnotation(hitId);
      if (hitId) {
        const hitAnn = currentImage.annotations.find((a) => a.id === hitId);
        if (hitAnn && !hitAnn.locked) {
          setIsDraggingShape(true);
          setDragStartImg(imgPt);
          setDragOrigAnn(JSON.parse(JSON.stringify(hitAnn)));
        }
      }
      return;
    }

    // Rect Drawing (Supports Drag OR Roboflow 2-Click Mode)
    if (toolMode === 'rect') {
      if (displaySettings.twoClickBox) {
        if (!twoClickAnchor) {
          setTwoClickAnchor(imgPt);
        } else {
          finalizeRect(twoClickAnchor, imgPt);
          setTwoClickAnchor(null);
        }
      } else {
        setIsDrawingRect(true);
        setRectStart(imgPt);
      }
      return;
    }

    // OBB Drawing (allow grabbing the selected OBB rotation handle immediately without switching to Select!)
    if (toolMode === 'obb') {
      if (selectedAnnotation && selectedAnnotation.type === 'obb' && !selectedAnnotation.locked) {
        const rotHandle = getObbRotationHandle(selectedAnnotation, transform.scale);
        if (distance(imgPt, rotHandle) <= hitTolerance * 1.25) {
          setIsRotatingOBB(true);
          return;
        }
      }
      setIsDrawingRect(true);
      setRectStart(imgPt);
      return;
    }

    // Lasso Freehand Polygon
    if (toolMode === 'lasso') {
      setActiveLassoPoints([imgPt]);
      return;
    }

    // Keypoint
    if (toolMode === 'point') {
      const newPt: PointAnnotation = {
        id: `ann_pt_${uid()}`,
        type: 'point',
        classId: selectedCategoryId,
        x: imgPt.x,
        y: imgPt.y,
      };
      onAddAnnotation(newPt);
      return;
    }

    // Polygon
    if (toolMode === 'polygon') {
      if (activePolygonPoints.length >= 3 && distance(imgPt, activePolygonPoints[0]) <= hitTolerance) {
        finishPolygon();
      } else {
        setActivePolygonPoints((prev) => [...prev, imgPt]);
      }
      return;
    }

    // Polyline
    if (toolMode === 'polyline') {
      setActivePolylinePoints((prev) => [...prev, imgPt]);
    }
  };

  const finalizeRect = (startPt: Point, endPt: Point) => {
    let rx = Math.min(startPt.x, endPt.x);
    let ry = Math.min(startPt.y, endPt.y);
    let rw = Math.abs(endPt.x - startPt.x);
    let rh = Math.abs(endPt.y - startPt.y);
    if (rw < 6 || rh < 6) return;

    if (displaySettings.snapToEdges && currentImage && offscreenCanvasRef.current) {
      const offCtx = offscreenCanvasRef.current.getContext('2d', { willReadFrequently: true });
      if (offCtx) {
        const snapped = snapRectToEdges(
          offCtx,
          { x: rx, y: ry, width: rw, height: rh },
          currentImage.width,
          currentImage.height
        );
        rx = snapped.x;
        ry = snapped.y;
        rw = snapped.width;
        rh = snapped.height;
      }
    }

    const newRect: RectAnnotation = {
      id: `ann_rect_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: 'rect',
      classId: selectedCategoryId,
      x: rx,
      y: ry,
      width: rw,
      height: rh,
    };
    onAddAnnotation(newRect);
  };

  // Unified Pointer Move
  const handlePointerMove = (e: React.PointerEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: screenX, y: screenY, type: e.pointerType });
    }

    // Pinch-to-Zoom & 2-Finger Pan
    if (activePointersRef.current.size === 2 && pinchStateRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      const prev = pinchStateRef.current;
      const scaleRatio = prev.dist > 5 ? dist / prev.dist : 1;
      const newScale = Math.max(0.08, Math.min(35, transform.scale * scaleRatio));

      const dx = midX - prev.midX;
      const dy = midY - prev.midY;
      const newOffsetX = midX - (midX - transform.offsetX) * (newScale / transform.scale) + dx;
      const newOffsetY = midY - (midY - transform.offsetY) * (newScale / transform.scale) + dy;

      pinchStateRef.current = { dist, midX, midY };
      onTransformChange({ scale: newScale, offsetX: newOffsetX, offsetY: newOffsetY });
      return;
    }

    setCanvasMousePos({ x: screenX, y: screenY });
    const imgPt = screenToImage(screenX, screenY);
    setMousePos(imgPt);

    if (isPanning) {
      onTransformChange({
        ...transform,
        offsetX: screenX - panStart.x,
        offsetY: screenY - panStart.y,
      });
      return;
    }

    if (!currentImage) return;

    // Lasso Freehand Drawing
    if (activeLassoPoints.length > 0 && toolMode === 'lasso') {
      const last = activeLassoPoints[activeLassoPoints.length - 1];
      if (distance(last, imgPt) >= 4 / transform.scale) {
        setActiveLassoPoints((prev) => [...prev, imgPt]);
      }
      return;
    }

    // All 8 Rect Resize Handles
    if (activeHandle && selectedAnnotation && selectedAnnotation.type === 'rect') {
      commitHistoryOnce();
      const updated = { ...selectedAnnotation };
      const right = updated.x + updated.width;
      const bottom = updated.y + updated.height;

      if (activeHandle.includes('r')) {
        updated.width = Math.max(6, imgPt.x - updated.x);
      }
      if (activeHandle.includes('l')) {
        updated.x = Math.min(right - 6, imgPt.x);
        updated.width = right - updated.x;
      }
      if (activeHandle.includes('b')) {
        updated.height = Math.max(6, imgPt.y - updated.y);
      }
      if (activeHandle.includes('t')) {
        updated.y = Math.min(bottom - 6, imgPt.y);
        updated.height = bottom - updated.y;
      }
      onUpdateAnnotation(updated);
      return;
    }

    // OBB Corner Resize
    if (obbCornerIdx !== null && selectedAnnotation && selectedAnnotation.type === 'obb') {
      commitHistoryOnce();
      onUpdateAnnotation(resizeObbFromCorner(selectedAnnotation, obbCornerIdx, imgPt));
      return;
    }

    // OBB Rotation
    if (isRotatingOBB && selectedAnnotation && selectedAnnotation.type === 'obb') {
      commitHistoryOnce();
      const dx = imgPt.x - selectedAnnotation.cx;
      const dy = imgPt.y - selectedAnnotation.cy;
      let deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      onUpdateAnnotation({ ...selectedAnnotation, angle: deg });
      return;
    }

    // Polygon / Polyline Vertex Drag
    if (
      activeVertexIdx !== null &&
      selectedAnnotation &&
      (selectedAnnotation.type === 'polygon' || selectedAnnotation.type === 'polyline')
    ) {
      commitHistoryOnce();
      const nextPts = selectedAnnotation.points.map((pt, idx) =>
        idx === activeVertexIdx ? imgPt : pt
      );
      onUpdateAnnotation({ ...selectedAnnotation, points: nextPts });
      return;
    }

    // Whole Shape Dragging (supports ALL shape types including Polygon & Polyline!)
    if (isDraggingShape && dragOrigAnn) {
      commitHistoryOnce();
      const dx = imgPt.x - dragStartImg.x;
      const dy = imgPt.y - dragStartImg.y;

      if (dragOrigAnn.type === 'rect' || dragOrigAnn.type === 'point') {
        onUpdateAnnotation({ ...dragOrigAnn, x: dragOrigAnn.x + dx, y: dragOrigAnn.y + dy });
      } else if (dragOrigAnn.type === 'obb') {
        onUpdateAnnotation({ ...dragOrigAnn, cx: dragOrigAnn.cx + dx, cy: dragOrigAnn.cy + dy });
      } else {
        onUpdateAnnotation({
          ...dragOrigAnn,
          points: dragOrigAnn.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
        });
      }
    }
  };

  // Unified Pointer Up / Cancel
  const handlePointerUp = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      setIsTouchInteracting(false);
    }

    setIsPanning(false);
    setIsDraggingShape(false);
    setDragOrigAnn(null);
    setActiveHandle(null);
    setActiveVertexIdx(null);
    setObbCornerIdx(null);
    setIsRotatingOBB(false);

    if (activeLassoPoints.length > 0 && toolMode === 'lasso') {
      if (activeLassoPoints.length >= 6) {
        const simplified = rdpSimplify(activeLassoPoints, Math.max(2.5, 4 / transform.scale));
        if (simplified.length >= 3) {
          onAddAnnotation({
            id: `ann_lasso_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            type: 'polygon',
            classId: selectedCategoryId,
            points: simplified,
            closed: true,
          });
        }
      }
      setActiveLassoPoints([]);
    }

    if (isDrawingRect) {
      setIsDrawingRect(false);
      const rx = Math.min(rectStart.x, mousePos.x);
      const ry = Math.min(rectStart.y, mousePos.y);
      const rw = Math.abs(mousePos.x - rectStart.x);
      const rh = Math.abs(mousePos.y - rectStart.y);

      if (rw >= 6 && rh >= 6) {
        if (toolMode === 'rect') {
          finalizeRect(rectStart, mousePos);
        } else if (toolMode === 'obb') {
          const newObb: OBBAnnotation = {
            id: `ann_obb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            type: 'obb',
            classId: selectedCategoryId,
            cx: rx + rw / 2,
            cy: ry + rh / 2,
            width: rw,
            height: rh,
            angle: 0,
          };
          onAddAnnotation(newObb);
        }
      }
    }
  };

  const handleSnapSelectedBox = () => {
    if (
      !selectedAnnotation ||
      selectedAnnotation.type !== 'rect' ||
      !currentImage ||
      !offscreenCanvasRef.current
    ) {
      return;
    }
    const offCtx = offscreenCanvasRef.current.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;
    onBeforeMutate();
    const snapped = snapRectToEdges(
      offCtx,
      selectedAnnotation,
      currentImage.width,
      currentImage.height
    );
    onUpdateAnnotation({ ...selectedAnnotation, ...snapped });
  };

  const handleConvertSelectedShape = () => {
    if (!selectedAnnotation) return;
    onBeforeMutate();
    if (selectedAnnotation.type === 'rect') {
      onUpdateAnnotation(convertRectToPolygon(selectedAnnotation));
    } else if (selectedAnnotation.type === 'polygon') {
      onUpdateAnnotation(convertPolygonToRect(selectedAnnotation));
    }
  };

  const cursorClass =
    toolMode === 'pan' || isPanning || spacePressed
      ? 'cursor-grab active:cursor-grabbing'
      : toolMode === 'select'
        ? 'cursor-default'
        : 'cursor-crosshair';

  return (
    <div
      ref={containerRef}
      style={{ touchAction: 'none' }}
      className={`relative w-full h-full overflow-hidden select-none bg-[#070b14] ${cursorClass}`}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={() => {
        if (toolMode === 'polygon') finishPolygon();
        if (toolMode === 'polyline') finishPolyline();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (activePolygonPoints.length > 0) setActivePolygonPoints([]);
        if (activePolylinePoints.length > 0) setActivePolylinePoints([]);
        if (twoClickAnchor) setTwoClickAnchor(null);
      }}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Smart Magic Wand Tuning Bar */}
      {toolMode === 'wand' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-3 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 sm:gap-3 bg-slate-900/95 backdrop-blur-md px-3 py-2 rounded-xl border border-purple-500/40 shadow-2xl text-xs max-w-[94%]"
        >
          <span className="flex items-center gap-1.5 text-purple-300 font-semibold">
            <Wand2 className="w-3.5 h-3.5" />
            Smart Wand
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Tol</span>
            <input
              type="range"
              min={10}
              max={80}
              value={wandTolerance}
              onChange={(e) => {
                const v = Number(e.target.value);
                setWandTolerance(v);
                rerunLastWand(v, wandMode);
              }}
              className="w-20 sm:w-24 accent-purple-500 cursor-pointer"
              aria-label="Magic wand color tolerance"
            />
            <span className="font-mono text-purple-300 w-6 text-right">{wandTolerance}</span>
          </div>
          <div className="flex bg-slate-800 rounded-lg p-0.5 border border-slate-700">
            {(['polygon', 'rect'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setWandMode(m);
                  rerunLastWand(wandTolerance, m);
                }}
                className={`px-2 py-0.5 rounded-md capitalize font-medium transition-colors ${
                  wandMode === m ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {m === 'rect' ? 'Box' : 'Poly'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active Polygon / Polyline / 2-Click Floating Controls (Essential for Touch & Precision) */}
      {(activePolygonPoints.length > 0 || activePolylinePoints.length > 0 || twoClickAnchor) && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-900/95 backdrop-blur-md px-3 py-2 rounded-xl border border-blue-500/40 shadow-2xl text-xs z-20"
        >
          {twoClickAnchor ? (
            <>
              <span className="text-blue-300 font-medium px-1">Tap opposite corner</span>
              <button
                type="button"
                onClick={() => setTwoClickAnchor(null)}
                className="touch-target flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            </>
          ) : (
            <>
              <span className="font-mono text-slate-300 px-1 hidden sm:inline">
                {activePolygonPoints.length > 0
                  ? `${activePolygonPoints.length} pts`
                  : `${activePolylinePoints.length} pts`}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (activePolygonPoints.length > 0) setActivePolygonPoints((p) => p.slice(0, -1));
                  if (activePolylinePoints.length > 0) setActivePolylinePoints((p) => p.slice(0, -1));
                }}
                className="touch-target flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Undo Pt
              </button>
              <button
                type="button"
                disabled={
                  activePolygonPoints.length > 0
                    ? activePolygonPoints.length < 3
                    : activePolylinePoints.length < 2
                }
                onClick={() => {
                  if (activePolygonPoints.length > 0) finishPolygon();
                  else finishPolyline();
                }}
                className="touch-target flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold"
              >
                <Check className="w-3.5 h-3.5" />
                Finish
              </button>
              <button
                type="button"
                onClick={() => {
                  setActivePolygonPoints([]);
                  setActivePolylinePoints([]);
                }}
                className="touch-target flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-300"
                aria-label="Cancel shape"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Selected Shape Quick Floating Bar (Roboflow-style immediate label/action controls) */}
      {selectedAnnotation &&
        activePolygonPoints.length === 0 &&
        activePolylinePoints.length === 0 && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-slate-900/95 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-700/80 shadow-2xl text-xs max-w-[95%] overflow-x-auto z-20"
          >
            <select
              value={selectedAnnotation.classId}
              onChange={(e) => onReassignAnnotationCategory(selectedAnnotation.id, e.target.value)}
              aria-label="Change annotation class"
              className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs font-medium text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {selectedAnnotation.type === 'rect' && (
              <button
                type="button"
                onClick={handleSnapSelectedBox}
                title="Snap bounding box tightly to image edges"
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Snap Edges</span>
              </button>
            )}

            {selectedAnnotation.type === 'obb' && (
              <div className="flex items-center gap-1 bg-purple-950/50 border border-purple-500/30 rounded-lg px-1.5 py-0.5">
                <button
                  type="button"
                  disabled={Boolean(selectedAnnotation.locked)}
                  onClick={() => {
                    onBeforeMutate();
                    onUpdateAnnotation({
                      ...selectedAnnotation,
                      angle: (selectedAnnotation.angle - 15 + 360) % 360,
                    });
                  }}
                  title="Rotate OBB -15° (Q)"
                  aria-label="Rotate OBB counter-clockwise 15 degrees"
                  className="p-1 rounded hover:bg-purple-500/20 text-purple-300 disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[11px] text-purple-200 min-w-[2.2rem] text-center">
                  {Math.round(selectedAnnotation.angle)}°
                </span>
                <button
                  type="button"
                  disabled={Boolean(selectedAnnotation.locked)}
                  onClick={() => {
                    onBeforeMutate();
                    onUpdateAnnotation({
                      ...selectedAnnotation,
                      angle: (selectedAnnotation.angle + 15) % 360,
                    });
                  }}
                  title="Rotate OBB +15° (E)"
                  aria-label="Rotate OBB clockwise 15 degrees"
                  className="p-1 rounded hover:bg-purple-500/20 text-purple-300 disabled:opacity-40"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {(selectedAnnotation.type === 'rect' || selectedAnnotation.type === 'polygon') && (
              <button
                type="button"
                onClick={handleConvertSelectedShape}
                title={
                  selectedAnnotation.type === 'rect' ? 'Convert Box to Polygon' : 'Convert Polygon to Box'
                }
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 whitespace-nowrap"
              >
                <Shapes className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {selectedAnnotation.type === 'rect' ? 'To Poly' : 'To Box'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onDuplicateAnnotation(selectedAnnotation)}
              title="Duplicate (Ctrl+D)"
              aria-label="Duplicate annotation"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                onBeforeMutate();
                onUpdateAnnotation({ ...selectedAnnotation, locked: !selectedAnnotation.locked });
              }}
              title={selectedAnnotation.locked ? 'Unlock' : 'Lock'}
              aria-label={selectedAnnotation.locked ? 'Unlock annotation' : 'Lock annotation'}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              {selectedAnnotation.locked ? (
                <Lock className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Unlock className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onDeleteAnnotation(selectedAnnotation.id)}
              title="Delete (Del)"
              aria-label="Delete annotation"
              className="p-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

      {/* Subtle Top-Left Canvas HUD */}
      <div className="absolute top-3 left-3 hidden sm:flex items-center gap-2.5 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/60 text-[11px] font-mono text-slate-300 pointer-events-none shadow-lg">
        <span className="w-2 h-2 rounded-full bg-emerald-400" />
        <span className="max-w-[160px] truncate">{currentImage?.name || 'No image'}</span>
        <span className="text-slate-600">|</span>
        <span>
          {Math.round(mousePos.x)}, {Math.round(mousePos.y)}
        </span>
        <span className="text-slate-600">|</span>
        <span className="text-blue-400 font-semibold">{Math.round(transform.scale * 100)}%</span>
      </div>
    </div>
  );
};
