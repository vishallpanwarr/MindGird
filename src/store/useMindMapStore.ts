import { create } from 'zustand';
import {
  CrossLink,
  EdgeStyle,
  HistorySnapshot,
  LayoutMode,
  MapSettings,
  MindMapDocument,
  MindNodeData,
  NodeAccent,
  NodeTag,
  ThemeMode,
  ViewportState,
} from '../types/mindmap';
import { createBlankMap, MIND_MAP_TEMPLATES } from '../data/templates';
import {
  applyAutoLayout,
  collectSubtreeIds,
  getChildrenMap,
  getPresentationOrder,
} from '../utils/layout';

const STORAGE_KEY = 'mindgrid.workspace.v1';
const THEME_KEY = 'mindgrid.theme.v1';
const MAX_HISTORY = 60;

export type AlignKind =
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'center-x'
  | 'center-y'
  | 'distribute-h'
  | 'distribute-v';

interface PersistedWorkspace {
  maps: MindMapDocument[];
  activeMapId: string;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

function cloneNodes(nodes: Record<string, MindNodeData>): Record<string, MindNodeData> {
  const copy: Record<string, MindNodeData> = {};
  for (const [id, node] of Object.entries(nodes)) {
    copy[id] = {
      ...node,
      checklist: node.checklist.map((c) => ({ ...c })),
    };
  }
  return copy;
}

function makeSnapshot(doc: MindMapDocument): HistorySnapshot {
  return {
    title: doc.title,
    nodes: cloneNodes(doc.nodes),
    crossLinks: doc.crossLinks.map((l) => ({ ...l })),
    settings: { ...doc.settings },
  };
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return 'light';
}

function loadInitialWorkspace(): PersistedWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      if (Array.isArray(parsed.maps) && parsed.maps.length > 0) {
        const activeMapId =
          parsed.activeMapId && parsed.maps.some((m) => m.id === parsed.activeMapId)
            ? parsed.activeMapId
            : parsed.maps[0].id;
        return { maps: parsed.maps, activeMapId };
      }
    }
  } catch {
    // Fallback to starter workspace
  }

  // Seed with two rich starter maps so users immediately experience multi-map workspace
  const projectMap = MIND_MAP_TEMPLATES[0].build();
  const examMap = MIND_MAP_TEMPLATES[3].build();
  return {
    maps: [projectMap, examMap],
    activeMapId: projectMap.id,
  };
}

let persistTimer: number | null = null;
function schedulePersist(maps: MindMapDocument[], activeMapId: string): void {
  if (persistTimer !== null) window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    try {
      const payload: PersistedWorkspace = { maps, activeMapId };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota exceeded gracefully
    }
  }, 180);
}

let toastSeq = 1;

export interface MindMapStoreState {
  theme: ThemeMode;
  maps: MindMapDocument[];
  activeMapId: string;

  // Selection & Editing
  selectedIds: string[];
  editingNodeId: string | null;
  linkingFromId: string | null;

  // UI Surfaces
  inspectorOpen: boolean;
  focusMode: boolean;
  templatesOpen: boolean;
  commandPaletteOpen: boolean;
  contributorOpen: boolean;
  shortcutsOpen: boolean;
  searchOpen: boolean;
  searchQuery: string;
  searchTagFilter: Exclude<NodeTag, null> | 'all';
  searchMatchIndex: number;

  // Presentation Mode
  presenting: boolean;
  presentationOrder: string[];
  presentationIndex: number;

  // Viewport requests consumed by Canvas for smooth animated camera moves
  cameraRequest: {
    id: number;
    type: 'fit' | 'center-node' | 'zoom-to' | 'reset';
    nodeId?: string;
    zoom?: number;
  } | null;

  // Undo / Redo per session (resets cleanly on map switch)
  past: HistorySnapshot[];
  future: HistorySnapshot[];

  // Ephemeral Feedback
  toast: ToastMessage | null;

  // Helpers
  getActiveMap: () => MindMapDocument;

  // Theme & UI
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setInspectorOpen: (open: boolean) => void;
  toggleFocusMode: () => void;
  setTemplatesOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setContributorOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setSearchQuery: (q: string) => void;
  setSearchTagFilter: (tag: Exclude<NodeTag, null> | 'all') => void;
  cycleSearchMatch: (delta: number) => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  clearToast: () => void;

