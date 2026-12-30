import {
  FLOW_NODE_META,
  computeEdgeMidpoint,
  computeEdgePath,
  computeGraphBounds,
  getNodeHeight,
  getNodeWidth,
  getPortCoords,
  type FlowEdge,
  type FlowEdgeStyle,
  type FlowGraph,
  type FlowLayoutDirection,
  type FlowNode,
  type FlowNodeType,
} from './flow-editor.util';

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_]/g, '_');
}

/**
 * Exports the current graph as a self-contained SVG diagram string.
 */
export function exportFlowToSvg(
  graph: FlowGraph,
  options: { style?: FlowEdgeStyle; direction?: FlowLayoutDirection; dark?: boolean } = {}
): string {
  const { style = 'bezier', direction = 'LR', dark = false } = options;
  const pad = 40;
  const bounds = computeGraphBounds(graph.nodes);
  const vw = Math.max(400, bounds.width + pad * 2);
  const vh = Math.max(240, bounds.height + pad * 2);
  const ox = bounds.minX - pad;
  const oy = bounds.minY - pad;
  const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));

  const bg = dark ? '#0f172a' : '#f8fafc';
  const cardBg = dark ? '#1e293b' : '#ffffff';
  const cardBorder = dark ? '#334155' : '#cbd5e1';
  const textMain = dark ? '#f8fafc' : '#0f172a';
  const textMuted = dark ? '#94a3b8' : '#64748b';

  const edgeSvg = graph.edges
    .map(edge => {
      const src = nodeMap.get(edge.sourceId);
      const tgt = nodeMap.get(edge.targetId);
      if (!src || !tgt) return '';
      const from = getPortCoords(src, 'out', undefined, undefined, direction, edge.sourcePort);
      const to = getPortCoords(tgt, 'in', undefined, undefined, direction);
      const d = computeEdgePath(from, to, style, direction, graph.nodes);
      const label = edge.label || (edge.sourcePort && edge.sourcePort !== 'out' ? edge.sourcePort : '');
      const mid = computeEdgeMidpoint(from, to);
      return `<path d="${d}" fill="none" stroke="#64748b" stroke-width="2" marker-end="url(#arrow)" />${
        label
          ? `<text x="${mid.x}" y="${mid.y - 6}" font-size="11" font-weight="600" fill="${textMuted}" text-anchor="middle">${escapeXml(label)}</text>`
          : ''
      }`;
    })
    .join('\n');

  const nodeSvg = graph.nodes
    .map(n => {
      const w = getNodeWidth(n);
      const h = getNodeHeight(n);
      const accent = n.color || FLOW_NODE_META[n.type].accent;
      if (n.kind === 'group') {
        return `<rect x="${n.x}" y="${n.y}" width="${w}" height="${h}" rx="12" fill="rgba(79,70,229,0.06)" stroke="#6366f1" stroke-dasharray="6 4" stroke-width="1.5" />
<text x="${n.x + 12}" y="${n.y + 22}" font-size="12" font-weight="700" fill="${accent}">${escapeXml(n.label)}</text>`;
      }
      if (n.kind === 'note') {
        return `<rect x="${n.x}" y="${n.y}" width="${w}" height="${h}" rx="8" fill="#fef9c3" stroke="#eab308" stroke-width="1.2" />
<text x="${n.x + 10}" y="${n.y + 24}" font-size="12" font-weight="700" fill="#713f12">${escapeXml(n.label)}</text>
${n.description ? `<text x="${n.x + 10}" y="${n.y + 44}" font-size="11" fill="#854d0e">${escapeXml(n.description)}</text>` : ''}`;
      }
      return `<rect x="${n.x}" y="${n.y}" width="${w}" height="${h}" rx="10" fill="${cardBg}" stroke="${cardBorder}" stroke-width="1.2" />
<rect x="${n.x}" y="${n.y}" width="5" height="${h}" rx="3" fill="${accent}" />
<text x="${n.x + 14}" y="${n.y + 22}" font-size="10" font-weight="700" fill="${accent}">${escapeXml(FLOW_NODE_META[n.type].label.toUpperCase())}</text>
<text x="${n.x + 14}" y="${n.y + 42}" font-size="13" font-weight="700" fill="${textMain}">${escapeXml(n.label)}</text>
${n.description ? `<text x="${n.x + 14}" y="${n.y + 60}" font-size="11" fill="${textMuted}">${escapeXml(n.description)}</text>` : ''}`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ox} ${oy} ${vw} ${vh}" width="${vw}" height="${vh}" font-family="system-ui, -apple-system, sans-serif">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
    </marker>
  </defs>
  <rect x="${ox}" y="${oy}" width="${vw}" height="${vh}" fill="${bg}" />
  ${edgeSvg}
  ${nodeSvg}
</svg>`;
}

/**
 * Exports workflow graph to Mermaid flowchart syntax.
 */
export function exportToMermaid(graph: FlowGraph, direction: FlowLayoutDirection = 'LR'): string {
  const lines = [`flowchart ${direction}`];
  for (const n of graph.nodes) {
    if (n.kind === 'group' || n.kind === 'note') continue;
    const id = safeId(n.id);
    const lbl = n.label.replace(/"/g, "'");
    if (n.type === 'condition') lines.push(`  ${id}{"${lbl}"}`);
    else if (n.type === 'trigger' || n.type === 'output') lines.push(`  ${id}(["${lbl}"])`);
    else lines.push(`  ${id}["${lbl}"]`);
  }
  for (const e of graph.edges) {
    const label = e.label || (e.sourcePort && e.sourcePort !== 'out' ? e.sourcePort : '');
    if (label) lines.push(`  ${safeId(e.sourceId)} -->|"${label.replace(/"/g, "'")}"| ${safeId(e.targetId)}`);
    else lines.push(`  ${safeId(e.sourceId)} --> ${safeId(e.targetId)}`);
  }
  return lines.join('\n');
}

