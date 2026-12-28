import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Download,
  FileJson,
  FileText,
  GitBranch,
  HelpCircle,
  Image as ImageIcon,
  LayoutTemplate,
  Maximize2,
  Moon,
  Network,
  Play,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import { MIND_MAP_TEMPLATES } from '../data/templates';
import { useMindMapStore } from '../store/useMindMapStore';
import {
  exportAsJSON,
  exportAsMarkdown,
  exportAsPNG,
  exportAsSVG,
} from '../utils/exportMap';

interface CommandItem {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const open = useMindMapStore((s) => s.commandPaletteOpen);
  const setOpen = useMindMapStore((s) => s.setCommandPaletteOpen);
  const theme = useMindMapStore((s) => s.theme);
  const getActiveMap = useMindMapStore((s) => s.getActiveMap);

  const addChildNode = useMindMapStore((s) => s.addChildNode);
  const addSiblingNode = useMindMapStore((s) => s.addSiblingNode);
  const runAutoLayout = useMindMapStore((s) => s.runAutoLayout);
  const toggleTheme = useMindMapStore((s) => s.toggleTheme);
  const toggleFocusMode = useMindMapStore((s) => s.toggleFocusMode);
  const setTemplatesOpen = useMindMapStore((s) => s.setTemplatesOpen);
  const setContributorOpen = useMindMapStore((s) => s.setContributorOpen);
  const setShortcutsOpen = useMindMapStore((s) => s.setShortcutsOpen);
  const setSearchOpen = useMindMapStore((s) => s.setSearchOpen);
  const startPresentation = useMindMapStore((s) => s.startPresentation);
  const createMapFromTemplate = useMindMapStore((s) => s.createMapFromTemplate);
  const createMapFromBlank = useMindMapStore((s) => s.createMapFromBlank);
  const requestCamera = useMindMapStore((s) => s.requestCamera);
  const showToast = useMindMapStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const map = getActiveMap();
    const core: CommandItem[] = [
      {
        id: 'add-child',
        label: 'Add Child Node',
        group: 'Create',
        shortcut: 'Tab',
        icon: <Plus className="h-4 w-4 text-indigo-500" />,
        run: () => addChildNode(),
      },
      {
        id: 'add-sibling',
        label: 'Add Sibling Node',
        group: 'Create',
        shortcut: '⇧Enter',
        icon: <Plus className="h-4 w-4 text-violet-500" />,
        run: () => addSiblingNode(),
      },
      {
        id: 'new-blank',
        label: 'New Blank Mind Map',
        group: 'Create',
        icon: <FileText className="h-4 w-4 text-slate-500" />,
        run: () => createMapFromBlank(),
      },
      {
        id: 'open-templates',
        label: 'Open Template Gallery (8 Starters)',
        group: 'Templates',
        icon: <LayoutTemplate className="h-4 w-4 text-indigo-500" />,
        run: () => setTemplatesOpen(true),
      },
      {
        id: 'layout-radial',
        label: 'Auto-Layout: Radial Mind Map',
        group: 'Layout',
        icon: <Compass className="h-4 w-4 text-emerald-500" />,
        run: () => runAutoLayout('radial'),
      },
      {
        id: 'layout-right',
        label: 'Auto-Layout: Left-to-Right Tree',
        group: 'Layout',
        icon: <Network className="h-4 w-4 text-cyan-500" />,
        run: () => runAutoLayout('tree-right'),
      },
      {
        id: 'layout-down',
        label: 'Auto-Layout: Top-Down Hierarchy',
        group: 'Layout',
        icon: <Network className="h-4 w-4 text-violet-500" />,
        run: () => runAutoLayout('tree-down'),
      },
      {
        id: 'layout-compact',
        label: 'Auto-Layout: Compact Spacing',
        group: 'Layout',
        icon: <Compass className="h-4 w-4 text-amber-500" />,
        run: () => runAutoLayout('compact'),
      },
      {
        id: 'fit-screen',
        label: 'Fit Entire Map to Screen',
        group: 'View',
        shortcut: '⇧1',
        icon: <Maximize2 className="h-4 w-4 text-slate-500" />,
        run: () => requestCamera('fit'),
      },
      {
        id: 'search',
        label: 'Search & Filter Nodes',
        group: 'View',
        shortcut: '⌘F',
        icon: <Search className="h-4 w-4 text-amber-500" />,
        run: () => setSearchOpen(true),
      },
      {
        id: 'present',
        label: 'Start Presentation / Study Walkthrough',
        group: 'View',
        icon: <Play className="h-4 w-4 text-emerald-500" />,
        run: () => startPresentation(),
      },
      {
        id: 'focus',
        label: 'Toggle Focus / Zen Mode',
        group: 'View',
        icon: <Maximize2 className="h-4 w-4 text-indigo-500" />,
        run: () => toggleFocusMode(),
      },
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        group: 'View',
        icon: theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />,
        run: () => toggleTheme(),
      },
      {
        id: 'exp-json',
        label: 'Export as JSON Backup',
        group: 'Export',
        icon: <FileJson className="h-4 w-4 text-amber-500" />,
        run: () => {
          exportAsJSON(map);
          showToast('Exported JSON backup', 'success');
        },
      },
      {
        id: 'exp-svg',
        label: 'Export as SVG Vector',
        group: 'Export',
        icon: <ImageIcon className="h-4 w-4 text-cyan-500" />,
        run: () => {
          exportAsSVG(map, theme);
          showToast('Exported SVG vector', 'success');
        },
      },
      {
        id: 'exp-png',
        label: 'Export as PNG (2× Retina)',
        group: 'Export',
        icon: <Download className="h-4 w-4 text-indigo-500" />,
        run: () => {
          void exportAsPNG(map, theme, 2, false);
          showToast('Exported PNG (2×)', 'success');
        },
      },
      {
        id: 'exp-md',
        label: 'Export as Markdown Outline',
        group: 'Export',
        icon: <FileText className="h-4 w-4 text-emerald-500" />,
        run: () => {
          exportAsMarkdown(map);
          showToast('Exported Markdown outline', 'success');
        },
      },
      {
        id: 'contributor',
        label: 'Open Contributor Hub & Good First Issues',
        group: 'Open Source',
        icon: <GitBranch className="h-4 w-4 text-emerald-500" />,
        run: () => setContributorOpen(true),
      },
      {
        id: 'shortcuts',
        label: 'View Keyboard Shortcuts',
        group: 'Help',
        shortcut: '?',
        icon: <HelpCircle className="h-4 w-4 text-slate-500" />,
        run: () => setShortcutsOpen(true),
      },
    ];

    const templateCommands: CommandItem[] = MIND_MAP_TEMPLATES.map((tpl) => ({
      id: `tpl-${tpl.id}`,
      label: `Template: ${tpl.title}`,
      group: 'Templates',
      icon: <LayoutTemplate className="h-4 w-4 text-violet-500" />,
      run: () => createMapFromTemplate(tpl.id),
    }));

    return [...core, ...templateCommands];
  }, [
    getActiveMap,
    theme,
    addChildNode,
    addSiblingNode,
    runAutoLayout,
    toggleTheme,
    toggleFocusMode,
    setTemplatesOpen,
    setContributorOpen,
    setShortcutsOpen,
    setSearchOpen,
    startPresentation,
    createMapFromTemplate,
    createMapFromBlank,
    requestCamera,
    showToast,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  if (!open) return null;

  const execute = (item: CommandItem | undefined) => {
    if (!item) return;
    setOpen(false);
    item.run();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={() => setOpen(false)}
    >
      <div
        className="glass-panel animate-fade-slide-up w-full max-w-xl overflow-hidden rounded-3xl bg-white/95 dark:bg-zinc-900/95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3.5 dark:border-zinc-800">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                execute(filtered[activeIndex]);
              } else if (e.key === 'Escape') {
                setOpen(false);
              }
            }}
            placeholder="Type a command, layout, template, or export…"
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-zinc-100"
          />
          <kbd className="kbd-chip">Esc</kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No commands matching “{query}”
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => execute(item)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                  idx === activeIndex
                    ? 'bg-indigo-500/[0.12] text-indigo-700 dark:text-indigo-200'
                    : 'text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span className="font-medium">{item.label}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-400 dark:bg-zinc-800 dark:text-zinc-500">
                    {item.group}
                  </span>
                </span>
                {item.shortcut && <kbd className="kbd-chip">{item.shortcut}</kbd>}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
