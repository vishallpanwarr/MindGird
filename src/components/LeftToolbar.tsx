import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Compass,
  CornerDownRight,
  Expand,
  FoldVertical,
  Grid,
  HelpCircle,
  LayoutGrid,
  Link2,
  Map,
  Minimize,
  Minus,
  MoveRight,
  Network,
  Plus,
  Spline,
  UnfoldVertical,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EdgeStyle, LayoutMode } from '../types/mindmap';
import { useMindMapStore } from '../store/useMindMapStore';

export const LeftToolbar: React.FC = () => {
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [edgeOpen, setEdgeOpen] = useState(false);

  const maps = useMindMapStore((s) => s.maps);
  const activeMapId = useMindMapStore((s) => s.activeMapId);
  const linkingFromId = useMindMapStore((s) => s.linkingFromId);
  const selectedIds = useMindMapStore((s) => s.selectedIds);
  const focusMode = useMindMapStore((s) => s.focusMode);

  const addChildNode = useMindMapStore((s) => s.addChildNode);
  const addSiblingNode = useMindMapStore((s) => s.addSiblingNode);
  const setLinkingFrom = useMindMapStore((s) => s.setLinkingFrom);
  const runAutoLayout = useMindMapStore((s) => s.runAutoLayout);
  const setEdgeStyle = useMindMapStore((s) => s.setEdgeStyle);
  const updateSettings = useMindMapStore((s) => s.updateSettings);
  const expandAll = useMindMapStore((s) => s.expandAll);
  const collapseLevelTwo = useMindMapStore((s) => s.collapseLevelTwo);
  const requestCamera = useMindMapStore((s) => s.requestCamera);
  const setShortcutsOpen = useMindMapStore((s) => s.setShortcutsOpen);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === activeMapId) ?? maps[0],
    [maps, activeMapId]
  );

  if (focusMode) return null;

  const layoutOptions: Array<{ mode: LayoutMode; label: string; icon: React.ReactNode }> = [
    { mode: 'radial', label: 'Radial Mind Map', icon: <Compass className="h-3.5 w-3.5" /> },
    { mode: 'tree-right', label: 'Left → Right Tree', icon: <MoveRight className="h-3.5 w-3.5" /> },
    { mode: 'tree-down', label: 'Top-Down Hierarchy', icon: <Network className="h-3.5 w-3.5" /> },
    { mode: 'compact', label: 'Compact Spacing', icon: <Minimize className="h-3.5 w-3.5" /> },
  ];

  const edgeOptions: Array<{ style: EdgeStyle; label: string; icon: React.ReactNode }> = [
    { style: 'bezier', label: 'Curved Bezier', icon: <Spline className="h-3.5 w-3.5" /> },
    { style: 'elbow', label: 'Orthogonal Elbow', icon: <CornerDownRight className="h-3.5 w-3.5" /> },
    { style: 'straight', label: 'Straight Line', icon: <Minus className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside
      aria-label="Canvas tools"
      className="glass-panel absolute left-3 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-1 rounded-2xl p-1.5"
    >
      <button
        type="button"
        onClick={() => addChildNode()}
        title="Add Child Node (Tab)"
        aria-label="Add child node"
        className="icon-btn bg-indigo-500/10 text-indigo-600 hover:bg-indigo-500/20 dark:bg-indigo-400/15 dark:text-indigo-300"
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => addSiblingNode()}
        title="Add Sibling Node (Shift+Enter)"
        aria-label="Add sibling node"
        className="icon-btn"
      >
        <CornerDownRight className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => {
          const source = selectedIds[0] ?? activeMap.rootId;
          setLinkingFrom(linkingFromId ? null : source);
        }}
        title="Create Cross-Link"
        aria-label="Toggle cross-link creation mode"
        className={`icon-btn ${linkingFromId ? 'icon-btn-active' : ''}`}
      >
        <Link2 className="h-4 w-4" />
      </button>

      <div className="my-0.5 h-px w-5 bg-slate-200 dark:bg-zinc-700" />

      {/* Auto Layout Picker */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setEdgeOpen(false);
            setLayoutOpen((v) => !v);
          }}
          title="Auto-Layout Engine"
          aria-label="Choose auto-layout"
          className={`icon-btn ${layoutOpen ? 'icon-btn-active' : ''}`}
        >
          <LayoutGrid className="h-4 w-4" />
        </button>
        {layoutOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setLayoutOpen(false)} />
            <div className="glass-panel animate-fade-slide-up absolute left-11 top-0 z-20 w-48 rounded-2xl p-1.5">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Auto-Layout
              </div>
              {layoutOptions.map((opt) => (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => {
                    runAutoLayout(opt.mode);
                    setLayoutOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    activeMap.settings.layoutMode === opt.mode
                      ? 'bg-indigo-500/[0.12] text-indigo-600 dark:text-indigo-300'
                      : 'text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/10'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Connector Style Picker */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setLayoutOpen(false);
            setEdgeOpen((v) => !v);
          }}
          title="Connector Style & Arrows"
          aria-label="Connector style options"
          className={`icon-btn ${edgeOpen ? 'icon-btn-active' : ''}`}
        >
          <Spline className="h-4 w-4" />
        </button>
        {edgeOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setEdgeOpen(false)} />
            <div className="glass-panel animate-fade-slide-up absolute left-11 top-0 z-20 w-48 rounded-2xl p-1.5">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Connectors
              </div>
              {edgeOptions.map((opt) => (
                <button
                  key={opt.style}
                  type="button"
                  onClick={() => {
                    setEdgeStyle(opt.style);
                    setEdgeOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    activeMap.settings.edgeStyle === opt.style
                      ? 'bg-indigo-500/[0.12] text-indigo-600 dark:text-indigo-300'
                      : 'text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/10'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
              <div className="my-1 h-px bg-slate-200 dark:bg-zinc-800" />
              <button
                type="button"
                onClick={() => updateSettings({ showArrows: !activeMap.settings.showArrows })}
                className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-900/5 dark:text-zinc-200 dark:hover:bg-white/10"
              >
                <span className="flex items-center gap-2">
                  <ArrowRight className="h-3.5 w-3.5" /> Directional Arrows
                </span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    activeMap.settings.showArrows ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-zinc-600'
                  }`}
                />
              </button>
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={expandAll}
        title="Expand All Subtrees"
        aria-label="Expand all subtrees"
        className="icon-btn"
      >
        <UnfoldVertical className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={collapseLevelTwo}
        title="Collapse Secondary Branches"
        aria-label="Collapse secondary branches"
        className="icon-btn"
      >
        <FoldVertical className="h-4 w-4" />
      </button>

      <div className="my-0.5 h-px w-5 bg-slate-200 dark:bg-zinc-700" />

      <button
        type="button"
        onClick={() => requestCamera('zoom-to', { zoom: Math.min(2.2, activeMap.viewport.zoom + 0.2) })}
        title="Zoom In"
        aria-label="Zoom in"
        className="icon-btn"
      >
        <ZoomIn className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => requestCamera('zoom-to', { zoom: Math.max(0.3, activeMap.viewport.zoom - 0.2) })}
        title="Zoom Out"
        aria-label="Zoom out"
        className="icon-btn"
      >
        <ZoomOut className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => requestCamera('fit')}
        title="Fit Map to Screen (Shift+1)"
        aria-label="Fit map to screen"
        className="icon-btn"
      >
        <Expand className="h-4 w-4" />
      </button>

      <div className="my-0.5 h-px w-5 bg-slate-200 dark:bg-zinc-700" />

      <button
        type="button"
        onClick={() => updateSettings({ showGrid: !activeMap.settings.showGrid })}
        title="Toggle Dot Grid"
        aria-label="Toggle dot grid"
        className={`icon-btn ${activeMap.settings.showGrid ? 'icon-btn-active' : ''}`}
      >
        <Grid className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => updateSettings({ showMinimap: !activeMap.settings.showMinimap })}
        title="Toggle Minimap Radar"
        aria-label="Toggle minimap"
        className={`icon-btn ${activeMap.settings.showMinimap ? 'icon-btn-active' : ''}`}
      >
        <Map className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => setShortcutsOpen(true)}
        title="Keyboard Shortcuts (?)"
        aria-label="Open keyboard shortcuts"
        className="icon-btn"
      >
        <HelpCircle className="h-4 w-4" />
      </button>
    </aside>
  );
};
