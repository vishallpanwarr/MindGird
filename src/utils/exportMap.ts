import {
  ACCENT_PALETTE,
  EdgeStyle,
  MindMapDocument,
  MindNodeData,
  TAG_META,
  ThemeMode,
} from '../types/mindmap';
import {
  computeBounds,
  estimateNodeSize,
  getChildrenMap,
  getHiddenNodeIds,
} from './layout';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'mindgrid-map'
  );
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildConnectorPath(
  from: MindNodeData,
  to: MindNodeData,
  fromSize: { width: number; height: number },
  toSize: { width: number; height: number },
  style: EdgeStyle
): { d: string; labelX: number; labelY: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const horizontal = Math.abs(dx) >= Math.abs(dy) * 0.72;

  let sx: number;
  let sy: number;
  let ex: number;
  let ey: number;

  if (horizontal) {
    const dir = dx >= 0 ? 1 : -1;
    sx = from.x + dir * (fromSize.width / 2);
    sy = from.y;
    ex = to.x - dir * (toSize.width / 2);
    ey = to.y;
  } else {
    const dir = dy >= 0 ? 1 : -1;
    sx = from.x;
    sy = from.y + dir * (fromSize.height / 2);
    ex = to.x;
    ey = to.y - dir * (toSize.height / 2);
  }

  if (style === 'straight') {
    return {
      d: `M ${sx} ${sy} L ${ex} ${ey}`,
      labelX: (sx + ex) / 2,
      labelY: (sy + ey) / 2 - 8,
    };
  }

  if (style === 'elbow') {
    if (horizontal) {
      const mx = (sx + ex) / 2;
      return {
        d: `M ${sx} ${sy} L ${mx} ${sy} L ${mx} ${ey} L ${ex} ${ey}`,
        labelX: mx,
        labelY: (sy + ey) / 2 - 8,
      };
    }
    const my = (sy + ey) / 2;
    return {
      d: `M ${sx} ${sy} L ${sx} ${my} L ${ex} ${my} L ${ex} ${ey}`,
      labelX: (sx + ex) / 2,
      labelY: my - 8,
    };
  }

  // Smooth cubic Bezier
  if (horizontal) {
    const curve = Math.max(44, Math.abs(ex - sx) * 0.5);
    const c1x = sx + (dx >= 0 ? curve : -curve);
    const c2x = ex - (dx >= 0 ? curve : -curve);
    return {
      d: `M ${sx} ${sy} C ${c1x} ${sy}, ${c2x} ${ey}, ${ex} ${ey}`,
      labelX: (sx + ex) / 2,
      labelY: (sy + ey) / 2 - 8,
    };
  }
  const curve = Math.max(36, Math.abs(ey - sy) * 0.5);
  const c1y = sy + (dy >= 0 ? curve : -curve);
  const c2y = ey - (dy >= 0 ? curve : -curve);
  return {
    d: `M ${sx} ${sy} C ${sx} ${c1y}, ${ex} ${c2y}, ${ex} ${ey}`,
    labelX: (sx + ex) / 2,
    labelY: (sy + ey) / 2 - 8,
  };
}

export function exportAsJSON(doc: MindMapDocument): void {
  const payload = {
    format: 'mindgrid',
    version: 1,
    exportedAt: new Date().toISOString(),
    map: doc,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `${slugify(doc.title)}.mindgrid.json`);
}

