export type FlowNodeType = 'trigger' | 'action' | 'condition' | 'ai-agent' | 'output';
export type FlowNodeKind = 'node' | 'group' | 'note';
export type FlowLayoutDirection = 'LR' | 'TB';
export type FlowEdgeStyle = 'bezier' | 'orthogonal' | 'straight' | 'smart';
export type FlowBackgroundPattern = 'dots' | 'lines' | 'cross' | 'none';
export type FlowConnectorMode = 'directional' | 'auto';
export type FlowLayoutFn = (nodes: FlowNode[], edges: FlowEdge[], direction: FlowLayoutDirection) => FlowNode[];
export type FlowExecutionStatus = 'idle' | 'running' | 'success' | 'error' | 'skipped' | 'paused';
export type FlowAlignMode = 'left' | 'top' | 'center-x' | 'center-y' | 'distribute-h' | 'distribute-v';

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  kind?: FlowNodeKind;
  label: string;
  description?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation?: number;
  color?: string;
  icon?: string;
  iconClass?: string;
  outputs?: string[];
  parentId?: string;
  collapsed?: boolean;
  swimlane?: string;
  breakpoint?: boolean;
  locked?: boolean;
  retryCount?: number;
  subWorkflow?: FlowGraph;
  mockOutput?: Record<string, unknown>;
  config?: Record<string, unknown>;
}

export interface FlowEdge {
  id: string;
  sourceId: string;
  targetId: string;
  sourcePort?: string;
  label?: string;
  startLabel?: string;
  endLabel?: string;
  waypoints?: { x: number; y: number }[];
}

export type FlowCanConnectFn = (source: FlowNode, target: FlowNode, sourcePort?: string) => boolean;

export interface FlowHistoryEntry {
  label: string;
  graph: FlowGraph;
}

