import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  FilePlus2,
  FlaskConical,
  GraduationCap,
  Network,
  PenTool,
  Rocket,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { MIND_MAP_TEMPLATES } from '../data/templates';
import { useMindMapStore } from '../store/useMindMapStore';
import { ACCENT_PALETTE } from '../types/mindmap';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Rocket,
  PenTool,
  FlaskConical,
  GraduationCap,
  Network,
  BookOpen,
  Compass,
  Zap,
};

export const TemplateGalleryModal: React.FC = () => {
  const open = useMindMapStore((s) => s.templatesOpen);
  const setOpen = useMindMapStore((s) => s.setTemplatesOpen);
  const createMapFromTemplate = useMindMapStore((s) => s.createMapFromTemplate);
  const createMapFromBlank = useMindMapStore((s) => s.createMapFromBlank);

  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MIND_MAP_TEMPLATES;
    return MIND_MAP_TEMPLATES.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Mind map template gallery"
      onClick={() => setOpen(false)}
    >
      <div
        className="glass-panel animate-fade-slide-up flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white/95 dark:bg-zinc-900/95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-6 py-4 dark:border-zinc-800">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              Starter Template Gallery
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              Launch from 8 curated blueprints built for students, educators, and project makers.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-800/80">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter templates…"
                className="w-36 bg-transparent text-xs outline-none placeholder-slate-400 dark:text-zinc-100"
              />
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close template gallery"
              className="icon-btn"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Blank Canvas Option */}
          <button
            type="button"
            onClick={() => createMapFromBlank()}
            className="group flex flex-col items-start justify-between rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-zinc-700 dark:bg-zinc-900/50 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/20"
          >
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm dark:bg-zinc-800 dark:text-zinc-300">
                <FilePlus2 className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Blank Canvas</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                Start fresh with a single central node and build freely with Tab &amp; Shift+Enter.
              </p>
            </div>
            <span className="mt-4 text-[11px] font-semibold text-indigo-600 group-hover:underline dark:text-indigo-400">
              Create empty map →
            </span>
          </button>

          {filtered.map((tpl) => {
            const Icon = ICON_MAP[tpl.icon] ?? Sparkles;
            const accent = ACCENT_PALETTE[tpl.accent];
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => createMapFromTemplate(tpl.id)}
                className="group flex flex-col items-start justify-between rounded-2xl border border-slate-200/85 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/90 dark:hover:border-indigo-500/50"
              >
                <div className="w-full">
                  <div className="mb-3 flex items-center justify-between">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                      style={{ backgroundColor: accent.hex }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-500 dark:bg-zinc-800 dark:text-zinc-400">
                      {tpl.recommendedLayout}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{tpl.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                    {tpl.subtitle}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {tpl.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
