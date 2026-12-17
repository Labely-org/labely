import { Annotation, Point, PolygonAnnotation, RectAnnotation } from '../types/annotation';
import { rdpSimplify } from './geometry';

export interface WandSegmentationResult {
  bbox: { x: number; y: number; width: number; height: number };
  polygon: Point[];
  pixelCount: number;
}

/**
 * Edge-aware perceptual flood-fill segmentation + Moore-Neighbor contour extraction.
 * Produces both a tight bounding box and a simplified polygon contour.
 */
export function segmentRegionFromSeed(
  ctx: CanvasRenderingContext2D,
  seed: Point,
  imageWidth: number,
  imageHeight: number,
  tolerance = 34
): WandSegmentationResult | null {
  const sx = Math.floor(seed.x);
  const sy = Math.floor(seed.y);
  if (sx < 0 || sx >= imageWidth || sy < 0 || sy >= imageHeight) return null;

  // Work inside a generous patch around the click (max 440x440) for interactive speed
  const radius = 220;
  const startX = Math.max(0, sx - radius);
  const startY = Math.max(0, sy - radius);
  const patchW = Math.min(imageWidth - startX, radius * 2);
  const patchH = Math.min(imageHeight - startY, radius * 2);
  if (patchW < 4 || patchH < 4) return null;

  const imgData = ctx.getImageData(startX, startY, patchW, patchH);
  const data = imgData.data;

  const localSeedX = sx - startX;
  const localSeedY = sy - startY;

  // Average 3x3 seed neighborhood for noise resilience
  let r0 = 0;
  let g0 = 0;
  let b0 = 0;
  let sampleCount = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = localSeedX + dx;
      const ny = localSeedY + dy;
      if (nx >= 0 && nx < patchW && ny >= 0 && ny < patchH) {
        const idx = (ny * patchW + nx) * 4;
        r0 += data[idx];
        g0 += data[idx + 1];
        b0 += data[idx + 2];
        sampleCount++;
      }
    }
  }
  r0 /= sampleCount;
  g0 /= sampleCount;
  b0 /= sampleCount;

  // Precompute luminance for edge-barrier detection
  const totalPixels = patchW * patchH;
  const lum = new Float32Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    lum[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }

  const mask = new Uint8Array(totalPixels);
  const visited = new Uint8Array(totalPixels);
  const queueX = new Int32Array(totalPixels);
  const queueY = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  queueX[tail] = localSeedX;
  queueY[tail] = localSeedY;
  tail++;
  visited[localSeedY * patchW + localSeedX] = 1;

  let minX = localSeedX;
  let maxX = localSeedX;
  let minY = localSeedY;
  let maxY = localSeedY;
  let matchingPixels = 0;

  const colorThresh = tolerance * 1.45;
  const edgeThresh = Math.max(18, tolerance * 1.15);

  while (head < tail && matchingPixels < 65000) {
    const cx = queueX[head];
    const cy = queueY[head];
    head++;

    const cIdx = cy * patchW + cx;
    mask[cIdx] = 1;
    matchingPixels++;

    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;

    const cLum = lum[cIdx];

    // 4-connected neighbors
    if (cx + 1 < patchW) checkNeighbor(cx + 1, cy, cLum);
    if (cx - 1 >= 0) checkNeighbor(cx - 1, cy, cLum);
    if (cy + 1 < patchH) checkNeighbor(cx, cy + 1, cLum);
    if (cy - 1 >= 0) checkNeighbor(cx, cy - 1, cLum);
  }

  function checkNeighbor(nx: number, ny: number, prevLum: number) {
    const nIdx = ny * patchW + nx;
    if (visited[nIdx]) return;
    visited[nIdx] = 1;

    const px = nIdx * 4;
    const dr = data[px] - r0;
    const dg = data[px + 1] - g0;
    const db = data[px + 2] - b0;
    // Perceptual color distance
    const dist = Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
    const localEdge = Math.abs(lum[nIdx] - prevLum);

    if (dist <= colorThresh && localEdge <= edgeThresh) {
      queueX[tail] = nx;
      queueY[tail] = ny;
      tail++;
    }
  }

  if (matchingPixels < 25) {
    const fallbackSize = 64;
    const x = Math.max(0, Math.min(imageWidth - fallbackSize, sx - fallbackSize / 2));
    const y = Math.max(0, Math.min(imageHeight - fallbackSize, sy - fallbackSize / 2));
    return {
      bbox: { x, y, width: fallbackSize, height: fallbackSize },
      polygon: [
        { x, y },
        { x: x + fallbackSize, y },
        { x: x + fallbackSize, y: y + fallbackSize },
        { x, y: y + fallbackSize },
      ],
      pixelCount: matchingPixels,
    };
  }

  // Trace outer boundary contour via Moore-Neighbor tracing
  const contour = traceMaskContour(mask, patchW, patchH, minX, minY, maxX, maxY);
  const worldContour = contour.map((p) => ({ x: startX + p.x, y: startY + p.y }));
  const diag = Math.hypot(maxX - minX, maxY - minY);
  const epsilon = Math.max(1.8, Math.min(6, diag * 0.015));
  const simplified = rdpSimplify(worldContour, epsilon);

  const bbox = {
    x: startX + minX,
    y: startY + minY,
    width: Math.max(12, maxX - minX + 1),
    height: Math.max(12, maxY - minY + 1),
  };

  const finalPolygon =
    simplified.length >= 3
      ? simplified
      : [
          { x: bbox.x, y: bbox.y },
          { x: bbox.x + bbox.width, y: bbox.y },
          { x: bbox.x + bbox.width, y: bbox.y + bbox.height },
          { x: bbox.x, y: bbox.y + bbox.height },
        ];

  return {
    bbox,
    polygon: finalPolygon,
    pixelCount: matchingPixels,
  };
}

