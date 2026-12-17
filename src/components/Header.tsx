import React, { useState } from 'react';
import {
  Download,
  Upload,
  BarChart3,
  Sparkles,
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
    <header className="pt-safe min-h-13 bg-[#0b101d] border-b border-slate-800/80 px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 z-30 select-none relative">
      {/* Left: Brand & Primary View Switcher */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => onChangeView('landing')}
          className="flex items-center gap-2 cursor-pointer group shrink-0 text-left"
          title="Labely Home"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-500 flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
            <Layers className="w-4 h-4 text-white stroke-[2.5]" />
          </div>
          <div className="hidden sm:flex flex-col leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight text-white">Labely</span>
              <span className="text-[10px] font-mono px-1.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Studio
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              {totalImages} imgs • {totalAnnotations} labels
            </span>
          </div>
        </button>

        {/* View Switcher Pills */}
        <nav
          aria-label="Workspace views"
          className="flex items-center gap-0.5 bg-slate-900/90 p-0.5 rounded-xl border border-slate-800"
        >
          <button
            type="button"
            onClick={() => onChangeView('landing')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              activeView === 'landing'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Overview"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Home</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('dataset')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              activeView === 'dataset'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>Dataset</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('studio')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              activeView === 'studio'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Annotate</span>
          </button>
        </nav>
      </div>

      {/* Center: Studio Image Stepper & Status Actions (Desktop/Tablet) */}
      {activeView === 'studio' && (
        <div className="hidden xl:flex items-center gap-1.5 bg-slate-900/70 px-2 py-1 rounded-xl border border-slate-800/80">
          <button
            type="button"
            onClick={onPrevImage}
            aria-label="Previous image"
            title="Previous Image (A)"
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-200 px-1.5">
            {currentIndex >= 0 ? currentIndex + 1 : 0} / {totalImages}
          </span>
          <button
            type="button"
            onClick={onNextImage}
            aria-label="Next image"
            title="Next Image (D)"
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="w-[1px] h-4 bg-slate-800 mx-1" />

          <button
            type="button"
            onClick={onToggleReviewed}
            title="Toggle Reviewed status (R)"
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
              currentImageStatus === 'reviewed'
                ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{currentImageStatus === 'reviewed' ? 'Reviewed' : 'Approve'}</span>
          </button>

          <button
            type="button"
            onClick={onMarkNull}
            title="Mark image as Null (no objects present)"
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
              currentImageStatus === 'null'
                ? 'bg-amber-600/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Null</span>
          </button>
        </div>
      )}

      {/* Right: Actions + Mobile Drawer Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenStats}
          title="Dataset Analytics & Health"
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 rounded-lg text-xs transition-colors border border-slate-700/60"
        >
          <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden lg:inline">Analytics</span>
        </button>

        <button
          type="button"
          onClick={onOpenAutoAnnotate}
          title="CV Auto-Annotation"
          className="flex items-center gap-1 px-2.5 py-1.5 bg-gradient-to-r from-indigo-900/50 to-purple-900/50 hover:from-indigo-800/70 hover:to-purple-800/70 text-purple-200 rounded-lg text-xs transition-all border border-purple-500/30"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline">Auto-AI</span>
        </button>

        <button
          type="button"
          onClick={onOpenImport}
          title="Import YOLO / COCO / Labelme"
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 rounded-lg text-xs transition-colors border border-slate-700/60"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Import</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          title="Export Dataset"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg text-xs transition-all shadow-md shadow-blue-600/25 ring-1 ring-blue-400/40"
        >
          <Download className="w-3.5 h-3.5 stroke-[2.5]" />
          <span className="hidden sm:inline">Export</span>
        </button>

        {/* Mobile/Tablet Inspector Drawer Trigger (only in Annotate Studio below lg) */}
        {activeView === 'studio' && onOpenMobileInspector && (
          <button
            type="button"
            onClick={onOpenMobileInspector}
            aria-label="Open classes and layers inspector"
            title="Classes & Layers"
            className="lg:hidden flex items-center gap-1 px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-xs border border-slate-700"
          >
            <PanelRightOpen className="w-4 h-4 text-blue-400" />
          </button>
        )}

        {/* Mobile Overflow Menu */}
        <div className="relative md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="More studio actions"
            className="p-1.5 rounded-lg bg-slate-800/90 text-slate-300 hover:text-white border border-slate-700/60"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {mobileMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMobileMenuOpen(false)}
              />
              <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 z-50 text-xs space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenImport();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-200 hover:bg-slate-800 text-left"
                >
                  <Upload className="w-4 h-4 text-blue-400" />
                  Import Dataset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenStats();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-200 hover:bg-slate-800 text-left"
                >
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  Dataset Analytics
                </button>
                {activeView === 'studio' && onToggleReviewed && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onToggleReviewed();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-200 hover:bg-slate-800 text-left"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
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
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-200 hover:bg-slate-800 text-left"
                  >
                    <Ban className="w-4 h-4 text-amber-400" />
                    Mark Null (Empty)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenShortcuts();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-200 hover:bg-slate-800 text-left"
                >
                  <HelpCircle className="w-4 h-4 text-slate-400" />
                  Shortcuts
                </button>
                <a
                  href="https://github.com/zorthana/labely"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-200 hover:bg-slate-800"
                >
                  <GithubIcon className="w-4 h-4" />
                  GitHub Repo
                </a>
              </div>
            </>
          )}
        </div>

        <a
          href="https://github.com/zorthana/labely"
          target="_blank"
          rel="noopener noreferrer"
          title="View GitHub Repository"
          aria-label="View GitHub Repository"
          className="hidden md:flex p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
        >
          <GithubIcon className="w-4 h-4" />
        </a>
      </div>
    </header>
  );
};
