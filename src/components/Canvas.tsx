import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignStartHorizontal,
  ChevronDown,
  ChevronUp,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCENT_PALETTE,
  MindNodeData,
  NodeAccent,
  NodeTag,
  TAG_META,
  ViewportState,
} from '../types/mindmap';
import { useMindMapStore } from '../store/useMindMapStore';
import {
  computeBounds,
  countDescendants,
  estimateNodeSize,
  getChildrenMap,
  getHiddenNodeIds,
} from '../utils/layout';
import { ConnectorLayer } from './ConnectorLayer';
import { MindNode } from './MindNode';
import { Minimap } from './Minimap';

interface MarqueeBox {
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2.4;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export const Canvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1200, height: 800 });

  // Live store selectors
  const maps = useMindMapStore((s) => s.maps);
  const activeMapId = useMindMapStore((s) => s.activeMapId);
  const selectedIds = useMindMapStore((s) => s.selectedIds);
  const editingNodeId = useMindMapStore((s) => s.editingNodeId);
  const linkingFromId = useMindMapStore((s) => s.linkingFromId);
  const focusMode = useMindMapStore((s) => s.focusMode);
  const searchOpen = useMindMapStore((s) => s.searchOpen);
  const searchQuery = useMindMapStore((s) => s.searchQuery);
  const searchTagFilter = useMindMapStore((s) => s.searchTagFilter);
  const searchMatchIndex = useMindMapStore((s) => s.searchMatchIndex);
  const presenting = useMindMapStore((s) => s.presenting);
  const presentationOrder = useMindMapStore((s) => s.presentationOrder);
  const presentationIndex = useMindMapStore((s) => s.presentationIndex);
  const cameraRequest = useMindMapStore((s) => s.cameraRequest);

  const selectNodes = useMindMapStore((s) => s.selectNodes);
  const clearSelection = useMindMapStore((s) => s.clearSelection);
  const startEditing = useMindMapStore((s) => s.startEditing);
  const stopEditing = useMindMapStore((s) => s.stopEditing);
  const updateNode = useMindMapStore((s) => s.updateNode);
  const addChildNode = useMindMapStore((s) => s.addChildNode);
  const toggleCollapse = useMindMapStore((s) => s.toggleCollapse);
  const moveNodesCommit = useMindMapStore((s) => s.moveNodesCommit);
  const addCrossLink = useMindMapStore((s) => s.addCrossLink);
  const removeCrossLink = useMindMapStore((s) => s.removeCrossLink);
  const updateViewport = useMindMapStore((s) => s.updateViewport);
  const clearCameraRequest = useMindMapStore((s) => s.clearCameraRequest);
  const setSearchOpen = useMindMapStore((s) => s.setSearchOpen);
  const setSearchQuery = useMindMapStore((s) => s.setSearchQuery);
  const setSearchTagFilter = useMindMapStore((s) => s.setSearchTagFilter);
  const cycleSearchMatch = useMindMapStore((s) => s.cycleSearchMatch);
  const bulkSetAccent = useMindMapStore((s) => s.bulkSetAccent);
  const deleteSelectedNodes = useMindMapStore((s) => s.deleteSelectedNodes);
  const alignSelected = useMindMapStore((s) => s.alignSelected);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === activeMapId) ?? maps[0],
    [maps, activeMapId]
  );

  // Smooth rAF camera state (interpolates toward target)
  const [viewport, setViewport] = useState<ViewportState>({
    x: 400,
    y: 320,
    zoom: 0.9,
  });
  const currentVpRef = useRef<ViewportState>(viewport);
  const targetVpRef = useRef<ViewportState>(viewport);
  const velocityRef = useRef({ vx: 0, vy: 0 });
  const rafRef = useRef<number | null>(null);
  const persistVpTimerRef = useRef<number | null>(null);

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [dragPositions, setDragPositions] = useState<Record<string, { x: number; y: number }> | null>(null);
  const [marquee, setMarquee] = useState<MarqueeBox | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);

  const panStateRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
    lastTime: number;
  }>({ active: false, lastX: 0, lastY: 0, lastTime: 0 });

  const nodeDragRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    origins: Record<string, { x: number; y: number }>;
    moved: boolean;
  }>({ active: false, startClientX: 0, startClientY: 0, origins: {}, moved: false });

  // Measure container dynamically
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track Spacebar for temporary hand pan tool
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const scheduleVpPersist = useCallback(
    (vp: ViewportState) => {
      if (persistVpTimerRef.current !== null) {
        window.clearTimeout(persistVpTimerRef.current);
      }
      persistVpTimerRef.current = window.setTimeout(() => {
        updateViewport(vp);
      }, 300);
    },
    [updateViewport]
  );

  // Start or keep the smooth camera interpolation + inertia loop alive
  const startCameraLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      const curr = currentVpRef.current;
      const target = targetVpRef.current;
      const vel = velocityRef.current;

      // Apply pan inertia when not dragging
      if (!panStateRef.current.active && (Math.abs(vel.vx) > 0.15 || Math.abs(vel.vy) > 0.15)) {
        target.x += vel.vx;
        target.y += vel.vy;
        vel.vx *= 0.9;
        vel.vy *= 0.9;
      } else if (!panStateRef.current.active) {
        vel.vx = 0;
        vel.vy = 0;
      }

      const lerp = 0.22;
      const dx = target.x - curr.x;
      const dy = target.y - curr.y;
      const dz = target.zoom - curr.zoom;

      if (
        Math.abs(dx) < 0.2 &&
        Math.abs(dy) < 0.2 &&
        Math.abs(dz) < 0.001 &&
        Math.abs(vel.vx) < 0.15 &&
        Math.abs(vel.vy) < 0.15
      ) {
        currentVpRef.current = { ...target };
        setViewport({ ...target });
        scheduleVpPersist({ ...target });
        rafRef.current = null;
        return;
      }

      const next: ViewportState = {
        x: curr.x + dx * lerp,
        y: curr.y + dy * lerp,
        zoom: curr.zoom + dz * lerp,
      };
      currentVpRef.current = next;
      setViewport(next);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [scheduleVpPersist]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (persistVpTimerRef.current !== null) window.clearTimeout(persistVpTimerRef.current);
    };
  }, []);

  const hiddenIds = useMemo(
    () => getHiddenNodeIds(activeMap.nodes, activeMap.rootId),
    [activeMap.nodes, activeMap.rootId]
  );

  const childrenMap = useMemo(() => getChildrenMap(activeMap.nodes), [activeMap.nodes]);

  // Execute camera requests (fit, center node, zoom-to, reset)
  useEffect(() => {
    if (!cameraRequest || size.width < 100) return;

    if (cameraRequest.type === 'fit') {
      const bounds = computeBounds(
        activeMap.nodes,
        activeMap.rootId,
        activeMap.settings.compactMode,
        hiddenIds
      );
      const pad = 110;
      const zoomX = size.width / Math.max(240, bounds.width + pad * 2);
      const zoomY = size.height / Math.max(200, bounds.height + pad * 2);
      const zoom = clamp(Math.min(zoomX, zoomY, 1.05), 0.32, 1.4);
      targetVpRef.current = {
        x: size.width / 2 - bounds.centerX * zoom,
        y: size.height / 2 - bounds.centerY * zoom,
        zoom,
      };
      velocityRef.current = { vx: 0, vy: 0 };
      startCameraLoop();
    } else if (cameraRequest.type === 'center-node' && cameraRequest.nodeId) {
      const node = activeMap.nodes[cameraRequest.nodeId];
      if (node) {
        const zoom = cameraRequest.zoom
          ? clamp(cameraRequest.zoom, MIN_ZOOM, MAX_ZOOM)
          : currentVpRef.current.zoom;
        targetVpRef.current = {
          x: size.width / 2 - node.x * zoom,
          y: size.height / 2 - node.y * zoom,
          zoom,
        };
        velocityRef.current = { vx: 0, vy: 0 };
        startCameraLoop();
      }
    } else if (cameraRequest.type === 'zoom-to' && cameraRequest.zoom) {
      const nextZoom = clamp(cameraRequest.zoom, MIN_ZOOM, MAX_ZOOM);
      const cx = size.width / 2;
      const cy = size.height / 2;
      const curr = targetVpRef.current;
      const worldX = (cx - curr.x) / curr.zoom;
      const worldY = (cy - curr.y) / curr.zoom;
      targetVpRef.current = {
        x: cx - worldX * nextZoom,
        y: cy - worldY * nextZoom,
        zoom: nextZoom,
      };
      startCameraLoop();
    } else if (cameraRequest.type === 'reset') {
      const root = activeMap.nodes[activeMap.rootId];
      targetVpRef.current = {
        x: size.width / 2 - (root?.x ?? 0),
        y: size.height / 2 - (root?.y ?? 0),
        zoom: 1,
      };
      velocityRef.current = { vx: 0, vy: 0 };
      startCameraLoop();
    }

    clearCameraRequest();
  }, [
    cameraRequest,
    size.width,
    size.height,
    activeMap.nodes,
    activeMap.rootId,
    activeMap.settings.compactMode,
    hiddenIds,
    startCameraLoop,
    clearCameraRequest,
  ]);

  // Cursor-anchored wheel zoom & trackpad pan
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      velocityRef.current = { vx: 0, vy: 0 };

      if (e.ctrlKey || e.metaKey) {
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const curr = targetVpRef.current;
        const factor = Math.exp(-e.deltaY * 0.0022);
        const nextZoom = clamp(curr.zoom * factor, MIN_ZOOM, MAX_ZOOM);
        const worldX = (cursorX - curr.x) / curr.zoom;
        const worldY = (cursorY - curr.y) / curr.zoom;
        targetVpRef.current = {
          x: cursorX - worldX * nextZoom,
          y: cursorY - worldY * nextZoom,
          zoom: nextZoom,
        };
      } else {
        targetVpRef.current = {
          ...targetVpRef.current,
          x: targetVpRef.current.x - e.deltaX,
          y: targetVpRef.current.y - e.deltaY,
        };
      }
      startCameraLoop();
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [startCameraLoop]);

  // Merge live dragged coordinates with stored coordinates
  const effectiveNodes = useMemo<Record<string, MindNodeData>>(() => {
    if (!dragPositions) return activeMap.nodes;
    const merged: Record<string, MindNodeData> = { ...activeMap.nodes };
    for (const [id, pos] of Object.entries(dragPositions)) {
      if (merged[id]) {
        merged[id] = { ...merged[id], x: pos.x, y: pos.y };
      }
    }
    return merged;
  }, [activeMap.nodes, dragPositions]);

  // Search matching
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtering = q.length > 0 || searchTagFilter !== 'all';
    if (!filtering) return { active: false, set: new Set<string>(), list: [] as MindNodeData[] };

    const list = Object.values(activeMap.nodes).filter((n) => {
      const tagOk = searchTagFilter === 'all' || n.tag === searchTagFilter;
      const textOk =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.note.toLowerCase().includes(q) ||
        n.checklist.some((c) => c.text.toLowerCase().includes(q));
      return tagOk && textOk;
    });
    return { active: true, set: new Set(list.map((n) => n.id)), list };
  }, [activeMap.nodes, searchQuery, searchTagFilter]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const presentingNodeId = presenting ? presentationOrder[presentationIndex] : null;

  // Canvas pointer handlers (pan vs drag-box marquee)
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.canvasBg) return;

    const isMiddle = e.button === 1;
    const shouldPan = isMiddle || spacePressed || e.altKey;

    if (shouldPan) {
      e.currentTarget.setPointerCapture(e.pointerId);
      panStateRef.current = {
        active: true,
        lastX: e.clientX,
        lastY: e.clientY,
        lastTime: performance.now(),
      };
      velocityRef.current = { vx: 0, vy: 0 };
      return;
    }

    if (e.button === 0) {
      if (editingNodeId) stopEditing();
      if (!e.shiftKey) clearSelection();
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      e.currentTarget.setPointerCapture(e.pointerId);
      setMarquee({ startX: sx, startY: sy, currX: sx, currY: sy });
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // Active node dragging
    if (nodeDragRef.current.active) {
      const dx = (e.clientX - nodeDragRef.current.startClientX) / currentVpRef.current.zoom;
      const dy = (e.clientY - nodeDragRef.current.startClientY) / currentVpRef.current.zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) nodeDragRef.current.moved = true;
      const next: Record<string, { x: number; y: number }> = {};
      for (const [id, origin] of Object.entries(nodeDragRef.current.origins)) {
        next[id] = { x: origin.x + dx, y: origin.y + dy };
      }
      setDragPositions(next);
      return;
    }

    // Active canvas panning with momentum sampling
    if (panStateRef.current.active) {
      const now = performance.now();
      const dx = e.clientX - panStateRef.current.lastX;
      const dy = e.clientY - panStateRef.current.lastY;
      const dt = Math.max(8, now - panStateRef.current.lastTime);
      targetVpRef.current = {
        ...targetVpRef.current,
        x: targetVpRef.current.x + dx,
        y: targetVpRef.current.y + dy,
      };
      velocityRef.current = {
        vx: (dx / dt) * 14,
        vy: (dy / dt) * 14,
      };
      panStateRef.current.lastX = e.clientX;
      panStateRef.current.lastY = e.clientY;
      panStateRef.current.lastTime = now;
      startCameraLoop();
      return;
    }

    // Active marquee drag selection
    if (marquee && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setMarquee({
        ...marquee,
        currX: e.clientX - rect.left,
        currY: e.clientY - rect.top,
      });
    }
  };

  const handleCanvasPointerUp = () => {
    if (nodeDragRef.current.active) {
      if (nodeDragRef.current.moved && dragPositions) {
        moveNodesCommit(dragPositions);
      }
      nodeDragRef.current.active = false;
      setDragPositions(null);
      return;
    }

    if (panStateRef.current.active) {
      panStateRef.current.active = false;
      startCameraLoop();
      return;
    }

    if (marquee) {
      const minX = Math.min(marquee.startX, marquee.currX);
      const maxX = Math.max(marquee.startX, marquee.currX);
      const minY = Math.min(marquee.startY, marquee.currY);
      const maxY = Math.max(marquee.startY, marquee.currY);

      if (maxX - minX > 6 || maxY - minY > 6) {
        const vp = currentVpRef.current;
        const wMinX = (minX - vp.x) / vp.zoom;
        const wMaxX = (maxX - vp.x) / vp.zoom;
        const wMinY = (minY - vp.y) / vp.zoom;
        const wMaxY = (maxY - vp.y) / vp.zoom;

        const hits = Object.values(activeMap.nodes)
          .filter((n) => !hiddenIds.has(n.id))
          .filter((n) => {
            const s = estimateNodeSize(n, n.id === activeMap.rootId, activeMap.settings.compactMode);
            return (
              n.x + s.width / 2 >= wMinX &&
              n.x - s.width / 2 <= wMaxX &&
              n.y + s.height / 2 >= wMinY &&
              n.y - s.height / 2 <= wMaxY
            );
          })
          .map((n) => n.id);

        if (hits.length > 0) selectNodes(hits, false);
      }
      setMarquee(null);
    }
  };

  const handleNodePointerDown = useCallback(
    (e: React.PointerEvent, nodeId: string) => {
      if (e.button !== 0 || spacePressed) return;
      e.stopPropagation();

      if (e.shiftKey) {
        selectNodes([nodeId], true);
        return;
      }

      const idsToDrag = selectedIds.includes(nodeId) ? selectedIds : [nodeId];
      if (!selectedIds.includes(nodeId)) {
        selectNodes([nodeId], false);
      }

      const origins: Record<string, { x: number; y: number }> = {};
      for (const id of idsToDrag) {
        const n = activeMap.nodes[id];
        if (n) origins[id] = { x: n.x, y: n.y };
      }

      nodeDragRef.current = {
        active: true,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origins,
        moved: false,
      };
    },
    [spacePressed, selectedIds, activeMap.nodes, selectNodes]
  );

  const handlePanToWorld = useCallback(
    (wx: number, wy: number) => {
      const zoom = targetVpRef.current.zoom;
      targetVpRef.current = {
        x: size.width / 2 - wx * zoom,
        y: size.height / 2 - wy * zoom,
        zoom,
      };
      velocityRef.current = { vx: 0, vy: 0 };
      startCameraLoop();
    },
    [size.width, size.height, startCameraLoop]
  );

  // Smoothly scale and fade dot-grid background with zoom
  const gridSpacing = Math.max(14, 24 * viewport.zoom);
  const dotOpacity = clamp((viewport.zoom - 0.2) * 1.15, 0.2, 1);

  return (
    <div
      ref={containerRef}
      data-canvas-bg="true"
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerCancel={handleCanvasPointerUp}
      className={[
        'relative h-full w-full overflow-hidden touch-none',
        spacePressed ? 'cursor-grab active:cursor-grabbing' : 'cursor-default',
      ].join(' ')}
      style={{
        backgroundColor: 'var(--bg-canvas)',
        backgroundImage: activeMap.settings.showGrid
          ? `radial-gradient(circle, var(--dot-color) ${Math.max(1, 1.3 * Math.min(1.2, viewport.zoom))}px, transparent 1.2px)`
          : 'none',
        backgroundSize: `${gridSpacing}px ${gridSpacing}px`,
        backgroundPosition: `${viewport.x}px ${viewport.y}px`,
      }}
    >
      {/* Subtle radial spotlight vignette */}
      <div
        data-canvas-bg="true"
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: dotOpacity,
          background:
            'radial-gradient(circle at 50% 45%, transparent 45%, rgba(15, 23, 42, 0.04) 100%)',
        }}
      />

      {/* World transform layer */}
      <div
        data-canvas-bg="true"
        className="absolute left-0 top-0 origin-top-left will-change-transform"
        style={{
          transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`,
        }}
      >
        <ConnectorLayer
          nodes={effectiveNodes}
          rootId={activeMap.rootId}
          crossLinks={activeMap.crossLinks}
          hiddenIds={hiddenIds}
          selectedIds={selectedSet}
          hoveredNodeId={hoveredNodeId}
          edgeStyle={activeMap.settings.edgeStyle}
          showArrows={activeMap.settings.showArrows}
          compact={activeMap.settings.compactMode}
          onRemoveCrossLink={removeCrossLink}
        />

        {Object.values(effectiveNodes).map((node) => {
          if (hiddenIds.has(node.id)) return null;
          const isRoot = node.id === activeMap.rootId;
          const kids = childrenMap[node.id] ?? [];
          const hasChildren = kids.length > 0;
          const hiddenDesc = node.collapsed ? countDescendants(activeMap.nodes, node.id) : 0;

          return (
            <MindNode
              key={node.id}
              node={node}
              isRoot={isRoot}
              selected={selectedSet.has(node.id)}
              isEditing={editingNodeId === node.id}
              isLinkingSource={linkingFromId === node.id}
              isLinkingMode={Boolean(linkingFromId)}
              isSearchMatch={searchMatches.active && searchMatches.set.has(node.id)}
              isDimmed={
                (searchMatches.active && !searchMatches.set.has(node.id)) ||
                (Boolean(presentingNodeId) && presentingNodeId !== node.id)
              }
              isPresentingActive={presentingNodeId === node.id}
              compact={activeMap.settings.compactMode}
              hasChildren={hasChildren}
              hiddenDescendantCount={hiddenDesc}
              onPointerDown={handleNodePointerDown}
              onMouseEnter={setHoveredNodeId}
              onMouseLeave={() => setHoveredNodeId(null)}
              onDoubleClick={startEditing}
              onCommitEdit={(id, title) => {
                updateNode(id, { title }, true);
                stopEditing();
              }}
              onCancelEdit={stopEditing}
              onToggleCollapse={toggleCollapse}
              onAddChild={(parentId) => addChildNode(parentId)}
              onClickLinkTarget={(targetId) => {
                if (linkingFromId) addCrossLink(linkingFromId, targetId);
              }}
            />
          );
        })}
      </div>

      {/* Drag selection marquee box */}
      {marquee && (
        <div
          className="pointer-events-none absolute z-40 rounded-lg border border-indigo-500/80 bg-indigo-500/10"
          style={{
            left: Math.min(marquee.startX, marquee.currX),
            top: Math.min(marquee.startY, marquee.currY),
            width: Math.abs(marquee.currX - marquee.startX),
            height: Math.abs(marquee.currY - marquee.startY),
          }}
        />
      )}

      {/* Linking mode banner */}
      {linkingFromId && (
        <div className="glass-panel animate-fade-slide-up absolute left-1/2 top-20 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300">
          <span className="h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
          Click any target node to connect a cross-link · Press <kbd className="kbd-chip">Esc</kbd> to cancel
        </div>
      )}

      {/* Search & Filter floating bar */}
      {searchOpen && (
        <div
          role="search"
          aria-label="Search and filter nodes"
          className="glass-panel animate-fade-slide-up absolute left-1/2 top-20 z-30 flex -translate-x-1/2 flex-wrap items-center gap-2 rounded-2xl px-3 py-2"
        >
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                cycleSearchMatch(e.shiftKey ? -1 : 1);
              } else if (e.key === 'Escape') {
                setSearchOpen(false);
              }
            }}
            placeholder="Find nodes, notes, checklists..."
            className="w-52 bg-transparent text-xs text-slate-800 placeholder-slate-400 outline-none dark:text-zinc-100 dark:placeholder-zinc-500"
          />

          <select
            aria-label="Filter by tag"
            value={searchTagFilter}
            onChange={(e) => setSearchTagFilter(e.target.value as Exclude<NodeTag, null> | 'all')}
            className="rounded-lg border border-slate-200 bg-white/80 px-2 py-1 text-[11px] font-medium text-slate-600 outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="all">All tags</option>
            {(Object.keys(TAG_META) as Array<Exclude<NodeTag, null>>).map((key) => (
              <option key={key} value={key}>
                {TAG_META[key].label}
              </option>
            ))}
          </select>

          <span className="min-w-[46px] text-center font-mono text-[10.5px] text-slate-500 dark:text-zinc-400">
            {searchMatches.active
              ? `${searchMatches.list.length > 0 ? searchMatchIndex + 1 : 0}/${searchMatches.list.length}`
              : '—'}
          </span>

          <button
            type="button"
            className="icon-btn h-7 w-7"
            aria-label="Previous search match"
            onClick={() => cycleSearchMatch(-1)}
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className="icon-btn h-7 w-7"
            aria-label="Next search match"
            onClick={() => cycleSearchMatch(1)}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className="icon-btn h-7 w-7"
            aria-label="Close search"
            onClick={() => setSearchOpen(false)}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Multi-select bulk toolbar */}
      {selectedIds.length >= 2 && !presenting && (
        <div
          className="glass-panel animate-fade-slide-up absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl px-3 py-1.5"
          role="toolbar"
          aria-label="Multi-selection actions"
        >
          <span className="pr-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
            {selectedIds.length} selected
          </span>
          <div className="h-4 w-px bg-slate-200 dark:bg-zinc-700" />
          {(Object.keys(ACCENT_PALETTE) as NodeAccent[]).slice(0, 6).map((acc) => (
            <button
              key={acc}
              type="button"
              title={`Color: ${ACCENT_PALETTE[acc].label}`}
              aria-label={`Set color to ${ACCENT_PALETTE[acc].label}`}
              onClick={() => bulkSetAccent(acc)}
              className={`h-4 w-4 rounded-full transition-transform hover:scale-125 ${ACCENT_PALETTE[acc].dot}`}
            />
          ))}
          <div className="h-4 w-px bg-slate-200 dark:bg-zinc-700" />
          <button
            type="button"
            title="Align left"
            aria-label="Align left"
            onClick={() => alignSelected('left')}
            className="icon-btn h-7 w-7"
          >
            <AlignStartHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Align horizontal center"
            aria-label="Align horizontal center"
            onClick={() => alignSelected('center-x')}
            className="icon-btn h-7 w-7"
          >
            <AlignCenterHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Align right"
            aria-label="Align right"
            onClick={() => alignSelected('right')}
            className="icon-btn h-7 w-7"
          >
            <AlignEndHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Align vertical center"
            aria-label="Align vertical center"
            onClick={() => alignSelected('center-y')}
            className="icon-btn h-7 w-7"
          >
            <AlignCenterVertical className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Distribute evenly"
            onClick={() => alignSelected('distribute-h')}
            className="rounded-lg px-2 py-1 text-[10.5px] font-medium text-slate-600 hover:bg-slate-900/5 dark:text-zinc-300 dark:hover:bg-white/10"
          >
            Dist.
          </button>
          <div className="h-4 w-px bg-slate-200 dark:bg-zinc-700" />
          <button
            type="button"
            title="Delete selected nodes"
            aria-label="Delete selected nodes"
            onClick={deleteSelectedNodes}
            className="icon-btn h-7 w-7 text-rose-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Subtle zoom readout pill bottom-left */}
      <div className="glass-panel absolute bottom-4 left-4 z-30 flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
        <span className="font-mono">{Math.round(viewport.zoom * 100)}%</span>
        <span className="hidden text-slate-400 sm:inline dark:text-zinc-500">· Space+Drag pan</span>
      </div>

      {/* Minimap Radar */}
      {activeMap.settings.showMinimap && !focusMode && (
        <Minimap
          nodes={effectiveNodes}
          rootId={activeMap.rootId}
          hiddenIds={hiddenIds}
          selectedIds={selectedSet}
          viewport={viewport}
          containerSize={size}
          compact={activeMap.settings.compactMode}
          onPanToWorld={handlePanToWorld}
        />
      )}
    </div>
  );
};
