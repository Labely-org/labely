import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Lock,
  Unlock,
  Tag,
  Square,
  Pentagon,
  RotateCcw,
  Dot,
  GitCommit,
  Layers,
  Sparkles,
  Pencil,
  Check,
  X,
  Eye,
  EyeOff,
  Copy,
  CopyPlus,
  Search,
  CheckCircle2,
  Ban,
  Info,
} from 'lucide-react';
import { Annotation, Category, DatasetSplit, ImageItem, ImageStatus } from '../types/annotation';
import { getAnnotationMetrics } from '../utils/geometry';

interface SidebarRightProps {
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  onAddCategory: (name: string, color: string) => void;
  onUpdateCategory: (id: string, name: string, color: string) => void;
  onDeleteCategory: (id: string) => void;
  currentImage: ImageItem | null;
  selectedAnnotationId: string | null;
  onSelectAnnotation: (id: string | null) => void;
  onUpdateAnnotation: (ann: Annotation) => void;
  onDeleteAnnotation: (id: string) => void;
  onDuplicateAnnotation: (ann: Annotation) => void;
  onReassignAnnotationCategory: (annId: string, newClassId: string) => void;
  onAddImageTag: (tag: string) => void;
  onRemoveImageTag: (tag: string) => void;
  onChangeSplit: (split: DatasetSplit) => void;
  onChangeStatus: (status: ImageStatus) => void;
  onAutoDetectCurrent: () => void;
  onRepeatPrevious: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const SidebarRight: React.FC<SidebarRightProps> = (props) => {
  const drawerRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const { onCloseMobile, isMobileOpen } = props;
  const hasEnteredRef = useRef(false);

  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;

    let cancelled = false;
    async function syncDrawer() {
      if (!drawer || !scroller) return;
      if (isMobileOpen && !drawer.open) {
        hasEnteredRef.current = false;
        drawer.showModal();
        if (!CSS.supports('scroll-initial-target', 'nearest')) {
          scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' as ScrollBehavior });
          await new Promise<void>((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r()))
          );
        }
        if (!cancelled) {
          scroller.scrollTo({ left: 0, behavior: 'auto' });
        }
      } else if (!isMobileOpen && drawer.open) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
      }
    }
    syncDrawer();
    return () => {
      cancelled = true;
    };
  }, [isMobileOpen]);

  // IntersectionObserver to detect swipe-out or programmatic close of drawer
  useEffect(() => {
    const drawer = drawerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !sheet) return;

    const visibleThreshold = 1 / Math.max(320, window.innerWidth);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio >= 0.95) {
          hasEnteredRef.current = true;
        }
        if (hasEnteredRef.current && entry.intersectionRatio < visibleThreshold && drawer.open) {
          hasEnteredRef.current = false;
          drawer.close();
          onCloseMobile();
        }
      },
      { root: drawer, threshold: [visibleThreshold, 0.95, 1] }
    );
    observer.observe(sheet);

    let onScroll: (() => void) | null = null;
    if (!CSS.supports('animation-timeline: scroll()') && scrollerRef.current) {
      const scrollerEl = scrollerRef.current;
      onScroll = () => {
        const w = Math.max(1, sheet.offsetWidth);
        const ratio = Math.max(0, Math.min(1, 1 - scrollerEl.scrollLeft / w));
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      };
      scrollerEl.addEventListener('scroll', onScroll, { passive: true });
    }

    const scrollerForCleanup = scrollerRef.current;
    return () => {
      observer.disconnect();
      if (onScroll && scrollerForCleanup) {
        scrollerForCleanup.removeEventListener('scroll', onScroll);
      }
    };
  }, [onCloseMobile]);

  const requestCloseDrawer = () => {
    const scroller = scrollerRef.current;
    if (scroller) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
    } else {
      drawerRef.current?.close();
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Desktop Docked Inspector */}
      <aside className="hidden lg:flex w-80 flex-col bg-[#0b101d] border-l border-slate-800/80 z-20 select-none overflow-hidden h-full shrink-0">
        <InspectorContent {...props} />
      </aside>

      {/* Mobile / Tablet Slide-Over Native <dialog> Drawer with Swipe-to-Dismiss */}
      <dialog
        ref={drawerRef}
        aria-label="Classes and annotations inspector"
        className="LabelyDrawer lg:hidden"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            requestCloseDrawer();
          }
        }}
        onCancel={(e) => {
          if (e.cancelable) {
            e.preventDefault();
            requestCloseDrawer();
          }
        }}
      >
        <div ref={scrollerRef} className="LabelyDrawer-scroller">
          <div
            ref={sheetRef}
            className="LabelyDrawer-sheet bg-[#0b101d] border-r border-slate-800 text-slate-100"
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-800 bg-slate-900/60">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Studio Inspector
              </span>
              <button
                type="button"
                onClick={requestCloseDrawer}
                aria-label="Close inspector"
                autoFocus
                className="touch-target flex items-center justify-center p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden flex flex-col">
              <InspectorContent {...props} />
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
};

