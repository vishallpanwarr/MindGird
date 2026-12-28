import {
  ChecklistItem,
  CrossLink,
  EdgeStyle,
  LayoutMode,
  MapSettings,
  MindMapDocument,
  MindNodeData,
  NodeAccent,
  NodeTag,
} from '../types/mindmap';

const VALID_ACCENTS = new Set<NodeAccent>([
  'slate',
  'indigo',
  'violet',
  'emerald',
  'amber',
  'rose',
  'cyan',
  'orange',
]);

const VALID_TAGS = new Set<Exclude<NodeTag, null>>([
  'todo',
  'in-progress',
  'reviewed',
  'exam-key',
  'idea',
  'risk',
  'source',
]);

const VALID_EDGE_STYLES = new Set<EdgeStyle>(['bezier', 'elbow', 'straight']);
const VALID_LAYOUTS = new Set<LayoutMode>(['radial', 'tree-right', 'tree-down', 'compact']);

export interface ValidationResult {
  ok: boolean;
  document?: MindMapDocument;
  error?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function parseChecklist(raw: unknown): ChecklistItem[] {
  if (!Array.isArray(raw)) return [];
  const items: ChecklistItem[] = [];
  raw.forEach((entry, index) => {
    if (!isRecord(entry)) return;
    const text = asString(entry.text).trim();
    if (!text) return;
    items.push({
      id: asString(entry.id, `check-${Date.now()}-${index}`),
      text,
      done: asBoolean(entry.done, false),
    });
  });
  return items;
}

function parseSettings(raw: unknown): MapSettings {
  const rec = isRecord(raw) ? raw : {};
  const edgeStyleRaw = asString(rec.edgeStyle, 'bezier') as EdgeStyle;
  const layoutRaw = asString(rec.layoutMode, 'radial') as LayoutMode;
  return {
    edgeStyle: VALID_EDGE_STYLES.has(edgeStyleRaw) ? edgeStyleRaw : 'bezier',
    showArrows: asBoolean(rec.showArrows, false),
    layoutMode: VALID_LAYOUTS.has(layoutRaw) ? layoutRaw : 'radial',
    showMinimap: asBoolean(rec.showMinimap, true),
    showGrid: asBoolean(rec.showGrid, true),
    compactMode: asBoolean(rec.compactMode, false),
  };
}

export function validateMindMapImport(input: unknown): ValidationResult {
  if (!isRecord(input)) {
    return { ok: false, error: 'Invalid file format: expected a JSON object at the root.' };
  }

  // Support wrapper objects like { format: "mindgrid", version: 1, map: { ... } }
  const payload = isRecord(input.map) ? input.map : input;

  if (!isRecord(payload.nodes)) {
    return { ok: false, error: 'Missing required "nodes" object in the imported map.' };
  }

  const rawEntries = Object.entries(payload.nodes);
  if (rawEntries.length === 0) {
    return { ok: false, error: 'The imported map contains no nodes.' };
  }

  const now = Date.now();
  const nodes: Record<string, MindNodeData> = {};

  for (const [key, rawNode] of rawEntries) {
    if (!isRecord(rawNode)) {
      return { ok: false, error: `Node "${key}" is not a valid object.` };
    }
    const id = asString(rawNode.id, key).trim();
    if (!id) {
      return { ok: false, error: `Node "${key}" is missing a valid id.` };
    }
    const accentRaw = asString(rawNode.accent, 'indigo') as NodeAccent;
    const tagRaw = rawNode.tag;
    const tag: NodeTag =
      typeof tagRaw === 'string' && VALID_TAGS.has(tagRaw as Exclude<NodeTag, null>)
        ? (tagRaw as NodeTag)
        : null;

    nodes[id] = {
      id,
      parentId:
        rawNode.parentId === null || rawNode.parentId === undefined
          ? null
          : asString(rawNode.parentId) || null,
      title: asString(rawNode.title, 'Untitled Node'),
      note: asString(rawNode.note, ''),
      emoji: typeof rawNode.emoji === 'string' ? rawNode.emoji : undefined,
      accent: VALID_ACCENTS.has(accentRaw) ? accentRaw : 'indigo',
      tag,
      x: asNumber(rawNode.x, 0),
      y: asNumber(rawNode.y, 0),
      collapsed: asBoolean(rawNode.collapsed, false),
      checklist: parseChecklist(rawNode.checklist),
      order: asNumber(rawNode.order, 0),
      edgeLabel: typeof rawNode.edgeLabel === 'string' ? rawNode.edgeLabel : undefined,
      edgeColor: typeof rawNode.edgeColor === 'string' ? rawNode.edgeColor : undefined,
      createdAt: asNumber(rawNode.createdAt, now),
      updatedAt: asNumber(rawNode.updatedAt, now),
    };
  }

  // Ensure a valid root node exists
  let rootId = asString(payload.rootId, '');
  if (!rootId || !nodes[rootId]) {
    const candidate = Object.values(nodes).find((n) => n.parentId === null);
    rootId = candidate ? candidate.id : Object.keys(nodes)[0];
  }
  nodes[rootId].parentId = null;

  // Sanitize orphan parentId references
  for (const node of Object.values(nodes)) {
    if (node.id !== rootId && (!node.parentId || !nodes[node.parentId] || node.parentId === node.id)) {
      node.parentId = rootId;
    }
  }

  const crossLinks: CrossLink[] = [];
  if (Array.isArray(payload.crossLinks)) {
    payload.crossLinks.forEach((rawLink, idx) => {
      if (!isRecord(rawLink)) return;
      const fromId = asString(rawLink.fromId);
      const toId = asString(rawLink.toId);
      if (!fromId || !toId || fromId === toId || !nodes[fromId] || !nodes[toId]) return;
      crossLinks.push({
        id: asString(rawLink.id, `link-${now}-${idx}`),
        fromId,
        toId,
        label: typeof rawLink.label === 'string' ? rawLink.label : undefined,
        color: typeof rawLink.color === 'string' ? rawLink.color : undefined,
        dashed: asBoolean(rawLink.dashed, true),
      });
    });
  }

  const vpRaw = isRecord(payload.viewport) ? payload.viewport : {};
  const zoomRaw = asNumber(vpRaw.zoom, 1);

  const doc: MindMapDocument = {
    id: `map-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: asString(payload.title, 'Imported Mind Map').trim() || 'Imported Mind Map',
    description: typeof payload.description === 'string' ? payload.description : undefined,
    nodes,
    rootId,
    crossLinks,
    settings: parseSettings(payload.settings),
    viewport: {
      x: asNumber(vpRaw.x, 0),
      y: asNumber(vpRaw.y, 0),
      zoom: Math.max(0.25, Math.min(2.5, zoomRaw)),
    },
    createdAt: asNumber(payload.createdAt, now),
    updatedAt: now,
  };

  return { ok: true, document: doc };
}
