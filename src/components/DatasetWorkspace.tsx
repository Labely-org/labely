import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Upload,
  Sparkles,
  Download,
  CheckCircle2,
  Circle,
  Ban,
  Shuffle,
  CheckSquare,
  Square,
  Layers,
  Tag,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { Category, DatasetSplit, ImageItem, ImageStatus } from '../types/annotation';

interface DatasetWorkspaceProps {
  images: ImageItem[];
  categories: Category[];
  onOpenImageInStudio: (id: string) => void;
  onAddImages: (files: FileList | null) => void;
  onBatchDelete: (ids: string[]) => void;
  onBatchAssignSplit: (ids: string[], split: DatasetSplit) => void;
  onBatchChangeStatus: (ids: string[], status: ImageStatus) => void;
  onAutoSplitDataset: () => void;
  onOpenAutoAnnotate: () => void;
  onOpenExport: () => void;
  onResetSamples: () => void;
}

export const DatasetWorkspace: React.FC<DatasetWorkspaceProps> = ({
  images,
  categories,
  onOpenImageInStudio,
  onAddImages,
  onBatchDelete,
  onBatchAssignSplit,
  onBatchChangeStatus,
  onAutoSplitDataset,
  onOpenAutoAnnotate,
  onOpenExport,
  onResetSamples,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlabeled' | 'labeled' | 'reviewed' | 'null'>('all');
  const [splitFilter, setSplitFilter] = useState<'all' | DatasetSplit>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const labeled = images.filter((i) => i.annotations.length > 0).length;
    const reviewed = images.filter((i) => i.status === 'reviewed').length;
    const nullCount = images.filter((i) => i.status === 'null').length;
    const unlabeled = images.filter((i) => i.annotations.length === 0 && i.status !== 'null').length;
    const totalBoxes = images.reduce((acc, i) => acc + i.annotations.length, 0);
    const train = images.filter((i) => (i.split || 'train') === 'train').length;
    const val = images.filter((i) => i.split === 'val').length;
    const test = images.filter((i) => i.split === 'test').length;
    return { labeled, reviewed, nullCount, unlabeled, totalBoxes, train, val, test };
  }, [images]);

  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      if (statusFilter === 'unlabeled' && (img.annotations.length > 0 || img.status === 'null')) return false;
      if (statusFilter === 'labeled' && img.annotations.length === 0) return false;
      if (statusFilter === 'reviewed' && img.status !== 'reviewed') return false;
      if (statusFilter === 'null' && img.status !== 'null') return false;
      if (splitFilter !== 'all' && (img.split || 'train') !== splitFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const inName = img.name.toLowerCase().includes(q);
        const inTags = (img.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!inName && !inTags) return false;
      }
      return true;
    });
  }, [images, statusFilter, splitFilter, search]);

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredImages.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredImages.map((i) => i.id)));
    }
  };

  const selectedArray = Array.from(selectedIds);

  return (
    <div
      className="flex-1 overflow-y-auto bg-[#070a13] text-slate-100 p-3 sm:p-6 pb-safe"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        onAddImages(e.dataTransfer.files);
      }}
    >
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Project Banner + Action Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0d121f] border border-slate-800/80 rounded-2xl p-4 sm:p-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px] font-mono">
                LOCAL PROJECT WORKSPACE
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {categories.length} classes
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Dataset Hub & Triage
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Organize train/val/test splits, run batch CV detection, review annotations, or tap any image to label.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/20"
            >
              <Upload className="w-4 h-4" />
              Add Images
            </button>
            <button
              type="button"
              onClick={onAutoSplitDataset}
              title="Randomly partition dataset 70% Train / 20% Val / 10% Test"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700"
            >
              <Shuffle className="w-3.5 h-3.5 text-emerald-400" />
              Auto-Split 70/20/10
            </button>
            <button
              type="button"
              onClick={onOpenAutoAnnotate}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 text-purple-200 text-xs font-medium border border-purple-500/40"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              Batch AI
            </button>
            <button
              type="button"
              onClick={onOpenExport}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              Export
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          <div className="p-3.5 rounded-xl bg-[#0d121f] border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Total Images</span>
            <span className="text-xl font-bold font-mono text-white">{images.length}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0d121f] border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Total Labels</span>
            <span className="text-xl font-bold font-mono text-blue-400">{stats.totalBoxes}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0d121f] border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Annotated</span>
            <span className="text-xl font-bold font-mono text-emerald-400">{stats.labeled}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0d121f] border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Reviewed</span>
            <span className="text-xl font-bold font-mono text-cyan-400">{stats.reviewed}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0d121f] border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Unlabeled</span>
            <span className="text-xl font-bold font-mono text-amber-400">{stats.unlabeled}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0d121f] border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Splits (T/V/T)</span>
            <span className="text-sm font-bold font-mono text-slate-200 mt-1 block">
              {stats.train} / {stats.val} / {stats.test}
            </span>
          </div>
        </div>

        {/* Filter & Batch Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#0d121f] border border-slate-800 rounded-2xl p-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search filename or #tag..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 overflow-x-auto">
              {(['all', 'unlabeled', 'labeled', 'reviewed', 'null'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-xs capitalize transition-colors ${
                    statusFilter === st
                      ? 'bg-blue-600 text-white font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <select
              value={splitFilter}
              onChange={(e) => setSplitFilter(e.target.value as 'all' | DatasetSplit)}
              aria-label="Filter by dataset split"
              className="bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="all">All Splits</option>
              <option value="train">Train</option>
              <option value="val">Val</option>
              <option value="test">Test</option>
            </select>
          </div>

          {/* Selection Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-200"
            >
              {selectedIds.size === filteredImages.length && filteredImages.length > 0 ? (
                <CheckSquare className="w-3.5 h-3.5 text-blue-400" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400" />
              )}
              {selectedIds.size > 0 ? `${selectedIds.size} Selected` : 'Select All'}
            </button>

            {selectedArray.length > 0 && (
              <>
                {(['train', 'val', 'test'] as DatasetSplit[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      onBatchAssignSplit(selectedArray, sp);
                      setSelectedIds(new Set());
                    }}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] uppercase font-mono text-slate-200"
                  >
                    → {sp}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    onBatchChangeStatus(selectedArray, 'reviewed');
                    setSelectedIds(new Set());
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-xs border border-emerald-500/30"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onBatchDelete(selectedArray);
                    setSelectedIds(new Set());
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-red-300 text-xs border border-red-500/30"
                >
                  Delete
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onResetSamples}
              title="Restore built-in sample dataset"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-400 hover:text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Samples</span>
            </button>
          </div>
        </div>

        {/* Drag & Drop Hint */}
        {isDragOver && (
          <div className="p-8 rounded-2xl border-2 border-dashed border-blue-500 bg-blue-600/10 text-center text-sm font-semibold text-blue-300">
            Drop images here to add to dataset
          </div>
        )}

        {/* Responsive Image Card Grid */}
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {filteredImages.map((img) => {
            const isChecked = selectedIds.has(img.id);
            const hasAnns = img.annotations.length > 0;
            return (
              <div
                key={img.id}
                onClick={() => onOpenImageInStudio(img.id)}
                className={`group rounded-2xl bg-[#0d121f] border overflow-hidden cursor-pointer transition-all hover:border-blue-500/60 hover:-translate-y-0.5 ${
                  isChecked ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-slate-800'
                }`}
              >
                <div className="relative aspect-[16/10] bg-slate-950 overflow-hidden">
                  <img
                    src={img.src}
                    alt={img.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />

                  {/* Selection Checkbox */}
                  <button
                    type="button"
                    onClick={(e) => toggleSelect(img.id, e)}
                    aria-label={`Select ${img.name}`}
                    className={`absolute top-2 left-2 p-1.5 rounded-lg backdrop-blur-md border transition-colors ${
                      isChecked
                        ? 'bg-blue-600 border-blue-400 text-white'
                        : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isChecked ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                  </button>

                  {/* Status Pill */}
                  <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900/85 backdrop-blur-md border border-slate-700/70 text-[10px] font-mono">
                    {img.status === 'null' ? (
                      <Ban className="w-3 h-3 text-amber-400" />
                    ) : img.status === 'reviewed' ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    ) : hasAnns ? (
                      <Layers className="w-3 h-3 text-blue-400" />
                    ) : (
                      <Circle className="w-3 h-3 text-slate-500" />
                    )}
                    <span className="text-slate-100">{img.annotations.length}</span>
                  </div>

                  {/* Split Badge */}
                  <span className="absolute bottom-2 right-2 uppercase text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/75 text-slate-200 border border-white/10">
                    {img.split || 'train'}
                  </span>
                </div>

                <div className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">{img.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 shrink-0" />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>
                      {img.width}×{img.height}
                    </span>
                    <span className="capitalize text-slate-300">{img.status}</span>
                  </div>
                  {img.tags && img.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {img.tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800/80 text-[10px] text-slate-300"
                        >
                          <Tag className="w-2.5 h-2.5 text-slate-400" />
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredImages.length === 0 && (
          <div className="py-16 text-center bg-[#0d121f] rounded-2xl border border-slate-800 text-slate-400 text-sm">
            No images match the current filter. Try clearing your search or uploading images.
          </div>
        )}
      </div>
    </div>
  );
};
