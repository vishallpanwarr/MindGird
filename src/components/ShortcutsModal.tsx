import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { useMindMapStore } from '../store/useMindMapStore';

const SHORTCUT_GROUPS = [
  {
    title: 'Editing & Structure',
    items: [
      { keys: ['Tab'], desc: 'Add child node to selected node' },
      { keys: ['Shift', 'Enter'], desc: 'Add sibling node' },
      { keys: ['Enter'], desc: 'Edit selected node inline (or double-click)' },
      { keys: ['Delete'], desc: 'Delete selected branch' },
      { keys: ['Space'], desc: 'Hold + drag canvas to pan smoothly' },
    ],
  },
  {
    title: 'Navigation & Selection',
    items: [
      { keys: ['↑', '↓', '←', '→'], desc: 'Jump between connected nodes' },
      { keys: ['Shift', 'Click'], desc: 'Multi-select nodes' },
      { keys: ['Drag Box'], desc: 'Marquee select multiple nodes' },
      { keys: ['Shift', '1'], desc: 'Fit entire mind map to screen' },
    ],
  },
  {
    title: 'Workspace & Power Tools',
    items: [
      { keys: ['⌘/Ctrl', 'K'], desc: 'Open Command Palette' },
      { keys: ['⌘/Ctrl', 'F'], desc: 'Open Search & Tag Filter' },
      { keys: ['⌘/Ctrl', 'Z'], desc: 'Undo last change (60 steps)' },
      { keys: ['⌘/Ctrl', '⇧', 'Z'], desc: 'Redo change' },
      { keys: ['⌘/Ctrl', 'Scroll'], desc: 'Cursor-anchored smooth zoom' },
      { keys: ['?'], desc: 'Toggle this shortcuts guide' },
    ],
  },
];

export const ShortcutsModal: React.FC = () => {
  const open = useMindMapStore((s) => s.shortcutsOpen);
  const setOpen = useMindMapStore((s) => s.setShortcutsOpen);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts guide"
      onClick={() => setOpen(false)}
    >
      <div
        className="glass-panel animate-fade-slide-up w-full max-w-lg overflow-hidden rounded-3xl bg-white/95 dark:bg-zinc-900/95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-zinc-800">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Keyboard className="h-4 w-4 text-indigo-500" />
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close shortcuts"
            className="icon-btn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                {group.title}
              </h3>
              <div className="space-y-1.5">
                {group.items.map((row) => (
                  <div
                    key={row.desc}
                    className="flex items-center justify-between rounded-xl px-2 py-1.5 hover:bg-slate-900/5 dark:hover:bg-white/5"
                  >
                    <span className="text-xs text-slate-700 dark:text-zinc-200">{row.desc}</span>
                    <div className="flex items-center gap-1">
                      {row.keys.map((k) => (
                        <kbd key={k} className="kbd-chip">
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