export interface FlowGraph {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface FlowBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface FlowValidationIssue {
  nodeId?: string;
  severity: 'warning' | 'error';
  message: string;
}

export interface FlowExecutionStep {
  nodeId: string;
  label: string;
  status: FlowExecutionStatus;
  durationMs: number;
  timestamp: string;
  attempts?: number;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  branch?: string;
  error?: string;
}

export interface FlowExecuteResult {
  output?: Record<string, unknown>;
  branch?: string;
}

export type FlowExecuteHandler = (
  node: FlowNode,
  input: Record<string, unknown>
) => Promise<FlowExecuteResult | Record<string, unknown>> | FlowExecuteResult | Record<string, unknown>;

export interface FlowAlignmentGuide {
  axis: 'x' | 'y';
  pos: number;
}

export interface FlowSwimlaneBand {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FlowCollaborator {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  selectedNodeId?: string;
}

export interface FlowComment {
  id: string;
  nodeId?: string;
  author: string;
  text: string;
  timestamp: string;
}

export interface FlowUpstreamVar {
  nodeId: string;
  nodeLabel: string;
  key: string;
  expression: string;
}

export interface FlowNodeMeta {
  label: string;
  accent: string;
  bg: string;
  icon: string;
  category: 'Workflow' | 'Canvas';
}

export interface FlowPaletteItem {
  id: string;
  label: string;
  icon: string;
  iconClass?: string;
  accent: string;
  type: FlowNodeType;
  kind?: FlowNodeKind;
  category?: string;
  description?: string;
  outputs?: string[];
  width?: number;
  height?: number;
  config?: Record<string, unknown>;
}

export const FLOW_NODE_WIDTH = 196;
export const FLOW_NODE_HEIGHT = 76;
export const FLOW_GROUP_WIDTH = 360;
export const FLOW_GROUP_HEIGHT = 220;
export const FLOW_NOTE_WIDTH = 180;
export const FLOW_NOTE_HEIGHT = 110;

export const FLOW_NODE_META: Record<FlowNodeType, FlowNodeMeta> = {
  trigger: { label: 'Trigger', accent: '#10b981', bg: '#ecfdf5', icon: '⚡', category: 'Workflow' },
  action: { label: 'Action', accent: '#3b82f6', bg: '#eff6ff', icon: '⚙', category: 'Workflow' },
  condition: { label: 'Condition', accent: '#f59e0b', bg: '#fffbeb', icon: '◇', category: 'Workflow' },
  'ai-agent': { label: 'AI Agent', accent: '#7c3aed', bg: '#f5f3ff', icon: '✨', category: 'Workflow' },
  output: { label: 'Output', accent: '#06b6d4', bg: '#ecfeff', icon: '↗', category: 'Workflow' },
};

export const FLOW_ACCENT_SWATCHES = ['#10b981', '#3b82f6', '#f59e0b', '#7c3aed', '#06b6d4', '#ec4899', '#ef4444'];

export function getNodeWidth(node: FlowNode): number {
  if (typeof node.width === 'number' && node.width > 0) return node.width;
  if (node.kind === 'group') return FLOW_GROUP_WIDTH;
  if (node.kind === 'note') return FLOW_NOTE_WIDTH;
  return FLOW_NODE_WIDTH;
}

export function getNodeHeight(node: FlowNode): number {
  if (node.kind === 'group' && node.collapsed) return 44;
  if (typeof node.height === 'number' && node.height > 0) return node.height;
  if (node.kind === 'group') return FLOW_GROUP_HEIGHT;
  if (node.kind === 'note') return FLOW_NOTE_HEIGHT;
  return FLOW_NODE_HEIGHT;
}

export function snapToGrid(value: number, gridSize = 20): number {
  if (gridSize <= 0) return Math.round(value);
  return Math.round(value / gridSize) * gridSize;
}

export function getOutputPorts(node: FlowNode): string[] {
  if (node.kind === 'note' || node.kind === 'group') return [];
  if (Array.isArray(node.outputs) && node.outputs.length > 0) return node.outputs;
  if (node.type === 'condition') return ['true', 'false'];
  return ['out'];
}

export function getPortCoords(
  node: FlowNode,
  side: 'in' | 'out',
  nodeWidth?: number,
  nodeHeight?: number,
  direction: FlowLayoutDirection = 'LR',
  portName?: string
): { x: number; y: number } {
  const w = nodeWidth ?? getNodeWidth(node);
  const h = nodeHeight ?? getNodeHeight(node);
  let fraction = 0.5;
  if (side === 'out' && portName) {
    const ports = getOutputPorts(node);
    const idx = ports.indexOf(portName);
    if (idx >= 0 && ports.length > 1) {
      fraction = (idx + 1) / (ports.length + 1);
    }
  }
  if (direction === 'TB') {
    return { x: side === 'out' ? node.x + w * fraction : node.x + w / 2, y: side === 'out' ? node.y + h : node.y };
  }
  return { x: side === 'out' ? node.x + w : node.x, y: side === 'out' ? node.y + h * fraction : node.y + h / 2 };
}

/**
 * Picks nearest connection side (left/right/top/bottom) between two nodes based on relative center delta.
 */
export function getNearestPortPair(
  src: FlowNode,
  tgt: FlowNode,
  sourcePort?: string
): { from: { x: number; y: number }; to: { x: number; y: number }; direction: FlowLayoutDirection } {
  const sw = getNodeWidth(src);
  const sh = getNodeHeight(src);
  const tw = getNodeWidth(tgt);
  const th = getNodeHeight(tgt);
  const sCx = src.x + sw / 2;
  const sCy = src.y + sh / 2;
  const tCx = tgt.x + tw / 2;
  const tCy = tgt.y + th / 2;
  const dx = tCx - sCx;
  const dy = tCy - sCy;

  if (Math.abs(dx) >= Math.abs(dy)) {
    const right = dx >= 0;
    const from = getPortCoords(src, right ? 'out' : 'in', sw, sh, 'LR', right ? sourcePort : undefined);
    const to = { x: right ? tgt.x : tgt.x + tw, y: tCy };
    return { from, to, direction: 'LR' };
  }
  const down = dy >= 0;
  return {
    from: { x: sCx, y: down ? src.y + sh : src.y },
    to: { x: tCx, y: down ? tgt.y : tgt.y + th },
    direction: 'TB',
  };
}

/**
 * Computes an SVG path passing through optional intermediate bend waypoints.
 */
export function computeWaypointedEdgePath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  waypoints: { x: number; y: number }[] | undefined,
  style: FlowEdgeStyle = 'bezier',
  direction: FlowLayoutDirection = 'LR',
  obstacles: FlowNode[] = []
): string {
  if (!waypoints || waypoints.length === 0) {
    return computeEdgePath(from, to, style, direction, obstacles);
  }
  const pts = [from, ...waypoints, to];
  return pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

/**
 * Finds the parent group bounding a node center, if any.
 */
export function findContainingGroup(node: FlowNode, groups: FlowNode[]): FlowNode | null {
  const cx = node.x + getNodeWidth(node) / 2;
  const cy = node.y + getNodeHeight(node) / 2;
  for (const g of groups) {
    if (g.id === node.id || g.kind !== 'group' || g.collapsed) continue;
    const gw = getNodeWidth(g);
    const gh = getNodeHeight(g);
    if (cx >= g.x && cx <= g.x + gw && cy >= g.y && cy <= g.y + gh) {
      return g;
    }
  }
  return null;
}

/**
 * Expands or fits a group's bounds to contain all of its child nodes with padding.
 */
export function fitGroupToChildren(
  group: FlowNode,
  nodes: FlowNode[],
  padding = 28,
  headerHeight = 36,
  expandOnly = false
): FlowNode {
  const children = nodes.filter(n => n.parentId === group.id);
  if (children.length === 0) return group;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of children) {
    minX = Math.min(minX, c.x - padding);
    minY = Math.min(minY, c.y - headerHeight - padding * 0.4);
    maxX = Math.max(maxX, c.x + getNodeWidth(c) + padding);
    maxY = Math.max(maxY, c.y + getNodeHeight(c) + padding);
  }

  if (expandOnly) {
    minX = Math.min(group.x, minX);
    minY = Math.min(group.y, minY);
    maxX = Math.max(group.x + getNodeWidth(group), maxX);
    maxY = Math.max(group.y + getNodeHeight(group), maxY);
  }

  return {
    ...group,
    x: snapToGrid(minX, 10),
    y: snapToGrid(minY, 10),
    width: Math.max(200, Math.round(maxX - minX)),
    height: Math.max(120, Math.round(maxY - minY)),
  };
}

/**
 * Finds the spatially nearest neighbor node in an arrow direction for keyboard navigation.
 */
export function findSpatialNeighbor(
  current: FlowNode,
  nodes: FlowNode[],
  direction: 'left' | 'right' | 'up' | 'down'
): FlowNode | null {
  const cx = current.x + getNodeWidth(current) / 2;
  const cy = current.y + getNodeHeight(current) / 2;
  let best: FlowNode | null = null;
  let bestScore = Infinity;

  for (const n of nodes) {
    if (n.id === current.id) continue;
    const nx = n.x + getNodeWidth(n) / 2;
    const ny = n.y + getNodeHeight(n) / 2;
    const dx = nx - cx;
    const dy = ny - cy;
    const valid =
      (direction === 'right' && dx > 10) ||
      (direction === 'left' && dx < -10) ||
      (direction === 'down' && dy > 10) ||
      (direction === 'up' && dy < -10);
    if (!valid) continue;
    const primary = direction === 'left' || direction === 'right' ? Math.abs(dx) : Math.abs(dy);
    const secondary = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);
    const score = primary + secondary * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = n;
    }
  }
  return best;
}