export function exportAsMarkdown(doc: MindMapDocument): void {
  const childrenMap = getChildrenMap(doc.nodes);
  const lines: string[] = [];

  lines.push(`# ${doc.title}`);
  if (doc.description) {
    lines.push('');
    lines.push(`> ${doc.description}`);
  }
  lines.push('');

  const visit = (nodeId: string, depth: number) => {
    const node = doc.nodes[nodeId];
    if (!node) return;
    const prefix = node.emoji ? `${node.emoji} ` : '';
    const tagSuffix = node.tag ? ` \`[${TAG_META[node.tag].label}]\`` : '';

    if (depth === 0) {
      lines.push(`## ${prefix}${node.title}${tagSuffix}`);
    } else {
      const indent = '  '.repeat(depth - 1);
      lines.push(`${indent}- **${prefix}${node.title}**${tagSuffix}`);
    }

    if (node.note.trim()) {
      const noteIndent = depth === 0 ? '' : '  '.repeat(depth);
      node.note
        .trim()
        .split('\n')
        .forEach((line) => lines.push(`${noteIndent}${line}`));
    }

    if (node.checklist.length > 0) {
      const itemIndent = depth === 0 ? '' : '  '.repeat(depth);
      node.checklist.forEach((item) => {
        lines.push(`${itemIndent}- [${item.done ? 'x' : ' '}] ${item.text}`);
      });
    }

    if (depth === 0) lines.push('');

    const kids = childrenMap[nodeId] ?? [];
    for (const kid of kids) visit(kid.id, depth + 1);
  };

  visit(doc.rootId, 0);

  if (doc.crossLinks.length > 0) {
    lines.push('');
    lines.push('---');
    lines.push('### Cross-Topic Connections');
    for (const link of doc.crossLinks) {
      const from = doc.nodes[link.fromId];
      const to = doc.nodes[link.toId];
      if (!from || !to) continue;
      const label = link.label ? ` — *${link.label}*` : '';
      lines.push(`- ${from.title} → ${to.title}${label}`);
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${slugify(doc.title)}.md`);
}

export function generateSVGString(
  doc: MindMapDocument,
  theme: ThemeMode,
  transparent = false
): string {
  const hiddenIds = getHiddenNodeIds(doc.nodes, doc.rootId);
  const compact = doc.settings.compactMode;
  const bounds = computeBounds(doc.nodes, doc.rootId, compact, hiddenIds);
  const pad = 72;
  const vx = bounds.minX - pad;
  const vy = bounds.minY - pad;
  const vw = Math.max(400, bounds.width + pad * 2);
  const vh = Math.max(300, bounds.height + pad * 2);

  const isDark = theme === 'dark';
  const bg = isDark ? '#09090b' : '#f8fafc';
  const cardBg = isDark ? '#18181b' : '#ffffff';
  const textColor = isDark ? '#f4f4f5' : '#0f172a';
  const mutedText = isDark ? '#a1a1aa' : '#64748b';

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${Math.round(vw)}" height="${Math.round(vh)}" font-family="Inter, ui-sans-serif, system-ui, sans-serif">`
  );
  parts.push(`<defs>
    <marker id="mg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${isDark ? '#818cf8' : '#6366f1'}" />
    </marker>
    <style>
      .mg-title { font-size: 13px; font-weight: 600; fill: ${textColor}; }
      .mg-root-title { font-size: 15px; font-weight: 700; fill: #ffffff; }
      .mg-tag { font-size: 10px; font-weight: 600; }
      .mg-edge-label { font-size: 10.5px; font-weight: 500; fill: ${mutedText}; }
    </style>
  </defs>`);

  if (!transparent) {
    parts.push(`<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${bg}" />`);
  }

  // Hierarchy connectors
  for (const node of Object.values(doc.nodes)) {
    if (!node.parentId || hiddenIds.has(node.id) || hiddenIds.has(node.parentId)) continue;
    const parent = doc.nodes[node.parentId];
    if (!parent) continue;
    const pSize = estimateNodeSize(parent, parent.id === doc.rootId, compact);
    const nSize = estimateNodeSize(node, node.id === doc.rootId, compact);
    const { d, labelX, labelY } = buildConnectorPath(
      parent,
      node,
      pSize,
      nSize,
      doc.settings.edgeStyle
    );
    const stroke = node.edgeColor || ACCENT_PALETTE[node.accent].edge;
    const arrowAttr = doc.settings.showArrows ? ' marker-end="url(#mg-arrow)"' : '';
    parts.push(
      `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="2" stroke-opacity="0.72" stroke-linecap="round"${arrowAttr} />`
    );
    if (node.edgeLabel) {
      parts.push(
        `<text x="${labelX}" y="${labelY}" text-anchor="middle" class="mg-edge-label">${escapeXml(node.edgeLabel)}</text>`
      );
    }
  }

  // Cross-links
  for (const link of doc.crossLinks) {
    if (hiddenIds.has(link.fromId) || hiddenIds.has(link.toId)) continue;
    const from = doc.nodes[link.fromId];
    const to = doc.nodes[link.toId];
    if (!from || !to) continue;
    const stroke = link.color || '#8b5cf6';
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2 - 42;
    parts.push(
      `<path d="M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="6 5" stroke-opacity="0.8" />`
    );
    if (link.label) {
      parts.push(
        `<text x="${mx}" y="${my + 16}" text-anchor="middle" class="mg-edge-label">${escapeXml(link.label)}</text>`
      );
    }
  }

  // Nodes
  for (const node of Object.values(doc.nodes)) {
    if (hiddenIds.has(node.id)) continue;
    const isRoot = node.id === doc.rootId;
    const { width, height } = estimateNodeSize(node, isRoot, compact);
    const rx = node.x - width / 2;
    const ry = node.y - height / 2;
    const accent = ACCENT_PALETTE[node.accent];

    if (isRoot) {
      parts.push(
        `<rect x="${rx}" y="${ry}" width="${width}" height="${height}" rx="14" fill="${accent.hex}" stroke="${accent.hex}" stroke-width="1.5" />`
      );
    } else {
      parts.push(
        `<rect x="${rx}" y="${ry}" width="${width}" height="${height}" rx="12" fill="${cardBg}" stroke="${accent.hex}" stroke-opacity="0.55" stroke-width="1.5" />`
      );
      parts.push(
        `<rect x="${rx}" y="${ry + 10}" width="4" height="${Math.max(12, height - 20)}" rx="2" fill="${accent.hex}" />`
      );
    }

    const label = `${node.emoji ? node.emoji + ' ' : ''}${node.title}`;
    const trimmed = label.length > 34 ? `${label.slice(0, 32)}…` : label;
    const textY = node.tag ? ry + 26 : node.y + 5;
    parts.push(
      `<text x="${node.x}" y="${textY}" text-anchor="middle" class="${isRoot ? 'mg-root-title' : 'mg-title'}">${escapeXml(trimmed)}</text>`
    );

    if (node.tag && !isRoot) {
      const meta = TAG_META[node.tag];
      parts.push(
        `<text x="${node.x}" y="${ry + height - 10}" text-anchor="middle" fill="${meta.hex}" class="mg-tag">${escapeXml(meta.label)}</text>`
      );
    }
  }

  parts.push('</svg>');
  return parts.join('\n');
}

export function exportAsSVG(doc: MindMapDocument, theme: ThemeMode): void {
  const svg = generateSVGString(doc, theme, false);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${slugify(doc.title)}.svg`);
}

export async function exportAsPNG(
  doc: MindMapDocument,
  theme: ThemeMode,
  scale: 2 | 3 = 2,
  transparent = false
): Promise<void> {
  const svgString = generateSVGString(doc, theme, transparent);
  const hiddenIds = getHiddenNodeIds(doc.nodes, doc.rootId);
  const bounds = computeBounds(doc.nodes, doc.rootId, doc.settings.compactMode, hiddenIds);
  const pad = 72;
  const width = Math.max(400, Math.round(bounds.width + pad * 2));
  const height = Math.max(300, Math.round(bounds.height + pad * 2));

  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG export.'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context.');
    ctx.scale(scale, scale);

    if (!transparent) {
      ctx.fillStyle = theme === 'dark' ? '#09090b' : '#f8fafc';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png', 1.0)
    );
    if (!pngBlob) throw new Error('Could not encode PNG output.');
    triggerDownload(pngBlob, `${slugify(doc.title)}-${scale}x.png`);
  } finally {
    URL.revokeObjectURL(url);
  }
}
