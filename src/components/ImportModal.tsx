import React, { useState, useRef } from 'react';
import { X, Upload, FolderOpen, Sparkles } from 'lucide-react';
import { Annotation, Category, ImageItem } from '../types/annotation';
import {
  parseYoloTxt,
  parseCocoJson,
  parseLabelmeJson,
  uid,
} from '../utils/importFormats';
import { SAMPLE_IMAGES, DEFAULT_CATEGORIES } from '../assets/sampleImages';
import { ModalDialog } from './ModalDialog';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (images: ImageItem[], categories: Category[], mode: 'replace' | 'merge') => void;
  categories: Category[];
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
  categories,
}) => {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessing(true);
    setStatusMessage('Reading and parsing files...');

    try {
      const imageFiles: File[] = [];
      const txtFiles = new Map<string, string>();
      let cocoData: any = null;
      let labelyBackup: any = null;
      const labelmeDataList: { baseName: string; json: any }[] = [];
      let currentCategories: Category[] = [...categories];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split('.').pop()?.toLowerCase();
        const base = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;

        if (['jpg', 'jpeg', 'png', 'webp', 'bmp', 'svg'].includes(ext || '')) {
          imageFiles.push(file);
        } else if (ext === 'txt') {
          const text = await file.text();
          txtFiles.set(base, text);
        } else if (ext === 'json') {
          try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (parsed.generator?.includes('Labely')) {
              labelyBackup = parsed;
            } else if (parsed.images && parsed.annotations) {
              cocoData = parsed;
            } else if (parsed.shapes) {
              labelmeDataList.push({ baseName: base, json: parsed });
            }
          } catch (e) {
            console.error('Error parsing JSON:', file.name, e);
          }
        }
      }

      if (labelyBackup && Array.isArray(labelyBackup.images)) {
        const imgFileByName = new Map(imageFiles.map((f) => [f.name, f]));
        const restoredCats: Category[] = labelyBackup.categories || currentCategories;
        const restoredImages: ImageItem[] = [];

        for (const item of labelyBackup.images) {
          const matchedFile = imgFileByName.get(item.name);
          if (!matchedFile && !item.src) continue;
          const src = matchedFile ? URL.createObjectURL(matchedFile) : item.src;
          restoredImages.push({
            ...item,
            src,
            file: matchedFile,
          });
        }

        if (restoredImages.length > 0) {
          onImportComplete(restoredImages, restoredCats, importMode);
          onClose();
          return;
        }
        setStatusMessage(
          'Labely project JSON found — please select the matching image files together with labely_project.json.'
        );
        setIsProcessing(false);
        return;
      }

      let cocoMap = new Map<string, Annotation[]>();
      if (cocoData) {
        const { categories: updatedCats, annotationsByImage } = parseCocoJson(
          cocoData,
          currentCategories
        );
        currentCategories = updatedCats;
        cocoMap = annotationsByImage;
      }

      const newImages: ImageItem[] = [];

      for (const imgFile of imageFiles) {
        const base = imgFile.name.substring(0, imgFile.name.lastIndexOf('.')) || imgFile.name;
        const objectUrl = URL.createObjectURL(imgFile);

        const dims = await new Promise<{ w: number; h: number }>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ w: img.naturalWidth || 800, h: img.naturalHeight || 600 });
          img.onerror = () => resolve({ w: 800, h: 600 });
          img.src = objectUrl;
        });

        let anns: Annotation[] = [];

        if (txtFiles.has(base)) {
          anns = parseYoloTxt(txtFiles.get(base)!, dims.w, dims.h, currentCategories);
        }
        if (cocoMap.has(imgFile.name)) {
          anns = cocoMap.get(imgFile.name)!;
        }
        const matchLabelme = labelmeDataList.find((l) => l.baseName === base);
        if (matchLabelme) {
          const { categories: updatedCats, annotations } = parseLabelmeJson(
            matchLabelme.json,
            currentCategories
          );
          currentCategories = updatedCats;
          anns = annotations;
        }

        newImages.push({
          id: uid(),
          name: imgFile.name,
          src: objectUrl,
          width: dims.w,
          height: dims.h,
          annotations: anns,
          status: anns.length > 0 ? 'labeled' : 'unlabeled',
          split: 'train',
          file: imgFile,
        });
      }

      if (newImages.length > 0) {
        onImportComplete(newImages, currentCategories, importMode);
        setStatusMessage(null);
        onClose();
      } else {
        setStatusMessage('No valid image files were found in the selection.');
      }
    } catch (err) {
      console.error('Import error:', err);
      setStatusMessage('Error importing files. Please check the file format.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy="import-dialog-title">
      <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-600/20 text-emerald-400">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h1 id="import-dialog-title" className="text-base font-bold text-white">
              Import Dataset
            </h1>
            <p className="text-xs text-slate-400">
              Pair images with YOLO .txt, COCO .json, or Labelme .json
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close import modal"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 pb-safe">
        <div
          onClick={() => !isProcessing && fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFiles(e.dataTransfer.files);
          }}
          className="border-2 border-dashed border-slate-700 hover:border-blue-500 hover:bg-blue-950/10 rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all group"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.txt,.json"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="w-12 h-12 rounded-2xl bg-slate-800 group-hover:bg-blue-600/20 text-slate-400 group-hover:text-blue-400 flex items-center justify-center mb-3 transition-colors">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-semibold text-white mb-1">
            {isProcessing ? 'Importing...' : 'Tap or drag images & label files'}
          </h2>
          <p className="text-xs text-slate-400 max-w-sm mb-3">
            Select images (.png, .jpg) along with matching .txt or .json annotation files.
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {['YOLO TXT', 'COCO JSON', 'Labelme JSON', 'Labely Backup'].map((tag) => (
              <span
                key={tag}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {statusMessage && (
          <div className="p-3 bg-blue-950/40 border border-blue-900/50 rounded-xl text-xs text-blue-200 text-center">
            {statusMessage}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-xs">
          <span className="text-slate-300 font-medium">Import Behavior:</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setImportMode('merge')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-colors ${
                importMode === 'merge'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              Merge
            </button>
            <button
              type="button"
              onClick={() => setImportMode('replace')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg transition-colors ${
                importMode === 'replace'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              Replace All
            </button>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-white block">
              Load Built-in Demo Dataset
            </span>
            <span className="text-[11px] text-slate-400">
              Autonomous driving, aerial OBB, and retail shelf sample scenes.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onImportComplete(SAMPLE_IMAGES, DEFAULT_CATEGORIES, 'replace');
              onClose();
            }}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg text-xs font-medium shadow shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Load Samples
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