export function computeEdgePath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  style: FlowEdgeStyle = 'bezier',
  direction: FlowLayoutDirection = 'LR',
  obstacles: FlowNode[] = []
): string {
  if (style === 'straight') {
    return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
  }
  if (style === 'smart') {
    return computeSmartOrthogonalPath(from, to, obstacles, direction);
  }
  if (style === 'orthogonal') {
    if (direction === 'TB') {
      const midY = (from.y + to.y) / 2;
      return `M ${from.x} ${from.y} L ${from.x} ${midY} L ${to.x} ${midY} L ${to.x} ${to.y}`;
    }
    const midX = (from.x + to.x) / 2;
    return `M ${from.x} ${from.y} L ${midX} ${from.y} L ${midX} ${to.y} L ${to.x} ${to.y}`;
  }
  if (direction === 'TB') {
    const dy = Math.max(40, Math.abs(to.y - from.y) * 0.45);
    return `M ${from.x} ${from.y} C ${from.x} ${from.y + dy}, ${to.x} ${to.y - dy}, ${to.x} ${to.y}`;
  }
  const dx = Math.max(48, Math.abs(to.x - from.x) * 0.45);
  return `M ${from.x} ${from.y} C ${from.x + dx} ${from.y}, ${to.x - dx} ${to.y}, ${to.x} ${to.y}`;
}

/**
 * Routes an orthogonal edge around intervening node bounding boxes.
 */
export function computeSmartOrthogonalPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  obstacles: FlowNode[],
  direction: FlowLayoutDirection = 'LR'
): string {
  const pad = 22;
  const minX = Math.min(from.x, to.x);
  const maxX = Math.max(from.x, to.x);
  const minY = Math.min(from.y, to.y);
  const maxY = Math.max(from.y, to.y);

  const blockers = obstacles.filter(n => {
    if (n.kind === 'group' || n.kind === 'note') return false;
    const nw = getNodeWidth(n);
    const nh = getNodeHeight(n);
    return n.x + nw > minX + 4 && n.x < maxX - 4 && n.y + nh > minY - 4 && n.y < maxY + 4;
  });

  if (blockers.length === 0) {
    return computeEdgePath(from, to, 'orthogonal', direction);
  }

  if (direction === 'LR') {
    const detourTop = Math.min(...blockers.map(b => b.y)) - pad;
    const detourBottom = Math.max(...blockers.map(b => b.y + getNodeHeight(b))) + pad;
    const useTop =
      Math.abs(from.y - detourTop) + Math.abs(to.y - detourTop) <=
      Math.abs(from.y - detourBottom) + Math.abs(to.y - detourBottom);
    const routeY = useTop ? detourTop : detourBottom;
    const outX = from.x + 24;
    const inX = to.x - 24;
    return `M ${from.x} ${from.y} L ${outX} ${from.y} L ${outX} ${routeY} L ${inX} ${routeY} L ${inX} ${to.y} L ${to.x} ${to.y}`;
  }

  const detourLeft = Math.min(...blockers.map(b => b.x)) - pad;
  const detourRight = Math.max(...blockers.map(b => b.x + getNodeWidth(b))) + pad;
  const useLeft =
    Math.abs(from.x - detourLeft) + Math.abs(to.x - detourLeft) <=
    Math.abs(from.x - detourRight) + Math.abs(to.x - detourRight);
  const routeX = useLeft ? detourLeft : detourRight;
  const outY = from.y + 24;
  const inY = to.y - 24;
  return `M ${from.x} ${from.y} L ${from.x} ${outY} L ${routeX} ${outY} L ${routeX} ${inY} L ${to.x} ${inY} L ${to.x} ${to.y}`;
}

