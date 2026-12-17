import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Upload,
  CheckCircle2,
  Circle,
  Trash2,
  ChevronDown,
  ChevronUp,
  Ban,
} from 'lucide-react';
import { ImageItem } from '../types/annotation';

interface ImageGalleryProps {
  images: ImageItem[];
  currentImageId: string | null;
  onSelectImage: (id: string) => void;
  onAddImages: (files: FileList | null) => void;
  onPrevImage: () => void;
  onNextImage: () => void;
  onDeleteImage: (id: string) => void;
  filterStatus: 'all' | 'labeled' | 'unlabeled' | 'reviewed';
  onFilterStatusChange: (status: 'all' | 'labeled' | 'unlabeled' | 'reviewed') => void;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  currentImageId,
  onSelectImage,
  onAddImages,
  onPrevImage,
  onNextImage,
  onDeleteImage,
  filterStatus,
  onFilterStatusChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  const filteredImages = images.filter((img) => {
    if (filterStatus === 'labeled') return img.annotations.length > 0;
    if (filterStatus === 'unlabeled') return img.annotations.length === 0 && img.status !== 'null';
    if (filterStatus === 'reviewed') return img.status === 'reviewed';
    return true;
  });

  const currentIndex = images.findIndex((img) => img.id === currentImageId);

  return (
    <footer
      className={`bg-[#090d18] border-t border-slate-800/80 flex flex-col z-20 select-none shrink-0 transition-all ${
        collapsed ? 'h-10' : 'h-24 sm:h-28'
      }`}
    >
      {/* Top Gallery Control Bar */}
      <div className="flex items-center justify-between gap-2 px-2.5 sm:px-4 py-1 border-b border-slate-800/60 text-xs text-slate-400 shrink-0 min-h-9">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="flex items-center gap-1 text-slate-200 hover:text-white font-semibold shrink-0"
            title={collapsed ? 'Expand filmstrip' : 'Collapse filmstrip'}
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <span className="hidden sm:inline">Filmstrip</span>
          </button>

          <span className="px-1.5 py-0.5 bg-slate-800 text-slate-200 rounded font-mono text-[11px] shrink-0">
            {currentIndex >= 0 ? currentIndex + 1 : 0}/{images.length}
          </span>

          <div className="hidden sm:flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
            {(['all', 'labeled', 'unlabeled', 'reviewed'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onFilterStatusChange(mode)}
                className={`px-2 py-0.5 rounded capitalize text-[11px] transition-colors ${
                  filterStatus === mode
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Navigation & Upload */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrevImage}
            title="Previous Image (A)"
            aria-label="Previous image"
            className="flex items-center gap-1 px-2 py-1 bg-slate-800/80 hover:bg-slate-700 text-slate-200 rounded-lg text-xs"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button
            type="button"
            onClick={onNextImage}
            title="Next Image (D)"
            aria-label="Next image"
            className="flex items-center gap-1 px-2 py-1 bg-slate-800/80 hover:bg-slate-700 text-slate-200 rounded-lg text-xs"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              onAddImages(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-medium shadow-sm"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Thumbnails Strip */}
      {!collapsed && (
        <div className="flex-1 flex items-center gap-2 px-2.5 sm:px-4 overflow-x-auto py-1.5">
          {filteredImages.map((img) => {
            const isSelected = img.id === currentImageId;
            const hasAnnotations = img.annotations.length > 0;

            return (
              <div
                key={img.id}
                onClick={() => onSelectImage(img.id)}
                className={`relative group shrink-0 w-20 h-13 sm:w-24 sm:h-15 rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
                  isSelected
                    ? 'border-blue-500 ring-2 ring-blue-500/30'
                    : 'border-slate-800 hover:border-slate-600 opacity-80 hover:opacity-100'
                }`}
              >
                <img
                  src={img.src}
                  alt={img.name}
                  className="w-full h-full object-cover bg-slate-900"
                />

                <div className="absolute top-1 left-1 bg-slate-900/85 backdrop-blur-sm px-1 rounded text-[10px] flex items-center gap-0.5">
                  {img.status === 'null' ? (
                    <Ban className="w-2.5 h-2.5 text-amber-400" />
                  ) : img.status === 'reviewed' ? (
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                  ) : hasAnnotations ? (
                    <CheckCircle2 className="w-2.5 h-2.5 text-blue-400" />
                  ) : (
                    <Circle className="w-2.5 h-2.5 text-slate-500" />
                  )}
                  <span className="font-mono text-slate-200">{img.annotations.length}</span>
                </div>

                {img.split && (
                  <div className="absolute bottom-0.5 right-0.5 uppercase text-[9px] font-mono px-1 rounded bg-black/70 text-slate-300">
                    {img.split}
                  </div>
                )}

                {images.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteImage(img.id);
                    }}
                    aria-label={`Remove ${img.name}`}
                    className={`absolute top-1 right-1 p-1 bg-red-600/90 text-white rounded transition-opacity hover:bg-red-500 ${
                      isSelected ? 'opacity-90' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </footer>
  );
};
