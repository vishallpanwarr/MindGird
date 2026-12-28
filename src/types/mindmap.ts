export type ThemeMode = 'light' | 'dark';

export type LayoutMode = 'radial' | 'tree-right' | 'tree-down' | 'compact';

export type EdgeStyle = 'bezier' | 'elbow' | 'straight';

export type NodeAccent =
  | 'slate'
  | 'indigo'
  | 'violet'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'cyan'
  | 'orange';

export type NodeTag =
  | 'todo'
  | 'in-progress'
  | 'reviewed'
  | 'exam-key'
  | 'idea'
  | 'risk'
  | 'source'
  | null;

export type TemplateCategory =
  | 'project-planning'
  | 'essay'
  | 'practical'
  | 'exam-revision'
  | 'curriculum-links'
  | 'topic-summary'
  | 'nea-research'
  | 'quick-capture';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface MindNodeData {
  id: string;
  parentId: string | null;
  title: string;
  note: string;
  emoji?: string;
  accent: NodeAccent;
  tag: NodeTag;
  x: number;
  y: number;
  collapsed?: boolean;
  checklist: ChecklistItem[];
  order: number;
  edgeLabel?: string;
  edgeColor?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CrossLink {
  id: string;
  fromId: string;
  toId: string;
  label?: string;
  color?: string;
  dashed?: boolean;
}

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

export interface MapSettings {
  edgeStyle: EdgeStyle;
  showArrows: boolean;
  layoutMode: LayoutMode;
  showMinimap: boolean;
  showGrid: boolean;
  compactMode: boolean;
}

export interface MindMapDocument {
  id: string;
  title: string;
  description?: string;
  category?: TemplateCategory;
  nodes: Record<string, MindNodeData>;
  rootId: string;
  crossLinks: CrossLink[];
  settings: MapSettings;
  viewport: ViewportState;
  createdAt: number;
  updatedAt: number;
}

export interface HistorySnapshot {
  title: string;
  nodes: Record<string, MindNodeData>;
  crossLinks: CrossLink[];
  settings: MapSettings;
}

export interface MindMapTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: TemplateCategory;
  icon: string;
  accent: NodeAccent;
  tags: string[];
  recommendedLayout: LayoutMode;
  build: () => MindMapDocument;
}

export type ContributorArea = 'UI' | 'Templates' | 'Export' | 'Accessibility' | 'Docs';

export interface ContributorIssue {
  id: string;
  number: number;
  title: string;
  area: ContributorArea;
  difficulty: 'Good First Issue' | 'Starter' | 'Intermediate';
  description: string;
  files: string[];
  estimate: string;
}

export interface AccentStyle {
  label: string;
  hex: string;
  lightBg: string;
  darkBg: string;
  border: string;
  ring: string;
  dot: string;
  softText: string;
  edge: string;
}

export const ACCENT_PALETTE: Record<NodeAccent, AccentStyle> = {
  slate: {
    label: 'Slate',
    hex: '#64748b',
    lightBg: 'bg-slate-50',
    darkBg: 'dark:bg-slate-800/70',
    border: 'border-slate-300 dark:border-slate-600/80',
    ring: 'ring-slate-400/50',
    dot: 'bg-slate-500',
    softText: 'text-slate-700 dark:text-slate-300',
    edge: '#94a3b8',
  },
  indigo: {
    label: 'Indigo',
    hex: '#6366f1',
    lightBg: 'bg-indigo-50/80',
    darkBg: 'dark:bg-indigo-950/50',
    border: 'border-indigo-300/90 dark:border-indigo-500/55',
    ring: 'ring-indigo-500/50',
    dot: 'bg-indigo-500',
    softText: 'text-indigo-700 dark:text-indigo-300',
    edge: '#6366f1',
  },
  violet: {
    label: 'Violet',
    hex: '#8b5cf6',
    lightBg: 'bg-violet-50/80',
    darkBg: 'dark:bg-violet-950/50',
    border: 'border-violet-300/90 dark:border-violet-500/55',
    ring: 'ring-violet-500/50',
    dot: 'bg-violet-500',
    softText: 'text-violet-700 dark:text-violet-300',
    edge: '#8b5cf6',
  },
  emerald: {
    label: 'Emerald',
    hex: '#10b981',
    lightBg: 'bg-emerald-50/80',
    darkBg: 'dark:bg-emerald-950/50',
    border: 'border-emerald-300/90 dark:border-emerald-500/55',
    ring: 'ring-emerald-500/50',
    dot: 'bg-emerald-500',
    softText: 'text-emerald-700 dark:text-emerald-300',
    edge: '#10b981',
  },
  amber: {
    label: 'Amber',
    hex: '#f59e0b',
    lightBg: 'bg-amber-50/90',
    darkBg: 'dark:bg-amber-950/45',
    border: 'border-amber-300/90 dark:border-amber-500/55',
    ring: 'ring-amber-500/50',
    dot: 'bg-amber-500',
    softText: 'text-amber-700 dark:text-amber-300',
    edge: '#f59e0b',
  },
  rose: {
    label: 'Rose',
    hex: '#f43f5e',
    lightBg: 'bg-rose-50/85',
    darkBg: 'dark:bg-rose-950/45',
    border: 'border-rose-300/90 dark:border-rose-500/55',
    ring: 'ring-rose-500/50',
    dot: 'bg-rose-500',
    softText: 'text-rose-700 dark:text-rose-300',
    edge: '#f43f5e',
  },
  cyan: {
    label: 'Cyan',
    hex: '#06b6d4',
    lightBg: 'bg-cyan-50/85',
    darkBg: 'dark:bg-cyan-950/45',
    border: 'border-cyan-300/90 dark:border-cyan-500/55',
    ring: 'ring-cyan-500/50',
    dot: 'bg-cyan-500',
    softText: 'text-cyan-700 dark:text-cyan-300',
    edge: '#06b6d4',
  },
  orange: {
    label: 'Orange',
    hex: '#f97316',
    lightBg: 'bg-orange-50/85',
    darkBg: 'dark:bg-orange-950/45',
    border: 'border-orange-300/90 dark:border-orange-500/55',
    ring: 'ring-orange-500/50',
    dot: 'bg-orange-500',
    softText: 'text-orange-700 dark:text-orange-300',
    edge: '#f97316',
  },
};

export interface TagMeta {
  label: string;
  className: string;
  hex: string;
}

export const TAG_META: Record<Exclude<NodeTag, null>, TagMeta> = {
  todo: {
    label: 'Todo',
    className:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    hex: '#64748b',
  },
  'in-progress': {
    label: 'In Progress',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    hex: '#d97706',
  },
  reviewed: {
    label: 'Reviewed',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    hex: '#059669',
  },
  'exam-key': {
    label: 'Exam Key',
    className:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    hex: '#e11d48',
  },
  idea: {
    label: 'Idea',
    className:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
    hex: '#7c3aed',
  },
  risk: {
    label: 'Risk',
    className:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70',
    hex: '#ea580c',
  },
  source: {
    label: 'Source',
    className:
      'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/70',
    hex: '#0891b2',
  },
};
