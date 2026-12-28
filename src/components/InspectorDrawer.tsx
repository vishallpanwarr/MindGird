import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Eye,
  Link2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCENT_PALETTE,
  NodeAccent,
  NodeTag,
  TAG_META,
} from '../types/mindmap';
import { useMindMapStore } from '../store/useMindMapStore';

const EMOJI_CHOICES = [
  '💡', '🎯', '🚀', '📚', '🧪', '🎓', '🔥', '⚠️',
  '✅', '🧠', '📐', '🔍', '✍️', '🧩', '🔗', '⏱️',
  '🌿', '🛡️', '📊', '✨', '📌', '🗂️', '💬', '⭐',
];

function renderSimpleMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-2" />;
    // Bold **text** and inline `code`
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    const rendered = parts.map((part, pi) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={pi} className="font-semibold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={pi}
            className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[10.5px] dark:bg-zinc-700/80"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={pi}>{part}</React.Fragment>;
    });

    if (trimmed.startsWith('- ')) {
      return (
        <div key={i} className="flex gap-1.5 pl-1">
          <span className="text-indigo-500">•</span>
          <span>{rendered}</span>
        </div>
      );
    }
    return <p key={i}>{rendered}</p>;
  });
}

export const InspectorDrawer: React.FC = () => {
  const [newCheckText, setNewCheckText] = useState('');
  const [previewNote, setPreviewNote] = useState(false);

  const maps = useMindMapStore((s) => s.maps);
  const activeMapId = useMindMapStore((s) => s.activeMapId);
  const selectedIds = useMindMapStore((s) => s.selectedIds);
  const inspectorOpen = useMindMapStore((s) => s.inspectorOpen);
  const focusMode = useMindMapStore((s) => s.focusMode);

  const setInspectorOpen = useMindMapStore((s) => s.setInspectorOpen);
  const updateNode = useMindMapStore((s) => s.updateNode);
  const deleteSelectedNodes = useMindMapStore((s) => s.deleteSelectedNodes);
  const addChecklistItem = useMindMapStore((s) => s.addChecklistItem);
  const toggleChecklistItem = useMindMapStore((s) => s.toggleChecklistItem);
  const deleteChecklistItem = useMindMapStore((s) => s.deleteChecklistItem);
  const setLinkingFrom = useMindMapStore((s) => s.setLinkingFrom);
  const removeCrossLink = useMindMapStore((s) => s.removeCrossLink);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === activeMapId) ?? maps[0],
    [maps, activeMapId]
  );

  if (!inspectorOpen || focusMode) return null;

  const node = selectedIds.length === 1 ? activeMap.nodes[selectedIds[0]] : null;
  const nodeCrossLinks = node
    ? activeMap.crossLinks.filter((l) => l.fromId === node.id || l.toId === node.id)
    : [];

  return (
    <aside
      aria-label="Node inspector"
      className="glass-panel animate-fade-slide-up absolute bottom-4 right-4 top-[68px] z-30 flex w-[304px] flex-col overflow-hidden rounded-2xl max-sm:hidden"
      style={{
        bottom: activeMap.settings.showMinimap ? '184px' : '16px',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/70 px-3.5 py-2.5 dark:border-zinc-800">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          {node ? (node.id === activeMap.rootId ? 'Root Node' : 'Node Details') : 'Inspector'}
        </span>
        <button
          type="button"
          onClick={() => setInspectorOpen(false)}
          aria-label="Close inspector"
          className="icon-btn h-6 w-6"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {!node ? (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500">
            <Pencil className="h-4 w-4" />
          </div>
          <p className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
            {selectedIds.length > 1
              ? `${selectedIds.length} nodes selected`
              : 'Select a node to inspect'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            {selectedIds.length > 1
              ? 'Use the floating toolbar at the bottom to align, recolor, or delete in bulk.'
              : 'Edit notes, checklists, emojis, tags, and connector styles right here.'}
          </p>
        </div>
      ) : (
        <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-xs">
          {/* Title */}
          <div>
            <label className="mb-1 block text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
              Title
            </label>
            <input
              value={node.title}
              onChange={(e) => updateNode(node.id, { title: e.target.value }, false)}
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-100"
            />
          </div>

          {/* Emoji Picker */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                Icon / Emoji
              </span>
              {node.emoji && (
                <button
                  type="button"
                  onClick={() => updateNode(node.id, { emoji: undefined }, true)}
                  className="text-[10.5px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-8 gap-1">
              {EMOJI_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => updateNode(node.id, { emoji: em }, true)}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-sm transition-transform hover:scale-110 ${
                    node.emoji === em
                      ? 'bg-indigo-500/15 ring-1 ring-indigo-500/50'
                      : 'hover:bg-slate-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Color Accent */}
          <div>
            <span className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
              Color Accent
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(ACCENT_PALETTE) as NodeAccent[]).map((acc) => {
                const style = ACCENT_PALETTE[acc];
                const active = node.accent === acc;
                return (
                  <button
                    key={acc}
                    type="button"
                    title={style.label}
                    aria-label={`Color ${style.label}`}
                    onClick={() => updateNode(node.id, { accent: acc }, true)}
                    className={`flex h-6 w-6 items-center justify-center rounded-full transition-transform hover:scale-110 ${style.dot} ${
                      active ? 'ring-2 ring-slate-900/40 ring-offset-2 dark:ring-white/60 dark:ring-offset-zinc-900' : ''
                    }`}
                  >
                    {active && <Check className="h-3 w-3 text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority / Status Tag */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                Status / Priority Tag
              </span>
              {node.tag && (
                <button
                  type="button"
                  onClick={() => updateNode(node.id, { tag: null }, true)}
                  className="text-[10.5px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                >
                  None
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(TAG_META) as Array<Exclude<NodeTag, null>>).map((key) => {
                const meta = TAG_META[key];
                const active = node.tag === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => updateNode(node.id, { tag: active ? null : key }, true)}
                    className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-semibold transition-all ${meta.className} ${
                      active ? 'ring-2 ring-indigo-500/40' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Edge Label (for non-root nodes) */}
          {node.parentId && (
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                Incoming Connector Label
              </label>
              <input
                value={node.edgeLabel ?? ''}
                onChange={(e) =>
                  updateNode(node.id, { edgeLabel: e.target.value || undefined }, false)
                }
                placeholder="e.g. causes, blocks, leads to"
                className="w-full rounded-xl border border-slate-200 bg-white/80 px-2.5 py-1.5 text-[11.5px] text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-100"
              />
            </div>
          )}

          {/* Markdown Notes */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                Markdown Notes
              </span>
              <button
                type="button"
                onClick={() => setPreviewNote((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-300"
              >
                {previewNote ? (
                  <>
                    <Pencil className="h-2.5 w-2.5" /> Edit
                  </>
                ) : (
                  <>
                    <Eye className="h-2.5 w-2.5" /> Preview
                  </>
                )}
              </button>
            </div>
            {previewNote ? (
              <div className="min-h-[82px] rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-[11.5px] leading-relaxed text-slate-700 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-300">
                {node.note.trim() ? (
                  renderSimpleMarkdown(node.note)
                ) : (
                  <span className="italic text-slate-400">No notes yet.</span>
                )}
              </div>
            ) : (
              <textarea
                rows={4}
                value={node.note}
                onChange={(e) => updateNode(node.id, { note: e.target.value }, false)}
                placeholder="Write notes with **bold**, `code`, or - bullets…"
                className="w-full resize-y rounded-xl border border-slate-200 bg-white/80 p-2.5 text-[11.5px] leading-relaxed text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-100"
              />
            )}
          </div>

          {/* Checklist */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                <CheckSquare className="h-3 w-3" /> Checklist
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {node.checklist.filter((c) => c.done).length}/{node.checklist.length}
              </span>
            </div>

            <div className="space-y-1">
              {node.checklist.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-slate-900/5 dark:hover:bg-white/5"
                >
                  <button
                    type="button"
                    aria-label={item.done ? 'Mark incomplete' : 'Mark complete'}
                    onClick={() => toggleChecklistItem(node.id, item.id)}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      item.done
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-300 dark:border-zinc-600'
                    }`}
                  >
                    {item.done && <Check className="h-2.5 w-2.5" />}
                  </button>
                  <span
                    className={`flex-1 text-[11.5px] ${
                      item.done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-zinc-200'
                    }`}
                  >
                    {item.text}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove checklist item"
                    onClick={() => deleteChecklistItem(node.id, item.id)}
                    className="opacity-0 transition-opacity hover:text-rose-500 group-hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <form
              className="mt-2 flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCheckText.trim()) return;
                addChecklistItem(node.id, newCheckText);
                setNewCheckText('');
              }}
            >
              <input
                value={newCheckText}
                onChange={(e) => setNewCheckText(e.target.value)}
                placeholder="Add action item…"
                className="flex-1 rounded-xl border border-slate-200 bg-white/80 px-2.5 py-1 text-[11.5px] outline-none focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-100"
              />
              <button
                type="submit"
                aria-label="Add checklist item"
                className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-indigo-500/15 hover:text-indigo-600 dark:bg-zinc-800 dark:text-zinc-300"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          {/* Cross-Links */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                <Link2 className="h-3 w-3" /> Cross-Links
              </span>
              <button
                type="button"
                onClick={() => setLinkingFrom(node.id)}
                className="text-[10.5px] font-semibold text-violet-600 hover:underline dark:text-violet-400"
              >
                + Link node
              </button>
            </div>
            {nodeCrossLinks.length === 0 ? (
              <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                Connect related topics across branches.
              </p>
            ) : (
              <div className="space-y-1">
                {nodeCrossLinks.map((cl) => {
                  const otherId = cl.fromId === node.id ? cl.toId : cl.fromId;
                  const other = activeMap.nodes[otherId];
                  if (!other) return null;
                  return (
                    <div
                      key={cl.id}
                      className="flex items-center justify-between rounded-xl border border-violet-200/70 bg-violet-50/60 px-2 py-1 text-[11px] dark:border-violet-800/50 dark:bg-violet-950/30"
                    >
                      <span className="truncate font-medium text-violet-700 dark:text-violet-200">
                        → {other.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCrossLink(cl.id)}
                        className="ml-2 text-violet-400 hover:text-rose-500"
                        aria-label="Remove cross-link"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delete Node */}
          {node.id !== activeMap.rootId && (
            <div className="border-t border-slate-200/70 pt-3 dark:border-zinc-800">
              <button
                type="button"
                onClick={deleteSelectedNodes}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 py-1.5 text-[11.5px] font-semibold text-rose-600 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Branch
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
