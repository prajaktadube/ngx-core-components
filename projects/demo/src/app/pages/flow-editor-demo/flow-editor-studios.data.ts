import type { FlowGraph, FlowNode, FlowPaletteItem } from 'ngx-core-components/views';

export interface TensorInference {
  shapes: Record<string, string>;
  paramsByNode: Record<string, number>;
  totalParams: number;
  warnings: string[];
  valid: boolean;
}

export interface CallScenario {
  id: string;
  label: string;
  openHours: boolean;
  dtmf: '1' | '2' | '3';
}

export interface CircuitMetrics {
  switchClosed: boolean;
  voltage: number;
  totalResistance: number;
  currentMa: number;
  powerMw: number;
  ledOverload: boolean;
  resistorOverload: boolean;
  hasCompletePath: boolean;
  statusText: string;
}

export const CALL_SCENARIOS: CallScenario[] = [
  { id: 'sales', label: 'Weekday 10:30 AM · Press 1 (Sales)', openHours: true, dtmf: '1' },
  { id: 'support', label: 'Weekday 14:15 PM · Press 2 (Support)', openHours: true, dtmf: '2' },
  { id: 'after-hours', label: 'After Hours 21:40 PM (Voicemail)', openHours: false, dtmf: '3' },
];

export const CALL_CENTER_GRAPH: FlowGraph = {
  nodes: [
    {
      id: 'cc-in',
      type: 'trigger',
      label: 'Incoming Call',
      description: '+1 (800) 555-0199',
      x: 40,
      y: 160,
      color: '#10b981',
      config: { did: '+1-800-555-0199', callerId: 'VIP-US' },
    },
    {
      id: 'cc-hrs',
      type: 'condition',
      label: 'Business Hours?',
      description: 'Mon–Fri 9:00–18:00',
      x: 290,
      y: 160,
      outputs: ['open', 'closed'],
      config: { tz: 'EST', schedule: '09:00-18:00' },
    },
    {
      id: 'cc-ivr',
      type: 'condition',
      label: 'IVR Voice Menu',
      description: '1 Sales · 2 Support',
      x: 540,
      y: 80,
      outputs: ['sales', 'support'],
      color: '#7c3aed',
      config: { prompt: 'Press 1 for Sales, 2 for Support' },
    },
    {
      id: 'cc-vm',
      type: 'output',
      label: 'Voicemail Box',
      description: 'Email transcript',
      x: 540,
      y: 260,
      color: '#f59e0b',
      config: { mailbox: 'afterhours@acme.io', maxSec: 120 },
    },
    {
      id: 'cc-sales',
      type: 'action',
      label: 'Sales Queue',
      description: '4 agents · 25s wait',
      x: 800,
      y: 20,
      color: '#3b82f6',
      config: { agents: 4, avgWaitSec: 25, slaSec: 60 },
    },
    {
      id: 'cc-sup',
      type: 'action',
      label: 'Support Queue',
      description: '7 agents · 40s wait',
      x: 800,
      y: 150,
      color: '#06b6d4',
      config: { agents: 7, avgWaitSec: 40, slaSec: 90 },
    },
    {
      id: 'cc-handoff',
      type: 'output',
      label: 'Operator Handoff',
      description: 'Record & log CRM',
      x: 1050,
      y: 85,
      color: '#10b981',
      config: { recording: true, crmSync: 'Salesforce' },
    },
  ],
  edges: [
    { id: 'cce1', sourceId: 'cc-in', targetId: 'cc-hrs' },
    { id: 'cce2', sourceId: 'cc-hrs', targetId: 'cc-ivr', sourcePort: 'open', label: 'open' },
    { id: 'cce3', sourceId: 'cc-hrs', targetId: 'cc-vm', sourcePort: 'closed', label: 'closed' },
    { id: 'cce4', sourceId: 'cc-ivr', targetId: 'cc-sales', sourcePort: 'sales', label: '1 · sales' },
    { id: 'cce5', sourceId: 'cc-ivr', targetId: 'cc-sup', sourcePort: 'support', label: '2 · support' },
    { id: 'cce6', sourceId: 'cc-sales', targetId: 'cc-handoff' },
    { id: 'cce7', sourceId: 'cc-sup', targetId: 'cc-handoff' },
  ],
};

