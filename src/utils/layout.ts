import { LayoutMode, MindNodeData } from '../types/mindmap';

export interface NodeSize {
  width: number;
  height: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

export function estimateNodeSize(
  node: MindNodeData,
  isRoot: boolean,
  compact = false
): NodeSize {
  const titleLen = node.title.length;
  const minW = isRoot ? 190 : compact ? 132 : 156;
  const maxW = isRoot ? 290 : compact ? 210 : 250;
  const charW = isRoot ? 8.2 : compact ? 6.8 : 7.4;
  const extraW = node.emoji ? 28 : 0;
  const width = Math.max(minW, Math.min(maxW, Math.round(titleLen * charW + 46 + extraW)));

  const lines = Math.max(1, Math.ceil((titleLen * charW) / Math.max(90, width - 38 - extraW)));
  let height = (isRoot ? 50 : compact ? 36 : 42) + (lines - 1) * 18;
  if (node.tag) height += compact ? 20 : 24;
  if (node.checklist.length > 0 && !compact) {
    height += Math.min(node.checklist.length, 2) * 18 + 8;
  } else if (node.checklist.length > 0 && compact) {
    height += 18;
  }
  if (node.note.trim().length > 0) height += 6;

  return { width, height };
}

export function getChildrenMap(
  nodes: Record<string, MindNodeData>
): Record<string, MindNodeData[]> {
  const map: Record<string, MindNodeData[]> = {};
  for (const node of Object.values(nodes)) {
    if (!node.parentId || !nodes[node.parentId]) continue;
    if (!map[node.parentId]) map[node.parentId] = [];
    map[node.parentId].push(node);
  }
  for (const key of Object.keys(map)) {
    map[key].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  }
  return map;
}

export function getHiddenNodeIds(
  nodes: Record<string, MindNodeData>,
  rootId: string
): Set<string> {
  const childrenMap = getChildrenMap(nodes);
  const hidden = new Set<string>();

  const walk = (id: string, hideChildren: boolean) => {
    const node = nodes[id];
    if (!node) return;
    const children = childrenMap[id] ?? [];
    for (const child of children) {
      if (hideChildren) hidden.add(child.id);
      walk(child.id, hideChildren || Boolean(child.collapsed));
    }
  };

  if (nodes[rootId]) {
    walk(rootId, Boolean(nodes[rootId].collapsed));
  }
  return hidden;
}

export function countDescendants(
  nodes: Record<string, MindNodeData>,
  nodeId: string
): number {
  const childrenMap = getChildrenMap(nodes);
  let total = 0;
  const stack = [...(childrenMap[nodeId] ?? [])];
  const visited = new Set<string>();
  while (stack.length > 0) {
    const curr = stack.pop();
    if (!curr || visited.has(curr.id)) continue;
    visited.add(curr.id);
    total += 1;
    const kids = childrenMap[curr.id];
    if (kids) stack.push(...kids);
  }
  return total;
}

export function collectSubtreeIds(
  nodes: Record<string, MindNodeData>,
  nodeId: string
): string[] {
  const childrenMap = getChildrenMap(nodes);
  const result: string[] = [];
  const stack = [nodeId];
  const visited = new Set<string>();
  while (stack.length > 0) {
    const id = stack.pop();
    if (!id || visited.has(id) || !nodes[id]) continue;
    visited.add(id);
    result.push(id);
    const kids = childrenMap[id] ?? [];
    for (const kid of kids) stack.push(kid.id);
  }
  return result;
}

export function getPresentationOrder(
  nodes: Record<string, MindNodeData>,
  rootId: string
): string[] {
  const childrenMap = getChildrenMap(nodes);
  const order: string[] = [];
  const visited = new Set<string>();

  const dfs = (id: string) => {
    if (!nodes[id] || visited.has(id)) return;
    visited.add(id);
    order.push(id);
    const children = childrenMap[id] ?? [];
    for (const child of children) {
      dfs(child.id);
    }
  };

  if (nodes[rootId]) dfs(rootId);
  for (const id of Object.keys(nodes)) {
    if (!visited.has(id)) order.push(id);
  }
  return order;
}

export function computeBounds(
  nodes: Record<string, MindNodeData>,
  rootId: string,
  compact = false,
  hiddenIds?: Set<string>
): Bounds {
  const list = Object.values(nodes).filter((n) => !hiddenIds || !hiddenIds.has(n.id));
  if (list.length === 0) {
    return { minX: -200, minY: -150, maxX: 200, maxY: 150, width: 400, height: 300, centerX: 0, centerY: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const n of list) {
    const s = estimateNodeSize(n, n.id === rootId, compact);
    minX = Math.min(minX, n.x - s.width / 2);
    maxX = Math.max(maxX, n.x + s.width / 2);
    minY = Math.min(minY, n.y - s.height / 2);
    maxY = Math.max(maxY, n.y + s.height / 2);
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

/**
 * Computes clean, collision-free node coordinates for the requested layout mode.
 * Coordinates represent the center point (x, y) of each node.
 */
export function applyAutoLayout(
  nodes: Record<string, MindNodeData>,
  rootId: string,
  mode: LayoutMode
): Record<string, MindNodeData> {
  const root = nodes[rootId];
  if (!root) return nodes;

  const next: Record<string, MindNodeData> = {};
  for (const [id, node] of Object.entries(nodes)) {
    next[id] = { ...node };
  }

  const childrenMap = getChildrenMap(next);
  const compact = mode === 'compact';

  const getVisibleChildren = (id: string): MindNodeData[] => {
    const node = next[id];
    if (!node || node.collapsed) return [];
    return childrenMap[id] ?? [];
  };

  if (mode === 'tree-right' || mode === 'compact') {
    const hGap = compact ? 225 : 275;
    const vGap = compact ? 22 : 34;

    const subtreeHeight = new Map<string, number>();
    const measure = (id: string): number => {
      const node = next[id];
      const selfH = estimateNodeSize(node, id === rootId, compact).height;
      const kids = getVisibleChildren(id);
      if (kids.length === 0) {
        subtreeHeight.set(id, selfH);
        return selfH;
      }
      const totalKids = kids.reduce((acc, k) => acc + measure(k.id), 0) + vGap * (kids.length - 1);
      const val = Math.max(selfH, totalKids);
      subtreeHeight.set(id, val);
      return val;
    };

    measure(rootId);

    const place = (id: string, x: number, centerY: number) => {
      next[id].x = Math.round(x);
      next[id].y = Math.round(centerY);
      const kids = getVisibleChildren(id);
      if (kids.length === 0) return;

      const totalKids =
        kids.reduce((acc, k) => acc + (subtreeHeight.get(k.id) ?? 60), 0) +
        vGap * (kids.length - 1);
      let cursorY = centerY - totalKids / 2;

      for (const kid of kids) {
        const kh = subtreeHeight.get(kid.id) ?? 60;
        place(kid.id, x + hGap, cursorY + kh / 2);
        cursorY += kh + vGap;
      }
    };

    place(rootId, 0, 0);
    return next;
  }

  if (mode === 'tree-down') {
    const hGap = 32;
    const vGap = 118;

    const subtreeWidth = new Map<string, number>();
    const measure = (id: string): number => {
      const node = next[id];
      const selfW = estimateNodeSize(node, id === rootId, false).width;
      const kids = getVisibleChildren(id);
      if (kids.length === 0) {
        subtreeWidth.set(id, selfW);
        return selfW;
      }
      const totalKids = kids.reduce((acc, k) => acc + measure(k.id), 0) + hGap * (kids.length - 1);
      const val = Math.max(selfW, totalKids);
      subtreeWidth.set(id, val);
      return val;
    };

    measure(rootId);

    const place = (id: string, centerX: number, y: number) => {
      next[id].x = Math.round(centerX);
      next[id].y = Math.round(y);
      const kids = getVisibleChildren(id);
      if (kids.length === 0) return;

      const totalKids =
        kids.reduce((acc, k) => acc + (subtreeWidth.get(k.id) ?? 180), 0) +
        hGap * (kids.length - 1);
      let cursorX = centerX - totalKids / 2;

      for (const kid of kids) {
        const kw = subtreeWidth.get(kid.id) ?? 180;
        place(kid.id, cursorX + kw / 2, y + vGap);
        cursorX += kw + hGap;
      }
    };

    place(rootId, 0, 0);
    return next;
  }

  // Balanced radial mind map: splits top-level branches evenly left/right with clean spacing
  const topChildren = getVisibleChildren(rootId);
  next[rootId].x = 0;
  next[rootId].y = 0;

  if (topChildren.length === 0) return next;

  const hGap = 290;
  const vGap = 32;

  const subtreeHeight = new Map<string, number>();
  const measure = (id: string): number => {
    const node = next[id];
    const selfH = estimateNodeSize(node, id === rootId, false).height;
    const kids = getVisibleChildren(id);
    if (kids.length === 0) {
      subtreeHeight.set(id, selfH);
      return selfH;
    }
    const totalKids = kids.reduce((acc, k) => acc + measure(k.id), 0) + vGap * (kids.length - 1);
    const val = Math.max(selfH, totalKids);
    subtreeHeight.set(id, val);
    return val;
  };

  for (const child of topChildren) measure(child.id);

  // Balance left vs right by cumulative subtree height
  const rightBranches: MindNodeData[] = [];
  const leftBranches: MindNodeData[] = [];
  let rightLoad = 0;
  let leftLoad = 0;

  topChildren.forEach((child, index) => {
    const weight = subtreeHeight.get(child.id) ?? 64;
    if (index % 2 === 0 ? rightLoad <= leftLoad + 60 : rightLoad < leftLoad) {
      rightBranches.push(child);
      rightLoad += weight + vGap;
    } else {
      leftBranches.push(child);
      leftLoad += weight + vGap;
    }
  });

  const placeSubtree = (id: string, x: number, centerY: number, dir: 1 | -1) => {
    next[id].x = Math.round(x);
    next[id].y = Math.round(centerY);
    const kids = getVisibleChildren(id);
    if (kids.length === 0) return;

    const totalKids =
      kids.reduce((acc, k) => acc + (subtreeHeight.get(k.id) ?? 60), 0) +
      vGap * (kids.length - 1);
    let cursorY = centerY - totalKids / 2;

    for (const kid of kids) {
      const kh = subtreeHeight.get(kid.id) ?? 60;
      placeSubtree(kid.id, x + dir * hGap, cursorY + kh / 2, dir);
      cursorY += kh + vGap;
    }
  };

  const placeSide = (branches: MindNodeData[], dir: 1 | -1) => {
    if (branches.length === 0) return;
    const totalH =
      branches.reduce((acc, b) => acc + (subtreeHeight.get(b.id) ?? 60), 0) +
      (vGap + 18) * (branches.length - 1);
    let cursorY = -totalH / 2;
    for (const b of branches) {
      const bh = subtreeHeight.get(b.id) ?? 60;
      placeSubtree(b.id, dir * (hGap + 24), cursorY + bh / 2, dir);
      cursorY += bh + vGap + 18;
    }
  };

  placeSide(rightBranches, 1);
  placeSide(leftBranches, -1);

  return next;
}