export function computeEdgeMidpoint(
  from: { x: number; y: number },
  to: { x: number; y: number }
): { x: number; y: number } {
  return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
}

export function computePointAlongEdge(
  from: { x: number; y: number },
  to: { x: number; y: number },
  t: number
): { x: number; y: number } {
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/**
 * Recursively collects all descendant node IDs inside a group (supports nested groups).
 */
export function collectGroupDescendants(groupId: string, nodes: FlowNode[]): string[] {
  const result: string[] = [];
  const visited = new Set<string>([groupId]);
  const queue = [groupId];
  while (queue.length > 0) {
    const parent = queue.shift()!;
    for (const n of nodes) {
      if (n.parentId === parent && !visited.has(n.id)) {
        visited.add(n.id);
        result.push(n.id);
        if (n.kind === 'group') queue.push(n.id);
      }
    }
  }
  return result;
}

/**
 * Recursively expands parent, grandparent, etc. groups when a child node moves past their edges.
 */
export function expandAncestorGroups(nodeId: string, nodes: FlowNode[], padding = 28, headerHeight = 36): FlowNode[] {
  let updated = nodes;
  const visited = new Set<string>([nodeId]);
  let curr = updated.find(n => n.id === nodeId);
  while (curr?.parentId && !visited.has(curr.parentId)) {
    const pid = curr.parentId;
    visited.add(pid);
    const parent = updated.find(n => n.id === pid && n.kind === 'group');
    if (!parent) break;
    const expanded = fitGroupToChildren(parent, updated, padding, headerHeight, true);
    updated = updated.map(n => (n.id === pid ? expanded : n));
    curr = expanded;
  }
  return updated;
}

/**
 * Inserts crisp SVG arc jump-over bridges on horizontal segments that cross vertical segments.
 */
export function applyEdgeCrossingBridges(paths: string[], bridgeRadius = 6): string[] {
  interface Seg {
    pathIdx: number;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }
  const parsePolyline = (d: string): { x: number; y: number }[] => {
    const pts: { x: number; y: number }[] = [];
    const re = /([ML])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(d)) !== null) {
      pts.push({ x: Number(m[2]), y: Number(m[3]) });
    }
    return pts;
  };

  const polys = paths.map(d => (d.includes('C ') ? null : parsePolyline(d)));
  const verticals: Seg[] = [];
  polys.forEach((pts, pathIdx) => {
    if (!pts) return;
    for (let i = 0; i < pts.length - 1; i++) {
      if (Math.abs(pts[i].x - pts[i + 1].x) < 1 && Math.abs(pts[i].y - pts[i + 1].y) > bridgeRadius * 2) {
        verticals.push({ pathIdx, x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y });
      }
    }
  });

  if (verticals.length === 0) return paths;

  return paths.map((orig, pathIdx) => {
    const pts = polys[pathIdx];
    if (!pts || pts.length < 2) return orig;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (Math.abs(a.y - b.y) < 1) {
        const minX = Math.min(a.x, b.x);
        const maxX = Math.max(a.x, b.x);
        const y = a.y;
        const hits = verticals
          .filter(v => v.pathIdx !== pathIdx && v.x1 > minX + bridgeRadius && v.x1 < maxX - bridgeRadius)
          .filter(v => y > Math.min(v.y1, v.y2) + 2 && y < Math.max(v.y1, v.y2) - 2)
          .map(v => v.x1)
          .sort((u, v) => (a.x <= b.x ? u - v : v - u));
        if (hits.length > 0) {
          const dir = a.x <= b.x ? 1 : -1;
          for (const hx of hits) {
            d += ` L ${hx - dir * bridgeRadius} ${y} A ${bridgeRadius} ${bridgeRadius} 0 0 ${dir === 1 ? 1 : 0} ${hx + dir * bridgeRadius} ${y}`;
          }
          d += ` L ${b.x} ${b.y}`;
          continue;
        }
      }
      d += ` L ${b.x} ${b.y}`;
    }
    return d;
  });
}

/**
 * Figma-style alignment guide detector for snapping a moving node to neighbor edges/centers.
 */
