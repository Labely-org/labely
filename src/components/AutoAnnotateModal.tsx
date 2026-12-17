import React, { useState } from 'react';
import { X, ScanSearch, Cpu, Globe } from 'lucide-react';
import { Annotation, Category, ImageItem } from '../types/annotation';
import { detectObjectsFromImage, detectObjectsWithEndpoint } from '../utils/aiHeuristics';
import { ModalDialog } from './ModalDialog';

interface AutoAnnotateModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: ImageItem[];
  categories: Category[];
  currentImageId: string | null;
  onApplyPredictions: (imageId: string, predictions: Annotation[]) => void;
  onApplyAllUnlabeled: (predictionMap: Map<string, Annotation[]>) => void;
}

export const AutoAnnotateModal: React.FC<AutoAnnotateModalProps> = ({
  isOpen,
  onClose,
  images,
  categories,
  currentImageId,
  onApplyPredictions,
  onApplyAllUnlabeled,
}) => {
  const [scope, setScope] = useState<'current' | 'unlabeled'>('current');
  const [engine, setEngine] = useState<'local_cv' | 'custom_api'>('local_cv');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [minConfidence, setMinConfidence] = useState(0.6);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentImg = images.find((i) => i.id === currentImageId);
  const unlabeledCount = images.filter((i) => i.annotations.length === 0 && i.status !== 'null').length;

  const handleRun = async () => {
    setIsProcessing(true);
    setErrorMsg(null);
    const classIds = categories.map((c) => c.id);

    try {
      const detectOne = async (img: ImageItem) => {
        if (engine === 'custom_api' && endpointUrl.trim()) {
          return await detectObjectsWithEndpoint(
            endpointUrl.trim(),
            img.src,
            categories,
            minConfidence
          );
        }
        return await detectObjectsFromImage(
          img.src,
          img.width,
          img.height,
          classIds,
          minConfidence
        );
      };

      if (scope === 'current' && currentImg) {
        const preds = await detectOne(currentImg);
        onApplyPredictions(currentImg.id, preds);
      } else {
        const predMap = new Map<string, Annotation[]>();
        for (const img of images) {
          if (img.annotations.length === 0 && img.status !== 'null') {
            const preds = await detectOne(img);
            if (preds.length > 0) predMap.set(img.id, preds);
          }
        }
        onApplyAllUnlabeled(predMap);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Auto-detection failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy="auto-ai-title">
      <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-blue-400">
            <ScanSearch className="w-4 h-4" />
          </div>
          <div>
            <h1 id="auto-ai-title" className="text-sm sm:text-base font-semibold text-white">
              CV Auto-Detection
            </h1>
            <p className="text-xs text-zinc-400">
              Analyze image pixels locally or connect a custom inference endpoint
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close auto-detection modal"
          className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
        {/* Engine Selector */}
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 block">
            Detection Engine
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEngine('local_cv')}
              className={`p-3 rounded-xl border text-left text-xs transition-all ${
                engine === 'local_cv'
                  ? 'bg-purple-600/15 border-purple-500 text-white'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold mb-1">
                <Cpu className="w-4 h-4 text-purple-400" />
                Local Saliency + Sobel CV
              </div>
              <span className="text-[11px] text-slate-400">
                100% offline pixel saliency, edge energy & NMS proposals.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEngine('custom_api')}
              className={`p-3 rounded-xl border text-left text-xs transition-all ${
                engine === 'custom_api'
                  ? 'bg-blue-600/15 border-blue-500 text-white'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold mb-1">
                <Globe className="w-4 h-4 text-blue-400" />
                Custom Model Endpoint
              </div>
              <span className="text-[11px] text-slate-400">
                Connect Roboflow Inference or local Ultralytics FastAPI.
              </span>
            </button>
          </div>
        </div>

        {engine === 'custom_api' && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300 block">
              Inference Endpoint URL (POST multipart `file`)
            </label>
            <input
              type="url"
              value={endpointUrl}
              onChange={(e) => setEndpointUrl(e.target.value)}
              placeholder="http://localhost:8000/predict"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
        )}

        {/* Scope Selector */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-2">
            Target Scope
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setScope('current')}
              className={`p-3 rounded-xl border text-left text-xs transition-all ${
                scope === 'current'
                  ? 'bg-blue-600/15 border-blue-500 text-white'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <span className="font-semibold block mb-0.5">Current Image</span>
              <span className="text-[11px] text-slate-400 truncate block">
                {currentImg?.name || 'Selected'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setScope('unlabeled')}
              className={`p-3 rounded-xl border text-left text-xs transition-all ${
                scope === 'unlabeled'
                  ? 'bg-blue-600/15 border-blue-500 text-white'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <span className="font-semibold block mb-0.5">All Unlabeled</span>
              <span className="text-[11px] text-slate-400">{unlabeledCount} images pending</span>
            </button>
          </div>
        </div>

        {/* Confidence Threshold */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300 font-medium">Minimum Confidence Threshold</span>
            <span className="font-mono text-purple-400 font-bold">
              {(minConfidence * 100).toFixed(0)}%
            </span>
          </div>
          <input
            type="range"
            min="0.45"
            max="0.95"
            step="0.05"
            value={minConfidence}
            onChange={(e) => setMinConfidence(Number(e.target.value))}
            className="w-full accent-purple-500 cursor-pointer"
          />
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/50 text-xs text-red-300">
            {errorMsg}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 border-t border-zinc-800 bg-zinc-950/60 shrink-0 pb-safe">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 rounded-md text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleRun}
          disabled={isProcessing || (engine === 'custom_api' && !endpointUrl.trim())}
          autoFocus
          className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50"
        >
          <ScanSearch className="w-3.5 h-3.5" />
          {isProcessing ? 'Analyzing...' : 'Run Detection'}
        </button>
      </div>
    </ModalDialog>
  );
};