const InspectorContent: React.FC<SidebarRightProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  currentImage,
  selectedAnnotationId,
  onSelectAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onDuplicateAnnotation,
  onReassignAnnotationCategory,
  onAddImageTag,
  onRemoveImageTag,
  onChangeSplit,
  onChangeStatus,
  onAutoDetectCurrent,
  onRepeatPrevious,
}) => {
  const [activeTab, setActiveTab] = useState<'classes' | 'layers' | 'info'>('classes');
  const [classSearch, setClassSearch] = useState('');
  const [layerSearch, setLayerSearch] = useState('');

  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#3b82f6');
  const [showAddCat, setShowAddCat] = useState(false);

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState('#3b82f6');
  const [newTagInput, setNewTagInput] = useState('');

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(classSearch.toLowerCase())
  );

  const filteredAnnotations = (currentImage?.annotations || []).filter((ann) => {
    const cat = categories.find((c) => c.id === ann.classId);
    const label = (ann.label || cat?.name || '').toLowerCase();
    return label.includes(layerSearch.toLowerCase()) || ann.type.includes(layerSearch.toLowerCase());
  });

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory(newCatName.trim(), newCatColor);
    setNewCatName('');
    setShowAddCat(false);
  };

  const handleSaveEditCat = (catId: string, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editCatName.trim()) return;
    onUpdateCategory(catId, editCatName.trim(), editCatColor);
    setEditingCatId(null);
  };

  const handleCategoryClick = (catId: string) => {
    onSelectCategory(catId);
    if (selectedAnnotationId) {
      onReassignAnnotationCategory(selectedAnnotationId, catId);
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim()) return;
    onAddImageTag(newTagInput.trim().toLowerCase());
    setNewTagInput('');
  };

  const getShapeIcon = (type: string) => {
    switch (type) {
      case 'rect':
        return <Square className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
      case 'polygon':
        return <Pentagon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      case 'obb':
        return <RotateCcw className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
      case 'point':
        return <Dot className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'polyline':
        return <GitCommit className="w-3.5 h-3.5 text-orange-400 shrink-0" />;
      default:
        return <Square className="w-3.5 h-3.5 shrink-0" />;
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top 3-Tab Bar */}
      <div className="grid grid-cols-3 gap-1 p-2 border-b border-slate-800/80 bg-slate-900/40 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('classes')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            activeTab === 'classes'
              ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          Classes ({categories.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('layers')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            activeTab === 'layers'
              ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Layers ({currentImage?.annotations.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('info')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            activeTab === 'info'
              ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
          Meta
        </button>
      </div>

      {/* TAB 1: CLASSES */}
      {activeTab === 'classes' && (
        <div className="flex-1 flex flex-col p-3 overflow-hidden">
          <div className="flex items-center gap-1.5 mb-2.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={classSearch}
                onChange={(e) => setClassSearch(e.target.value)}
                placeholder="Filter classes..."
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAddCat((v) => !v);
                setEditingCatId(null);
              }}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
          </div>

          {selectedAnnotationId && (
            <div className="mb-2.5 px-2.5 py-1.5 bg-blue-950/60 border border-blue-500/40 rounded-lg text-[11px] text-blue-300 flex items-center justify-between">
              <span className="font-medium">Shape selected</span>
              <span className="text-[10px] text-blue-400 font-mono">Tap class or [1-9]</span>
            </div>
          )}

          {showAddCat && (
            <form
              onSubmit={handleCreateCategory}
              className="mb-3 p-2.5 bg-slate-900/90 rounded-xl border border-slate-700 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Class name..."
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="flex-1 text-xs bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-blue-500"
                  autoFocus
                />
                <input
                  type="color"
                  value={newCatColor}
                  onChange={(e) => setNewCatColor(e.target.value)}
                  className="w-8 h-8 rounded border-none cursor-pointer bg-transparent"
                  aria-label="Class color"
                />
              </div>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAddCat(false)}
                  className="text-xs px-2.5 py-1 text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium"
                >
                  Add Class
                </button>
              </div>
            </form>
          )}

          <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
            {filteredCategories.map((c, idx) => {
              const isSelected = c.id === selectedCategoryId;
              const countInImage =
                currentImage?.annotations.filter((a) => a.classId === c.id).length || 0;

              if (editingCatId === c.id) {
                return (
                  <form
                    key={c.id}
                    onSubmit={(e) => handleSaveEditCat(c.id, e)}
                    className="flex items-center gap-1.5 p-2 bg-slate-900 border border-blue-500/80 rounded-xl"
                  >
                    <input
                      type="color"
                      value={editCatColor}
                      onChange={(e) => setEditCatColor(e.target.value)}
                      className="w-6 h-6 rounded cursor-pointer border-none bg-transparent shrink-0"
                    />
                    <input
                      type="text"
                      value={editCatName}
                      onChange={(e) => setEditCatName(e.target.value)}
                      className="flex-1 min-w-0 text-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white focus:outline-none"
                      autoFocus
                    />
                    <button type="submit" aria-label="Save class" className="p-1 text-emerald-400">
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCatId(null)}
                      aria-label="Cancel edit"
                      className="p-1 text-slate-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </form>
                );
              }

              return (
                <div
                  key={c.id}
                  onClick={() => handleCategoryClick(c.id)}
                  className={`group flex items-center justify-between px-2.5 py-2 rounded-xl cursor-pointer transition-all text-xs ${
                    isSelected
                      ? 'bg-blue-600/20 text-white border border-blue-500/50'
                      : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="font-medium truncate">{c.name}</span>
                    {idx < 9 && (
                      <span className="text-[10px] text-slate-500 font-mono">[{idx + 1}]</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] text-slate-400 font-mono bg-slate-800/80 px-1.5 py-0.5 rounded">
                      {countInImage}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCatId(c.id);
                        setEditCatName(c.name);
                        setEditCatColor(c.color);
                      }}
                      aria-label={`Edit ${c.name}`}
                      className="p-1 text-slate-400 hover:text-blue-400"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    {categories.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCategory(c.id);
                        }}
                        aria-label={`Delete ${c.name}`}
                        className="p-1 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: LAYERS & GEOMETRY INSPECTOR */}
      {activeTab === 'layers' && (
        <div className="flex-1 flex flex-col p-3 overflow-hidden">
          <div className="flex items-center gap-1.5 mb-2.5">
            <button
              type="button"
              onClick={onAutoDetectCurrent}
              className="flex-1 flex items-center justify-center gap-1 text-xs py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-lg font-medium"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Detect
            </button>
            <button
              type="button"
              onClick={onRepeatPrevious}
              title="Copy annotations from previous image"
              className="flex items-center justify-center gap-1 text-xs px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700"
            >
              <CopyPlus className="w-3.5 h-3.5 text-emerald-400" />
              Prev
            </button>
          </div>

          <div className="relative mb-2.5">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={layerSearch}
              onChange={(e) => setLayerSearch(e.target.value)}
              placeholder="Search annotations..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
            {filteredAnnotations.length === 0 && (
              <div className="flex flex-col items-center justify-center h-36 text-slate-500 text-xs text-center px-4">
                <Layers className="w-8 h-8 stroke-1 mb-1.5 text-slate-600" />
                <span>No annotations match. Use Box (B), Polygon (P), or Smart Wand (W).</span>
              </div>
            )}

            {filteredAnnotations.map((ann) => {
              const cat = categories.find((c) => c.id === ann.classId) || categories[0];
              const isSelected = ann.id === selectedAnnotationId;
              const metrics = currentImage
                ? getAnnotationMetrics(ann, currentImage.width, currentImage.height)
                : null;

              return (
                <div
                  key={ann.id}
                  onClick={() => onSelectAnnotation(ann.id)}
                  className={`flex flex-col p-2.5 rounded-xl cursor-pointer text-xs border transition-all ${
                    isSelected
                      ? 'bg-blue-600/15 border-blue-500 text-white shadow'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-2 min-w-0">
                      {getShapeIcon(ann.type)}
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat?.color || '#3b82f6' }}
                      />
                      <span className={`truncate font-medium ${ann.hidden ? 'opacity-40 line-through' : ''}`}>
                        {ann.label || cat?.name || 'Object'}
                      </span>
                      {ann.confidence && (
                        <span className="text-[10px] text-emerald-400 font-mono">
                          {(ann.confidence * 100).toFixed(0)}%
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateAnnotation({ ...ann, hidden: !ann.hidden });
                        }}
                        aria-label={ann.hidden ? 'Show annotation' : 'Hide annotation'}
                        className="p-1 text-slate-500 hover:text-slate-200"
                      >
                        {ann.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateAnnotation(ann);
                        }}
                        aria-label="Duplicate annotation"
                        className="p-1 text-slate-500 hover:text-blue-400"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateAnnotation({ ...ann, locked: !ann.locked });
                        }}
                        aria-label={ann.locked ? 'Unlock' : 'Lock'}
                        className="p-1 text-slate-500 hover:text-slate-200"
                      >
                        {ann.locked ? (
                          <Lock className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteAnnotation(ann.id);
                        }}
                        aria-label="Delete annotation"
                        className="p-1 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Geometry & Attribute Inspector */}
                  {isSelected && (
                    <div
                      className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {metrics && (
                        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono bg-slate-950/80 p-1.5 rounded-lg border border-slate-800/80 text-slate-300">
                          <div>
                            <span className="text-slate-500 block">POS</span>
                            {Math.round(metrics.x)},{Math.round(metrics.y)}
                          </div>
                          <div>
                            <span className="text-slate-500 block">SIZE</span>
                            {Math.round(metrics.width)}×{Math.round(metrics.height)}
                          </div>
                          <div>
                            <span className="text-slate-500 block">AREA</span>
                            {metrics.areaPct.toFixed(1)}%
                          </div>
                        </div>
                      )}

                      {ann.type === 'obb' && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-slate-400 w-12">Angle:</span>
                          <input
                            type="range"
                            min={0}
                            max={359}
                            value={Math.round(ann.angle)}
                            onChange={(e) =>
                              onUpdateAnnotation({ ...ann, angle: Number(e.target.value) })
                            }
                            className="flex-1 accent-purple-500"
                          />
                          <span className="font-mono text-[11px] text-purple-300 w-8 text-right">
                            {Math.round(ann.angle)}°
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 w-11 shrink-0">Class:</span>
                        <select
                          value={ann.classId}
                          onChange={(e) => onReassignAnnotationCategory(ann.id, e.target.value)}
                          className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-blue-500"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-400 w-11 shrink-0">Label:</span>
                        <input
                          type="text"
                          value={ann.label || ''}
                          placeholder={cat?.name || 'Custom label'}
                          onChange={(e) => onUpdateAnnotation({ ...ann, label: e.target.value })}
                          className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateAnnotation({ ...ann, occluded: !ann.occluded })}
                          className={`flex-1 py-1 rounded-md text-[10px] font-medium border ${
                            ann.occluded
                              ? 'bg-amber-600/20 border-amber-500/40 text-amber-300'
                              : 'bg-slate-800/80 border-slate-700 text-slate-400'
                          }`}
                        >
                          Occluded
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateAnnotation({ ...ann, truncated: !ann.truncated })}
                          className={`flex-1 py-1 rounded-md text-[10px] font-medium border ${
                            ann.truncated
                              ? 'bg-amber-600/20 border-amber-500/40 text-amber-300'
                              : 'bg-slate-800/80 border-slate-700 text-slate-400'
                          }`}
                        >
                          Truncated
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: IMAGE META, STATUS, SPLIT & TAGS */}
      {activeTab === 'info' && currentImage && (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
            <div className="text-slate-400 text-[11px]">File Name</div>
            <div className="font-mono text-white break-all">{currentImage.name}</div>
            <div className="flex justify-between pt-1 text-[11px] font-mono text-slate-400">
              <span>
                {currentImage.width} × {currentImage.height} px
              </span>
              <span>{currentImage.annotations.length} shapes</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] block">
              Review Workflow Status
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'unlabeled', label: 'Unlabeled' },
                  { id: 'labeled', label: 'Annotated' },
                  { id: 'reviewed', label: 'Reviewed ✓', icon: CheckCircle2 },
                  { id: 'null', label: 'Null (Empty)', icon: Ban },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChangeStatus(st.id)}
                  className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl border font-medium transition-colors ${
                    currentImage.status === st.id
                      ? 'bg-blue-600/20 border-blue-500 text-white'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] block">
              Dataset Split
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['train', 'val', 'test'] as DatasetSplit[]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onChangeSplit(sp)}
                  className={`py-2 rounded-xl uppercase font-mono font-semibold border transition-colors ${
                    (currentImage.split || 'train') === sp
                      ? 'bg-blue-600 text-white border-blue-500'
                      : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] block">
              Image Tags
            </span>
            <div className="flex flex-wrap gap-1.5">
              {currentImage.tags?.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 text-slate-200 text-[11px] border border-slate-700"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => onRemoveImageTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="hover:text-red-400 text-slate-400"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <form onSubmit={handleAddTag} className="flex gap-1.5">
              <input
                type="text"
                placeholder="Add tag (e.g. night, rain)..."
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium"
              >
                Add
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