/**
 * Imports simple Mermaid flowchart lines (`A[Label] --> B[Label]`) back into a FlowGraph.
 */
export function importFromMermaid(raw: string): FlowGraph | null {
  const lines = raw
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('flowchart') && !l.startsWith('graph') && !l.startsWith('%%'));
  if (lines.length === 0) return null;

  const nodes = new Map<string, FlowNode>();
  const edges: FlowEdge[] = [];

  const ensureNode = (token: string): string | null => {
    const m = token.match(
      /^([a-zA-Z0-9_]+)(?:\{\s*"?([^"}]+)"?\s*\}|\(\[\s*"?([^"\]]+)"?\s*\]\)|\[\s*"?([^"\]]+)"?\s*\])?$/
    );
    if (!m) return null;
    const id = m[1];
    if (!nodes.has(id)) {
      const label = (m[2] ?? m[3] ?? m[4] ?? id).trim();
      const type: FlowNodeType = m[2] ? 'condition' : m[3] ? 'trigger' : 'action';
      const idx = nodes.size;
      nodes.set(id, { id, type, label, x: 40 + (idx % 4) * 240, y: 60 + Math.floor(idx / 4) * 120 });
    }
    return id;
  };

  for (const line of lines) {
    const edgeMatch = line.match(/^(.+?)\s*--(?:>|-\s*"?([^"|]+)"?\s*-->|>\s*\|"?([^"|]+)"?\|)\s*(.+)$/);
    if (edgeMatch) {
      const src = ensureNode(edgeMatch[1].trim());
      const tgt = ensureNode(edgeMatch[4].trim());
      if (src && tgt && src !== tgt) {
        const label = (edgeMatch[2] ?? edgeMatch[3] ?? '').trim() || undefined;
        edges.push({ id: `e-${edges.length + 1}`, sourceId: src, targetId: tgt, label });
      }
      continue;
    }
    ensureNode(line);
  }

  if (nodes.size === 0) return null;
  return { nodes: Array.from(nodes.values()), edges };
}

/**
 * Exports to n8n-compatible workflow JSON structure.
 */
export function exportToN8n(graph: FlowGraph): string {
  const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));
  const n8nNodes = graph.nodes
    .filter(n => n.kind !== 'group' && n.kind !== 'note')
    .map(n => ({
      id: n.id,
      name: n.label,
      type: `ngx.${n.type}`,
      typeVersion: 1,
      position: [Math.round(n.x), Math.round(n.y)],
      parameters: n.config ?? {},
    }));
  const connections: Record<string, { main: { node: string; type: string; index: number }[][] }> = {};
  for (const e of graph.edges) {
    const src = nodeMap.get(e.sourceId);
    const tgt = nodeMap.get(e.targetId);
    if (!src || !tgt) continue;
    connections[src.label] = connections[src.label] ?? { main: [[]] };
    connections[src.label].main[0].push({ node: tgt.label, type: 'main', index: 0 });
  }
  return JSON.stringify({ name: 'ngx-core-workflow', nodes: n8nNodes, connections }, null, 2);
}

