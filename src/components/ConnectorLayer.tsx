import React from 'react';
import {
  ACCENT_PALETTE,
  CrossLink,
  EdgeStyle,
  MindNodeData,
} from '../types/mindmap';
import { buildConnectorPath } from '../utils/exportMap';
import { estimateNodeSize } from '../utils/layout';

interface ConnectorLayerProps {
  nodes: Record<string, MindNodeData>;
  rootId: string;
  crossLinks: CrossLink[];
  hiddenIds: Set<string>;
  selectedIds: Set<string>;
  hoveredNodeId: string | null;
  edgeStyle: EdgeStyle;
  showArrows: boolean;
  compact: boolean;
  onRemoveCrossLink: (id: string) => void;
}

export const ConnectorLayer: React.FC<ConnectorLayerProps> = React.memo(
  ({
    nodes,
    rootId,
    crossLinks,
    hiddenIds,
    selectedIds,
    hoveredNodeId,
    edgeStyle,
    showArrows,
    compact,
    onRemoveCrossLink,
  }) => {
    const visibleNodes = Object.values(nodes).filter((n) => !hiddenIds.has(n.id));

    return (
      <svg
        className="pointer-events-none absolute left-0 top-0 overflow-visible"
        width="1"
        height="1"
        aria-hidden="true"
      >
        <defs>
          <marker
            id="mg-arrow-default"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill="currentColor" opacity="0.82" />
          </marker>
          {Object.entries(ACCENT_PALETTE).map(([key, val]) => (
            <marker
              key={key}
              id={`mg-arrow-${key}`}
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill={val.edge} />
            </marker>
          ))}
        </defs>

        {/* Hierarchical branch connectors */}
        {visibleNodes.map((node) => {
          if (!node.parentId || hiddenIds.has(node.parentId)) return null;
          const parent = nodes[node.parentId];
          if (!parent) return null;

          const pSize = estimateNodeSize(parent, parent.id === rootId, compact);
          const nSize = estimateNodeSize(node, node.id === rootId, compact);
          const { d, labelX, labelY } = buildConnectorPath(
            parent,
            node,
            pSize,
            nSize,
            edgeStyle
          );

          const isHighlighted =
            selectedIds.has(node.id) ||
            selectedIds.has(parent.id) ||
            hoveredNodeId === node.id ||
            hoveredNodeId === parent.id;

          const stroke = node.edgeColor || ACCENT_PALETTE[node.accent].edge;
          const markerEnd = showArrows
            ? `url(#mg-arrow-${node.edgeColor ? 'default' : node.accent})`
            : undefined;

          return (
            <g key={`${parent.id}->${node.id}`}>
              <path
                d={d}
                fill="none"
                stroke={stroke}
                strokeWidth={isHighlighted ? 2.8 : 2}
                strokeOpacity={isHighlighted ? 0.95 : 0.46}
                strokeLinecap="round"
                strokeLinejoin="round"
                markerEnd={markerEnd}
                className="transition-[stroke-opacity,stroke-width] duration-200"
              />
              {isHighlighted && (
                <path
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={2}
                  strokeOpacity={0.75}
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                  className="edge-animated"
                />
              )}
              {node.edgeLabel && (
                <g transform={`translate(${labelX}, ${labelY})`}>
                  <rect
                    x={-Math.max(22, node.edgeLabel.length * 3.6 + 8)}
                    y={-10}
                    width={Math.max(44, node.edgeLabel.length * 7.2 + 16)}
                    height={19}
                    rx={9.5}
                    className="fill-white/95 stroke-slate-200 dark:fill-zinc-900/95 dark:stroke-zinc-700"
                    strokeWidth={1}
                  />
                  <text
                    textAnchor="middle"
                    y={3.5}
                    className="fill-slate-600 text-[10px] font-medium dark:fill-zinc-300"
                  >
                    {node.edgeLabel}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Cross-topic / dependency links */}
        {crossLinks.map((link) => {
          if (hiddenIds.has(link.fromId) || hiddenIds.has(link.toId)) return null;
          const from = nodes[link.fromId];
          const to = nodes[link.toId];
          if (!from || !to) return null;

          const mx = (from.x + to.x) / 2;
          const my = (from.y + to.y) / 2 - 48;
          const stroke = link.color || '#8b5cf6';
          const d = `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;
          const labelX = 0.25 * from.x + 0.5 * mx + 0.25 * to.x;
          const labelY = 0.25 * from.y + 0.5 * my + 0.25 * to.y;

          return (
            <g key={link.id} className="group pointer-events-auto">
              <path
                d={d}
                fill="none"
                stroke={stroke}
                strokeWidth={1.8}
                strokeOpacity={0.68}
                strokeDasharray={link.dashed === false ? undefined : '6 5'}
                strokeLinecap="round"
                markerEnd="url(#mg-arrow-violet)"
              />
              {link.label && (
                <g
                  transform={`translate(${labelX}, ${labelY})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveCrossLink(link.id);
                  }}
                >
                  <title>Click to remove cross-link</title>
                  <rect
                    x={-Math.max(26, link.label.length * 3.5 + 10)}
                    y={-10}
                    width={Math.max(52, link.label.length * 7 + 20)}
                    height={20}
                    rx={10}
                    className="fill-violet-50/95 stroke-violet-300/80 transition-colors hover:fill-rose-50 hover:stroke-rose-300 dark:fill-violet-950/90 dark:stroke-violet-600/70 dark:hover:fill-rose-950"
                    strokeWidth={1}
                  />
                  <text
                    textAnchor="middle"
                    y={3.5}
                    className="fill-violet-700 text-[10px] font-medium dark:fill-violet-200"
                  >
                    {link.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    );
  }
);

ConnectorLayer.displayName = 'ConnectorLayer';
