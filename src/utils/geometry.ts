import { Annotation, OBBAnnotation, Point, PolygonAnnotation, RectAnnotation } from '../types/annotation';

export function distance(p1: Point, p2: Point): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function isPointInRect(
  pt: Point,
  rect: { x: number; y: number; width: number; height: number },
  padding = 0
): boolean {
  const minX = Math.min(rect.x, rect.x + rect.width) - padding;
  const maxX = Math.max(rect.x, rect.x + rect.width) + padding;
  const minY = Math.min(rect.y, rect.y + rect.height) - padding;
  const maxY = Math.max(rect.y, rect.y + rect.height) + padding;
  return pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY;
}

// Ray casting algorithm for point in polygon
export function isPointInPolygon(pt: Point, points: Point[]): boolean {
  if (points.length < 3) return false;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i].x;
    const yi = points[i].y;
    const xj = points[j].x;
    const yj = points[j].y;

    const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Distance from point to line segment
export function distanceToSegment(p: Point, v: Point, w: Point): number {
  const l2 = (v.x - w.x) * (v.x - w.x) + (v.y - w.y) * (v.y - w.y);
  if (l2 === 0) return distance(p, v);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return distance(p, { x: v.x + t * (w.x - v.x), y: v.y + t * (w.y - v.y) });
}

export function isPointNearPolyline(pt: Point, points: Point[], maxDist: number): boolean {
  for (let i = 0; i < points.length - 1; i++) {
    if (distanceToSegment(pt, points[i], points[i + 1]) <= maxDist) {
      return true;
    }
  }
  return false;
}

export function findClosestEdge(
  pt: Point,
  points: Point[],
  closed: boolean
): { edgeIndex: number; dist: number; projected: Point } | null {
  if (points.length < 2) return null;
  let bestIdx = -1;
  let bestDist = Infinity;
  let bestProj: Point = points[0];

  const count = closed ? points.length : points.length - 1;
  for (let i = 0; i < count; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const l2 = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
    let t = 0;
    if (l2 > 0) {
      t = ((pt.x - a.x) * (b.x - a.x) + (pt.y - a.y) * (b.y - a.y)) / l2;
      t = Math.max(0, Math.min(1, t));
    }
    const proj = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
    const d = distance(pt, proj);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
      bestProj = proj;
    }
  }

  return bestIdx >= 0 ? { edgeIndex: bestIdx, dist: bestDist, projected: bestProj } : null;
}

