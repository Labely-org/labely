import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Annotation,
  CanvasDisplaySettings,
  Category,
  DatasetSplit,
  ImageItem,
  ImageStatus,
  ToolMode,
  ViewTransform,
  WorkspaceView,
} from './types/annotation';
import { SAMPLE_IMAGES, DEFAULT_CATEGORIES } from './assets/sampleImages';
import { Header } from './components/Header';
import { SidebarLeft } from './components/SidebarLeft';
import { SidebarRight } from './components/SidebarRight';
import { ImageGallery } from './components/ImageGallery';
import { AnnotationCanvas } from './components/AnnotationCanvas';
import { DatasetWorkspace } from './components/DatasetWorkspace';
import { ExportModal } from './components/ExportModal';
import { ImportModal } from './components/ImportModal';
import { DatasetStatsModal } from './components/DatasetStatsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { AutoAnnotateModal } from './components/AutoAnnotateModal';
import { LandingPage } from './components/LandingPage';
import { ToastContainer, ToastMessage } from './components/Toast';
import { uid } from './utils/importFormats';
import { offsetAnnotation } from './utils/geometry';
import { loadDatasetFromDB, saveDatasetToDB } from './utils/db';

const DEFAULT_DISPLAY_SETTINGS: CanvasDisplaySettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  opacity: 0.25,
  showLabels: true,
  showAnnotations: true,
  focusSelected: false,
  showCrosshair: true,
  snapToEdges: false,
  twoClickBox: false,
};

function viewFromHash(): WorkspaceView {
  if (window.location.hash === '#studio') return 'studio';
  if (window.location.hash === '#dataset') return 'dataset';
  return 'landing';
}