export const AI_LOW_CODE_GRAPH: FlowGraph = {
  nodes: [
    {
      id: 'ai-trig',
      type: 'trigger',
      label: 'Webhook Trigger',
      description: 'POST /support-ticket',
      x: 40,
      y: 150,
      config: { endpoint: '/support-ticket', costUsd: 0, latencyMs: 12, valid: true },
    },
    {
      id: 'ai-rag',
      type: 'action',
      label: 'Vector RAG Lookup',
      description: 'Top-5 KB chunks',
      x: 290,
      y: 80,
      color: '#06b6d4',
      config: { model: 'text-embedding-3', topK: 5, costUsd: 0.0004, latencyMs: 85, valid: true },
    },
    {
      id: 'ai-prompt',
      type: 'action',
      label: 'Prompt Template',
      description: 'System + Context',
      x: 290,
      y: 220,
      color: '#3b82f6',
      config: { version: 'v2.4', costUsd: 0, latencyMs: 8, valid: true },
    },
    {
      id: 'ai-llm',
      type: 'ai-agent',
      label: 'Triage Agent',
      description: 'JSON Schema Output',
      x: 540,
      y: 150,
      config: { model: 'gpt-4.1', temp: 0.1, costUsd: 0.0042, latencyMs: 640, tokens: 820, valid: true },
    },
    {
      id: 'ai-guard',
      type: 'condition',
      label: 'Confidence >= 0.8?',
      description: 'PII & Schema Check',
      x: 790,
      y: 150,
      outputs: ['auto', 'review'],
      config: { threshold: 0.8, piiCheck: true, costUsd: 0, latencyMs: 22, valid: true },
    },
    {
      id: 'ai-send',
      type: 'output',
      label: 'Auto-Reply API',
      description: 'Zendesk + Slack',
      x: 1040,
      y: 70,
      color: '#10b981',
      config: { channel: 'zendesk', costUsd: 0, latencyMs: 110, valid: true },
    },
    {
      id: 'ai-human',
      type: 'output',
      label: 'Human Review',
      description: 'Queue #escalation',
      x: 1040,
      y: 230,
      color: '#f59e0b',
      config: { queue: 'tier-2', costUsd: 0, latencyMs: 45, valid: true },
    },
  ],
  edges: [
    { id: 'aie1', sourceId: 'ai-trig', targetId: 'ai-rag' },
    { id: 'aie2', sourceId: 'ai-trig', targetId: 'ai-prompt' },
    { id: 'aie3', sourceId: 'ai-rag', targetId: 'ai-llm' },
    { id: 'aie4', sourceId: 'ai-prompt', targetId: 'ai-llm' },
    { id: 'aie5', sourceId: 'ai-llm', targetId: 'ai-guard' },
    { id: 'aie6', sourceId: 'ai-guard', targetId: 'ai-send', sourcePort: 'auto', label: 'high conf' },
    { id: 'aie7', sourceId: 'ai-guard', targetId: 'ai-human', sourcePort: 'review', label: 'review' },
  ],
};

