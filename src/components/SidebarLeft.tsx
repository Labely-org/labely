import React, { useState } from 'react';
import {
  MousePointer,
  Square,
  Pentagon,
  Lasso,
  RotateCcw,
  Dot,
  GitCommit,
  Wand2,
  Hand,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Undo2,
  Redo2,
  SlidersHorizontal,
  HelpCircle,
  CopyPlus,
  RotateCw,
} from 'lucide-react';
import { CanvasDisplaySettings, ToolMode } from '../types/annotation';

interface SidebarLeftProps {
  toolMode: ToolMode;
  onSelectTool: (mode: ToolMode) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFitToScreen: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRepeatPrevious: () => void;
  displaySettings: CanvasDisplaySettings;
  onChangeDisplaySettings: (next: CanvasDisplaySettings) => void;
  onResetDisplaySettings: () => void;
  onOpenShortcuts: () => void;
}

const TOOLS: { id: ToolMode; label: string; short: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'select', label: 'Select & Edit (V)', short: 'Select', icon: MousePointer },
  { id: 'rect', label: 'Bounding Box (B)', short: 'Box', icon: Square },
  { id: 'polygon', label: 'Polygon (P)', short: 'Poly', icon: Pentagon },
  { id: 'lasso', label: 'Freehand Lasso (G)', short: 'Lasso', icon: Lasso },
  { id: 'wand', label: 'Smart Wand (W)', short: 'Wand', icon: Wand2 },
  { id: 'obb', label: 'Oriented Box OBB (O)', short: 'OBB', icon: RotateCcw },
  { id: 'point', label: 'Keypoint (K)', short: 'Point', icon: Dot },
  { id: 'polyline', label: 'Polyline (L)', short: 'Line', icon: GitCommit },
  { id: 'pan', label: 'Pan Canvas (H / Space)', short: 'Pan', icon: Hand },
];

