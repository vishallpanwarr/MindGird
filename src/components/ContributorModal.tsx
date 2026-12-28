import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  GitBranch,
  Heart,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { CONTRIBUTOR_ISSUES } from '../data/contributorIssues';
import { ContributorArea } from '../types/mindmap';
import { useMindMapStore } from '../store/useMindMapStore';

const AREAS: Array<'All' | ContributorArea> = [
  'All',
  'UI',
  'Templates',
  'Export',
  'Accessibility',
  'Docs',
];

const CLAIMED_KEY = 'mindgrid.contributor-checklist.v1';

const COMMANDS = [
  {
    label: '1. Clone your fork',
    cmd: 'git clone https://github.com/vishallpanwarr/mindgrid.git && cd mindgrid',
  },
  {
    label: '2. Install dependencies',
    cmd: 'npm install',
  },
  {
    label: '3. Start local dev server',
    cmd: 'npm run dev',
  },
  {
    label: '4. Typecheck & build before PR',
    cmd: 'npm run typecheck && npm run build',
  },
];

export const ContributorModal: React.FC = () => {
  const open = useMindMapStore((s) => s.contributorOpen);
  const setOpen = useMindMapStore((s) => s.setContributorOpen);
  const showToast = useMindMapStore((s) => s.showToast);

  const [areaFilter, setAreaFilter] = useState<'All' | ContributorArea>('All');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CLAIMED_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCheckedIds(parsed.filter((v): v is string => typeof v === 'string'));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleIssueCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(CLAIMED_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const filteredIssues = useMemo(() => {
    if (areaFilter === 'All') return CONTRIBUTOR_ISSUES;
    return CONTRIBUTOR_ISSUES.filter((issue) => issue.area === areaFilter);
  }, [areaFilter]);

  const copyCommand = async (cmd: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedIdx(idx);
      showToast('Copied command to clipboard', 'success');
      window.setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      showToast('Could not access clipboard', 'error');
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Open-source contributor hub"
      onClick={() => setOpen(false)}
    >
      <div
        className="glass-panel animate-fade-slide-up flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white/95 dark:bg-zinc-900/95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 px-6 py-4 dark:border-zinc-800">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <GitBranch className="h-4 w-4 text-emerald-500" />
              Open-Source Contributor Hub
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              First-time contributors welcome — help make visual learning tools free for everyone.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close contributor hub"
            className="icon-btn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-6 text-xs">
          {/* License & Workflow banner */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                MIT Licensed
              </div>
              <p className="mt-1 leading-relaxed text-emerald-700/90 dark:text-emerald-200/80">
                Free to use, study, fork, remix, and share in classrooms or personal projects.
                See <code className="font-mono">LICENSE</code> &amp;{' '}
                <code className="font-mono">CODE_OF_CONDUCT.md</code>.
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
              <div className="flex items-center gap-2 font-bold text-indigo-800 dark:text-indigo-300">
                <Heart className="h-4 w-4" />
                Branch Conventions
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10.5px]">
                {['feat/...', 'fix/...', 'template/...', 'docs/...'].map((b) => (
                  <span
                    key={b}
                    className="rounded-md bg-white/80 px-1.5 py-0.5 text-indigo-700 dark:bg-zinc-900/60 dark:text-indigo-200"
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Copyable local setup commands */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <Terminal className="h-3.5 w-3.5" /> Local Quickstart
            </h3>
            <div className="space-y-2">
              {COMMANDS.map((item, idx) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950/60"
                >
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                      {item.label}
                    </div>
                    <code className="block truncate font-mono text-[11.5px] text-slate-900 dark:text-zinc-100">
                      {item.cmd}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCommand(item.cmd, idx)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    {copiedIdx === idx ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Good First Issues */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Good First Issues Checklist ({checkedIds.length}/{CONTRIBUTOR_ISSUES.length})
                </h3>
              </div>
              <div className="flex flex-wrap gap-1">
                {AREAS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setAreaFilter(area)}
                    className={`rounded-lg px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                      areaFilter === area
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filteredIssues.map((issue) => {
                const done = checkedIds.includes(issue.id);
                return (
                  <label
                    key={issue.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors ${
                      done
                        ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-slate-200/80 bg-white hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-indigo-500/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => toggleIssueCheck(issue.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10.5px] text-slate-400">
                          #{issue.number}
                        </span>
                        <span
                          className={`font-semibold text-slate-900 dark:text-white ${
                            done ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {issue.title}
                        </span>
                        <span className="rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
                          {issue.area}
                        </span>
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-500 dark:bg-zinc-800 dark:text-zinc-400">
                          {issue.estimate}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
                        {issue.description}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[10px] text-slate-400">
                        {issue.files.map((f) => (
                          <span
                            key={f}
                            className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-zinc-800"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