export const CIRCUIT_GRAPH: FlowGraph = {
  nodes: [
    {
      id: 'bat',
      type: 'trigger',
      label: 'DC Battery',
      description: '9V Supply',
      x: 40,
      y: 150,
      width: 170,
      height: 86,
      color: '#f59e0b',
      config: { part: 'battery', voltage: 9 },
    },
    {
      id: 'sw',
      type: 'condition',
      label: 'Toggle Switch',
      description: 'CLOSED',
      x: 270,
      y: 60,
      width: 170,
      height: 86,
      color: '#3b82f6',
      outputs: ['out'],
      config: { part: 'switch', closed: true },
    },
    {
      id: 'res',
      type: 'action',
      label: 'Resistor R1',
      description: '470 Ω',
      x: 510,
      y: 60,
      width: 170,
      height: 86,
      color: '#8b5cf6',
      config: { part: 'resistor', ohms: 470 },
    },
    {
      id: 'led',
      type: 'output',
      label: 'Indicator LED',
      description: 'Vf = 2.0V · Max 25mA',
      x: 750,
      y: 150,
      width: 180,
      height: 86,
      color: '#10b981',
      config: { part: 'led', vf: 2.0, maxMa: 25 },
    },
    {
      id: 'gnd',
      type: 'action',
      label: 'Ground / Meter',
      description: 'Return Path',
      x: 410,
      y: 260,
      width: 180,
      height: 80,
      color: '#64748b',
      config: { part: 'meter' },
    },
  ],
  edges: [
    { id: 'ce1', sourceId: 'bat', targetId: 'sw' },
    { id: 'ce2', sourceId: 'sw', targetId: 'res' },
    { id: 'ce3', sourceId: 'res', targetId: 'led' },
    { id: 'ce4', sourceId: 'led', targetId: 'gnd' },
    { id: 'ce5', sourceId: 'gnd', targetId: 'bat' },
  ],
};

/**
 * Pure TypeScript Ohm's Law DC circuit solver for the Circuit Studio demo.
 */
export function solveDcCircuit(graph: FlowGraph, voltage: number, ohms: number, switchClosed: boolean): CircuitMetrics {
  const hasEdge = (src: string, tgt: string) => graph.edges.some(e => e.sourceId === src && e.targetId === tgt);
  const hasCompletePath =
    hasEdge('bat', 'sw') &&
    hasEdge('sw', 'res') &&
    hasEdge('res', 'led') &&
    hasEdge('led', 'gnd') &&
    hasEdge('gnd', 'bat');

  if (!hasCompletePath) {
    return {
      switchClosed,
      voltage,
      totalResistance: ohms,
      currentMa: 0,
      powerMw: 0,
      ledOverload: false,
      resistorOverload: false,
      hasCompletePath: false,
      statusText: 'Open circuit — reconnect loop wires',
    };
  }
  if (!switchClosed) {
    return {
      switchClosed,
      voltage,
      totalResistance: ohms,
      currentMa: 0,
      powerMw: 0,
      ledOverload: false,
      resistorOverload: false,
      hasCompletePath: true,
      statusText: 'Switch OPEN — 0.0 mA',
    };
  }

  const vf = 2.0;
  const effV = Math.max(0, voltage - vf);
  const safeOhms = Math.max(10, ohms);
  const currentA = effV / safeOhms;
  const currentMa = Number((currentA * 1000).toFixed(1));
  const powerMw = Number((effV * currentA * 1000).toFixed(1));
  const ledOverload = currentMa > 25;
  const resistorOverload = powerMw > 250;

  return {
    switchClosed,
    voltage,
    totalResistance: safeOhms,
    currentMa,
    powerMw,
    ledOverload,
    resistorOverload,
    hasCompletePath: true,
    statusText:
      ledOverload || resistorOverload
        ? `OVERLOAD! ${currentMa} mA · ${powerMw} mW`
        : `LIVE · ${currentMa} mA · ${powerMw} mW`,
  };
}

export function computeAiPipelineStats(nodes: FlowNode[]): {
  totalCost: number;
  totalLatencyMs: number;
  totalTokens: number;
} {
  let totalCost = 0;
  let totalLatencyMs = 0;
  let totalTokens = 0;
  for (const n of nodes) {
    const cfg = n.config ?? {};
    if (typeof cfg['costUsd'] === 'number') totalCost += cfg['costUsd'];
    if (typeof cfg['latencyMs'] === 'number') totalLatencyMs += cfg['latencyMs'];
    if (typeof cfg['tokens'] === 'number') totalTokens += cfg['tokens'];
  }
  return { totalCost: Number(totalCost.toFixed(4)), totalLatencyMs, totalTokens };
}