export const SidebarLeft: React.FC<SidebarLeftProps> = ({
  toolMode,
  onSelectTool,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onFitToScreen,
  onZoomIn,
  onZoomOut,
  onRepeatPrevious,
  displaySettings,
  onChangeDisplaySettings,
  onResetDisplaySettings,
  onOpenShortcuts,
}) => {
  const [showDisplayPopover, setShowDisplayPopover] = useState(false);

  const toggleSetting = (key: keyof CanvasDisplaySettings) => {
    onChangeDisplaySettings({
      ...displaySettings,
      [key]: !displaySettings[key],
    });
  };

  return (
    <>
      {/* Desktop Vertical Tool Rail */}
      <aside className="hidden md:flex w-13 flex-col items-center justify-between py-2 bg-[#0e0e11] border-r border-zinc-800 z-20 select-none relative shrink-0">
        <div className="flex flex-col items-center gap-1 w-full px-1.5 overflow-y-auto">
          {TOOLS.map((t) => {
            const Icon = t.icon;
            const isActive = toolMode === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTool(t.id)}
                title={t.label}
                aria-label={t.label}
                className={`relative group flex items-center justify-center w-9 h-9 rounded-md transition-colors shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80'
                }`}
              >
                <Icon className="w-[17px] h-[17px] stroke-[2]" />
                <span className="pointer-events-none absolute left-11 hidden group-hover:flex items-center px-2 py-1 text-xs font-medium text-zinc-100 bg-zinc-900 border border-zinc-700 rounded-md shadow-lg whitespace-nowrap z-50">
                  {t.label}
                </span>
              </button>
            );
          })}

          <div className="w-6 h-[1px] bg-zinc-800 my-1 shrink-0" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className={`w-9 h-8 rounded-md flex items-center justify-center transition-colors shrink-0 ${
              canUndo ? 'text-zinc-300 hover:text-white hover:bg-zinc-800' : 'text-zinc-600 cursor-not-allowed'
            }`}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className={`w-9 h-8 rounded-md flex items-center justify-center transition-colors shrink-0 ${
              canRedo ? 'text-zinc-300 hover:text-white hover:bg-zinc-800' : 'text-zinc-600 cursor-not-allowed'
            }`}
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRepeatPrevious}
            title="Copy Annotations from Previous Image (Ctrl+Shift+R)"
            aria-label="Repeat previous image annotations"
            className="w-9 h-8 rounded-md flex items-center justify-center text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors shrink-0"
          >
            <CopyPlus className="w-4 h-4 text-emerald-400" />
          </button>
        </div>

        {/* Bottom Display & Zoom Controls */}
        <div className="flex flex-col items-center gap-1 w-full px-1.5 pt-1 border-t border-zinc-800">
          <button
            type="button"
            onClick={() => setShowDisplayPopover((v) => !v)}
            title="Display & Smart Mode Adjustments"
            aria-label="Display settings"
            className={`w-9 h-8 rounded-md flex items-center justify-center transition-colors ${
              showDisplayPopover
                ? 'bg-zinc-800 text-blue-400 border border-zinc-700'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            title="Zoom In"
            aria-label="Zoom in"
            className="w-9 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            title="Zoom Out"
            aria-label="Zoom out"
            className="w-9 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onFitToScreen}
            title="Fit to Screen (F)"
            aria-label="Fit image to screen"
            className="w-9 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenShortcuts}
            title="Keyboard Shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="w-9 h-8 rounded-md flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Compact Bottom Tool Bar (Flex item, never overlaps filmstrip or canvas) */}
      <div className="md:hidden order-last w-full shrink-0 z-30 bg-[#0e0e11] border-t border-zinc-800 pb-safe">
        <div className="flex items-center gap-1 px-2 py-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            className="touch-target shrink-0 flex flex-col items-center justify-center px-2 py-1 rounded-md text-zinc-300 disabled:opacity-30"
          >
            <Undo2 className="w-4 h-4" />
            <span className="text-[10px] leading-tight">Undo</span>
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            className="touch-target shrink-0 flex flex-col items-center justify-center px-2 py-1 rounded-md text-zinc-300 disabled:opacity-30"
          >
            <Redo2 className="w-4 h-4" />
            <span className="text-[10px] leading-tight">Redo</span>
          </button>
          <div className="w-[1px] h-7 bg-zinc-800 shrink-0 mx-0.5" />

          {TOOLS.map((t) => {
            const Icon = t.icon;
            const isActive = toolMode === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTool(t.id)}
                className={`touch-target shrink-0 flex flex-col items-center justify-center px-2.5 py-1 rounded-md transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] leading-tight font-medium">{t.short}</span>
              </button>
            );
          })}

          <div className="w-[1px] h-7 bg-zinc-800 shrink-0 mx-0.5" />
          <button
            type="button"
            onClick={onFitToScreen}
            aria-label="Fit to screen"
            className="touch-target shrink-0 flex flex-col items-center justify-center px-2 py-1 rounded-md text-zinc-300"
          >
            <Maximize2 className="w-4 h-4" />
            <span className="text-[10px] leading-tight">Fit</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDisplayPopover((v) => !v)}
            aria-label="Display settings"
            className={`touch-target shrink-0 flex flex-col items-center justify-center px-2 py-1 rounded-md ${
              showDisplayPopover ? 'bg-zinc-800 text-blue-400' : 'text-zinc-300'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="text-[10px] leading-tight">View</span>
          </button>
        </div>
      </div>

      {/* Display & Assist Settings Popover */}
      {showDisplayPopover && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDisplayPopover(false)}
          />
          <div className="fixed bottom-16 left-2 right-2 sm:left-14 sm:right-auto sm:bottom-4 sm:w-72 bg-[#111114] border border-zinc-800 rounded-xl shadow-2xl p-3.5 z-50 text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="font-semibold text-zinc-100 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
                Display & Assist
              </span>
              <button
                type="button"
                onClick={onResetDisplaySettings}
                className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
              >
                <RotateCw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-zinc-400 mb-1">
                  <span>Brightness</span>
                  <span className="font-mono text-zinc-200">{displaySettings.brightness}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={displaySettings.brightness}
                  onChange={(e) =>
                    onChangeDisplaySettings({ ...displaySettings, brightness: Number(e.target.value) })
                  }
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-zinc-400 mb-1">
                  <span>Contrast</span>
                  <span className="font-mono text-zinc-200">{displaySettings.contrast}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={displaySettings.contrast}
                  onChange={(e) =>
                    onChangeDisplaySettings({ ...displaySettings, contrast: Number(e.target.value) })
                  }
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-zinc-400 mb-1">
                  <span>Fill Opacity</span>
                  <span className="font-mono text-zinc-200">
                    {Math.round(displaySettings.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={80}
                  value={Math.round(displaySettings.opacity * 100)}
                  onChange={(e) =>
                    onChangeDisplaySettings({
                      ...displaySettings,
                      opacity: Number(e.target.value) / 100,
                    })
                  }
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {[
                { key: 'showLabels', label: 'Labels' },
                { key: 'showAnnotations', label: 'Annotations' },
                { key: 'focusSelected', label: 'Focus Selected' },
                { key: 'showCrosshair', label: 'Crosshair' },
                { key: 'snapToEdges', label: 'Auto Edge-Snap' },
                { key: 'twoClickBox', label: '2-Click Box' },
              ].map((opt) => {
                const enabled = Boolean(displaySettings[opt.key as keyof CanvasDisplaySettings]);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleSetting(opt.key as keyof CanvasDisplaySettings)}
                    className={`px-2.5 py-1.5 rounded-md border text-left font-medium transition-colors ${
                      enabled
                        ? 'bg-blue-600/20 border-blue-500/50 text-blue-200'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
};
