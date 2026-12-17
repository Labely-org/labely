import React from 'react';
import { X, BarChart3, AlertTriangle, CheckCircle } from 'lucide-react';
import { Category, ImageItem } from '../types/annotation';
import { ModalDialog } from './ModalDialog';

interface DatasetStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: ImageItem[];
  categories: Category[];
}

export const DatasetStatsModal: React.FC<DatasetStatsModalProps> = ({
  isOpen,
  onClose,
  images,
  categories,
}) => {
  const totalImages = images.length;
  const labeledImages = images.filter((i) => i.annotations.length > 0).length;
  const unlabeledImages = totalImages - labeledImages;

  const classCounts: Record<string, number> = {};
  categories.forEach((c) => {
    classCounts[c.id] = 0;
  });

  let totalAnnotations = 0;
  const shapeCounts: Record<string, number> = {
    rect: 0,
    polygon: 0,
    obb: 0,
    point: 0,
    polyline: 0,
  };

  images.forEach((img) => {
    img.annotations.forEach((ann) => {
      totalAnnotations++;
      classCounts[ann.classId] = (classCounts[ann.classId] || 0) + 1;
      shapeCounts[ann.type] = (shapeCounts[ann.type] || 0) + 1;
    });
  });

  const maxClassCount = Math.max(...Object.values(classCounts), 0);
  const maxClassRatio = totalAnnotations > 0 ? maxClassCount / totalAnnotations : 0;
  const hasSevereImbalance = maxClassRatio > 0.65 && categories.length > 1;

  const trainCount = images.filter((i) => (i.split || 'train') === 'train').length;
  const valCount = images.filter((i) => i.split === 'val').length;
  const testCount = images.filter((i) => i.split === 'test').length;

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy="stats-dialog-title">
      <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-blue-600/20 text-blue-400">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 id="stats-dialog-title" className="text-base font-bold text-white">
              Dataset Analytics & Health
            </h1>
            <p className="text-xs text-slate-400">
              Class balance, geometry distribution, and split coverage
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close analytics modal"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1 pb-safe">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Images</span>
            <span className="text-2xl font-bold font-mono text-white">{totalImages}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Labels</span>
            <span className="text-2xl font-bold font-mono text-blue-400">{totalAnnotations}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Avg / Image</span>
            <span className="text-2xl font-bold font-mono text-emerald-400">
              {totalImages > 0 ? (totalAnnotations / totalImages).toFixed(1) : 0}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Unlabeled</span>
            <span
              className={`text-2xl font-bold font-mono ${
                unlabeledImages > 0 ? 'text-amber-400' : 'text-slate-500'
              }`}
            >
              {unlabeledImages}
            </span>
          </div>
        </div>

        {hasSevereImbalance ? (
          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-800/60 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xs font-semibold text-amber-300">
                Class Imbalance Detected
              </h2>
              <p className="text-xs text-amber-200/80 mt-0.5">
                One class accounts for {(maxClassRatio * 100).toFixed(0)}% of annotations. Balance
                minority classes before training.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-800/40 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="text-xs text-emerald-300">
              <strong>Dataset Health Good:</strong> Balanced distribution across classes.
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Class Distribution
          </h2>
          <div className="space-y-2.5">
            {categories.map((cat) => {
              const count = classCounts[cat.id] || 0;
              const pct = totalAnnotations > 0 ? (count / totalAnnotations) * 100 : 0;
              return (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="font-medium text-slate-200">{cat.name}</span>
                    </div>
                    <span className="font-mono text-slate-400">
                      {count} ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
              Geometry Types
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Bounding Boxes:</span>
                <span className="font-mono font-bold text-white">{shapeCounts.rect}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Polygons:</span>
                <span className="font-mono font-bold text-white">{shapeCounts.polygon}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Oriented Boxes:</span>
                <span className="font-mono font-bold text-white">{shapeCounts.obb}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Keypoints:</span>
                <span className="font-mono font-bold text-white">{shapeCounts.point}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Polylines:</span>
                <span className="font-mono font-bold text-white">{shapeCounts.polyline}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
              Splits Distribution
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span className="text-blue-400">Train Set:</span>
                <span className="font-mono font-bold text-white">
                  {trainCount} ({totalImages ? ((trainCount / totalImages) * 100).toFixed(0) : 0}%)
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-emerald-400">Validation Set:</span>
                <span className="font-mono font-bold text-white">
                  {valCount} ({totalImages ? ((valCount / totalImages) * 100).toFixed(0) : 0}%)
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="text-amber-400">Test Set:</span>
                <span className="font-mono font-bold text-white">
                  {testCount} ({totalImages ? ((testCount / totalImages) * 100).toFixed(0) : 0}%)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};
