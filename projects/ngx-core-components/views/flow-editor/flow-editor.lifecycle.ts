import type { FlowEdge, FlowGraph, FlowNode } from './flow-editor.util';

export const FLOW_GRAPH_SCHEMA_VERSION = 2;

export type FlowLifecycleStatus = 'draft' | 'validated' | 'published';

export interface VersionedFlowGraph extends FlowGraph {
  schemaVersion: number;
  lifecycleStatus?: FlowLifecycleStatus;
  revisionId?: string;
}

export interface FlowGraphDiff {
  addedNodes: string[];
  removedNodes: string[];
  changedNodes: string[];
  addedEdges: string[];
  removedEdges: string[];
}

export interface FlowRevisionRecord {
  id: string;
  name: string;
  createdAt: string;
  author?: string;
  lifecycleStatus: FlowLifecycleStatus;
  graph: VersionedFlowGraph;
}

export interface FlowRevisionAdapter {
  list(workflowId: string): Promise<FlowRevisionRecord[]>;
  save(workflowId: string, record: Omit<FlowRevisionRecord, 'id' | 'createdAt'>): Promise<FlowRevisionRecord>;
  load(workflowId: string, revisionId: string): Promise<FlowRevisionRecord | null>;
}

export interface FlowStepLog {
  nodeId: string;
  status: 'queued' | 'running' | 'success' | 'error' | 'cancelled' | 'skipped';
  timestamp: string;
  durationMs?: number;
  attempt: number;
  errorMessage?: string;
}

export interface FlowExecutionAdapter {
  start(graph: VersionedFlowGraph, input?: Record<string, unknown>): Promise<{ runId: string; logs: FlowStepLog[] }>;
  cancel(runId: string): Promise<void>;
  retry(runId: string, nodeId?: string): Promise<FlowStepLog[]>;
  resume(runId: string, nodeId: string, payload?: Record<string, unknown>): Promise<FlowStepLog[]>;
}

const SECRET_KEY_RE = /(api[-_]?key|password|passwd|secret|token|authorization|private[-_]?key|credential)/i;

/**
 * Strips raw secret/credential values from node `config` and `mockOutput`
 * while preserving ID-only references (`secretRef`, `credentialId`, `*_ref`).
 * Call before persisting graphs, local drafts, exports, or collab messages.
 */
export function redactFlowSecrets<T extends FlowGraph>(graph: T): T {
  const scrubObject = (obj: Record<string, unknown> | undefined): Record<string, unknown> | undefined => {
    if (!obj) return obj;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (/ref$|id$/i.test(k)) {
        out[k] = v;
      } else if (SECRET_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        out[k] = scrubObject(v as Record<string, unknown>);
      } else {
        out[k] = v;
      }
    }
    return out;
  };

  return {
    ...graph,
    nodes: graph.nodes.map(node => ({
      ...node,
      config: scrubObject(node.config),
      mockOutput: scrubObject(node.mockOutput),
    })),
  };
}

/** Redacts secret-looking bearer tokens / key assignments from runtime error messages. */
export function redactErrorMessage(raw: unknown): string {
  const msg = raw instanceof Error ? raw.message : String(raw ?? 'Unknown error');
  return msg
    .replace(/Bearer\s+[A-Za-z0-9._\-+/=]+/gi, 'Bearer [REDACTED]')
    .replace(/(sk-[A-Za-z0-9]{8,}|ghp_[A-Za-z0-9]{10,}|AKIA[0-9A-Z]{12,})/g, '[REDACTED]');
}

/**
 * Migrates unversioned v1 FlowGraph objects to `FLOW_GRAPH_SCHEMA_VERSION` (v2).
 * Rejects malformed payloads and unsupported future versions safely.
 */
export function migrateFlowGraph(
  raw: unknown
): { ok: true; graph: VersionedFlowGraph; migratedFrom: number } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Flow graph document must be a JSON object.' };
  }
  const doc = raw as Partial<VersionedFlowGraph>;
  if (!Array.isArray(doc.nodes) || !Array.isArray(doc.edges)) {
    return { ok: false, error: 'Flow graph must contain nodes[] and edges[] arrays.' };
  }
  const version = doc.schemaVersion ?? 1;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: `Invalid schemaVersion: ${String(doc.schemaVersion)}.` };
  }
  if (version > FLOW_GRAPH_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported Flow graph schemaVersion ${version}; max supported is ${FLOW_GRAPH_SCHEMA_VERSION}.`,
    };
  }
  const status: FlowLifecycleStatus =
    doc.lifecycleStatus === 'validated' || doc.lifecycleStatus === 'published' ? doc.lifecycleStatus : 'draft';

  return {
    ok: true,
    migratedFrom: version,
    graph: redactFlowSecrets({
      nodes: doc.nodes,
      edges: doc.edges,
      schemaVersion: FLOW_GRAPH_SCHEMA_VERSION,
      lifecycleStatus: status,
      ...(doc.revisionId ? { revisionId: doc.revisionId } : {}),
    }),
  };
}

/** Computes a deterministic structural diff between two FlowGraph revisions. */
export function diffFlowGraphs(base: FlowGraph, next: FlowGraph): FlowGraphDiff {
  const baseNodes = new Map<string, FlowNode>(base.nodes.map(n => [n.id, n]));
  const nextNodes = new Map<string, FlowNode>(next.nodes.map(n => [n.id, n]));
  const baseEdges = new Set<string>(base.edges.map((e: FlowEdge) => e.id));
  const nextEdges = new Set<string>(next.edges.map((e: FlowEdge) => e.id));

  const addedNodes: string[] = [];
  const removedNodes: string[] = [];
  const changedNodes: string[] = [];

  for (const [id, node] of nextNodes) {
    const prev = baseNodes.get(id);
    if (!prev) {
      addedNodes.push(id);
    } else if (JSON.stringify(prev) !== JSON.stringify(node)) {
      changedNodes.push(id);
    }
  }
  for (const id of baseNodes.keys()) {
    if (!nextNodes.has(id)) removedNodes.push(id);
  }

  return {
    addedNodes,
    removedNodes,
    changedNodes,
    addedEdges: Array.from(nextEdges).filter(id => !baseEdges.has(id)),
    removedEdges: Array.from(baseEdges).filter(id => !nextEdges.has(id)),
  };
}

/** Reference in-memory implementation of `FlowRevisionAdapter` for demos and unit tests. */
export class InMemoryFlowRevisionAdapter implements FlowRevisionAdapter {
  private readonly store = new Map<string, FlowRevisionRecord[]>();
  private seq = 1;

  async list(workflowId: string): Promise<FlowRevisionRecord[]> {
    return [...(this.store.get(workflowId) ?? [])];
  }

  async save(workflowId: string, record: Omit<FlowRevisionRecord, 'id' | 'createdAt'>): Promise<FlowRevisionRecord> {
    const rev: FlowRevisionRecord = {
      ...record,
      id: `rev-${this.seq++}`,
      createdAt: new Date().toISOString(),
      graph: redactFlowSecrets({
        ...record.graph,
        schemaVersion: FLOW_GRAPH_SCHEMA_VERSION,
      }),
    };
    const bucket = this.store.get(workflowId) ?? [];
    bucket.unshift(rev);
    this.store.set(workflowId, bucket);
    return rev;
  }

  async load(workflowId: string, revisionId: string): Promise<FlowRevisionRecord | null> {
    return (this.store.get(workflowId) ?? []).find(r => r.id === revisionId) ?? null;
  }
}