  // Camera
  requestCamera: (
    type: 'fit' | 'center-node' | 'zoom-to' | 'reset',
    opts?: { nodeId?: string; zoom?: number }
  ) => void;
  clearCameraRequest: () => void;
  updateViewport: (viewport: ViewportState) => void;

  // Workspace Maps
  switchMap: (mapId: string) => void;
  createMapFromBlank: (title?: string) => void;
  createMapFromTemplate: (templateId: string) => void;
  renameMap: (mapId: string, title: string) => void;
  duplicateMap: (mapId: string) => void;
  deleteMap: (mapId: string) => void;
  importDocument: (doc: MindMapDocument) => void;

  // Settings & Layout
  updateSettings: (partial: Partial<MapSettings>) => void;
  setEdgeStyle: (style: EdgeStyle) => void;
  runAutoLayout: (mode?: LayoutMode) => void;

  // Selection & Editing
  selectNodes: (ids: string[], additive?: boolean) => void;
  clearSelection: () => void;
  startEditing: (id: string) => void;
  stopEditing: () => void;
  setLinkingFrom: (id: string | null) => void;

  // Node Mutations
  addChildNode: (parentId?: string, title?: string) => string | null;
  addSiblingNode: (nodeId?: string, title?: string) => string | null;
  updateNode: (id: string, patch: Partial<MindNodeData>, recordHistory?: boolean) => void;
  bulkSetAccent: (accent: NodeAccent) => void;
  bulkSetTag: (tag: NodeTag) => void;
  deleteSelectedNodes: () => void;
  toggleCollapse: (id: string) => void;
  expandAll: () => void;
  collapseLevelTwo: () => void;
  moveNodesCommit: (positions: Record<string, { x: number; y: number }>) => void;
  alignSelected: (kind: AlignKind) => void;

  // Checklist
  addChecklistItem: (nodeId: string, text: string) => void;
  toggleChecklistItem: (nodeId: string, itemId: string) => void;
  deleteChecklistItem: (nodeId: string, itemId: string) => void;

  // Cross Links
  addCrossLink: (fromId: string, toId: string, label?: string) => void;
  removeCrossLink: (linkId: string) => void;

  // Navigation
  navigateDirection: (dir: 'left' | 'right' | 'up' | 'down') => void;

  // History
  undo: () => void;
  redo: () => void;

  // Presentation
  startPresentation: () => void;
  stopPresentation: () => void;
  stepPresentation: (delta: number) => void;
}

const initialWorkspace = loadInitialWorkspace();
const initialTheme = loadInitialTheme();
if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('dark', initialTheme === 'dark');
}