export function computeAlignmentGuides(
  moving: { x: number; y: number; w: number; h: number },
  others: FlowNode[],
  threshold = 6
): { guides: FlowAlignmentGuide[]; snapX: number | null; snapY: number | null } {
  const guides: FlowAlignmentGuide[] = [];
  let snapX: number | null = null;
  let snapY: number | null = null;
  let bestDx = threshold + 1;
  let bestDy = threshold + 1;

  const mCx = moving.x + moving.w / 2;
  const mCy = moving.y + moving.h / 2;

  for (const n of others) {
    if (n.kind === 'group') continue;
    const nw = getNodeWidth(n);
    const nh = getNodeHeight(n);
    const nCx = n.x + nw / 2;
    const nCy = n.y + nh / 2;

    const xCandidates = [
      { target: n.x, offset: 0 },
      { target: nCx, offset: -moving.w / 2 },
      { target: n.x + nw, offset: -moving.w },
    ];
    for (const c of xCandidates) {
      const mVal = c.offset === 0 ? moving.x : c.offset === -moving.w / 2 ? mCx : moving.x + moving.w;
      const dist = Math.abs(mVal - c.target);
      if (dist <= threshold && dist < bestDx) {
        bestDx = dist;
        snapX = Math.round(c.target + c.offset);
      }
    }

    const yCandidates = [
      { target: n.y, offset: 0 },
      { target: nCy, offset: -moving.h / 2 },
      { target: n.y + nh, offset: -moving.h },
    ];
    for (const c of yCandidates) {
      const mVal = c.offset === 0 ? moving.y : c.offset === -moving.h / 2 ? mCy : moving.y + moving.h;
      const dist = Math.abs(mVal - c.target);
      if (dist <= threshold && dist < bestDy) {
        bestDy = dist;
        snapY = Math.round(c.target + c.offset);
      }
    }
  }

  if (snapX !== null) guides.push({ axis: 'x', pos: snapX });
  if (snapY !== null) guides.push({ axis: 'y', pos: snapY });
  return { guides, snapX, snapY };
}

export function isRectInViewport(
  x: number,
  y: number,
  w: number,
  h: number,
  view: { x: number; y: number; w: number; h: number },
  padding = 120
): boolean {
  return (
    x + w >= view.x - padding &&
    x <= view.x + view.w + padding &&
    y + h >= view.y - padding &&
    y <= view.y + view.h + padding
  );
}

export function extractUpstreamVariables(nodeId: string, nodes: FlowNode[], edges: FlowEdge[]): FlowUpstreamVar[] {
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const reverse = new Map<string, string[]>();
  for (const e of edges) {
    const arr = reverse.get(e.targetId) ?? [];
    arr.push(e.sourceId);
    reverse.set(e.targetId, arr);
  }

  const visited = new Set<string>();
  const stack = [...(reverse.get(nodeId) ?? [])];
  const vars: FlowUpstreamVar[] = [];

  while (stack.length > 0) {
    const srcId = stack.pop()!;
    if (visited.has(srcId) || srcId === nodeId) continue;
    visited.add(srcId);
    const src = nodeMap.get(srcId);
    if (!src) continue;

    const keys = new Set<string>(['output', 'status']);
    if (src.mockOutput && typeof src.mockOutput === 'object') {
      Object.keys(src.mockOutput).forEach(k => keys.add(k));
    }
    if (src.config && typeof src.config === 'object') {
      Object.keys(src.config).forEach(k => keys.add(k));
    }
    if (src.type === 'trigger') {
      keys.add('payload');
    } else if (src.type === 'ai-agent') {
      keys.add('text');
      keys.add('tokens');
    }

    for (const key of keys) {
      vars.push({
        nodeId: src.id,
        nodeLabel: src.label,
        key,
        expression: `{{${src.id}.${key}}}`,
      });
    }
    for (const prev of reverse.get(srcId) ?? []) {
      if (!visited.has(prev)) stack.push(prev);
    }
  }
  return vars;
}

export function wouldCreateCycle(edges: FlowEdge[], sourceId: string, targetId: string): boolean {
  if (sourceId === targetId) return true;
  const adjacency = new Map<string, string[]>();
  for (const e of edges) {
    const list = adjacency.get(e.sourceId);
    if (list) list.push(e.targetId);
    else adjacency.set(e.sourceId, [e.targetId]);
  }
  const stack = [targetId];
  const visited = new Set<string>();
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === sourceId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const next of adjacency.get(curr) ?? []) {
      if (!visited.has(next)) stack.push(next);
    }
  }
  return false;
}

export function canAddEdge(
  edges: FlowEdge[],
  sourceId: string,
  targetId: string,
  preventCycles = false,
  sourcePort?: string
): boolean {
  if (!sourceId || !targetId || sourceId === targetId) return false;
  if (
    edges.some(
      e => e.sourceId === sourceId && e.targetId === targetId && (e.sourcePort ?? 'out') === (sourcePort ?? 'out')
    )
  ) {
    return false;
  }
  if (preventCycles && wouldCreateCycle(edges, sourceId, targetId)) return false;
  return true;
}