function traceMaskContour(
  mask: Uint8Array,
  w: number,
  h: number,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number
): Point[] {
  // Find topmost-leftmost pixel in mask
  let startX = -1;
  let startY = -1;
  outer: for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (mask[y * w + x] === 1) {
        startX = x;
        startY = y;
        break outer;
      }
    }
  }
  if (startX < 0) return [];

  // 8-connected clockwise offsets starting from W
  const dirs = [
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
  ];

  const points: Point[] = [];
  let cx = startX;
  let cy = startY;
  let backDir = 0;
  const maxSteps = Math.min(8000, (maxX - minX + maxY - minY + 4) * 6);

  for (let step = 0; step < maxSteps; step++) {
    points.push({ x: cx, y: cy });

    let found = false;
    for (let i = 0; i < 8; i++) {
      const dirIdx = (backDir + i) % 8;
      const nx = cx + dirs[dirIdx][0];
      const ny = cy + dirs[dirIdx][1];
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && mask[ny * w + nx] === 1) {
        cx = nx;
        cy = ny;
        backDir = (dirIdx + 5) % 8;
        found = true;
        break;
      }
    }

    if (!found || (cx === startX && cy === startY && step > 2)) {
      break;
    }
  }

  return points;
}

/**
 * Snap a user-drawn bounding box tightly to nearby Sobel image edges.
 */
