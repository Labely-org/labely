import React from 'react';
import { X, Keyboard } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  const sections = [
    {
      title: 'Drawing & Annotation Tools',
      shortcuts: [
        { key: 'V', desc: 'Select & Edit Geometry' },
        { key: 'B', desc: 'Bounding Box (Rect)' },
        { key: 'P', desc: 'Polygon Segmentation' },
        { key: 'G', desc: 'Freehand Lasso Mask' },
        { key: 'W', desc: 'Smart Wand Auto-Segment' },
        { key: 'O', desc: 'Oriented Bounding Box (OBB)' },
        { key: 'Q / E  or  [ / ]', desc: 'Rotate selected OBB (-5° / +5°, Shift=1°)' },
        { key: 'Drag Top Stalk', desc: 'Rotate OBB smoothly (Shift = 15° snap)' },
        { key: 'K', desc: 'Keypoint / Point' },
        { key: 'L', desc: 'Polyline / Lane Line' },
        { key: '1 - 9', desc: 'Select / Reassign Class' },
      ],
    },
    {
      title: 'Canvas & Touch Gestures',
      shortcuts: [
        { key: 'Space + Drag', desc: 'Pan canvas (Desktop)' },
        { key: 'Pinch / 2-Finger', desc: 'Zoom & pan (Phone / Tablet)' },
        { key: 'Wheel', desc: 'Zoom around cursor' },
        { key: 'F', desc: 'Fit image to screen' },
        { key: 'Enter', desc: 'Finish polygon / polyline' },
        { key: 'Esc', desc: 'Cancel or deselect' },
      ],
    },
    {
      title: 'Productivity & Review Actions',
      shortcuts: [
        { key: 'D / →', desc: 'Next image' },
        { key: 'A / ←', desc: 'Previous image' },
        { key: 'R', desc: 'Toggle Reviewed status' },
        { key: 'Ctrl + D', desc: 'Duplicate selected shape' },
        { key: 'Ctrl + Shift + R', desc: 'Copy annotations from previous image' },
        { key: 'Ctrl + Z / Y', desc: 'Undo / Redo' },
        { key: 'Del / Backspace', desc: 'Delete selected shape' },
        { key: '?', desc: 'Toggle shortcuts guide' },
      ],
    },
  ];

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy="shortcuts-dialog-title">
      <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-blue-600/20 text-blue-400">
            <Keyboard className="w-5 h-5" />
          </div>
          <div>
            <h1 id="shortcuts-dialog-title" className="text-base font-bold text-white">
              Shortcuts & Gestures
            </h1>
            <p className="text-xs text-slate-400">Desktop hotkeys & mobile touch controls</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close shortcuts modal"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1 pb-safe">
        {sections.map((sec) => (
          <div key={sec.title} className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              {sec.title}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sec.shortcuts.map((sc) => (
                <div
                  key={sc.key}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs"
                >
                  <span className="text-slate-300">{sc.desc}</span>
                  <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-blue-300 font-mono text-[11px] font-semibold shrink-0">
                    {sc.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </ModalDialog>
  );
};