export function computeGraphBounds(nodes: FlowNode[], nodeWidth?: number, nodeHeight?: number): FlowBounds {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 800, maxY: 480, width: 800, height: 480 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    const nw = nodeWidth ?? getNodeWidth(n);
    const nh = nodeHeight ?? getNodeHeight(n);
    if (n.x < minX) minX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.x + nw > maxX) maxX = n.x + nw;
    if (n.y + nh > maxY) maxY = n.y + nh;
  }
  return { minX, minY, maxX, maxY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
}

export function alignNodes(nodes: FlowNode[], selectedIds: Set<string>, mode: FlowAlignMode): FlowNode[] {
  const targets = nodes.filter(n => selectedIds.has(n.id) && !n.locked);
  if (targets.length < 2) return nodes;

  const updates = new Map<string, { x: number; y: number }>();
  if (mode === 'left') {
    const minX = Math.min(...targets.map(n => n.x));
    targets.forEach(n => updates.set(n.id, { x: minX, y: n.y }));
  } else if (mode === 'top') {
    const minY = Math.min(...targets.map(n => n.y));
    targets.forEach(n => updates.set(n.id, { x: n.x, y: minY }));
  } else if (mode === 'center-x') {
    const snapped = snapToGrid(targets.reduce((acc, n) => acc + n.x, 0) / targets.length, 20);
    targets.forEach(n => updates.set(n.id, { x: snapped, y: n.y }));
  } else if (mode === 'center-y') {
    const snapped = snapToGrid(targets.reduce((acc, n) => acc + n.y, 0) / targets.length, 20);
    targets.forEach(n => updates.set(n.id, { x: n.x, y: snapped }));
  } else if (mode === 'distribute-h' && targets.length >= 3) {
    const sorted = [...targets].sort((a, b) => a.x - b.x);
    const minX = sorted[0].x;
    const step = (sorted[sorted.length - 1].x - minX) / (sorted.length - 1);
    sorted.forEach((n, i) => updates.set(n.id, { x: snapToGrid(minX + i * step, 10), y: n.y }));
  } else if (mode === 'distribute-v' && targets.length >= 3) {
    const sorted = [...targets].sort((a, b) => a.y - b.y);
    const minY = sorted[0].y;
    const step = (sorted[sorted.length - 1].y - minY) / (sorted.length - 1);
    sorted.forEach((n, i) => updates.set(n.id, { x: n.x, y: snapToGrid(minY + i * step, 10) }));
  }

  return nodes.map(n => {
    const pos = updates.get(n.id);
    return pos ? { ...n, x: pos.x, y: pos.y } : n;
  });
}

export function validateFlowGraph(nodes: FlowNode[], edges: FlowEdge[]): FlowValidationIssue[] {
  const issues: FlowValidationIssue[] = [];
  const workflowNodes = nodes.filter(n => n.kind !== 'group' && n.kind !== 'note');
  if (workflowNodes.length === 0) return issues;

  if (!workflowNodes.some(n => n.type === 'trigger')) {
    issues.push({ severity: 'warning', message: 'Workflow has no Trigger node.' });
  }

  const incoming = new Set<string>();
  const outgoing = new Set<string>();
  for (const e of edges) {
    outgoing.add(e.sourceId);
    incoming.add(e.targetId);
  }

  for (const n of workflowNodes) {
    if (workflowNodes.length > 1 && !incoming.has(n.id) && !outgoing.has(n.id)) {
      issues.push({ nodeId: n.id, severity: 'warning', message: `"${n.label}" is disconnected.` });
    } else if (n.type !== 'trigger' && !incoming.has(n.id)) {
      issues.push({ nodeId: n.id, severity: 'warning', message: `"${n.label}" has no incoming connection.` });
    }
  }

  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const arr = adj.get(e.sourceId) ?? [];
    arr.push(e.targetId);
    adj.set(e.sourceId, arr);
  }
  const color = new Map<string, number>();
  let hasCycle = false;
  const dfs = (id: string) => {
    color.set(id, 1);
    for (const next of adj.get(id) ?? []) {
      const c = color.get(next) ?? 0;
      if (c === 1) {
        hasCycle = true;
        return;
      }
      if (c === 0) dfs(next);
    }
    color.set(id, 2);
  };
  for (const n of workflowNodes) {
    if ((color.get(n.id) ?? 0) === 0) dfs(n.id);
    if (hasCycle) break;
  }
  if (hasCycle) {
    issues.push({ severity: 'error', message: 'Graph contains a directed cycle.' });
  }
  return issues;
}

