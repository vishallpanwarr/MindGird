import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronRight,
  FileText,
  Link2,
  Plus,
} from 'lucide-react';
import { ACCENT_PALETTE, MindNodeData, TAG_META } from '../types/mindmap';
import { estimateNodeSize } from '../utils/layout';

interface MindNodeProps {
  node: MindNodeData;
  isRoot: boolean;
  selected: boolean;
  isEditing: boolean;
  isLinkingSource: boolean;
  isLinkingMode: boolean;
  isSearchMatch: boolean;
  isDimmed: boolean;
  isPresentingActive: boolean;
  compact: boolean;
  hiddenDescendantCount: number;
  hasChildren: boolean;
  onPointerDown: (e: React.PointerEvent, nodeId: string) => void;
  onMouseEnter: (nodeId: string) => void;
  onMouseLeave: () => void;
  onDoubleClick: (nodeId: string) => void;
  onCommitEdit: (nodeId: string, title: string) => void;
  onCancelEdit: () => void;
  onToggleCollapse: (nodeId: string) => void;
  onAddChild: (nodeId: string) => void;
  onClickLinkTarget: (nodeId: string) => void;
}

export const MindNode: React.FC<MindNodeProps> = React.memo(
  ({
    node,
    isRoot,
    selected,
    isEditing,
    isLinkingSource,
    isLinkingMode,
    isSearchMatch,
    isDimmed,
    isPresentingActive,
    compact,
    hiddenDescendantCount,
    hasChildren,
    onPointerDown,
    onMouseEnter,
    onMouseLeave,
    onDoubleClick,
    onCommitEdit,
    onCancelEdit,
    onToggleCollapse,
    onAddChild,
    onClickLinkTarget,
  }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [draftTitle, setDraftTitle] = useState(node.title);

    useEffect(() => {
      if (isEditing) {
        setDraftTitle(node.title);
        window.requestAnimationFrame(() => {
          inputRef.current?.focus();
          inputRef.current?.select();
        });
      }
    }, [isEditing, node.title]);

    const accent = ACCENT_PALETTE[node.accent];
    const size = estimateNodeSize(node, isRoot, compact);
    const doneCount = node.checklist.filter((c) => c.done).length;
    const totalChecks = node.checklist.length;
    const tagInfo = node.tag ? TAG_META[node.tag] : null;

    const commit = () => {
      const trimmed = draftTitle.trim();
      onCommitEdit(node.id, trimmed || node.title);
    };

    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`${node.title}${tagInfo ? `, tag ${tagInfo.label}` : ''}${
          node.collapsed ? `, collapsed with ${hiddenDescendantCount} hidden items` : ''
        }`}
        aria-selected={selected}
        data-node-id={node.id}
        onPointerDown={(e) => {
          if (isLinkingMode && !isLinkingSource) {
            e.stopPropagation();
            onClickLinkTarget(node.id);
            return;
          }
          onPointerDown(e, node.id);
        }}
        onMouseEnter={() => onMouseEnter(node.id)}
        onMouseLeave={onMouseLeave}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onDoubleClick(node.id);
        }}
        onKeyDown={(e) => {
          if (isEditing) return;
          if (e.key === ' ') {
            e.preventDefault();
            onDoubleClick(node.id);
          }
        }}
        style={{
          transform: `translate3d(${node.x - size.width / 2}px, ${node.y - size.height / 2}px, 0)`,
          width: size.width,
        }}
        className={[
          'group absolute left-0 top-0 select-none rounded-2xl transition-[box-shadow,opacity,filter,border-color] duration-200',
          'animate-node-in focus-visible:outline-none',
          isDimmed ? 'opacity-25 grayscale-[45%]' : 'opacity-100',
          isLinkingMode && !isLinkingSource
            ? 'cursor-crosshair hover:ring-2 hover:ring-violet-500/80'
            : 'cursor-grab active:cursor-grabbing',
          isRoot
            ? 'px-4 py-3 text-white shadow-node-hover dark:shadow-node-dark-hover'
            : 'border bg-white/95 px-3.5 py-2.5 text-slate-900 shadow-node backdrop-blur-sm hover:-translate-y-px hover:shadow-node-hover dark:bg-zinc-900/95 dark:text-zinc-100 dark:shadow-node-dark dark:hover:shadow-node-dark-hover',
          !isRoot && accent.border,
          selected ? 'z-20 animate-ring-pulse' : 'z-10',
          isSearchMatch ? 'ring-2 ring-amber-400 ring-offset-2 dark:ring-offset-zinc-950' : '',
          isLinkingSource ? 'ring-2 ring-violet-500 ring-offset-2 dark:ring-offset-zinc-950' : '',
          isPresentingActive ? 'z-30 scale-[1.06] ring-4 ring-indigo-500/60' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/* Root solid accent surface */}
        {isRoot && (
          <div
            className="pointer-events-none absolute inset-0 rounded-2xl"
            style={{
              background: `linear-gradient(135deg, ${accent.hex}, ${accent.hex}dd)`,
              boxShadow: `0 12px 30px -10px ${accent.hex}88`,
            }}
          />
        )}

        {/* Non-root left accent stripe */}
        {!isRoot && (
          <span
            aria-hidden="true"
            className="absolute bottom-2.5 left-0 top-2.5 w-1 rounded-r-full"
            style={{ backgroundColor: accent.hex }}
          />
        )}

        <div className="relative z-10 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            {node.emoji && (
              <span
                className="shrink-0 text-[15px] leading-none"
                aria-hidden="true"
              >
                {node.emoji}
              </span>
            )}

            {isEditing ? (
              <input
                ref={inputRef}
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commit();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    onCancelEdit();
                  }
                }}
                onBlur={commit}
                className={[
                  'w-full rounded-md px-1.5 py-0.5 text-[13px] font-semibold outline-none ring-2 ring-indigo-500/50',
                  isRoot
                    ? 'bg-white/20 text-white placeholder-white/70'
                    : 'bg-slate-100 text-slate-900 dark:bg-zinc-800 dark:text-zinc-100',
                ].join(' ')}
              />
            ) : (
              <span
                className={[
                  'flex-1 break-words leading-snug',
                  isRoot ? 'text-[14.5px] font-bold tracking-tight' : 'text-[13px] font-semibold',
                  compact && !isRoot ? 'text-[12px]' : '',
                ].join(' ')}
              >
                {node.title}
              </span>
            )}

            {isLinkingSource && (
              <Link2 className="h-3.5 w-3.5 shrink-0 text-violet-500 animate-pulse" />
            )}
          </div>

          {/* Metadata row: status tag, checklist progress, note icon */}
          {(tagInfo || totalChecks > 0 || node.note.trim().length > 0) && !isRoot && (
            <div className="flex flex-wrap items-center gap-1.5">
              {tagInfo && (
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${tagInfo.className}`}
                >
                  {tagInfo.label}
                </span>
              )}
              {totalChecks > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                  <CheckSquare className="h-2.5 w-2.5" />
                  {doneCount}/{totalChecks}
                </span>
              )}
              {node.note.trim().length > 0 && (
                <span
                  title="Has notes"
                  className="inline-flex items-center text-slate-400 dark:text-zinc-500"
                >
                  <FileText className="h-3 w-3" />
                </span>
              )}
            </div>
          )}

          {/* Subtle mini checklist preview when not compact */}
          {!compact && !isRoot && node.checklist.length > 0 && (
            <div className="mt-0.5 flex flex-col gap-0.5 border-t border-slate-100 pt-1.5 dark:border-zinc-800">
              {node.checklist.slice(0, 2).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-zinc-400"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-sm border ${
                      item.done
                        ? 'border-emerald-500 bg-emerald-500'
                        : 'border-slate-300 dark:border-zinc-600'
                    }`}
                  />
                  <span className={`truncate ${item.done ? 'line-through opacity-60' : ''}`}>
                    {item.text}
                  </span>
                </div>
              ))}
              {node.checklist.length > 2 && (
                <span className="text-[9.5px] text-slate-400 dark:text-zinc-500">
                  +{node.checklist.length - 2} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Quick add-child button (appears on hover/select) */}
        {!isEditing && !isLinkingMode && (
          <button
            type="button"
            aria-label={`Add child node to ${node.title}`}
            title="Add child (Tab)"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onAddChild(node.id);
            }}
            className="absolute -right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 opacity-0 shadow-sm transition-all hover:scale-110 hover:border-indigo-400 hover:text-indigo-600 group-hover:opacity-100 focus-visible:opacity-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
          >
            <Plus className="h-3 w-3" />
          </button>
        )}

        {/* Collapse / expand badge with hidden descendant counter */}
        {hasChildren && (
          <button
            type="button"
            aria-label={
              node.collapsed
                ? `Expand ${hiddenDescendantCount} hidden nodes`
                : 'Collapse subtree'
            }
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }}
            className={[
              'absolute -bottom-2.5 left-1/2 flex h-5 -translate-x-1/2 items-center gap-0.5 rounded-full border px-1.5 text-[10px] font-semibold shadow-sm transition-all',
              node.collapsed
                ? 'border-indigo-300 bg-indigo-600 text-white opacity-100 dark:border-indigo-500 dark:bg-indigo-500'
                : 'border-slate-200 bg-white text-slate-500 opacity-0 hover:text-slate-900 group-hover:opacity-100 focus-visible:opacity-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
            ].join(' ')}
          >
            {node.collapsed ? (
              <span>{hiddenDescendantCount}</span>
            ) : (
              <ChevronRight className="h-3 w-3 rotate-90" />
            )}
          </button>
        )}
      </div>
    );
  }
);

MindNode.displayName = 'MindNode';