export function snapRectToEdges(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; width: number; height: number },
  imageWidth: number,
  imageHeight: number
): { x: number; y: number; width: number; height: number } {
  const pad = 14;
  const rx = Math.max(0, Math.floor(rect.x - pad));
  const ry = Math.max(0, Math.floor(rect.y - pad));
  const right = Math.min(imageWidth, Math.ceil(rect.x + rect.width + pad));
  const bottom = Math.min(imageHeight, Math.ceil(rect.y + rect.height + pad));
  const pw = right - rx;
  const ph = bottom - ry;
  if (pw < 16 || ph < 16) return rect;

  const imgData = ctx.getImageData(rx, ry, pw, ph);
  const data = imgData.data;

  // Luminance buffer
  const lum = new Float32Array(pw * ph);
  for (let i = 0; i < pw * ph; i++) {
    const p = i * 4;
    lum[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }

  // Row & column edge energy profiles
  const colEnergy = new Float32Array(pw);
  const rowEnergy = new Float32Array(ph);

  for (let y = 1; y < ph - 1; y++) {
    for (let x = 1; x < pw - 1; x++) {
      const gx =
        -lum[(y - 1) * pw + (x - 1)] +
        lum[(y - 1) * pw + (x + 1)] -
        2 * lum[y * pw + (x - 1)] +
        2 * lum[y * pw + (x + 1)] -
        lum[(y + 1) * pw + (x - 1)] +
        lum[(y + 1) * pw + (x + 1)];
      const gy =
        -lum[(y - 1) * pw + (x - 1)] -
        2 * lum[(y - 1) * pw + x] -
        lum[(y - 1) * pw + (x + 1)] +
        lum[(y + 1) * pw + (x - 1)] +
        2 * lum[(y + 1) * pw + x] +
        lum[(y + 1) * pw + (x + 1)];
      const mag = Math.hypot(gx, gy);
      colEnergy[x] += mag;
      rowEnergy[y] += mag;
    }
  }

  const origLeft = rect.x - rx;
  const origRight = rect.x + rect.width - rx;
  const origTop = rect.y - ry;
  const origBottom = rect.y + rect.height - ry;

  const searchSpanX = Math.max(8, Math.min(28, rect.width * 0.2));
  const searchSpanY = Math.max(8, Math.min(28, rect.height * 0.2));

  const bestLeft = findPeakIndex(colEnergy, origLeft - pad * 0.7, origLeft + searchSpanX, pw);
  const bestRight = findPeakIndex(colEnergy, origRight - searchSpanX, origRight + pad * 0.7, pw);
  const bestTop = findPeakIndex(rowEnergy, origTop - pad * 0.7, origTop + searchSpanY, ph);
  const bestBottom = findPeakIndex(rowEnergy, origBottom - searchSpanY, origBottom + pad * 0.7, ph);

  const finalX = rx + bestLeft;
  const finalY = ry + bestTop;
  const finalW = bestRight - bestLeft;
  const finalH = bestBottom - bestTop;

  if (finalW < 10 || finalH < 10) return rect;
  return { x: finalX, y: finalY, width: finalW, height: finalH };
}

function findPeakIndex(profile: Float32Array, from: number, to: number, limit: number): number {
  const start = Math.max(1, Math.floor(from));
  const end = Math.min(limit - 2, Math.ceil(to));
  let bestIdx = Math.round((start + end) / 2);
  let bestScore = -1;
  for (let i = start; i <= end; i++) {
    if (profile[i] > bestScore) {
      bestScore = profile[i];
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Real client-side Saliency + Sobel Connected-Component Object Proposal detector.
 * Analyzes actual image pixels (background modeling + edge energy + connected components + NMS).
 */
export async function detectObjectsFromImage(
  imageSrc: string,
  imageWidth: number,
  imageHeight: number,
  classIds: string[],
  minConfidence = 0.6
): Promise<Annotation[]> {
  if (classIds.length === 0 || !imageSrc) return [];

  const img = await loadImageForCV(imageSrc);
  if (!img) return [];

  const maxDim = 220;
  const scale = Math.min(1, maxDim / Math.max(imageWidth, imageHeight));
  const w = Math.max(32, Math.round(imageWidth * scale));
  const h = Math.max(32, Math.round(imageHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  // Estimate dominant border background color
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let borderCount = 0;
  for (let x = 0; x < w; x++) {
    for (const y of [0, 1, h - 2, h - 1]) {
      const idx = (y * w + x) * 4;
      bgR += data[idx];
      bgG += data[idx + 1];
      bgB += data[idx + 2];
      borderCount++;
    }
  }
  bgR /= borderCount;
  bgG /= borderCount;
  bgB /= borderCount;

  // Compute combined color-contrast saliency + local gradient magnitude
  const total = w * h;
  const lum = new Float32Array(total);
  const saliency = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    saliency[i] = Math.hypot(r - bgR, g - bgG, b - bgB) * 0.55;
  }

  let sumSal = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const gx = lum[idx + 1] - lum[idx - 1];
      const gy = lum[idx + w] - lum[idx - w];
      const edge = Math.hypot(gx, gy);
      saliency[idx] += edge * 0.9;
      sumSal += saliency[idx];
    }
  }

  const meanSal = sumSal / total;
  // Adaptive foreground threshold
  const threshold = Math.max(26, meanSal * 1.25);

  const fg = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (saliency[i] >= threshold) {
      fg[i] = 1;
    }
  }

  // 3x3 morphological dilation to merge fragmented object parts
  const dilated = new Uint8Array(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let active = 0;
      for (let dy = -1; dy <= 1 && !active; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (fg[(y + dy) * w + (x + dx)]) {
            active = 1;
            break;
          }
        }
      }
      dilated[y * w + x] = active;
    }
  }

  // Connected components
  const visited = new Uint8Array(total);
  const qx = new Int32Array(total);
  const qy = new Int32Array(total);

  interface RawProposal {
    x: number;
    y: number;
    width: number;
    height: number;
    score: number;
  }

  const proposals: RawProposal[] = [];
  const minCompPixels = Math.max(25, Math.floor(total * 0.004));
  const maxCompArea = total * 0.72;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const startIdx = y * w + x;
      if (!dilated[startIdx] || visited[startIdx]) continue;

      let head = 0;
      let tail = 0;
      qx[tail] = x;
      qy[tail] = y;
      tail++;
      visited[startIdx] = 1;

      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let count = 0;
      let salAccum = 0;

      while (head < tail) {
        const cx = qx[head];
        const cy = qy[head];
        head++;
        count++;
        salAccum += saliency[cy * w + cx];

        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const neighbors = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (const [nx, ny] of neighbors) {
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            const nIdx = ny * w + nx;
            if (dilated[nIdx] && !visited[nIdx]) {
              visited[nIdx] = 1;
              qx[tail] = nx;
              qy[tail] = ny;
              tail++;
            }
          }
        }
      }

      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const boxArea = bw * bh;
      if (count < minCompPixels || boxArea > maxCompArea || bw < 8 || bh < 8) continue;

      const avgSal = salAccum / count;
      const fillDensity = count / Math.max(1, boxArea);
      const rawScore = Math.min(0.97, 0.45 + Math.min(0.35, avgSal / 180) + fillDensity * 0.22);

      if (rawScore >= minConfidence) {
        proposals.push({
          x: (minX / w) * imageWidth,
          y: (minY / h) * imageHeight,
          width: (bw / w) * imageWidth,
          height: (bh / h) * imageHeight,
          score: Number(rawScore.toFixed(2)),
        });
      }
    }
  }

  // Sort by confidence and run Non-Maximum Suppression (IoU > 0.45)
  proposals.sort((a, b) => b.score - a.score);
  const kept: RawProposal[] = [];
  for (const p of proposals) {
    if (kept.every((k) => computeIoU(p, k) < 0.45)) {
      kept.push(p);
    }
    if (kept.length >= 12) break;
  }

  return kept.map((p, idx): RectAnnotation => ({
    id: `auto_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'rect',
    classId: classIds[idx % classIds.length],
    x: Math.round(p.x),
    y: Math.round(p.y),
    width: Math.round(p.width),
    height: Math.round(p.height),
    confidence: p.score,
  }));
}

function computeIoU(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  if (inter <= 0) return 0;
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

function loadImageForCV(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Optional external inference endpoint helper (Roboflow / local FastAPI / Ultralytics compatible)
 */
export async function detectObjectsWithEndpoint(
  endpointUrl: string,
  imageSrc: string,
  categories: { id: string; name: string }[],
  minConfidence = 0.5
): Promise<Annotation[]> {
  const img = await loadImageForCV(imageSrc);
  if (!img) throw new Error('Could not decode image for remote inference');

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width || 640;
  canvas.height = img.naturalHeight || img.height || 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');
  ctx.drawImage(img, 0, 0);

  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.9));
  if (!blob) throw new Error('Failed to encode JPEG payload');

  const formData = new FormData();
  formData.append('file', blob, 'image.jpg');

  const response = await fetch(endpointUrl, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Inference server returned HTTP ${response.status}`);
  }

  const json = await response.json();
  const rawPreds: any[] = Array.isArray(json.predictions)
    ? json.predictions
    : Array.isArray(json)
      ? json
      : [];

  const results: Annotation[] = [];
  rawPreds.forEach((pred, idx) => {
    const conf = typeof pred.confidence === 'number' ? pred.confidence : 0.9;
    if (conf < minConfidence) return;

    const labelName = String(pred.class || pred.label || '').toLowerCase();
    const matchedCat =
      categories.find((c) => c.name.toLowerCase() === labelName) || categories[0];
    if (!matchedCat) return;

    if (Array.isArray(pred.points) && pred.points.length >= 3) {
      const poly: PolygonAnnotation = {
        id: `api_poly_${Date.now()}_${idx}`,
        type: 'polygon',
        classId: matchedCat.id,
        points: pred.points.map((pt: any) => ({ x: Number(pt.x), y: Number(pt.y) })),
        closed: true,
        confidence: Number(conf.toFixed(2)),
      };
      results.push(poly);
    } else if (
      typeof pred.x === 'number' &&
      typeof pred.y === 'number' &&
      typeof pred.width === 'number' &&
      typeof pred.height === 'number'
    ) {
      // Handle Roboflow center-x/center-y format vs top-left x/y
      const isCenter = pred.center === true || (json.image && !pred.xyxy);
      const x = isCenter ? pred.x - pred.width / 2 : pred.x;
      const y = isCenter ? pred.y - pred.height / 2 : pred.y;
      const rect: RectAnnotation = {
        id: `api_rect_${Date.now()}_${idx}`,
        type: 'rect',
        classId: matchedCat.id,
        x,
        y,
        width: pred.width,
        height: pred.height,
        confidence: Number(conf.toFixed(2)),
      };
      results.push(rect);
    }
  });

  return results;
}
