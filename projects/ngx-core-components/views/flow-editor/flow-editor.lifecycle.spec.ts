import {
  FLOW_GRAPH_SCHEMA_VERSION,
  InMemoryFlowRevisionAdapter,
  diffFlowGraphs,
  migrateFlowGraph,
  redactErrorMessage,
  redactFlowSecrets,
} from './flow-editor.lifecycle';
import type { FlowGraph } from './flow-editor.util';

describe('FlowEditor lifecycle utilities', () => {
  const baseGraph: FlowGraph = {
    nodes: [
      {
        id: 'n1',
        type: 'ai-agent',
        label: 'LLM Node',
        x: 0,
        y: 0,
        config: { secretRef: 'vault:openai-prod', apiKey: 'sk-live-supersecret123456', model: 'gpt-4o' },
      },
      { id: 'n2', type: 'output', label: 'Notify', x: 240, y: 0 },
    ],
    edges: [{ id: 'e1', sourceId: 'n1', targetId: 'n2' }],
  };

  it('redacts raw secrets while preserving ID-only references and scrubs bearer tokens from errors', () => {
    const scrubbed = redactFlowSecrets(baseGraph);
    expect(scrubbed.nodes[0].config?.['secretRef']).toBe('vault:openai-prod');
    expect(scrubbed.nodes[0].config?.['apiKey']).toBe('[REDACTED]');
    expect(scrubbed.nodes[0].config?.['model']).toBe('gpt-4o');
    expect(redactErrorMessage(new Error('401 Bearer abc.def.ghi failed'))).toBe('401 Bearer [REDACTED] failed');
    expect(redactErrorMessage('Invalid key sk-1234567890abcdef')).toBe('Invalid key [REDACTED]');
  });

  it('migrates v1 unversioned graphs to v2, rejects unsupported future versions, and diffs revisions', () => {
    const migrated = migrateFlowGraph(baseGraph);
    expect(migrated.ok).toBeTrue();
    if (migrated.ok) {
      expect(migrated.migratedFrom).toBe(1);
      expect(migrated.graph.schemaVersion).toBe(FLOW_GRAPH_SCHEMA_VERSION);
      expect(migrated.graph.lifecycleStatus).toBe('draft');
      expect(migrated.graph.nodes[0].config?.['apiKey']).toBe('[REDACTED]');
    }

    expect(migrateFlowGraph({ nodes: [], edges: [], schemaVersion: 99 }).ok).toBeFalse();
    expect(migrateFlowGraph({ nodes: 'bad', edges: [] }).ok).toBeFalse();

    const updated: FlowGraph = {
      nodes: [baseGraph.nodes[0], { id: 'n3', type: 'action', label: 'Filter', x: 120, y: 120 }],
      edges: [{ id: 'e2', sourceId: 'n1', targetId: 'n3' }],
    };
    const diff = diffFlowGraphs(baseGraph, updated);
    expect(diff.addedNodes).toEqual(['n3']);
    expect(diff.removedNodes).toEqual(['n2']);
    expect(diff.addedEdges).toEqual(['e2']);
    expect(diff.removedEdges).toEqual(['e1']);
  });

  it('persists named redacted revisions via InMemoryFlowRevisionAdapter', async () => {
    const adapter = new InMemoryFlowRevisionAdapter();
    const saved = await adapter.save('wf-1', {
      name: 'Initial draft',
      lifecycleStatus: 'validated',
      graph: { ...baseGraph, schemaVersion: FLOW_GRAPH_SCHEMA_VERSION },
    });
    expect(saved.graph.nodes[0].config?.['apiKey']).toBe('[REDACTED]');
    const loaded = await adapter.load('wf-1', saved.id);
    expect(loaded?.name).toBe('Initial draft');
    expect((await adapter.list('wf-1')).length).toBe(1);
  });
});
