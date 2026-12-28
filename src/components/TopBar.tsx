import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Command,
  Copy,
  Download,
  FileJson,
  FileText,
  GitBranch,
  Image as ImageIcon,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Moon,
  PanelRight,
  Play,
  Plus,
  Redo2,
  Search,
  Sun,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { useMindMapStore } from '../store/useMindMapStore';
import {
  exportAsJSON,
  exportAsMarkdown,
  exportAsPNG,
  exportAsSVG,
} from '../utils/exportMap';
import { validateMindMapImport } from '../utils/importExportValidation';

export const TopBar: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mapsMenuOpen, setMapsMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  const theme = useMindMapStore((s) => s.theme);
  const maps = useMindMapStore((s) => s.maps);
  const activeMapId = useMindMapStore((s) => s.activeMapId);
  const past = useMindMapStore((s) => s.past);
  const future = useMindMapStore((s) => s.future);
  const inspectorOpen = useMindMapStore((s) => s.inspectorOpen);
  const focusMode = useMindMapStore((s) => s.focusMode);

  const toggleTheme = useMindMapStore((s) => s.toggleTheme);
  const setInspectorOpen = useMindMapStore((s) => s.setInspectorOpen);
  const toggleFocusMode = useMindMapStore((s) => s.toggleFocusMode);
  const setTemplatesOpen = useMindMapStore((s) => s.setTemplatesOpen);
  const setCommandPaletteOpen = useMindMapStore((s) => s.setCommandPaletteOpen);
  const setContributorOpen = useMindMapStore((s) => s.setContributorOpen);
  const setSearchOpen = useMindMapStore((s) => s.setSearchOpen);
  const startPresentation = useMindMapStore((s) => s.startPresentation);
  const switchMap = useMindMapStore((s) => s.switchMap);
  const createMapFromBlank = useMindMapStore((s) => s.createMapFromBlank);
  const renameMap = useMindMapStore((s) => s.renameMap);
  const duplicateMap = useMindMapStore((s) => s.duplicateMap);
  const deleteMap = useMindMapStore((s) => s.deleteMap);
  const importDocument = useMindMapStore((s) => s.importDocument);
  const undo = useMindMapStore((s) => s.undo);
  const redo = useMindMapStore((s) => s.redo);
  const showToast = useMindMapStore((s) => s.showToast);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === activeMapId) ?? maps[0],
    [maps, activeMapId]
  );

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const result = validateMindMapImport(parsed);
      if (!result.ok || !result.document) {
        showToast(result.error || 'Could not import JSON file', 'error');
        return;
      }
      importDocument(result.document);
    } catch {
      showToast('Invalid JSON file. Please select a MindGrid export.', 'error');
    }
  };

  const handleExportPNG = async (scale: 2 | 3, transparent: boolean) => {
    setExportMenuOpen(false);
    try {
      await exportAsPNG(activeMap, theme, scale, transparent);
      showToast(`Exported PNG (${scale}x${transparent ? ', transparent' : ''})`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PNG export failed', 'error');
    }
  };

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between gap-2 p-3">
      {/* Left Cluster: Brand + Map Switcher */}
      <div className="pointer-events-auto relative flex items-center gap-2">
        <div className="glass-panel flex items-center gap-1 rounded-2xl px-2 py-1.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="2.6" fill="currentColor" />
              <circle cx="5" cy="6" r="1.8" />
              <circle cx="19" cy="6" r="1.8" />
              <circle cx="19" cy="18" r="1.8" />
              <circle cx="5" cy="18" r="1.8" />
              <path d="M10 10.5 6.5 7.4M14 10.5l3.5-3.1M14 13.5l3.5 3.1M10 13.5l-3.5 3.1" />
            </svg>
          </div>
          <span className="hidden pr-1 text-[13px] font-bold tracking-tight text-slate-900 sm:inline dark:text-white">
            MindGrid
          </span>

          <div className="mx-1 h-4 w-px bg-slate-200 dark:bg-zinc-700" />

          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                renameMap(activeMap.id, titleDraft);
                setEditingTitle(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  renameMap(activeMap.id, titleDraft);
                  setEditingTitle(false);
                } else if (e.key === 'Escape') {
                  setEditingTitle(false);
                }
              }}
              className="w-44 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-900 outline-none ring-2 ring-indigo-500/50 dark:bg-zinc-800 dark:text-zinc-100"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setExportMenuOpen(false);
                setMapsMenuOpen((v) => !v);
              }}
              onDoubleClick={() => {
                setTitleDraft(activeMap.title);
                setEditingTitle(true);
              }}
              title="Click to switch maps · Double-click to rename"
              className="flex max-w-[200px] items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
            >
              <span className="truncate">{activeMap.title}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </button>
          )}
        </div>

        {/* Workspace Maps Dropdown */}
        {mapsMenuOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMapsMenuOpen(false)} />
            <div className="glass-panel animate-fade-slide-up absolute left-0 top-12 z-20 w-72 rounded-2xl p-2">
              <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Workspace ({maps.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    createMapFromBlank();
                    setMapsMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-500/20 dark:bg-indigo-400/15 dark:text-indigo-300"
                >
                  <Plus className="h-3 w-3" /> New
                </button>
              </div>
              <div className="max-h-64 space-y-0.5 overflow-y-auto">
                {maps.map((m) => {
                  const isActive = m.id === activeMap.id;
                  return (
                    <div
                      key={m.id}
                      className={`group flex items-center justify-between rounded-xl px-2 py-1.5 transition-colors ${
                        isActive
                          ? 'bg-indigo-500/10 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200'
                          : 'text-slate-700 hover:bg-slate-900/5 dark:text-zinc-300 dark:hover:bg-white/5'
                      }`}
                    >
                      <button
                        type="button"
                        className="min-w-0 flex-1 text-left"
                        onClick={() => {
                          switchMap(m.id);
                          setMapsMenuOpen(false);
                        }}
                      >
                        <div className="truncate text-xs font-semibold">{m.title}</div>
                        <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                          {Object.keys(m.nodes).length} nodes
                        </div>
                      </button>
                      <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          title="Duplicate map"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateMap(m.id);
                          }}
                          className="icon-btn h-6 w-6"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title="Delete map"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMap(m.id);
                          }}
                          className="icon-btn h-6 w-6 hover:text-rose-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex gap-1.5 border-t border-slate-200/80 pt-2 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setMapsMenuOpen(false);
                    setTemplatesOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <LayoutTemplate className="h-3.5 w-3.5" /> Templates
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapsMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <Upload className="h-3.5 w-3.5" /> Import JSON
                </button>
              </div>
            </div>
          </>
        )}

        {/* Undo / Redo */}
        {!focusMode && (
          <div className="glass-panel hidden items-center gap-0.5 rounded-2xl p-1 md:flex">
            <button
              type="button"
              disabled={past.length === 0}
              onClick={undo}
              title="Undo (Ctrl/Cmd+Z)"
              aria-label="Undo"
              className="icon-btn h-7 w-7 disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={redo}
              title="Redo (Ctrl/Cmd+Shift+Z)"
              aria-label="Redo"
              className="icon-btn h-7 w-7 disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Center Cluster: Command Palette trigger */}
      {!focusMode && (
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="glass-panel pointer-events-auto hidden items-center gap-2 rounded-2xl px-3.5 py-1.5 text-xs text-slate-500 transition-all hover:text-slate-800 lg:flex dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <Command className="h-3.5 w-3.5" />
          <span>Quick actions…</span>
          <kbd className="kbd-chip ml-1">⌘K</kbd>
        </button>
      )}

      {/* Right Cluster: Tools, Export, Theme, Focus */}
      <div className="pointer-events-auto relative flex items-center gap-2">
        {!focusMode && (
          <div className="glass-panel flex items-center gap-0.5 rounded-2xl p-1">
            <button
              type="button"
              onClick={() => setTemplatesOpen(true)}
              title="Template Gallery"
              aria-label="Open template gallery"
              className="hidden h-7 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-900/5 sm:flex dark:text-zinc-200 dark:hover:bg-white/10"
            >
              <LayoutTemplate className="h-3.5 w-3.5 text-indigo-500" />
              <span>Templates</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title="Search & Filter (Ctrl/Cmd+F)"
              aria-label="Search nodes"
              className="icon-btn h-7 w-7"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={startPresentation}
              title="Presentation / Study Walkthrough"
              aria-label="Start presentation mode"
              className="icon-btn h-7 w-7 text-emerald-600 dark:text-emerald-400"
            >
              <Play className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-zinc-700" />

            {/* Export Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMapsMenuOpen(false);
                  setExportMenuOpen((v) => !v);
                }}
                aria-label="Export options"
                className="flex h-7 items-center gap-1 rounded-xl bg-indigo-600 px-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-indigo-500 active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>

              {exportMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setExportMenuOpen(false)} />
                  <div className="glass-panel animate-fade-slide-up absolute right-0 top-10 z-20 w-60 rounded-2xl p-1.5">
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      Download Map
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        exportAsJSON(activeMap);
                        showToast('Exported JSON backup', 'success');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/10"
                    >
                      <FileJson className="h-4 w-4 text-amber-500" />
                      <div>
                        <div>JSON Backup</div>
                        <div className="text-[10px] text-slate-400">Portable & re-importable</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        exportAsSVG(activeMap, theme);
                        showToast('Exported SVG vector', 'success');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/10"
                    >
                      <ImageIcon className="h-4 w-4 text-cyan-500" />
                      <div>
                        <div>SVG Vector</div>
                        <div className="text-[10px] text-slate-400">Crisp infinite scaling</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportPNG(2, false)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/10"
                    >
                      <ImageIcon className="h-4 w-4 text-indigo-500" />
                      <div>
                        <div>PNG (2× Retina)</div>
                        <div className="text-[10px] text-slate-400">Great for slides & docs</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportPNG(3, true)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/10"
                    >
                      <ImageIcon className="h-4 w-4 text-violet-500" />
                      <div>
                        <div>PNG (3× Transparent)</div>
                        <div className="text-[10px] text-slate-400">No background fill</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        exportAsMarkdown(activeMap);
                        showToast('Exported Markdown outline', 'success');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/10"
                    >
                      <FileText className="h-4 w-4 text-emerald-500" />
                      <div>
                        <div>Markdown Outline</div>
                        <div className="text-[10px] text-slate-400">Essays & revision notes</div>
                      </div>
                    </button>
                    <div className="my-1 h-px bg-slate-200/80 dark:bg-zinc-800" />
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-900/5 dark:text-zinc-300 dark:hover:bg-white/10"
                    >
                      <Upload className="h-3.5 w-3.5" /> Import JSON map…
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Utility cluster: Contributor Hub, Theme, Focus, Inspector */}
        <div className="glass-panel flex items-center gap-0.5 rounded-2xl p-1">
          {!focusMode && (
            <button
              type="button"
              onClick={() => setContributorOpen(true)}
              title="Open-Source Contributor Hub"
              aria-label="Open contributor hub"
              className="icon-btn h-7 w-7"
            >
              <GitBranch className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label="Toggle theme"
            className="icon-btn h-7 w-7"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={toggleFocusMode}
            title={focusMode ? 'Exit Focus Mode' : 'Focus / Zen Mode'}
            aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
            className={`icon-btn h-7 w-7 ${focusMode ? 'icon-btn-active' : ''}`}
          >
            {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          {!focusMode && (
            <button
              type="button"
              onClick={() => setInspectorOpen(!inspectorOpen)}
              title="Toggle Node Inspector"
              aria-label="Toggle node inspector drawer"
              className={`icon-btn h-7 w-7 ${inspectorOpen ? 'icon-btn-active' : ''}`}
            >
              <PanelRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Hidden JSON import input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportFile}
      />
    </header>
  );
};