export const AI_MODEL_GRAPH: FlowGraph = {
  nodes: [
    {
      id: 'ml-in',
      type: 'trigger',
      label: 'Input Tensor',
      description: 'RGB Image',
      x: 30,
      y: 120,
      width: 175,
      height: 84,
      color: '#10b981',
      config: { layer: 'input', channels: 3, size: 64 },
    },
    {
      id: 'ml-conv',
      type: 'action',
      label: 'Conv2D',
      description: '3×3 · ReLU',
      x: 245,
      y: 120,
      width: 175,
      height: 84,
      color: '#6366f1',
      config: { layer: 'conv2d', filters: 32, kernel: 3 },
    },
    {
      id: 'ml-pool',
      type: 'action',
      label: 'MaxPool2D',
      description: '2×2 stride 2',
      x: 460,
      y: 120,
      width: 170,
      height: 84,
      color: '#0ea5e9',
      config: { layer: 'maxpool', pool: 2 },
    },
    {
      id: 'ml-flat',
      type: 'action',
      label: 'Flatten',
      description: '3D → 1D vector',
      x: 670,
      y: 120,
      width: 165,
      height: 84,
      color: '#8b5cf6',
      config: { layer: 'flatten' },
    },
    {
      id: 'ml-dense',
      type: 'ai-agent',
      label: 'Dense',
      description: 'Fully connected',
      x: 875,
      y: 60,
      width: 175,
      height: 84,
      color: '#ec4899',
      config: { layer: 'dense', units: 128 },
    },
    {
      id: 'ml-drop',
      type: 'condition',
      label: 'Dropout',
      description: 'Regularization',
      x: 875,
      y: 195,
      width: 175,
      height: 84,
      color: '#f59e0b',
      outputs: ['out'],
      config: { layer: 'dropout', rate: 0.25 },
    },
    {
      id: 'ml-out',
      type: 'output',
      label: 'Softmax Output',
      description: 'Class probs',
      x: 1090,
      y: 120,
      width: 175,
      height: 84,
      color: '#14b8a6',
      config: { layer: 'softmax', classes: 10 },
    },
  ],
  edges: [
    { id: 'mle1', sourceId: 'ml-in', targetId: 'ml-conv' },
    { id: 'mle2', sourceId: 'ml-conv', targetId: 'ml-pool' },
    { id: 'mle3', sourceId: 'ml-pool', targetId: 'ml-flat' },
    { id: 'mle4', sourceId: 'ml-flat', targetId: 'ml-dense' },
    { id: 'mle5', sourceId: 'ml-dense', targetId: 'ml-drop' },
    { id: 'mle6', sourceId: 'ml-drop', targetId: 'ml-out' },
  ],
};

/**
 * Pure TypeScript neural network tensor shape & parameter inference engine.
 */