export function buildExecutionPlan(nodes: FlowNode[], edges: FlowEdge[]): FlowNode[][] {
  const workflowNodes = nodes.filter(n => n.kind !== 'group' && n.kind !== 'note');
  if (workflowNodes.length === 0) return [];
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();
  const nodeMap = new Map(workflowNodes.map(n => [n.id, n]));

  for (const n of workflowNodes) {
    inDegree.set(n.id, 0);
    children.set(n.id, []);
  }
  for (const e of edges) {
    if (!inDegree.has(e.sourceId) || !inDegree.has(e.targetId)) continue;
    inDegree.set(e.targetId, (inDegree.get(e.targetId) ?? 0) + 1);
    children.get(e.sourceId)?.push(e.targetId);
  }

  let current = workflowNodes.filter(n => (inDegree.get(n.id) ?? 0) === 0).map(n => n.id);
  const visited = new Set<string>();
  const waves: FlowNode[][] = [];

  while (current.length > 0) {
    waves.push(current.map(id => nodeMap.get(id)).filter((n): n is FlowNode => !!n));
    const nextWave: string[] = [];
    for (const id of current) {
      visited.add(id);
      for (const nextId of children.get(id) ?? []) {
        const deg = (inDegree.get(nextId) ?? 1) - 1;
        inDegree.set(nextId, deg);
        if (deg === 0) nextWave.push(nextId);
      }
    }
    current = nextWave;
  }

  // Handle cyclic graphs (e.g., closed electrical loops) by BFS starting from trigger or first unvisited node
  let remaining = workflowNodes.filter(n => !visited.has(n.id));
  while (remaining.length > 0) {
    const seed = remaining.find(n => n.type === 'trigger') ?? remaining[0];
    let frontier = [seed.id];
    while (frontier.length > 0) {
      const waveNodes = frontier
        .filter(id => !visited.has(id))
        .map(id => {
          visited.add(id);
          return nodeMap.get(id);
        })
        .filter((n): n is FlowNode => !!n);
      if (waveNodes.length === 0) break;
      waves.push(waveNodes);
      const nextFrontier: string[] = [];
      for (const n of waveNodes) {
        for (const nextId of children.get(n.id) ?? []) {
          if (!visited.has(nextId) && !nextFrontier.includes(nextId)) {
            nextFrontier.push(nextId);
          }
        }
      }
      frontier = nextFrontier;
    }
    remaining = workflowNodes.filter(n => !visited.has(n.id));
  }
  return waves;
}

export function autoLayoutFlow(
  nodes: FlowNode[],
  edges: FlowEdge[],
  direction: FlowLayoutDirection = 'LR'
): FlowNode[] {
  const workflowNodes = nodes.filter(n => n.kind !== 'group' && n.kind !== 'note');
  if (workflowNodes.length === 0) return nodes;
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();
  const layer = new Map<string, number>();

  for (const n of workflowNodes) {
    inDegree.set(n.id, 0);
    children.set(n.id, []);
    layer.set(n.id, 0);
  }
  for (const e of edges) {
    if (!inDegree.has(e.sourceId) || !inDegree.has(e.targetId)) continue;
    inDegree.set(e.targetId, (inDegree.get(e.targetId) ?? 0) + 1);
    children.get(e.sourceId)?.push(e.targetId);
  }

  const queue = workflowNodes.filter(n => (inDegree.get(n.id) ?? 0) === 0).map(n => n.id);
  while (queue.length > 0) {
    const id = queue.shift()!;
    const currentLayer = layer.get(id) ?? 0;
    for (const nextId of children.get(id) ?? []) {
      layer.set(nextId, Math.max(layer.get(nextId) ?? 0, currentLayer + 1));
      const deg = (inDegree.get(nextId) ?? 1) - 1;
      inDegree.set(nextId, deg);
      if (deg === 0) queue.push(nextId);
    }
  }

  const byLayer = new Map<number, FlowNode[]>();
  for (const n of workflowNodes) {
    const lvl = layer.get(n.id) ?? 0;
    const bucket = byLayer.get(lvl) ?? [];
    bucket.push(n);
    byLayer.set(lvl, bucket);
  }

  const maxBucketSize = Math.max(1, ...Array.from(byLayer.values(), b => b.length));
  const positions = new Map<string, { x: number; y: number }>();

  for (const [lvl, bucket] of byLayer.entries()) {
    const offset = (maxBucketSize - bucket.length) / 2;
    bucket.forEach((n, idx) => {
      if (n.locked) return;
      if (direction === 'TB') {
        positions.set(n.id, { x: snapToGrid(40 + (idx + offset) * 240, 20), y: snapToGrid(40 + lvl * 140, 20) });
      } else {
        positions.set(n.id, { x: snapToGrid(40 + lvl * 260, 20), y: snapToGrid(40 + (idx + offset) * 120, 20) });
      }
    });
  }

  return nodes.map(n => {
    const pos = positions.get(n.id);
    return pos ? { ...n, x: pos.x, y: pos.y } : n;
  });
}

