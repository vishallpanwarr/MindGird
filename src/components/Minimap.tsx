import React, { useMemo, useRef } from 'react';
import { ACCENT_PALETTE, MindNodeData, ViewportState } from '../types/mindmap';
import { computeBounds } from '../utils/layout';

interface MinimapProps {
  nodes: Record<string, MindNodeData>;
  rootId: string;
  hiddenIds: Set<string>;
  selectedIds: Set<string>;
  viewport: ViewportState;
  containerSize: { width: number; height: number };
  compact: boolean;
  onPanToWorld: (worldX: number, worldY: number) => void;
}

const MAP_W = 196;
const MAP_H = 128;

export const Minimap: React.FC<MinimapProps> = ({
  nodes,
  rootId,
  hiddenIds,
  selectedIds,
  viewport,
  containerSize,
  compact,
  onPanToWorld,
}) => {
  const draggingRef = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const bounds = useMemo(
    () => computeBounds(nodes, rootId, compact, hiddenIds),
    [nodes, rootId, compact, hiddenIds]
  );

  const pad = 160;
  const worldMinX = bounds.minX - pad;
  const worldMinY = bounds.minY - pad;
  const worldW = Math.max(600, bounds.width + pad * 2);
  const worldH = Math.max(400, bounds.height + pad * 2);
  const scale = Math.min(MAP_W / worldW, MAP_H / worldH);

  const offsetX = (MAP_W - worldW * scale) / 2;
  const offsetY = (MAP_H - worldH * scale) / 2;

  const toMiniX = (wx: number) => offsetX + (wx - worldMinX) * scale;
  const toMiniY = (wy: number) => offsetY + (wy - worldMinY) * scale;

  // Camera visible world rect
  const camWorldX = -viewport.x / viewport.zoom;
  const camWorldY = -viewport.y / viewport.zoom;
  const camWorldW = containerSize.width / viewport.zoom;
  const camWorldH = containerSize.height / viewport.zoom;

  const moveFromClientPoint = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const wx = worldMinX + (mx - offsetX) / scale;
    const wy = worldMinY + (my - offsetY) / scale;
    onPanToWorld(wx, wy);
  };

  const visibleList = Object.values(nodes).filter((n) => !hiddenIds.has(n.id));

  return (
    <div
      className="glass-panel absolute bottom-4 right-4 z-30 overflow-hidden rounded-2xl p-2"
      aria-label="Viewport minimap radar"
    >
      <div className="mb-1 flex items-center justify-between px-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          Radar
        </span>
        <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">
          {visibleList.length} nodes
        </span>
      </div>
      <svg
        ref={svgRef}
        width={MAP_W}
        height={MAP_H}
        className="cursor-pointer rounded-xl bg-slate-100/80 dark:bg-zinc-950/70"
        onPointerDown={(e) => {
          draggingRef.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          moveFromClientPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          moveFromClientPoint(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
      >
        {/* Tiny connector lines */}
        {visibleList.map((n) => {
          if (!n.parentId || hiddenIds.has(n.parentId)) return null;
          const p = nodes[n.parentId];
          if (!p) return null;
          return (
            <line
              key={`m-${n.id}`}
              x1={toMiniX(p.x)}
              y1={toMiniY(p.y)}
              x2={toMiniX(n.x)}
              y2={toMiniY(n.y)}
              stroke={ACCENT_PALETTE[n.accent].edge}
              strokeOpacity={0.35}
              strokeWidth={1}
            />
          );
        })}

        {/* Node dots */}
        {visibleList.map((n) => {
          const isSelected = selectedIds.has(n.id);
          const isRoot = n.id === rootId;
          return (
            <rect
              key={`d-${n.id}`}
              x={toMiniX(n.x) - (isRoot ? 6 : 4.5)}
              y={toMiniY(n.y) - (isRoot ? 3 : 2.2)}
              width={isRoot ? 12 : 9}
              height={isRoot ? 6 : 4.4}
              rx={2}
              fill={ACCENT_PALETTE[n.accent].hex}
              opacity={isSelected ? 1 : 0.78}
              stroke={isSelected ? '#ffffff' : 'none'}
              strokeWidth={isSelected ? 1 : 0}
            />
          );
        })}

        {/* Active camera rectangle */}
        <rect
          x={toMiniX(camWorldX)}
          y={toMiniY(camWorldY)}
          width={Math.max(10, camWorldW * scale)}
          height={Math.max(8, camWorldH * scale)}
          rx={4}
          fill="rgba(99, 102, 241, 0.12)"
          stroke="rgba(99, 102, 241, 0.85)"
          strokeWidth={1.25}
        />
      </svg>
    </div>
  );
};