/**
 * Exports to a LangGraph-style state graph JSON descriptor.
 */
export function exportToLangGraph(graph: FlowGraph): string {
  const wf = graph.nodes.filter(n => n.kind !== 'group' && n.kind !== 'note');
  const entry = wf.find(n => n.type === 'trigger')?.id ?? wf[0]?.id ?? null;
  const payload = {
    entry_point: entry,
    nodes: wf.map(n => ({ id: n.id, role: n.type, label: n.label, config: n.config ?? {} })),
    edges: graph.edges.map(e => ({
      source: e.sourceId,
      target: e.targetId,
      condition: e.sourcePort && e.sourcePort !== 'out' ? e.sourcePort : (e.label ?? null),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Exports to BPMN 2.0 XML format.
 */
export function exportToBpmnXml(graph: FlowGraph): string {
  const wf = graph.nodes.filter(n => n.kind !== 'group' && n.kind !== 'note');
  const nodesXml = wf
    .map(n => {
      const id = safeId(n.id);
      const name = escapeXml(n.label);
      if (n.type === 'trigger') return `    <bpmn:startEvent id="${id}" name="${name}" />`;
      if (n.type === 'output') return `    <bpmn:endEvent id="${id}" name="${name}" />`;
      if (n.type === 'condition') return `    <bpmn:exclusiveGateway id="${id}" name="${name}" />`;
      return `    <bpmn:task id="${id}" name="${name}" />`;
    })
    .join('\n');
  const flowsXml = graph.edges
    .map(e => {
      const label = e.label || e.sourcePort || '';
      return `    <bpmn:sequenceFlow id="${safeId(e.id)}" sourceRef="${safeId(e.sourceId)}" targetRef="${safeId(e.targetId)}"${
        label && label !== 'out' ? ` name="${escapeXml(label)}"` : ''
      } />`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="Defs_1" targetNamespace="http://ngx-core-components/flow">
  <bpmn:process id="Workflow_1" isExecutable="true">
${nodesXml}
${flowsXml}
  </bpmn:process>
</bpmn:definitions>`;
}

/**
 * Imports n8n workflow JSON back into a FlowGraph.
 */
export function importFromN8n(raw: string): FlowGraph | null {
  try {
    const parsed = JSON.parse(raw) as {
      nodes?: {
        id?: string;
        name?: string;
        type?: string;
        position?: number[];
        parameters?: Record<string, unknown>;
      }[];
      connections?: Record<string, { main?: { node?: string }[][] }>;
    };
    if (!Array.isArray(parsed.nodes)) return null;
    const byName = new Map<string, string>();
    const nodes: FlowNode[] = parsed.nodes.map((n, i) => {
      const id = typeof n.id === 'string' && n.id ? n.id : `n8n-${i + 1}`;
      const label = typeof n.name === 'string' && n.name ? n.name : id;
      byName.set(label, id);
      const rawType = (n.type ?? '').replace(/^ngx\./, '');
      const type: FlowNodeType = rawType in FLOW_NODE_META ? (rawType as FlowNodeType) : 'action';
      return {
        id,
        type,
        label,
        x: Array.isArray(n.position) && typeof n.position[0] === 'number' ? n.position[0] : 40 + i * 220,
        y: Array.isArray(n.position) && typeof n.position[1] === 'number' ? n.position[1] : 100,
        config: n.parameters && typeof n.parameters === 'object' ? n.parameters : undefined,
      };
    });
    const edges: FlowEdge[] = [];
    if (parsed.connections && typeof parsed.connections === 'object') {
      for (const [srcName, def] of Object.entries(parsed.connections)) {
        const srcId = byName.get(srcName);
        if (!srcId || !Array.isArray(def.main)) continue;
        for (const group of def.main) {
          if (!Array.isArray(group)) continue;
          for (const target of group) {
            const tgtId = target.node ? byName.get(target.node) : undefined;
            if (tgtId && tgtId !== srcId) {
              edges.push({ id: `e-${edges.length + 1}`, sourceId: srcId, targetId: tgtId });
            }
          }
        }
      }
    }
    return { nodes, edges };
  } catch {
    return null;
  }
}