// Convert OBB (center, w, h, angle) into 4 vertex points
export function obbToCorners(obb: OBBAnnotation): Point[] {
  const rad = (obb.angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = obb.width / 2;
  const hh = obb.height / 2;

  const localCorners: Point[] = [
    { x: -hw, y: -hh }, // top-left
    { x: hw, y: -hh }, // top-right
    { x: hw, y: hh }, // bottom-right
    { x: -hw, y: hh }, // bottom-left
  ];

  return localCorners.map((p) => ({
    x: obb.cx + p.x * cos - p.y * sin,
    y: obb.cy + p.x * sin + p.y * cos,
  }));
}

export function worldToObbLocal(pt: Point, obb: OBBAnnotation): Point {
  const rad = (-obb.angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = pt.x - obb.cx;
  const dy = pt.y - obb.cy;
  return {
    x: dx * cos - dy * sin,
    y: dx * sin + dy * cos,
  };
}

export function obbLocalToWorld(localPt: Point, obb: OBBAnnotation): Point {
  const rad = (obb.angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: obb.cx + localPt.x * cos - localPt.y * sin,
    y: obb.cy + localPt.x * sin + localPt.y * cos,
  };
}

export function getObbRotationHandle(obb: OBBAnnotation, scale: number): Point {
  const stalkOffset = 22 / Math.max(0.1, scale);
  return obbLocalToWorld({ x: 0, y: -obb.height / 2 - stalkOffset }, obb);
}

export function resizeObbFromCorner(
  obb: OBBAnnotation,
  cornerIndex: number,
  worldPt: Point
): OBBAnnotation {
  const corners = obbToCorners(obb);
  const oppositeIdx = (cornerIndex + 2) % 4;
  const anchor = corners[oppositeIdx];

  const rad = (obb.angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Vector from anchor to dragged point projected onto OBB local axes
  const dx = worldPt.x - anchor.x;
  const dy = worldPt.y - anchor.y;
  const localDx = dx * cos + dy * sin;
  const localDy = -dx * sin + dy * cos;

  // Enforce minimum dimensions while preserving anchor side
  const signX = cornerIndex === 1 || cornerIndex === 2 ? 1 : -1;
  const signY = cornerIndex === 2 || cornerIndex === 3 ? 1 : -1;

  const clampedDx = signX * Math.max(10, signX * localDx);
  const clampedDy = signY * Math.max(10, signY * localDy);

  const newCx = anchor.x + (clampedDx / 2) * cos - (clampedDy / 2) * sin;
  const newCy = anchor.y + (clampedDx / 2) * sin + (clampedDy / 2) * cos;

  return {
    ...obb,
    cx: newCx,
    cy: newCy,
    width: Math.abs(clampedDx),
    height: Math.abs(clampedDy),
  };
}

export function isPointInOBB(pt: Point, obb: OBBAnnotation): boolean {
  const corners = obbToCorners(obb);
  return isPointInPolygon(pt, corners);
}

// Calculate polygon area using Shoelace formula
export function getPolygonArea(points: Point[]): number {
  let area = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

// Bounding box from points
export function getBoundingBox(points: Point[]): { x: number; y: number; width: number; height: number } {
  if (points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  points.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });

  return {
    x: minX,
    y: minY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

export type ResizeHandle = 'tl' | 'tr' | 'bl' | 'br' | 'tm' | 'bm' | 'ml' | 'mr';

export function getRectHandles(rect: RectAnnotation): Record<ResizeHandle, Point> {
  const x = rect.x;
  const y = rect.y;
  const w = rect.width;
  const h = rect.height;

  return {
    tl: { x, y },
    tr: { x: x + w, y },
    bl: { x, y: y + h },
    br: { x: x + w, y: y + h },
    tm: { x: x + w / 2, y },
    bm: { x: x + w / 2, y: y + h },
    ml: { x, y: y + h / 2 },
    mr: { x: x + w, y: y + h / 2 },
  };
}

// Ramer-Douglas-Peucker polyline/polygon simplification
export function rdpSimplify(points: Point[], epsilon: number): Point[] {
  if (points.length <= 2) return points;

  let maxDist = 0;
  let index = 0;
  const end = points.length - 1;

  for (let i = 1; i < end; i++) {
    const d = distanceToSegment(points[i], points[0], points[end]);
    if (d > maxDist) {
      index = i;
      maxDist = d;
    }
  }

  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, index + 1), epsilon);
    const right = rdpSimplify(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [points[0], points[end]];
}

export function getAnnotationMetrics(
  ann: Annotation,
  imgWidth: number,
  imgHeight: number
): { x: number; y: number; width: number; height: number; areaPct: number } {
  const imgArea = Math.max(1, imgWidth * imgHeight);
  if (ann.type === 'rect') {
    return {
      x: ann.x,
      y: ann.y,
      width: ann.width,
      height: ann.height,
      areaPct: ((ann.width * ann.height) / imgArea) * 100,
    };
  }
  if (ann.type === 'obb') {
    const box = getBoundingBox(obbToCorners(ann));
    return {
      x: box.x,
      y: box.y,
      width: ann.width,
      height: ann.height,
      areaPct: ((ann.width * ann.height) / imgArea) * 100,
    };
  }
  if (ann.type === 'polygon') {
    const box = getBoundingBox(ann.points);
    const area = getPolygonArea(ann.points);
    return {
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      areaPct: (area / imgArea) * 100,
    };
  }
  if (ann.type === 'polyline') {
    const box = getBoundingBox(ann.points);
    return { x: box.x, y: box.y, width: box.width, height: box.height, areaPct: 0 };
  }
  return { x: ann.x, y: ann.y, width: 0, height: 0, areaPct: 0 };
}

export function convertRectToPolygon(rect: RectAnnotation): PolygonAnnotation {
  return {
    ...rect,
    type: 'polygon',
    closed: true,
    points: [
      { x: rect.x, y: rect.y },
      { x: rect.x + rect.width, y: rect.y },
      { x: rect.x + rect.width, y: rect.y + rect.height },
      { x: rect.x, y: rect.y + rect.height },
    ],
  };
}

export function convertPolygonToRect(poly: PolygonAnnotation): RectAnnotation {
  const b = getBoundingBox(poly.points);
  return {
    id: poly.id,
    classId: poly.classId,
    locked: poly.locked,
    hidden: poly.hidden,
    occluded: poly.occluded,
    truncated: poly.truncated,
    label: poly.label,
    notes: poly.notes,
    confidence: poly.confidence,
    type: 'rect',
    x: b.x,
    y: b.y,
    width: Math.max(6, b.width),
    height: Math.max(6, b.height),
  };
}

export function offsetAnnotation(ann: Annotation, dx: number, dy: number): Annotation {
  if (ann.type === 'rect' || ann.type === 'point') {
    return { ...ann, x: ann.x + dx, y: ann.y + dy };
  }
  if (ann.type === 'obb') {
    return { ...ann, cx: ann.cx + dx, cy: ann.cy + dy };
  }
  return {
    ...ann,
    points: ann.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
  };
}
