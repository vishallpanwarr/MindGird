import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useMindMapStore } from '../store/useMindMapStore';
import { TAG_META } from '../types/mindmap';

export const PresentationOverlay: React.FC = () => {
  const presenting = useMindMapStore((s) => s.presenting);
  const presentationOrder = useMindMapStore((s) => s.presentationOrder);
  const presentationIndex = useMindMapStore((s) => s.presentationIndex);
  const maps = useMindMapStore((s) => s.maps);
  const activeMapId = useMindMapStore((s) => s.activeMapId);

  const stepPresentation = useMindMapStore((s) => s.stepPresentation);
  const stopPresentation = useMindMapStore((s) => s.stopPresentation);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === activeMapId) ?? maps[0],
    [maps, activeMapId]
  );

  if (!presenting) return null;

  const nodeId = presentationOrder[presentationIndex];
  const node = activeMap.nodes[nodeId];
  const total = presentationOrder.length;
  const pct = total > 0 ? ((presentationIndex + 1) / total) * 100 : 0;

  return (
    <div
      className="glass-panel animate-fade-slide-up fixed bottom-6 left-1/2 z-50 w-[min(92vw,520px)] -translate-x-1/2 overflow-hidden rounded-3xl p-4"
      role="region"
      aria-label="Presentation walkthrough controls"
    >
      {/* Thin progress line */}
      <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Step {presentationIndex + 1} / {total}
            </span>
            {node?.tag && (
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[9.5px] font-semibold ${TAG_META[node.tag].className}`}
              >
                {TAG_META[node.tag].label}
              </span>
            )}
          </div>
          <h3 className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
            {node?.emoji ? `${node.emoji} ` : ''}
            {node?.title ?? 'Node'}
          </h3>
          {node?.note && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-zinc-300">
              {node.note.replace(/\*\*/g, '').replace(/`/g, '')}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={stopPresentation}
          aria-label="Exit presentation mode"
          className="icon-btn shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-[10.5px] text-slate-400 dark:text-zinc-500">
          Use ← / → arrow keys · Esc to exit
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={presentationIndex === 0}
            onClick={() => stepPresentation(-1)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            type="button"
            disabled={presentationIndex >= total - 1}
            onClick={() => stepPresentation(1)}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