export const useMindMapStore = create<MindMapStoreState>((set, get) => {
  const replaceActiveMap = (
    updater: (doc: MindMapDocument) => MindMapDocument,
    opts?: { pushHistory?: boolean }
  ) => {
    const state = get();
    const current = state.maps.find((m) => m.id === state.activeMapId) ?? state.maps[0];
    const nextDoc = { ...updater(current), updatedAt: Date.now() };
    const nextMaps = state.maps.map((m) => (m.id === current.id ? nextDoc : m));
    const nextPast = opts?.pushHistory
      ? [...state.past.slice(-(MAX_HISTORY - 1)), makeSnapshot(current)]
      : state.past;
    const nextFuture = opts?.pushHistory ? [] : state.future;

    schedulePersist(nextMaps, nextDoc.id);
    set({
      maps: nextMaps,
      activeMapId: nextDoc.id,
      past: nextPast,
      future: nextFuture,
    });
  };

  return {
    theme: initialTheme,
    maps: initialWorkspace.maps,
    activeMapId: initialWorkspace.activeMapId,

    selectedIds: [
      (
        initialWorkspace.maps.find((m) => m.id === initialWorkspace.activeMapId) ??
        initialWorkspace.maps[0]
      ).rootId,
    ],
    editingNodeId: null,
    linkingFromId: null,

    inspectorOpen: true,
    focusMode: false,
    templatesOpen: false,
    commandPaletteOpen: false,
    contributorOpen: false,
    shortcutsOpen: false,
    searchOpen: false,
    searchQuery: '',
    searchTagFilter: 'all',
    searchMatchIndex: 0,

    presenting: false,
    presentationOrder: [],
    presentationIndex: 0,

    cameraRequest: { id: 1, type: 'fit' },

    past: [],
    future: [],

    toast: null,

    getActiveMap: () => {
      const { maps, activeMapId } = get();
      return maps.find((m) => m.id === activeMapId) ?? maps[0];
    },

    toggleTheme: () => {
      const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
      get().setTheme(next);
    },

    setTheme: (theme) => {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', theme === 'dark');
      }
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        // Ignore storage errors
      }
      set({ theme });
    },

    setInspectorOpen: (open) => set({ inspectorOpen: open }),
    toggleFocusMode: () => {
      const next = !get().focusMode;
      set({ focusMode: next });
      get().showToast(next ? 'Focus mode on — press Esc or Cmd+K to exit' : 'Focus mode off', 'info');
    },
    setTemplatesOpen: (open) => set({ templatesOpen: open }),
    setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
    setContributorOpen: (open) => set({ contributorOpen: open }),
    setShortcutsOpen: (open) => set({ shortcutsOpen: open }),
    setSearchOpen: (open) =>
      set((s) => ({
        searchOpen: open,
        searchQuery: open ? s.searchQuery : '',
        searchTagFilter: open ? s.searchTagFilter : 'all',
        searchMatchIndex: 0,
      })),
    setSearchQuery: (q) => set({ searchQuery: q, searchMatchIndex: 0 }),
    setSearchTagFilter: (tag) => set({ searchTagFilter: tag, searchMatchIndex: 0 }),
    cycleSearchMatch: (delta) => {
      const { searchQuery, searchTagFilter, searchMatchIndex } = get();
      const doc = get().getActiveMap();
      const q = searchQuery.trim().toLowerCase();
      const matches = Object.values(doc.nodes).filter((n) => {
        const tagOk = searchTagFilter === 'all' || n.tag === searchTagFilter;
        const textOk =
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.note.toLowerCase().includes(q) ||
          n.checklist.some((c) => c.text.toLowerCase().includes(q));
        return tagOk && textOk;
      });
      if (matches.length === 0) return;
      const nextIdx = (searchMatchIndex + delta + matches.length) % matches.length;
      const target = matches[nextIdx];
      set({ searchMatchIndex: nextIdx, selectedIds: [target.id] });
      get().requestCamera('center-node', { nodeId: target.id });
    },

    showToast: (text, tone = 'info') => {
      const id = toastSeq++;
      set({ toast: { id, text, tone } });
      window.setTimeout(() => {
        if (get().toast?.id === id) set({ toast: null });
      }, 2600);
    },
    clearToast: () => set({ toast: null }),

    requestCamera: (type, opts) =>
      set((s) => ({
        cameraRequest: {
          id: (s.cameraRequest?.id ?? 0) + 1,
          type,
          nodeId: opts?.nodeId,
          zoom: opts?.zoom,
        },
      })),
    clearCameraRequest: () => set({ cameraRequest: null }),

    updateViewport: (viewport) => {
      const state = get();
      const nextMaps = state.maps.map((m) =>
        m.id === state.activeMapId ? { ...m, viewport } : m
      );
      schedulePersist(nextMaps, state.activeMapId);
      set({ maps: nextMaps });
    },

    switchMap: (mapId) => {
      const target = get().maps.find((m) => m.id === mapId);
      if (!target) return;
      schedulePersist(get().maps, mapId);
      set({
        activeMapId: mapId,
        selectedIds: [target.rootId],
        editingNodeId: null,
        linkingFromId: null,
        past: [],
        future: [],
        presenting: false,
      });
      get().requestCamera('fit');
    },

    createMapFromBlank: (title) => {
      const doc = createBlankMap(title || 'Untitled Mind Map');
      const nextMaps = [doc, ...get().maps];
      schedulePersist(nextMaps, doc.id);
      set({
        maps: nextMaps,
        activeMapId: doc.id,
        selectedIds: [doc.rootId],
        editingNodeId: null,
        linkingFromId: null,
        past: [],
        future: [],
        templatesOpen: false,
      });
      get().requestCamera('fit');
      get().showToast('Created blank mind map', 'success');
    },

    createMapFromTemplate: (templateId) => {
      const tpl = MIND_MAP_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      const doc = tpl.build();
      const nextMaps = [doc, ...get().maps];
      schedulePersist(nextMaps, doc.id);
      set({
        maps: nextMaps,
        activeMapId: doc.id,
        selectedIds: [doc.rootId],
        editingNodeId: null,
        linkingFromId: null,
        past: [],
        future: [],
        templatesOpen: false,
        presenting: false,
      });
      get().requestCamera('fit');
      get().showToast(`Loaded template: ${tpl.title}`, 'success');
    },

    renameMap: (mapId, title) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const nextMaps = get().maps.map((m) =>
        m.id === mapId ? { ...m, title: trimmed, updatedAt: Date.now() } : m
      );
      schedulePersist(nextMaps, get().activeMapId);
      set({ maps: nextMaps });
    },

    duplicateMap: (mapId) => {
      const source = get().maps.find((m) => m.id === mapId);
      if (!source) return;
      const now = Date.now();
      const copy: MindMapDocument = {
        ...source,
        id: `map-${now}-${Math.random().toString(36).slice(2, 6)}`,
        title: `${source.title} (Copy)`,
        nodes: cloneNodes(source.nodes),
        crossLinks: source.crossLinks.map((l) => ({ ...l })),
        settings: { ...source.settings },
        viewport: { ...source.viewport },
        createdAt: now,
        updatedAt: now,
      };
      const nextMaps = [copy, ...get().maps];
      schedulePersist(nextMaps, copy.id);
      set({
        maps: nextMaps,
        activeMapId: copy.id,
        selectedIds: [copy.rootId],
        past: [],
        future: [],
      });
      get().requestCamera('fit');
      get().showToast('Map duplicated', 'success');
    },

    deleteMap: (mapId) => {
      const { maps, activeMapId } = get();
      if (maps.length <= 1) {
        get().showToast('Keep at least one map in your workspace', 'error');
        return;
      }
      const nextMaps = maps.filter((m) => m.id !== mapId);
      const nextActive = activeMapId === mapId ? nextMaps[0].id : activeMapId;
      const activeDoc = nextMaps.find((m) => m.id === nextActive) ?? nextMaps[0];
      schedulePersist(nextMaps, nextActive);
      set({
        maps: nextMaps,
        activeMapId: nextActive,
        selectedIds: [activeDoc.rootId],
        past: [],
        future: [],
      });
      get().requestCamera('fit');
      get().showToast('Map deleted', 'info');
    },

    importDocument: (doc) => {
      const nextMaps = [doc, ...get().maps];
      schedulePersist(nextMaps, doc.id);
      set({
        maps: nextMaps,
        activeMapId: doc.id,
        selectedIds: [doc.rootId],
        editingNodeId: null,
        past: [],
        future: [],
      });
      get().requestCamera('fit');
      get().showToast(`Imported "${doc.title}"`, 'success');
    },

    updateSettings: (partial) => {
      replaceActiveMap(
        (doc) => ({ ...doc, settings: { ...doc.settings, ...partial } }),
        { pushHistory: false }
      );
    },

    setEdgeStyle: (edgeStyle) => {
      replaceActiveMap(
        (doc) => ({ ...doc, settings: { ...doc.settings, edgeStyle } }),
        { pushHistory: true }
      );
    },

    runAutoLayout: (mode) => {
      const current = get().getActiveMap();
      const targetMode = mode ?? current.settings.layoutMode;
      replaceActiveMap(
        (doc) => ({
          ...doc,
          nodes: applyAutoLayout(doc.nodes, doc.rootId, targetMode),
          settings: {
            ...doc.settings,
            layoutMode: targetMode,
            compactMode: targetMode === 'compact',
          },
        }),
        { pushHistory: true }
      );
      get().requestCamera('fit');
      const labels: Record<LayoutMode, string> = {
        radial: 'Radial layout',
        'tree-right': 'Left-to-right tree',
        'tree-down': 'Top-down hierarchy',
        compact: 'Compact layout',
      };
      get().showToast(`Applied ${labels[targetMode]}`, 'success');
    },

    selectNodes: (ids, additive = false) => {
      set((s) => {
        if (!additive) return { selectedIds: ids };
        const setIds = new Set(s.selectedIds);
        for (const id of ids) {
          if (setIds.has(id)) setIds.delete(id);
          else setIds.add(id);
        }
        return { selectedIds: Array.from(setIds) };
      });
    },

    clearSelection: () => set({ selectedIds: [], editingNodeId: null, linkingFromId: null }),
    startEditing: (id) => set({ editingNodeId: id, selectedIds: [id] }),
    stopEditing: () => set({ editingNodeId: null }),
    setLinkingFrom: (id) => {
      set({ linkingFromId: id });
      if (id) {
        get().showToast('Click another node to create a cross-link (Esc to cancel)', 'info');
      }
    },

    addChildNode: (parentId, title = 'New Idea') => {
      const doc = get().getActiveMap();
      const targetParentId = parentId ?? get().selectedIds[0] ?? doc.rootId;
      const parent = doc.nodes[targetParentId];
      if (!parent) return null;

      const childrenMap = getChildrenMap(doc.nodes);
      const siblings = childrenMap[targetParentId] ?? [];
      const now = Date.now();
      const id = `n-${now}-${Math.random().toString(36).slice(2, 6)}`;
      const dir = parent.x < 0 && parent.id !== doc.rootId ? -1 : 1;
      const offsetY = (siblings.length - Math.floor(siblings.length / 2)) * 78;

      const accents: NodeAccent[] = [
        'indigo',
        'emerald',
        'violet',
        'cyan',
        'amber',
        'rose',
        'orange',
      ];
      const accent =
        parent.id === doc.rootId ? accents[siblings.length % accents.length] : parent.accent;

      const newNode: MindNodeData = {
        id,
        parentId: targetParentId,
        title,
        note: '',
        accent,
        tag: null,
        x: parent.x + dir * 260,
        y: parent.y + offsetY,
        collapsed: false,
        checklist: [],
        order: siblings.length,
        createdAt: now,
        updatedAt: now,
      };

      replaceActiveMap(
        (d) => {
          const updatedNodes = {
            ...d.nodes,
            [targetParentId]: { ...d.nodes[targetParentId], collapsed: false },
            [id]: newNode,
          };
          return {
            ...d,
            nodes: applyAutoLayout(updatedNodes, d.rootId, d.settings.layoutMode),
          };
        },
        { pushHistory: true }
      );

      set({ selectedIds: [id], editingNodeId: id });
      return id;
    },

    addSiblingNode: (nodeId, title = 'New Sibling') => {
      const doc = get().getActiveMap();
      const targetId = nodeId ?? get().selectedIds[0] ?? doc.rootId;
      const current = doc.nodes[targetId];
      if (!current) return null;
      if (!current.parentId) {
        return get().addChildNode(current.id, title);
      }

      const parentId = current.parentId;
      const childrenMap = getChildrenMap(doc.nodes);
      const siblings = childrenMap[parentId] ?? [];
      const now = Date.now();
      const id = `n-${now}-${Math.random().toString(36).slice(2, 6)}`;

      const newNode: MindNodeData = {
        id,
        parentId,
        title,
        note: '',
        accent: current.accent,
        tag: null,
        x: current.x,
        y: current.y + 82,
        collapsed: false,
        checklist: [],
        order: current.order + 0.5,
        createdAt: now,
        updatedAt: now,
      };

      replaceActiveMap(
        (d) => {
          const updatedNodes: Record<string, MindNodeData> = {
            ...d.nodes,
            [id]: newNode,
          };
          // Normalize sibling order
          const ordered = [...siblings, newNode].sort((a, b) => a.order - b.order);
          ordered.forEach((sib, idx) => {
            updatedNodes[sib.id] = { ...updatedNodes[sib.id], order: idx };
          });
          return {
            ...d,
            nodes: applyAutoLayout(updatedNodes, d.rootId, d.settings.layoutMode),
          };
        },
        { pushHistory: true }
      );

      set({ selectedIds: [id], editingNodeId: id });
      return id;
    },

    updateNode: (id, patch, recordHistory = true) => {
      const doc = get().getActiveMap();
      if (!doc.nodes[id]) return;
      replaceActiveMap(
        (d) => ({
          ...d,
          nodes: {
            ...d.nodes,
            [id]: { ...d.nodes[id], ...patch, updatedAt: Date.now() },
          },
        }),
        { pushHistory: recordHistory }
      );
    },

    bulkSetAccent: (accent) => {
      const ids = get().selectedIds;
      if (ids.length === 0) return;
      replaceActiveMap(
        (d) => {
          const nextNodes = { ...d.nodes };
          for (const id of ids) {
            if (nextNodes[id]) {
              nextNodes[id] = { ...nextNodes[id], accent, updatedAt: Date.now() };
            }
          }
          return { ...d, nodes: nextNodes };
        },
        { pushHistory: true }
      );
    },

    bulkSetTag: (tag) => {
      const ids = get().selectedIds;
      if (ids.length === 0) return;
      replaceActiveMap(
        (d) => {
          const nextNodes = { ...d.nodes };
          for (const id of ids) {
            if (nextNodes[id]) {
              nextNodes[id] = { ...nextNodes[id], tag, updatedAt: Date.now() };
            }
          }
          return { ...d, nodes: nextNodes };
        },
        { pushHistory: true }
      );
    },

    deleteSelectedNodes: () => {
      const doc = get().getActiveMap();
      const { selectedIds } = get();
      const deletable = selectedIds.filter((id) => id !== doc.rootId && Boolean(doc.nodes[id]));
      if (deletable.length === 0) {
        if (selectedIds.includes(doc.rootId)) {
          get().showToast('The central root node cannot be deleted', 'error');
        }
        return;
      }

      const toRemove = new Set<string>();
      for (const id of deletable) {
        for (const subId of collectSubtreeIds(doc.nodes, id)) {
          if (subId !== doc.rootId) toRemove.add(subId);
        }
      }

      const fallbackParent = doc.nodes[deletable[0]]?.parentId ?? doc.rootId;
      replaceActiveMap(
        (d) => {
          const nextNodes: Record<string, MindNodeData> = {};
          for (const [id, node] of Object.entries(d.nodes)) {
            if (!toRemove.has(id)) nextNodes[id] = node;
          }
          const nextLinks = d.crossLinks.filter(
            (l) => !toRemove.has(l.fromId) && !toRemove.has(l.toId)
          );
          return { ...d, nodes: nextNodes, crossLinks: nextLinks };
        },
        { pushHistory: true }
      );

      set({
        selectedIds: [toRemove.has(fallbackParent) ? doc.rootId : fallbackParent],
        editingNodeId: null,
      });
      get().showToast(`Removed ${toRemove.size} node${toRemove.size === 1 ? '' : 's'}`, 'info');
    },

    toggleCollapse: (id) => {
      const doc = get().getActiveMap();
      const node = doc.nodes[id];
      if (!node) return;
      replaceActiveMap(
        (d) => ({
          ...d,
          nodes: {
            ...d.nodes,
            [id]: { ...d.nodes[id], collapsed: !d.nodes[id].collapsed },
          },
        }),
        { pushHistory: true }
      );
    },

    expandAll: () => {
      replaceActiveMap(
        (d) => {
          const nextNodes: Record<string, MindNodeData> = {};
          for (const [id, n] of Object.entries(d.nodes)) {
            nextNodes[id] = { ...n, collapsed: false };
          }
          return { ...d, nodes: applyAutoLayout(nextNodes, d.rootId, d.settings.layoutMode) };
        },
        { pushHistory: true }
      );
      get().showToast('Expanded all branches', 'info');
    },

    collapseLevelTwo: () => {
      replaceActiveMap(
        (d) => {
          const childrenMap = getChildrenMap(d.nodes);
          const nextNodes: Record<string, MindNodeData> = {};
          for (const [id, n] of Object.entries(d.nodes)) {
            const shouldCollapse =
              n.parentId === d.rootId && (childrenMap[id]?.length ?? 0) > 0;
            nextNodes[id] = { ...n, collapsed: shouldCollapse };
          }
          return { ...d, nodes: nextNodes };
        },
        { pushHistory: true }
      );
      get().showToast('Collapsed secondary branches', 'info');
    },

    moveNodesCommit: (positions) => {
      const keys = Object.keys(positions);
      if (keys.length === 0) return;
      replaceActiveMap(
        (d) => {
          const nextNodes = { ...d.nodes };
          for (const id of keys) {
            if (nextNodes[id]) {
              nextNodes[id] = {
                ...nextNodes[id],
                x: Math.round(positions[id].x),
                y: Math.round(positions[id].y),
                updatedAt: Date.now(),
              };
            }
          }
          return { ...d, nodes: nextNodes };
        },
        { pushHistory: true }
      );
    },

    alignSelected: (kind) => {
      const doc = get().getActiveMap();
      const nodes = get()
        .selectedIds.map((id) => doc.nodes[id])
        .filter((n): n is MindNodeData => Boolean(n));
      if (nodes.length < 2) {
        get().showToast('Select 2+ nodes (Shift+Click or drag box) to align', 'info');
        return;
      }

      const positions: Record<string, { x: number; y: number }> = {};
      if (kind === 'left') {
        const minX = Math.min(...nodes.map((n) => n.x));
        nodes.forEach((n) => (positions[n.id] = { x: minX, y: n.y }));
      } else if (kind === 'right') {
        const maxX = Math.max(...nodes.map((n) => n.x));
        nodes.forEach((n) => (positions[n.id] = { x: maxX, y: n.y }));
      } else if (kind === 'center-x') {
        const avgX = nodes.reduce((s, n) => s + n.x, 0) / nodes.length;
        nodes.forEach((n) => (positions[n.id] = { x: avgX, y: n.y }));
      } else if (kind === 'top') {
        const minY = Math.min(...nodes.map((n) => n.y));
        nodes.forEach((n) => (positions[n.id] = { x: n.x, y: minY }));
      } else if (kind === 'bottom') {
        const maxY = Math.max(...nodes.map((n) => n.y));
        nodes.forEach((n) => (positions[n.id] = { x: n.x, y: maxY }));
      } else if (kind === 'center-y') {
        const avgY = nodes.reduce((s, n) => s + n.y, 0) / nodes.length;
        nodes.forEach((n) => (positions[n.id] = { x: n.x, y: avgY }));
      } else if (kind === 'distribute-h' && nodes.length >= 3) {
        const sorted = [...nodes].sort((a, b) => a.x - b.x);
        const first = sorted[0].x;
        const last = sorted[sorted.length - 1].x;
        const step = (last - first) / (sorted.length - 1);
        sorted.forEach((n, i) => (positions[n.id] = { x: first + step * i, y: n.y }));
      } else if (kind === 'distribute-v' && nodes.length >= 3) {
        const sorted = [...nodes].sort((a, b) => a.y - b.y);
        const first = sorted[0].y;
        const last = sorted[sorted.length - 1].y;
        const step = (last - first) / (sorted.length - 1);
        sorted.forEach((n, i) => (positions[n.id] = { x: n.x, y: first + step * i }));
      } else {
        get().showToast('Select 3+ nodes to distribute evenly', 'info');
        return;
      }

      get().moveNodesCommit(positions);
      get().showToast('Nodes aligned', 'success');
    },

    addChecklistItem: (nodeId, text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const doc = get().getActiveMap();
      const node = doc.nodes[nodeId];
      if (!node) return;
      const item = { id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text: trimmed, done: false };
      get().updateNode(nodeId, { checklist: [...node.checklist, item] }, true);
    },

    toggleChecklistItem: (nodeId, itemId) => {
      const doc = get().getActiveMap();
      const node = doc.nodes[nodeId];
      if (!node) return;
      const checklist = node.checklist.map((c) =>
        c.id === itemId ? { ...c, done: !c.done } : c
      );
      get().updateNode(nodeId, { checklist }, true);
    },

    deleteChecklistItem: (nodeId, itemId) => {
      const doc = get().getActiveMap();
      const node = doc.nodes[nodeId];
      if (!node) return;
      const checklist = node.checklist.filter((c) => c.id !== itemId);
      get().updateNode(nodeId, { checklist }, true);
    },

    addCrossLink: (fromId, toId, label) => {
      if (fromId === toId) return;
      const doc = get().getActiveMap();
      const exists = doc.crossLinks.some(
        (l) => (l.fromId === fromId && l.toId === toId) || (l.fromId === toId && l.toId === fromId)
      );
      if (exists) {
        set({ linkingFromId: null });
        get().showToast('These nodes are already linked', 'info');
        return;
      }
      const link: CrossLink = {
        id: `cl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        fromId,
        toId,
        label: label || 'relates to',
        color: '#8b5cf6',
        dashed: true,
      };
      replaceActiveMap(
        (d) => ({ ...d, crossLinks: [...d.crossLinks, link] }),
        { pushHistory: true }
      );
      set({ linkingFromId: null });
      get().showToast('Cross-link created', 'success');
    },

    removeCrossLink: (linkId) => {
      replaceActiveMap(
        (d) => ({ ...d, crossLinks: d.crossLinks.filter((l) => l.id !== linkId) }),
        { pushHistory: true }
      );
      get().showToast('Cross-link removed', 'info');
    },

    navigateDirection: (dir) => {
      const doc = get().getActiveMap();
      const activeId = get().selectedIds[0] ?? doc.rootId;
      const current = doc.nodes[activeId];
      if (!current) return;

      const vector =
        dir === 'right'
          ? { x: 1, y: 0 }
          : dir === 'left'
          ? { x: -1, y: 0 }
          : dir === 'down'
          ? { x: 0, y: 1 }
          : { x: 0, y: -1 };

      // Prefer connected parent/child/siblings in the pressed direction, otherwise closest visible node
      let bestId: string | null = null;
      let bestScore = Infinity;

      const candidates = Object.values(doc.nodes).filter((n) => n.id !== activeId);
      for (const node of candidates) {
        const dx = node.x - current.x;
        const dy = node.y - current.y;
        const dot = dx * vector.x + dy * vector.y;
        if (dot <= 12) continue;

        const perp = Math.abs(dx * -vector.y + dy * vector.x);
        const isDirect = node.parentId === activeId || current.parentId === node.id;
        const score = dot + perp * 1.45 - (isDirect ? 90 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestId = node.id;
        }
      }

      if (bestId) {
        set({ selectedIds: [bestId] });
        get().requestCamera('center-node', { nodeId: bestId });
      }
    },

    undo: () => {
      const { past, future } = get();
      if (past.length === 0) return;
      const current = get().getActiveMap();
      const previous = past[past.length - 1];
      const nextMaps = get().maps.map((m) =>
        m.id === current.id
          ? {
              ...m,
              title: previous.title,
              nodes: cloneNodes(previous.nodes),
              crossLinks: previous.crossLinks.map((l) => ({ ...l })),
              settings: { ...previous.settings },
              updatedAt: Date.now(),
            }
          : m
      );
      schedulePersist(nextMaps, current.id);
      set({
        maps: nextMaps,
        past: past.slice(0, -1),
        future: [makeSnapshot(current), ...future.slice(0, MAX_HISTORY - 1)],
        selectedIds: previous.nodes[get().selectedIds[0]] ? [get().selectedIds[0]] : [current.rootId],
      });
      get().showToast('Undone', 'info');
    },

    redo: () => {
      const { past, future } = get();
      if (future.length === 0) return;
      const current = get().getActiveMap();
      const next = future[0];
      const nextMaps = get().maps.map((m) =>
        m.id === current.id
          ? {
              ...m,
              title: next.title,
              nodes: cloneNodes(next.nodes),
              crossLinks: next.crossLinks.map((l) => ({ ...l })),
              settings: { ...next.settings },
              updatedAt: Date.now(),
            }
          : m
      );
      schedulePersist(nextMaps, current.id);
      set({
        maps: nextMaps,
        past: [...past, makeSnapshot(current)],
        future: future.slice(1),
        selectedIds: next.nodes[get().selectedIds[0]] ? [get().selectedIds[0]] : [current.rootId],
      });
      get().showToast('Redone', 'info');
    },

    startPresentation: () => {
      const doc = get().getActiveMap();
      const order = getPresentationOrder(doc.nodes, doc.rootId);
      if (order.length === 0) return;
      set({
        presenting: true,
        presentationOrder: order,
        presentationIndex: 0,
        selectedIds: [order[0]],
        editingNodeId: null,
        focusMode: true,
      });
      get().requestCamera('center-node', { nodeId: order[0], zoom: 1.1 });
    },

    stopPresentation: () => {
      set({ presenting: false, focusMode: false });
      get().requestCamera('fit');
    },

    stepPresentation: (delta) => {
      const { presentationOrder, presentationIndex } = get();
      if (presentationOrder.length === 0) return;
      const nextIdx = Math.max(
        0,
        Math.min(presentationOrder.length - 1, presentationIndex + delta)
      );
      const nodeId = presentationOrder[nextIdx];
      set({ presentationIndex: nextIdx, selectedIds: [nodeId] });
      get().requestCamera('center-node', { nodeId, zoom: 1.12 });
    },
  };
});
