import React, { useState } from 'react';
import {
  Download,
  Upload,
  BarChart3,
  ScanSearch,
  Layers,
  Home,
  FolderKanban,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Ban,
  PanelRightOpen,
  MoreVertical,
  HelpCircle,
} from 'lucide-react';
import { ImageStatus, WorkspaceView } from '../types/annotation';
import { GithubIcon } from './GithubIcon';

interface HeaderProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  onOpenExport: () => void;
  onOpenImport: () => void;
  onOpenStats: () => void;
  onOpenAutoAnnotate: () => void;
  onOpenShortcuts: () => void;
  onOpenMobileInspector?: () => void;
  totalImages: number;
  totalAnnotations: number;
  currentIndex: number;
  currentImageStatus?: ImageStatus;
  onPrevImage?: () => void;
  onNextImage?: () => void;
  onToggleReviewed?: () => void;
  onMarkNull?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onChangeView,
  onOpenExport,
  onOpenImport,
  onOpenStats,
  onOpenAutoAnnotate,
  onOpenShortcuts,
  onOpenMobileInspector,
  totalImages,
  totalAnnotations,
  currentIndex,
  currentImageStatus,
  onPrevImage,
  onNextImage,
  onToggleReviewed,
  onMarkNull,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="pt-safe min-h-12 bg-[#0e0e11] border-b border-zinc-800 px-2.5 sm:px-3.5 py-1.5 flex items-center justify-between gap-2 z-30 select-none relative">
      {/* Left: Brand & View Tabs */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => onChangeView('landing')}
          className="flex items-center gap-2 cursor-pointer shrink-0 text-left hover:opacity-90"
          title="Labely Overview"
        >
          <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center">
            <Layers className="w-4 h-4 text-white stroke-[2.2]" />
          </div>
          <div className="hidden sm:flex flex-col leading-none">
            <span className="font-semibold text-sm tracking-tight text-zinc-100">Labely</span>
            <span className="text-[10px] text-zinc-500 font-mono mt-0.5">
              {totalImages} imgs · {totalAnnotations} labels
            </span>
          </div>
        </button>

        <nav
          aria-label="Workspace views"
          className="flex items-center bg-zinc-950 p-0.5 rounded-lg border border-zinc-800"
        >
          <button
            type="button"
            onClick={() => onChangeView('landing')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeView === 'landing'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Overview"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Home</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('dataset')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeView === 'dataset'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>Dataset</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('studio')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeView === 'studio'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Annotate</span>
          </button>
        </nav>
      </div>

      {/* Center: Studio Image Stepper & Status (Desktop) */}
      {activeView === 'studio' && (
        <div className="hidden xl:flex items-center gap-1 bg-zinc-950 px-1.5 py-0.5 rounded-lg border border-zinc-800">
          <button
            type="button"
            onClick={onPrevImage}
            aria-label="Previous image"
            title="Previous Image (A)"
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono text-zinc-300 px-1.5">
            {currentIndex >= 0 ? currentIndex + 1 : 0}/{totalImages}
          </span>
          <button
            type="button"
            onClick={onNextImage}
            aria-label="Next image"
            title="Next Image (D)"
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <div className="w-[1px] h-3.5 bg-zinc-800 mx-1" />

          <button
            type="button"
            onClick={onToggleReviewed}
            title="Toggle Reviewed status (R)"
            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
              currentImageStatus === 'reviewed'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>{currentImageStatus === 'reviewed' ? 'Reviewed' : 'Approve'}</span>
          </button>

          <button
            type="button"
            onClick={onMarkNull}
            title="Mark image as Null (no objects)"
            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
              currentImageStatus === 'null'
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            <Ban className="w-3 h-3" />
            <span>Null</span>
          </button>
        </div>
      )}

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenStats}
          title="Dataset Analytics"
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 rounded-md text-xs border border-zinc-800"
        >
          <BarChart3 className="w-3.5 h-3.5 text-zinc-400" />
          <span className="hidden lg:inline">Stats</span>
        </button>

        <button
          type="button"
          onClick={onOpenAutoAnnotate}
          title="CV Auto-Detect"
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 rounded-md text-xs border border-zinc-800"
        >
          <ScanSearch className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden sm:inline">Auto-Detect</span>
        </button>

        <button
          type="button"
          onClick={onOpenImport}
          title="Import YOLO / COCO / Labelme"
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 rounded-md text-xs border border-zinc-800"
        >
          <Upload className="w-3.5 h-3.5 text-zinc-400" />
          <span className="hidden lg:inline">Import</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          title="Export Dataset"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-md text-xs transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>

        {activeView === 'studio' && onOpenMobileInspector && (
          <button
            type="button"
            onClick={onOpenMobileInspector}
            aria-label="Open classes and layers inspector"
            title="Inspector"
            className="lg:hidden flex items-center justify-center p-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 rounded-md border border-zinc-800"
          >
            <PanelRightOpen className="w-4 h-4" />
          </button>
        )}

        <div className="relative md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="More actions"
            className="p-1.5 rounded-md bg-zinc-900 text-zinc-300 hover:text-white border border-zinc-800"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {mobileMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMobileMenuOpen(false)} />
              <div className="absolute right-0 mt-1.5 w-48 rounded-lg bg-[#141418] border border-zinc-800 shadow-2xl p-1 z-50 text-xs space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenImport();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded text-zinc-200 hover:bg-zinc-800 text-left"
                >
                  <Upload className="w-3.5 h-3.5 text-zinc-400" />
                  Import Dataset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenStats();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded text-zinc-200 hover:bg-zinc-800 text-left"
                >
                  <BarChart3 className="w-3.5 h-3.5 text-zinc-400" />
                  Dataset Stats
                </button>
                {activeView === 'studio' && onToggleReviewed && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onToggleReviewed();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded text-zinc-200 hover:bg-zinc-800 text-left"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {currentImageStatus === 'reviewed' ? 'Unmark Reviewed' : 'Mark Reviewed'}
                  </button>
                )}
                {activeView === 'studio' && onMarkNull && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onMarkNull();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded text-zinc-200 hover:bg-zinc-800 text-left"
                  >
                    <Ban className="w-3.5 h-3.5 text-amber-400" />
                    Mark Null (Empty)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenShortcuts();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded text-zinc-200 hover:bg-zinc-800 text-left"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-zinc-400" />
                  Shortcuts
                </button>
                <a
                  href="https://github.com/Labely-org/labely"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded text-zinc-200 hover:bg-zinc-800"
                >
                  <GithubIcon className="w-3.5 h-3.5" />
                  GitHub Repo
                </a>
              </div>
            </>
          )}
        </div>

        <a
          href="https://github.com/Labely-org/labely"
          target="_blank"
          rel="noopener noreferrer"
          title="GitHub Repository"
          aria-label="GitHub Repository"
          className="hidden md:flex p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md"
        >
          <GithubIcon className="w-4 h-4" />
        </a>
      </div>
    </header>
  );
};