export function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>(viewFromHash);

  const [images, setImages] = useState<ImageItem[]>(SAMPLE_IMAGES);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [currentImageId, setCurrentImageId] = useState<string | null>(SAMPLE_IMAGES[0]?.id || null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    DEFAULT_CATEGORIES[0]?.id || 'cat_car'
  );

  const [toolMode, setToolMode] = useState<ToolMode>('rect');
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [displaySettings, setDisplaySettings] = useState<CanvasDisplaySettings>(
    DEFAULT_DISPLAY_SETTINGS
  );
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'labeled' | 'unlabeled' | 'reviewed'>('all');
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState(false);

  const canvasSizeRef = useRef<{ width: number; height: number }>({ width: 800, height: 600 });

  const [transform, setTransform] = useState<ViewTransform>({
    scale: 1,
    offsetX: 40,
    offsetY: 30,
  });

  const [history, setHistory] = useState<ImageItem[][]>([]);
  const [future, setFuture] = useState<ImageItem[][]>([]);

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isAutoAnnotateOpen, setIsAutoAnnotateOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((text: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const id = uid();
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const navigateView = useCallback((view: WorkspaceView) => {
    setActiveView(view);
    window.location.hash = view === 'landing' ? '' : view;
  }, []);

  useEffect(() => {
    const handleHash = () => setActiveView(viewFromHash());
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  useEffect(() => {
    loadDatasetFromDB().then((saved) => {
      if (saved && saved.images.length > 0) {
        setImages(saved.images);
        if (saved.categories.length > 0) {
          setCategories(saved.categories);
          setSelectedCategoryId(saved.categories[0].id);
        }
        if (saved.activeImageId) setCurrentImageId(saved.activeImageId);
      }
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveDatasetToDB(images, categories, currentImageId);
    }, 500);
    return () => clearTimeout(timer);
  }, [images, categories, currentImageId]);

  const currentImage = useMemo(() => {
    return images.find((img) => img.id === currentImageId) || images[0] || null;
  }, [images, currentImageId]);

  const currentIndex = images.findIndex((img) => img.id === currentImage?.id);

  const pushHistory = useCallback(() => {
    setHistory((prev) => [...prev.slice(-25), JSON.parse(JSON.stringify(images))]);
    setFuture([]);
  }, [images]);

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setFuture((f) => [JSON.parse(JSON.stringify(images)), ...f]);
    setHistory((h) => h.slice(0, -1));
    setImages(prev);
    addToast('Undo', 'info');
  }, [history, images, addToast]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h, JSON.parse(JSON.stringify(images))]);
    setFuture((f) => f.slice(1));
    setImages(next);
    addToast('Redo', 'info');
  }, [future, images, addToast]);

  const handleAddAnnotation = useCallback(
    (ann: Annotation) => {
      if (!currentImage) return;
      pushHistory();
      setImages((prev) =>
        prev.map((img) =>
          img.id === currentImage.id
            ? { ...img, annotations: [...img.annotations, ann], status: 'labeled' }
            : img
        )
      );
      setSelectedAnnotationId(ann.id);
    },
    [currentImage, pushHistory]
  );

  const handleUpdateAnnotation = useCallback(
    (updatedAnn: Annotation) => {
      if (!currentImage) return;
      setImages((prev) =>
        prev.map((img) =>
          img.id === currentImage.id
            ? {
                ...img,
                annotations: img.annotations.map((a) =>
                  a.id === updatedAnn.id ? updatedAnn : a
                ),
              }
            : img
        )
      );
    },
    [currentImage]
  );

  const handleDeleteAnnotation = useCallback(
    (annId: string) => {
      if (!currentImage) return;
      pushHistory();
      setImages((prev) =>
        prev.map((img) => {
          if (img.id !== currentImage.id) return img;
          const nextAnns = img.annotations.filter((a) => a.id !== annId);
          return {
            ...img,
            annotations: nextAnns,
            status: nextAnns.length > 0 ? (img.status === 'reviewed' ? 'reviewed' : 'labeled') : 'unlabeled',
          };
        })
      );
      if (selectedAnnotationId === annId) setSelectedAnnotationId(null);
    },
    [currentImage, selectedAnnotationId, pushHistory]
  );

  const handleDuplicateAnnotation = useCallback(
    (ann: Annotation) => {
      if (!currentImage) return;
      const cloned = offsetAnnotation({ ...JSON.parse(JSON.stringify(ann)), id: uid() }, 16, 16);
      handleAddAnnotation(cloned);
      addToast('Duplicated annotation', 'info');
    },
    [currentImage, handleAddAnnotation, addToast]
  );

  const handleRepeatPrevious = useCallback(() => {
    if (!currentImage || currentIndex <= 0) {
      addToast('No previous image to copy from', 'warning');
      return;
    }
    const prevImg = images[currentIndex - 1];
    if (!prevImg || prevImg.annotations.length === 0) {
      addToast('Previous image has no annotations', 'warning');
      return;
    }
    pushHistory();
    const clonedAnns = prevImg.annotations.map((a) => ({
      ...JSON.parse(JSON.stringify(a)),
      id: uid(),
    }));
    setImages((prev) =>
      prev.map((img) =>
        img.id === currentImage.id
          ? {
              ...img,
              annotations: [...img.annotations, ...clonedAnns],
              status: 'labeled',
            }
          : img
      )
    );
    addToast(`Copied ${clonedAnns.length} shapes from ${prevImg.name}`, 'success');
  }, [currentImage, currentIndex, images, pushHistory, addToast]);

  const handleAddCategory = useCallback((name: string, color: string) => {
    const newCat: Category = { id: `cat_${Date.now()}`, name, color };
    setCategories((prev) => [...prev, newCat]);
    setSelectedCategoryId(newCat.id);
  }, []);

  const handleUpdateCategory = useCallback(
    (catId: string, name: string, color: string) => {
      pushHistory();
      setCategories((prev) => prev.map((c) => (c.id === catId ? { ...c, name, color } : c)));
      setImages((prev) =>
        prev.map((img) => ({
          ...img,
          annotations: img.annotations.map((a) => (a.classId === catId ? { ...a, label: name } : a)),
        }))
      );
      addToast(`Updated class "${name}"`, 'success');
    },
    [pushHistory, addToast]
  );

  const handleReassignAnnotationCategory = useCallback(
    (annId: string, newClassId: string) => {
      if (!currentImage) return;
      const targetCat = categories.find((c) => c.id === newClassId);
      if (!targetCat) return;
      pushHistory();
      setImages((prev) =>
        prev.map((img) =>
          img.id === currentImage.id
            ? {
                ...img,
                annotations: img.annotations.map((a) =>
                  a.id === annId ? { ...a, classId: newClassId, label: targetCat.name } : a
                ),
              }
            : img
        )
      );
      setSelectedCategoryId(newClassId);
      addToast(`Assigned "${targetCat.name}"`, 'info');
    },
    [currentImage, categories, pushHistory, addToast]
  );

  const handleDeleteCategory = useCallback(
    (catId: string) => {
      setCategories((prev) => prev.filter((c) => c.id !== catId));
      if (selectedCategoryId === catId) {
        const remaining = categories.filter((c) => c.id !== catId);
        setSelectedCategoryId(remaining[0]?.id || '');
      }
    },
    [categories, selectedCategoryId]
  );

  const handleAddImageTag = useCallback(
    (tag: string) => {
      if (!currentImage) return;
      setImages((prev) =>
        prev.map((img) => {
          if (img.id !== currentImage.id) return img;
          const curTags = img.tags || [];
          return curTags.includes(tag) ? img : { ...img, tags: [...curTags, tag] };
        })
      );
    },
    [currentImage]
  );

  const handleRemoveImageTag = useCallback(
    (tag: string) => {
      if (!currentImage) return;
      setImages((prev) =>
        prev.map((img) =>
          img.id === currentImage.id
            ? { ...img, tags: (img.tags || []).filter((t) => t !== tag) }
            : img
        )
      );
    },
    [currentImage]
  );

  const handleChangeSplit = useCallback(
    (split: DatasetSplit) => {
      if (!currentImage) return;
      setImages((prev) => prev.map((img) => (img.id === currentImage.id ? { ...img, split } : img)));
    },
    [currentImage]
  );

  const handleChangeStatus = useCallback(
    (status: ImageStatus) => {
      if (!currentImage) return;
      pushHistory();
      setImages((prev) => prev.map((img) => (img.id === currentImage.id ? { ...img, status } : img)));
    },
    [currentImage, pushHistory]
  );

  const handleToggleReviewed = useCallback(() => {
    if (!currentImage) return;
    const next: ImageStatus =
      currentImage.status === 'reviewed'
        ? currentImage.annotations.length > 0
          ? 'labeled'
          : 'unlabeled'
        : 'reviewed';
    handleChangeStatus(next);
    addToast(next === 'reviewed' ? 'Marked as Reviewed ✓' : 'Removed Reviewed status', 'success');
  }, [currentImage, handleChangeStatus, addToast]);

  const handleMarkNull = useCallback(() => {
    if (!currentImage) return;
    const next: ImageStatus =
      currentImage.status === 'null'
        ? currentImage.annotations.length > 0
          ? 'labeled'
          : 'unlabeled'
        : 'null';
    handleChangeStatus(next);
    addToast(next === 'null' ? 'Marked as Null (background)' : 'Unmarked Null status', 'info');
  }, [currentImage, handleChangeStatus, addToast]);

  const handleAddImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newItems: ImageItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f.type.startsWith('image/')) continue;
      const objUrl = URL.createObjectURL(f);
      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth || 800, h: img.naturalHeight || 600 });
        img.onerror = () => resolve({ w: 800, h: 600 });
        img.src = objUrl;
      });
      newItems.push({
        id: uid(),
        name: f.name,
        src: objUrl,
        width: dims.w,
        height: dims.h,
        annotations: [],
        status: 'unlabeled',
        split: 'train',
        file: f,
      });
    }

    if (newItems.length > 0) {
      pushHistory();
      setImages((prev) => [...prev, ...newItems]);
      setCurrentImageId(newItems[0].id);
      addToast(`Added ${newItems.length} image(s)`, 'success');
    }
  };

  const handlePrevImage = useCallback(() => {
    if (images.length === 0) return;
    const idx = images.findIndex((img) => img.id === currentImageId);
    const prevIdx = idx > 0 ? idx - 1 : images.length - 1;
    setCurrentImageId(images[prevIdx].id);
    setSelectedAnnotationId(null);
  }, [images, currentImageId]);

  const handleNextImage = useCallback(() => {
    if (images.length === 0) return;
    const idx = images.findIndex((img) => img.id === currentImageId);
    const nextIdx = idx < images.length - 1 ? idx + 1 : 0;
    setCurrentImageId(images[nextIdx].id);
    setSelectedAnnotationId(null);
  }, [images, currentImageId]);

  const handleDeleteImage = useCallback(
    (id: string) => {
      if (images.length <= 1) {
        addToast('Cannot delete the only image in dataset', 'warning');
        return;
      }
      pushHistory();
      const nextImages = images.filter((i) => i.id !== id);
      setImages(nextImages);
      if (currentImageId === id) setCurrentImageId(nextImages[0]?.id || null);
      addToast('Image removed', 'info');
    },
    [images, currentImageId, pushHistory, addToast]
  );

  // Batch Workspace Operations
  const handleBatchDelete = useCallback(
    (ids: string[]) => {
      if (images.length - ids.length < 1) {
        addToast('Keep at least 1 image in dataset', 'warning');
        return;
      }
      pushHistory();
      const idSet = new Set(ids);
      const next = images.filter((i) => !idSet.has(i.id));
      setImages(next);
      if (currentImageId && idSet.has(currentImageId)) {
        setCurrentImageId(next[0]?.id || null);
      }
      addToast(`Deleted ${ids.length} image(s)`, 'info');
    },
    [images, currentImageId, pushHistory, addToast]
  );

  const handleBatchAssignSplit = useCallback(
    (ids: string[], split: DatasetSplit) => {
      pushHistory();
      const idSet = new Set(ids);
      setImages((prev) => prev.map((img) => (idSet.has(img.id) ? { ...img, split } : img)));
      addToast(`Moved ${ids.length} image(s) to ${split.toUpperCase()}`, 'success');
    },
    [pushHistory, addToast]
  );

  const handleBatchChangeStatus = useCallback(
    (ids: string[], status: ImageStatus) => {
      pushHistory();
      const idSet = new Set(ids);
      setImages((prev) => prev.map((img) => (idSet.has(img.id) ? { ...img, status } : img)));
      addToast(`Updated status for ${ids.length} image(s)`, 'success');
    },
    [pushHistory, addToast]
  );

  const handleAutoSplitDataset = useCallback(() => {
    pushHistory();
    const shuffled = [...images].map((img) => img.id).sort(() => Math.random() - 0.5);
    const n = shuffled.length;
    const trainEnd = Math.max(1, Math.round(n * 0.7));
    const valEnd = Math.min(n, trainEnd + Math.round(n * 0.2));
    const splitMap = new Map<string, DatasetSplit>();
    shuffled.forEach((id, i) => {
      if (i < trainEnd) splitMap.set(id, 'train');
      else if (i < valEnd) splitMap.set(id, 'val');
      else splitMap.set(id, 'test');
    });
    setImages((prev) => prev.map((img) => ({ ...img, split: splitMap.get(img.id) || 'train' })));
    addToast('Dataset auto-split (70% Train / 20% Val / 10% Test)', 'success');
  }, [images, pushHistory, addToast]);

  // Fit-to-Screen using actual measured canvas dimensions
  const handleFitToScreen = useCallback(() => {
    if (!currentImage) return;
    const { width: cw, height: ch } = canvasSizeRef.current;
    if (cw <= 0 || ch <= 0) return;
    const s = Math.max(
      0.08,
      Math.min((cw * 0.88) / currentImage.width, (ch * 0.88) / currentImage.height, 1.4)
    );
    setTransform({
      scale: s,
      offsetX: (cw - currentImage.width * s) / 2,
      offsetY: (ch - currentImage.height * s) / 2,
    });
  }, [currentImage]);

  const handleZoomIn = () => {
    setTransform((prev) => ({ ...prev, scale: Math.min(35, prev.scale * 1.25) }));
  };

  const handleZoomOut = () => {
    setTransform((prev) => ({ ...prev, scale: Math.max(0.08, prev.scale * 0.8) }));
  };

  const handleImportComplete = (
    newImages: ImageItem[],
    newCats: Category[],
    mode: 'replace' | 'merge'
  ) => {
    pushHistory();
    if (mode === 'replace') {
      setImages(newImages);
      setCategories(newCats);
      setCurrentImageId(newImages[0]?.id || null);
      if (newCats[0]) setSelectedCategoryId(newCats[0].id);
    } else {
      setImages((prev) => [...prev, ...newImages]);
      const mergedCats = [...categories];
      newCats.forEach((nc) => {
        if (!mergedCats.some((c) => c.name.toLowerCase() === nc.name.toLowerCase())) {
          mergedCats.push(nc);
        }
      });
      setCategories(mergedCats);
      setCurrentImageId(newImages[0]?.id || currentImageId);
    }
    addToast(`Imported ${newImages.length} image(s)`, 'success');
  };

  const handleApplyPredictions = (imageId: string, preds: Annotation[]) => {
    if (preds.length === 0) {
      addToast('No salient objects found above threshold', 'info');
      return;
    }
    pushHistory();
    setImages((prev) =>
      prev.map((img) =>
        img.id === imageId
          ? { ...img, annotations: [...img.annotations, ...preds], status: 'labeled' }
          : img
      )
    );
    addToast(`Detected ${preds.length} object(s)`, 'success');
  };

  const handleApplyAllUnlabeled = (predMap: Map<string, Annotation[]>) => {
    pushHistory();
    let totalGenerated = 0;
    setImages((prev) =>
      prev.map((img) => {
        const preds = predMap.get(img.id);
        if (!preds) return img;
        totalGenerated += preds.length;
        return { ...img, annotations: [...img.annotations, ...preds], status: 'labeled' };
      })
    );
    addToast(`Generated ${totalGenerated} annotations across unlabeled images`, 'success');
  };

  // Global Studio Keyboard Shortcuts
  useEffect(() => {
    if (activeView !== 'studio') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;

      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && key === 'r') {
        e.preventDefault();
        handleRepeatPrevious();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'd') {
        e.preventDefault();
        const sel = currentImage?.annotations.find((a) => a.id === selectedAnnotationId);
        if (sel) handleDuplicateAnnotation(sel);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (key === 'v') setToolMode('select');
      else if (key === 'b') setToolMode('rect');
      else if (key === 'p') setToolMode('polygon');
      else if (key === 'g') setToolMode('lasso');
      else if (key === 'o') setToolMode('obb');
      else if (key === 'k') setToolMode('point');
      else if (key === 'l') setToolMode('polyline');
      else if (key === 'w') setToolMode('wand');
      else if (key === 'h') setToolMode('pan');
      else if (key === 'f') handleFitToScreen();
      else if (key === 'r') handleToggleReviewed();
      else if (key === 'd' || e.key === 'ArrowRight') handleNextImage();
      else if (key === 'a' || e.key === 'ArrowLeft') handlePrevImage();
      else if (key === 'q' || key === '[') {
        const sel = currentImage?.annotations.find((a) => a.id === selectedAnnotationId);
        if (sel && sel.type === 'obb' && !sel.locked) {
          e.preventDefault();
          const step = e.shiftKey ? 1 : 5;
          pushHistory();
          handleUpdateAnnotation({ ...sel, angle: (sel.angle - step + 360) % 360 });
        }
      } else if (key === 'e' || key === ']') {
        const sel = currentImage?.annotations.find((a) => a.id === selectedAnnotationId);
        if (sel && sel.type === 'obb' && !sel.locked) {
          e.preventDefault();
          const step = e.shiftKey ? 1 : 5;
          pushHistory();
          handleUpdateAnnotation({ ...sel, angle: (sel.angle + step) % 360 });
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedAnnotationId) handleDeleteAnnotation(selectedAnnotationId);
      } else if (e.key === '?') {
        setIsShortcutsOpen((o) => !o);
      }

      const num = parseInt(e.key, 10);
      if (!isNaN(num) && num >= 1 && num <= 9 && categories[num - 1]) {
        const cat = categories[num - 1];
        if (selectedAnnotationId && currentImage) {
          handleReassignAnnotationCategory(selectedAnnotationId, cat.id);
        } else {
          setSelectedCategoryId(cat.id);
          addToast(`Active class: ${cat.name}`, 'info');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeView,
    categories,
    selectedAnnotationId,
    currentImage,
    handleReassignAnnotationCategory,
    handleDeleteAnnotation,
    handleDuplicateAnnotation,
    handleUpdateAnnotation,
    pushHistory,
    handleRepeatPrevious,
    handleFitToScreen,
    handleToggleReviewed,
    handleNextImage,
    handlePrevImage,
    handleUndo,
    handleRedo,
    addToast,
  ]);

  const totalAnnotations = images.reduce((acc, img) => acc + img.annotations.length, 0);

  return (
    <div
      className={`flex flex-col bg-[#070a13] text-slate-100 font-sans ${
        activeView === 'landing' ? 'min-h-[100dvh] w-full' : 'h-[100dvh] w-full overflow-hidden'
      }`}
    >
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {activeView === 'landing' ? (
        <LandingPage
          onLaunchStudio={() => navigateView('studio')}
          onOpenDataset={() => navigateView('dataset')}
        />
      ) : (
        <div className="flex flex-col h-full w-full overflow-hidden">
          <Header
            activeView={activeView}
            onChangeView={navigateView}
            onOpenExport={() => setIsExportOpen(true)}
            onOpenImport={() => setIsImportOpen(true)}
            onOpenStats={() => setIsStatsOpen(true)}
            onOpenAutoAnnotate={() => setIsAutoAnnotateOpen(true)}
            onOpenShortcuts={() => setIsShortcutsOpen(true)}
            onOpenMobileInspector={() => setIsMobileInspectorOpen(true)}
            totalImages={images.length}
            totalAnnotations={totalAnnotations}
            currentIndex={currentIndex}
            currentImageStatus={currentImage?.status}
            onPrevImage={handlePrevImage}
            onNextImage={handleNextImage}
            onToggleReviewed={handleToggleReviewed}
            onMarkNull={handleMarkNull}
          />

          {activeView === 'dataset' ? (
            <DatasetWorkspace
              images={images}
              categories={categories}
              onOpenImageInStudio={(id) => {
                setCurrentImageId(id);
                setSelectedAnnotationId(null);
                navigateView('studio');
              }}
              onAddImages={handleAddImages}
              onBatchDelete={handleBatchDelete}
              onBatchAssignSplit={handleBatchAssignSplit}
              onBatchChangeStatus={handleBatchChangeStatus}
              onAutoSplitDataset={handleAutoSplitDataset}
              onOpenAutoAnnotate={() => setIsAutoAnnotateOpen(true)}
              onOpenExport={() => setIsExportOpen(true)}
              onResetSamples={() => {
                pushHistory();
                setImages(SAMPLE_IMAGES);
                setCategories(DEFAULT_CATEGORIES);
                setCurrentImageId(SAMPLE_IMAGES[0].id);
                addToast('Restored built-in sample dataset', 'info');
              }}
            />
          ) : (
            <>
              <div className="flex flex-col md:flex-row flex-1 overflow-hidden relative min-h-0">
                <SidebarLeft
                  toolMode={toolMode}
                  onSelectTool={setToolMode}
                  canUndo={history.length > 0}
                  canRedo={future.length > 0}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onFitToScreen={handleFitToScreen}
                  onZoomIn={handleZoomIn}
                  onZoomOut={handleZoomOut}
                  onRepeatPrevious={handleRepeatPrevious}
                  displaySettings={displaySettings}
                  onChangeDisplaySettings={setDisplaySettings}
                  onResetDisplaySettings={() => setDisplaySettings(DEFAULT_DISPLAY_SETTINGS)}
                  onOpenShortcuts={() => setIsShortcutsOpen(true)}
                />

                <main className="flex-1 h-full relative overflow-hidden bg-[#070b14] min-w-0">
                  <AnnotationCanvas
                    currentImage={currentImage}
                    categories={categories}
                    selectedCategoryId={selectedCategoryId}
                    toolMode={toolMode}
                    selectedAnnotationId={selectedAnnotationId}
                    onSelectAnnotation={setSelectedAnnotationId}
                    onAddAnnotation={handleAddAnnotation}
                    onUpdateAnnotation={handleUpdateAnnotation}
                    onDeleteAnnotation={handleDeleteAnnotation}
                    onDuplicateAnnotation={handleDuplicateAnnotation}
                    onReassignAnnotationCategory={handleReassignAnnotationCategory}
                    onBeforeMutate={pushHistory}
                    displaySettings={displaySettings}
                    transform={transform}
                    onTransformChange={setTransform}
                    containerSizeRef={canvasSizeRef}
                  />
                </main>

                <SidebarRight
                  categories={categories}
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategory={setSelectedCategoryId}
                  onAddCategory={handleAddCategory}
                  onUpdateCategory={handleUpdateCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onReassignAnnotationCategory={handleReassignAnnotationCategory}
                  currentImage={currentImage}
                  selectedAnnotationId={selectedAnnotationId}
                  onSelectAnnotation={setSelectedAnnotationId}
                  onUpdateAnnotation={handleUpdateAnnotation}
                  onDeleteAnnotation={handleDeleteAnnotation}
                  onDuplicateAnnotation={handleDuplicateAnnotation}
                  onAddImageTag={handleAddImageTag}
                  onRemoveImageTag={handleRemoveImageTag}
                  onChangeSplit={handleChangeSplit}
                  onChangeStatus={handleChangeStatus}
                  onAutoDetectCurrent={() => setIsAutoAnnotateOpen(true)}
                  onRepeatPrevious={handleRepeatPrevious}
                  isMobileOpen={isMobileInspectorOpen}
                  onCloseMobile={() => setIsMobileInspectorOpen(false)}
                />
              </div>

              <ImageGallery
                images={images}
                currentImageId={currentImageId}
                onSelectImage={(id) => {
                  setCurrentImageId(id);
                  setSelectedAnnotationId(null);
                }}
                onAddImages={handleAddImages}
                onPrevImage={handlePrevImage}
                onNextImage={handleNextImage}
                onDeleteImage={handleDeleteImage}
                filterStatus={galleryFilter}
                onFilterStatusChange={setGalleryFilter}
              />
            </>
          )}
        </div>
      )}

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        images={images}
        categories={categories}
      />

      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportComplete={handleImportComplete}
        categories={categories}
      />

      <DatasetStatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        images={images}
        categories={categories}
      />

      <AutoAnnotateModal
        isOpen={isAutoAnnotateOpen}
        onClose={() => setIsAutoAnnotateOpen(false)}
        images={images}
        categories={categories}
        currentImageId={currentImageId}
        onApplyPredictions={handleApplyPredictions}
        onApplyAllUnlabeled={handleApplyAllUnlabeled}
      />

      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
    </div>
  );
}

export default App;
