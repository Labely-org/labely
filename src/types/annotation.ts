export type ShapeType = 'rect' | 'polygon' | 'obb' | 'point' | 'polyline';

export interface Point {
  x: number;
  y: number;
}

export interface BaseAnnotation {
  id: string;
  classId: string;
  locked?: boolean;
  hidden?: boolean;
  occluded?: boolean;
  truncated?: boolean;
  label?: string;
  notes?: string;
  confidence?: number;
}

export interface RectAnnotation extends BaseAnnotation {
  type: 'rect';
  x: number; // Top-left x
  y: number; // Top-left y
  width: number;
  height: number;
}

export interface PolygonAnnotation extends BaseAnnotation {
  type: 'polygon';
  points: Point[];
  closed: boolean;
}

export interface OBBAnnotation extends BaseAnnotation {
  type: 'obb';
  cx: number; // Center x
  cy: number; // Center y
  width: number;
  height: number;
  angle: number; // In degrees (0 - 360)
}

export interface PointAnnotation extends BaseAnnotation {
  type: 'point';
  x: number;
  y: number;
}

export interface PolylineAnnotation extends BaseAnnotation {
  type: 'polyline';
  points: Point[];
}

export type Annotation =
  | RectAnnotation
  | PolygonAnnotation
  | OBBAnnotation
  | PointAnnotation
  | PolylineAnnotation;

export interface Category {
  id: string;
  name: string;
  color: string;
  shortcutKey?: string;
}

export type DatasetSplit = 'train' | 'val' | 'test';

export type ImageStatus = 'unlabeled' | 'in_progress' | 'labeled' | 'reviewed' | 'null';

export interface ImageItem {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  annotations: Annotation[];
  status: ImageStatus;
  tags?: string[];
  split?: DatasetSplit;
  file?: File;
}

export type ToolMode =
  | 'select'
  | 'rect'
  | 'polygon'
  | 'lasso'
  | 'obb'
  | 'point'
  | 'polyline'
  | 'wand'
  | 'pan';

export type WorkspaceView = 'landing' | 'dataset' | 'studio';

export interface ViewTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface CanvasDisplaySettings {
  brightness: number; // 50 - 200 (%)
  contrast: number; // 50 - 200 (%)
  saturation: number; // 0 - 200 (%)
  opacity: number; // 0.05 - 0.8
  showLabels: boolean;
  showAnnotations: boolean;
  focusSelected: boolean;
  showCrosshair: boolean;
  snapToEdges: boolean;
  twoClickBox: boolean;
}

export type ExportFormat = 'yolo' | 'coco' | 'voc' | 'labelme' | 'csv' | 'labely_json';

export interface ExportSettings {
  format: ExportFormat;
  includeImages: boolean;
  trainRatio: number;
  valRatio: number;
  testRatio: number;
  saveYaml: boolean;
  minConfidence?: number;
}