/**
 * Organizes nodes into labeled horizontal swimlane bands based on `node.swimlane`.
 */
export function swimlaneLayoutFlow(
  nodes: FlowNode[],
  edges: FlowEdge[]
): {
  nodes: FlowNode[];
  lanes: FlowSwimlaneBand[];
} {
  const workflowNodes = nodes.filter(n => n.kind !== 'group' && n.kind !== 'note');
  const laneNames = Array.from(new Set(workflowNodes.map(n => n.swimlane || 'General')));
  if (laneNames.length === 0) return { nodes, lanes: [] };

  const laid = autoLayoutFlow(nodes, edges, 'LR');
  const laneHeight = 140;
  const bounds = computeGraphBounds(laid);
  const laneWidth = Math.max(820, bounds.width + 180);

  const byLane = new Map<string, FlowNode[]>();
  for (const n of laid) {
    if (n.kind === 'group' || n.kind === 'note') continue;
    const lane = n.swimlane || 'General';
    const arr = byLane.get(lane) ?? [];
    arr.push(n);
    byLane.set(lane, arr);
  }

  const posMap = new Map<string, { x: number; y: number }>();
  const lanes: FlowSwimlaneBand[] = laneNames.map((name, idx) => {
    const bandY = 40 + idx * laneHeight;
    const members = (byLane.get(name) ?? []).sort((a, b) => a.x - b.x);
    members.forEach((n, colIdx) => {
      if (!n.locked) {
        posMap.set(n.id, { x: snapToGrid(Math.max(150, 150 + colIdx * 240), 20), y: snapToGrid(bandY + 32, 20) });
      }
    });
    return { name, x: 20, y: bandY, width: laneWidth, height: laneHeight };
  });

  const nextNodes = laid.map(n => {
    const p = posMap.get(n.id);
    return p ? { ...n, x: p.x, y: p.y } : n;
  });
  return { nodes: nextNodes, lanes };
}

export function serializeFlowGraph(graph: FlowGraph): string {
  return JSON.stringify(graph, null, 2);
}

export function parseFlowGraph(raw: string): FlowGraph | null {
  try {
    const parsed = JSON.parse(raw) as Partial<FlowGraph>;
    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) return null;
    const nodes: FlowNode[] = parsed.nodes
      .filter((n): n is FlowNode => !!n && typeof n.id === 'string' && typeof n.label === 'string')
      .map(n => ({
        id: n.id,
        type: n.type in FLOW_NODE_META ? n.type : 'action',
        kind: n.kind === 'group' || n.kind === 'note' ? n.kind : 'node',
        label: n.label,
        description: typeof n.description === 'string' ? n.description : undefined,
        x: typeof n.x === 'number' && Number.isFinite(n.x) ? n.x : 40,
        y: typeof n.y === 'number' && Number.isFinite(n.y) ? n.y : 60,
        width: typeof n.width === 'number' && Number.isFinite(n.width) ? n.width : undefined,
        height: typeof n.height === 'number' && Number.isFinite(n.height) ? n.height : undefined,
        rotation: typeof n.rotation === 'number' && Number.isFinite(n.rotation) ? n.rotation : undefined,
        color: typeof n.color === 'string' ? n.color : undefined,
        icon: typeof n.icon === 'string' ? n.icon : undefined,
        iconClass: typeof n.iconClass === 'string' ? n.iconClass : undefined,
        outputs: Array.isArray(n.outputs)
          ? n.outputs.filter((p): p is string => typeof p === 'string' && !!p)
          : undefined,
        parentId: typeof n.parentId === 'string' ? n.parentId : undefined,
        collapsed: typeof n.collapsed === 'boolean' ? n.collapsed : undefined,
        swimlane: typeof n.swimlane === 'string' ? n.swimlane : undefined,
        breakpoint: typeof n.breakpoint === 'boolean' ? n.breakpoint : undefined,
        locked: typeof n.locked === 'boolean' ? n.locked : undefined,
        mockOutput:
          n.mockOutput && typeof n.mockOutput === 'object' && !Array.isArray(n.mockOutput) ? n.mockOutput : undefined,
        config: n.config && typeof n.config === 'object' && !Array.isArray(n.config) ? n.config : undefined,
      }));
    const validIds = new Set(nodes.map(n => n.id));
    const seenEdges = new Set<string>();
    const edges: FlowEdge[] = parsed.edges.filter((e): e is FlowEdge => {
      if (!e || typeof e.id !== 'string' || !validIds.has(e.sourceId) || !validIds.has(e.targetId)) return false;
      if (e.sourceId === e.targetId) return false;
      const key = `${e.sourceId}:${e.sourcePort ?? 'out'}->${e.targetId}`;
      if (seenEdges.has(key)) return false;
      seenEdges.add(key);
      return true;
    });
    return { nodes, edges };
  } catch {
    return null;
  }
}
