import React, { useState } from 'react';
import { X, Download, Sliders } from 'lucide-react';
import { Category, ExportFormat, ExportSettings, ImageItem } from '../types/annotation';
import { ModalDialog } from './ModalDialog';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: ImageItem[];
  categories: Category[];
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  images,
  categories,
}) => {
  const [format, setFormat] = useState<ExportFormat>('yolo');
  const [includeImages, setIncludeImages] = useState(true);
  const [trainRatio, setTrainRatio] = useState(70);
  const [valRatio, setValRatio] = useState(20);
  const [testRatio, setTestRatio] = useState(10);
  const [isExporting, setIsExporting] = useState(false);

  const totalAnnotations = images.reduce((acc, img) => acc + img.annotations.length, 0);

  const formats: { id: ExportFormat; title: string; desc: string; badge: string }[] = [
    {
      id: 'yolo',
      title: 'YOLO (v5, v8, v11)',
      desc: 'Normalized txt coordinates + data.yaml + train/val/test split.',
      badge: 'Popular',
    },
    {
      id: 'coco',
      title: 'COCO JSON',
      desc: 'MS COCO JSON with bbox, segmentation masks, and keypoints.',
      badge: 'Standard',
    },
    {
      id: 'voc',
      title: 'Pascal VOC XML',
      desc: 'Per-image XML annotations with pixel-space bounding boxes.',
      badge: 'Classic',
    },
    {
      id: 'labelme',
      title: 'Labelme JSON',
      desc: 'Compatible with MIT Labelme for seamless cross-tool exchange.',
      badge: 'Interchange',
    },
    {
      id: 'csv',
      title: 'CSV Tabular',
      desc: 'Flat table with image, class, type, and coordinates for Pandas.',
      badge: 'Tabular',
    },
    {
      id: 'labely_json',
      title: 'Labely Project Backup',
      desc: 'Full project archive with metadata, tags, splits, and images.',
      badge: 'Backup',
    },
  ];

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const settings: ExportSettings = {
        format,
        includeImages,
        trainRatio,
        valRatio,
        testRatio,
        saveYaml: true,
      };
      const { exportDataset, downloadBlob } = await import('../utils/exportFormats');
      const zipBlob = await exportDataset(images, categories, settings);
      downloadBlob(zipBlob, `labely_${format}_dataset.zip`);
      onClose();
    } catch (err) {
      console.error('Export error:', err);
      alert('Export failed. See console for details.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy="export-dialog-title">
      <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-blue-600/20 text-blue-400">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h1 id="export-dialog-title" className="text-base font-bold text-white">
              Export Dataset
            </h1>
            <p className="text-xs text-slate-400">
              Package images and annotations into ML-ready archives
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close export modal"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-2.5">
            Select Format
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {formats.map((fmt) => {
              const isSelected = format === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setFormat(fmt.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'bg-blue-600/15 border-blue-500 shadow-sm shadow-blue-500/20'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm text-white">{fmt.title}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {fmt.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{fmt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-blue-400" />
              Default Split Fallback
            </span>
            <span className="text-xs font-mono text-slate-400">
              {trainRatio}% / {valRatio}% / {testRatio}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Train ({trainRatio}%)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={trainRatio}
                onChange={(e) => {
                  const t = Number(e.target.value);
                  setTrainRatio(t);
                  const v = Math.round((100 - t) * 0.7);
                  setValRatio(v);
                  setTestRatio(100 - t - v);
                }}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Val ({valRatio}%)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={valRatio}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setValRatio(v);
                  setTestRatio(Math.max(0, 100 - trainRatio - v));
                }}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Test ({testRatio}%)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={testRatio}
                onChange={(e) => setTestRatio(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/50 border border-slate-800 cursor-pointer">
          <div>
            <span className="text-sm font-medium text-slate-200 block">
              Include Image Files in Zip
            </span>
            <span className="text-xs text-slate-400">
              Packages images alongside label files
            </span>
          </div>
          <input
            type="checkbox"
            checked={includeImages}
            onChange={(e) => setIncludeImages(e.target.checked)}
            className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
          />
        </label>

        <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-blue-950/30 border border-blue-900/40 text-xs text-blue-200">
          <span>
            Summary: <strong className="text-white">{images.length} images</strong>,{' '}
            <strong className="text-white">{totalAnnotations} labels</strong> across{' '}
            <strong className="text-white">{categories.length} classes</strong>
          </span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 px-4 sm:px-6 py-4 border-t border-slate-800 bg-slate-900/60 shrink-0 pb-safe">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting}
          autoFocus
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {isExporting ? 'Generating Zip...' : 'Download Zip'}
        </button>
      </div>
    </ModalDialog>
  );
};