export function inferNeuralNetwork(
  graph: FlowGraph,
  opts: { filters: number; denseUnits: number; dropout: number; classes: number }
): TensorInference {
  const shapes: Record<string, string> = {};
  const paramsByNode: Record<string, number> = {};
  const warnings: string[] = [];
  let totalParams = 0;

  const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));
  const inMap = new Map<string, string[]>();
  const outMap = new Map<string, string[]>();
  for (const e of graph.edges) {
    outMap.set(e.sourceId, [...(outMap.get(e.sourceId) ?? []), e.targetId]);
    inMap.set(e.targetId, [...(inMap.get(e.targetId) ?? []), e.sourceId]);
  }

  const currentDim = new Map<string, number[]>();
  const queue = graph.nodes.filter(n => n.config?.['layer'] === 'input' || !inMap.get(n.id)?.length).map(n => n.id);
  const seen = new Set<string>();

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const node = nodeMap.get(id);
    if (!node) continue;
    const layer = String(node.config?.['layer'] ?? 'dense');
    const prevId = (inMap.get(id) ?? [])[0];
    const prev = prevId ? currentDim.get(prevId) : undefined;
    let next: number[] = prev ? [...prev] : [3, 64, 64];
    let params = 0;

    if (layer === 'input') {
      next = [
        Number(node.config?.['channels'] ?? 3),
        Number(node.config?.['size'] ?? 64),
        Number(node.config?.['size'] ?? 64),
      ];
    } else if (layer === 'conv2d') {
      const inCh = prev && prev.length === 3 ? prev[0] : 3;
      const h = prev && prev.length === 3 ? prev[1] : 64;
      const w = prev && prev.length === 3 ? prev[2] : 64;
      const k = Number(node.config?.['kernel'] ?? 3);
      next = [opts.filters, Math.max(1, h - k + 1), Math.max(1, w - k + 1)];
      params = inCh * opts.filters * k * k + opts.filters;
    } else if (layer === 'maxpool') {
      const p = Number(node.config?.['pool'] ?? 2);
      if (prev && prev.length === 3) {
        next = [prev[0], Math.max(1, Math.floor(prev[1] / p)), Math.max(1, Math.floor(prev[2] / p))];
      }
    } else if (layer === 'flatten') {
      next = [prev ? prev.reduce((a, b) => a * b, 1) : 1];
    } else if (layer === 'dense') {
      if (prev && prev.length > 1) {
        warnings.push(`"${node.label}" expects 1D input — insert Flatten before Dense.`);
      }
      const inUnits = prev ? prev.reduce((a, b) => a * b, 1) : 1;
      next = [opts.denseUnits];
      params = inUnits * opts.denseUnits + opts.denseUnits;
    } else if (layer === 'dropout') {
      next = prev ? [...prev] : [opts.denseUnits];
    } else if (layer === 'softmax') {
      const inUnits = prev ? prev.reduce((a, b) => a * b, 1) : opts.denseUnits;
      next = [opts.classes];
      params = inUnits * opts.classes + opts.classes;
    }

    currentDim.set(id, next);
    shapes[id] = `[B, ${next.join(', ')}]`;
    paramsByNode[id] = params;
    totalParams += params;

    for (const nxt of outMap.get(id) ?? []) queue.push(nxt);
  }

  return { shapes, paramsByNode, totalParams, warnings, valid: warnings.length === 0 };
}

export function formatParamCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export const STUDIO_PALETTES: Record<string, FlowPaletteItem[]> = {
  'model-builder': [
    {
      id: 'mb-in',
      label: 'Input',
      icon: '▣',
      accent: '#10b981',
      type: 'trigger',
      description: 'RGB Tensor',
      width: 175,
      height: 84,
      config: { layer: 'input', channels: 3, size: 64 },
    },
    {
      id: 'mb-conv',
      label: 'Conv2D',
      icon: '▦',
      accent: '#6366f1',
      type: 'action',
      description: '3×3 · ReLU',
      width: 175,
      height: 84,
      config: { layer: 'conv2d', filters: 32, kernel: 3 },
    },
    {
      id: 'mb-pool',
      label: 'MaxPool',
      icon: '⊞',
      accent: '#0ea5e9',
      type: 'action',
      description: '2×2 stride 2',
      width: 170,
      height: 84,
      config: { layer: 'maxpool', pool: 2 },
    },
    {
      id: 'mb-flat',
      label: 'Flatten',
      icon: '▬',
      accent: '#8b5cf6',
      type: 'action',
      description: '3D → 1D',
      width: 165,
      height: 84,
      config: { layer: 'flatten' },
    },
    {
      id: 'mb-dense',
      label: 'Dense',
      icon: '⬡',
      accent: '#ec4899',
      type: 'ai-agent',
      description: 'Linear layer',
      width: 175,
      height: 84,
      config: { layer: 'dense', units: 128 },
    },
    {
      id: 'mb-drop',
      label: 'Dropout',
      icon: '◌',
      accent: '#f59e0b',
      type: 'condition',
      outputs: ['out'],
      description: 'Regularize',
      width: 175,
      height: 84,
      config: { layer: 'dropout', rate: 0.25 },
    },
    {
      id: 'mb-out',
      label: 'Softmax',
      icon: '◉',
      accent: '#14b8a6',
      type: 'output',
      description: 'Class probs',
      width: 175,
      height: 84,
      config: { layer: 'softmax', classes: 10 },
    },
  ],
  'call-center': [
    { id: 'cc-p1', label: 'Incoming Call', icon: '☎', accent: '#10b981', type: 'trigger', description: 'DID number' },
    {
      id: 'cc-p2',
      label: 'Hours Check',
      icon: '◷',
      accent: '#f59e0b',
      type: 'condition',
      outputs: ['open', 'closed'],
      description: 'Business hours',
    },
    {
      id: 'cc-p3',
      label: 'IVR Menu',
      icon: '◈',
      accent: '#7c3aed',
      type: 'condition',
      outputs: ['sales', 'support'],
      description: 'DTMF keys',
    },
    {
      id: 'cc-p4',
      label: 'Queue',
      icon: '▤',
      accent: '#3b82f6',
      type: 'action',
      description: 'Agent pool',
      config: { agents: 5, slaSec: 60 },
    },
    { id: 'cc-p5', label: 'Voicemail', icon: '✉', accent: '#f59e0b', type: 'output', description: 'Transcript email' },
    { id: 'cc-p6', label: 'Operator', icon: '◎', accent: '#10b981', type: 'output', description: 'Live handoff' },
  ],
  'ai-ide': [
    {
      id: 'ai-p1',
      label: 'Webhook',
      icon: '⚡',
      accent: '#10b981',
      type: 'trigger',
      description: 'POST event',
      config: { latencyMs: 10, costUsd: 0, valid: true },
    },
    {
      id: 'ai-p2',
      label: 'Vector RAG',
      icon: '◉',
      accent: '#06b6d4',
      type: 'action',
      description: 'Top-K search',
      config: { model: 'embed-3', latencyMs: 75, costUsd: 0.0003, valid: true },
    },
    {
      id: 'ai-p3',
      label: 'Prompt',
      icon: '✎',
      accent: '#3b82f6',
      type: 'action',
      description: 'Template v1',
      config: { latencyMs: 5, costUsd: 0, valid: true },
    },
    {
      id: 'ai-p4',
      label: 'LLM Agent',
      icon: '✨',
      accent: '#7c3aed',
      type: 'ai-agent',
      description: 'Schema output',
      config: { model: 'gpt-4.1', latencyMs: 520, costUsd: 0.004, tokens: 600, valid: true },
    },
    {
      id: 'ai-p5',
      label: 'Guardrail',
      icon: '◇',
      accent: '#f59e0b',
      type: 'condition',
      outputs: ['pass', 'block'],
      description: 'PII & safety',
      config: { latencyMs: 20, costUsd: 0, valid: true },
    },
    {
      id: 'ai-p6',
      label: 'API Sink',
      icon: '↗',
      accent: '#10b981',
      type: 'output',
      description: 'Dispatch',
      config: { latencyMs: 45, costUsd: 0, valid: true },
    },
  ],
  circuit: [
    {
      id: 'cir-p1',
      label: 'Battery',
      icon: '🔋',
      accent: '#f59e0b',
      type: 'trigger',
      width: 170,
      height: 86,
      config: { part: 'battery', voltage: 9 },
    },
    {
      id: 'cir-p2',
      label: 'Switch',
      icon: '⏻',
      accent: '#3b82f6',
      type: 'condition',
      outputs: ['out'],
      width: 170,
      height: 86,
      config: { part: 'switch', closed: true },
    },
    {
      id: 'cir-p3',
      label: 'Resistor',
      icon: '〰',
      accent: '#8b5cf6',
      type: 'action',
      width: 170,
      height: 86,
      config: { part: 'resistor', ohms: 470 },
    },
    {
      id: 'cir-p4',
      label: 'LED',
      icon: '💡',
      accent: '#10b981',
      type: 'output',
      width: 180,
      height: 86,
      config: { part: 'led', vf: 2.0, maxMa: 25 },
    },
    {
      id: 'cir-p5',
      label: 'Ground',
      icon: '⏚',
      accent: '#64748b',
      type: 'action',
      width: 180,
      height: 80,
      config: { part: 'meter' },
    },
  ],
};
