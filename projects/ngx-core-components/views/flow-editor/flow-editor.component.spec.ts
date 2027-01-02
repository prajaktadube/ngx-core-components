import { TestBed } from '@angular/core/testing';
import { FlowEditorComponent } from './flow-editor.component';
import {
  alignNodes,
  applyEdgeCrossingBridges,
  autoLayoutFlow,
  buildExecutionPlan,
  canAddEdge,
  collectGroupDescendants,
  computeAlignmentGuides,
  computeEdgePath,
  computeGraphBounds,
  computePointAlongEdge,
  computeWaypointedEdgePath,
  expandAncestorGroups,
  extractUpstreamVariables,
  findContainingGroup,
  findSpatialNeighbor,
  fitGroupToChildren,
  getNearestPortPair,
  getOutputPorts,
  getPortCoords,
  isRectInViewport,
  parseFlowGraph,
  snapToGrid,
  swimlaneLayoutFlow,
  validateFlowGraph,
  wouldCreateCycle,
  type FlowGraph,
} from './flow-editor.util';
import { BroadcastChannelCollabAdapter } from './flow-editor.collab';
import {
  exportFlowToSvg,
  exportToBpmnXml,
  exportToLangGraph,
  exportToMermaid,
  exportToN8n,
  importFromMermaid,
  importFromN8n,
} from './flow-editor.adapters';

const SAMPLE_GRAPH: FlowGraph = {
  nodes: [
    { id: 'n1', type: 'trigger', label: 'Webhook', x: 40, y: 80 },
    { id: 'n2', type: 'ai-agent', label: 'Triage Agent', x: 300, y: 80 },
    { id: 'n3', type: 'output', label: 'Slack Alert', x: 560, y: 80 },
  ],
  edges: [
    { id: 'e1', sourceId: 'n1', targetId: 'n2', label: 'JSON' },
    { id: 'e2', sourceId: 'n2', targetId: 'n3' },
  ],
};

describe('FlowEditorComponent & utilities', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FlowEditorComponent],
    }).compileComponents();
  });

  it('snaps, validates edges, auto-layouts, and round-trips JSON safely', () => {
    expect(snapToGrid(33, 20)).toBe(40);
    expect(canAddEdge(SAMPLE_GRAPH.edges, 'n1', 'n2')).toBeFalse();
    expect(canAddEdge(SAMPLE_GRAPH.edges, 'n1', 'n1')).toBeFalse();
    expect(canAddEdge(SAMPLE_GRAPH.edges, 'n1', 'n3')).toBeTrue();
    expect(computeEdgePath({ x: 0, y: 0 }, { x: 100, y: 50 }, 'bezier')).toContain('C ');
    expect(computeEdgePath({ x: 0, y: 0 }, { x: 100, y: 50 }, 'orthogonal')).toContain('L ');

    const laid = autoLayoutFlow(SAMPLE_GRAPH.nodes, SAMPLE_GRAPH.edges);
    expect(laid[0].x).toBeLessThan(laid[1].x);
    expect(laid[1].x).toBeLessThan(laid[2].x);

    expect(parseFlowGraph('not-json')).toBeNull();
    const parsed = parseFlowGraph(JSON.stringify(SAMPLE_GRAPH));
    expect(parsed?.nodes.length).toBe(3);
    expect(parsed?.edges.length).toBe(2);
  });

  it('adds, connects, updates, deletes nodes with undo/redo support', () => {
    const fixture = TestBed.createComponent(FlowEditorComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('graph', SAMPLE_GRAPH);
    fixture.detectChanges();

    expect(comp.nodes().length).toBe(3);
    comp.addNode('condition');
    expect(comp.nodes().length).toBe(4);
    const addedId = comp.nodes()[3].id;

    comp.startConnection('n1', new MouseEvent('click'));
    comp.completeConnection(addedId, new MouseEvent('click'));
    expect(comp.edges().length).toBe(3);

    comp.updateNode(addedId, { label: 'Urgent?' });
    expect(comp.nodes().find(n => n.id === addedId)?.label).toBe('Urgent?');

    comp.undo();
    expect(comp.nodes().find(n => n.id === addedId)?.label).not.toBe('Urgent?');
    comp.redo();
    expect(comp.nodes().find(n => n.id === addedId)?.label).toBe('Urgent?');

    comp.selectedNodeId.set(addedId);
    comp.deleteSelectedNode();
    expect(comp.nodes().length).toBe(3);
    expect(comp.edges().length).toBe(2);

    comp.toggleEdgeStyle();
    expect(comp.edgeStyle()).toBe('orthogonal');
    comp.toggleEdgeStyle();
    expect(comp.edgeStyle()).toBe('smart');
    comp.toggleEdgeStyle();
    expect(comp.edgeStyle()).toBe('straight');
    expect(comp.importJson('invalid')).toBeFalse();
  });

  it('supports Tier 1-3 features: alignment guides, smart routing, adapters, swimlanes, comments, locks', () => {
    const g: FlowGraph = {
      nodes: [
        { id: 't1', type: 'trigger', label: 'Webhook', x: 40, y: 100, swimlane: 'Ingest', mockOutput: { userId: 7 } },
        { id: 'a1', type: 'ai-agent', label: 'Summarize', x: 280, y: 100, swimlane: 'AI' },
        { id: 'o1', type: 'output', label: 'Slack', x: 520, y: 100, swimlane: 'Ops', locked: true },
      ],
      edges: [
        { id: 'e1', sourceId: 't1', targetId: 'a1' },
        { id: 'e2', sourceId: 'a1', targetId: 'o1' },
      ],
    };

    const guides = computeAlignmentGuides({ x: 42, y: 103, w: 196, h: 76 }, [g.nodes[0]], 6);
    expect(guides.snapX).toBe(40);
    expect(guides.snapY).toBe(100);

    const smartPath = computeEdgePath({ x: 40, y: 138 }, { x: 520, y: 138 }, 'smart', 'LR', g.nodes);
    expect(smartPath).toContain('L ');

    const vars = extractUpstreamVariables('a1', g.nodes, g.edges);
    expect(vars.some(v => v.expression === '{{t1.userId}}')).toBeTrue();

    expect(isRectInViewport(0, 0, 100, 100, { x: 0, y: 0, w: 800, h: 600 })).toBeTrue();
    expect(isRectInViewport(2000, 2000, 100, 100, { x: 0, y: 0, w: 800, h: 600 })).toBeFalse();

    const lanes = swimlaneLayoutFlow(g.nodes, g.edges);
    expect(lanes.lanes.length).toBe(3);

    const svg = exportFlowToSvg(g);
    expect(svg).toContain('<svg');
    const mmd = exportToMermaid(g);
    expect(mmd).toContain('flowchart LR');
    expect(importFromMermaid(mmd)?.nodes.length).toBe(3);

    const n8n = exportToN8n(g);
    expect(importFromN8n(n8n)?.nodes.length).toBe(3);
    expect(exportToLangGraph(g)).toContain('"entry_point": "t1"');
    expect(exportToBpmnXml(g)).toContain('<bpmn:startEvent');

    const fixture = TestBed.createComponent(FlowEditorComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('graph', g);
    fixture.detectChanges();

    comp.addKind('group');
    comp.addKind('note');
    expect(comp.nodes().length).toBe(5);

    comp.selectedNodeIds.set(new Set(['o1']));
    comp.deleteSelectedNode();
    expect(comp.nodes().some(n => n.id === 'o1')).toBeTrue();

    comp.commentDraft.set('Check rate limits');
    comp.addComment('a1');
    expect(comp.commentCount('a1')).toBe(1);
    comp.deleteComment(comp.localComments()[0].id);
    expect(comp.commentCount('a1')).toBe(0);

    comp.switchSchemaFormat('mermaid');
    expect(comp.schemaDraft()).toContain('flowchart');
  });

  it('supports Foblex-parity features: auto ports, waypoints, parent groups, spatial nav, resize/rotate/bg', () => {
    const grp = {
      id: 'g1',
      type: 'action' as const,
      kind: 'group' as const,
      label: 'Group',
      x: 0,
      y: 0,
      width: 320,
      height: 180,
    };
    const child = { id: 'c1', type: 'action' as const, label: 'Child', x: 40, y: 60, parentId: 'g1' };
    const right = { id: 'r1', type: 'output' as const, label: 'Right', x: 500, y: 60 };
    const below = { id: 'b1', type: 'action' as const, label: 'Below', x: 40, y: 320 };

    const pair = getNearestPortPair(child, below);
    expect(pair.direction).toBe('TB');

    const wpPath = computeWaypointedEdgePath({ x: 0, y: 0 }, { x: 100, y: 100 }, [{ x: 50, y: 10 }]);
    expect(wpPath).toBe('M 0 0 L 50 10 L 100 100');

    expect(findContainingGroup(child, [grp])?.id).toBe('g1');
    expect(findContainingGroup(right, [grp])).toBeNull();

    const expanded = fitGroupToChildren(grp, [grp, { ...child, x: 400, y: 200 }], 20, 36, true);
    expect(expanded.width!).toBeGreaterThan(320);

    expect(findSpatialNeighbor(child, [child, right, below], 'right')?.id).toBe('r1');
    expect(findSpatialNeighbor(child, [child, right, below], 'down')?.id).toBe('b1');

    const fixture = TestBed.createComponent(FlowEditorComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('graph', {
      nodes: [grp, child, right, below],
      edges: [{ id: 'e1', sourceId: 'c1', targetId: 'r1' }],
    });
    fixture.componentRef.setInput('background', 'lines');
    fixture.componentRef.setInput('connectorMode', 'auto');
    fixture.componentRef.setInput('layoutFn', (ns: (typeof grp)[]) => ns.map((n, i) => ({ ...n, x: i * 150 })));
    fixture.detectChanges();

    expect(comp.activeBg()).toBe('lines');
    comp.cycleBackground();
    expect(comp.activeBg()).toBe('cross');
    expect(comp.activeConnectorMode()).toBe('auto');

    comp.addWaypointAtMidpoint({ id: 'e1', mid: { x: 250, y: 90 } }, new PointerEvent('pointerdown'));
    expect(comp.edges()[0].waypoints?.length).toBe(1);
    comp.removeWaypoint('e1', 0, new MouseEvent('dblclick'));
    expect(comp.edges()[0].waypoints?.length).toBe(0);

    comp.autoLayout();
    expect(comp.nodes()[1].x).toBe(150);

    // Regression: cyclic execution plan starts at trigger and steps in waves (instead of 1 collapsed wave)
    const cyclicGraph: FlowGraph = {
      nodes: [
        { id: 'bat', type: 'trigger', label: 'Battery', x: 0, y: 0 },
        { id: 'sw', type: 'condition', label: 'Switch', x: 200, y: 0 },
        { id: 'led', type: 'output', label: 'LED', x: 400, y: 0 },
      ],
      edges: [
        { id: 'ce1', sourceId: 'bat', targetId: 'sw' },
        { id: 'ce2', sourceId: 'sw', targetId: 'led' },
        { id: 'ce3', sourceId: 'led', targetId: 'bat' },
      ],
    };
    const cyclicWaves = buildExecutionPlan(cyclicGraph.nodes, cyclicGraph.edges);
    expect(cyclicWaves.length).toBe(3);
    expect(cyclicWaves[0][0].id).toBe('bat');
    expect(cyclicWaves[1][0].id).toBe('sw');
    expect(cyclicWaves[2][0].id).toBe('led');
  });

  it('supports nested groups, bridges, multi-labels, canConnect, history labels, retries, and collab adapter', async () => {
    const outer = {
      id: 'outer',
      type: 'action' as const,
      kind: 'group' as const,
      label: 'Outer',
      x: 0,
      y: 0,
      width: 400,
      height: 260,
    };
    const inner = {
      id: 'inner',
      type: 'action' as const,
      kind: 'group' as const,
      label: 'Inner',
      parentId: 'outer',
      x: 20,
      y: 50,
      width: 220,
      height: 150,
    };
    const leaf = { id: 'leaf', type: 'action' as const, label: 'Leaf', parentId: 'inner', x: 460, y: 90 };

    expect(collectGroupDescendants('outer', [outer, inner, leaf])).toEqual(['inner', 'leaf']);
    const expanded = expandAncestorGroups('leaf', [outer, inner, leaf], 20, 36);
    expect(expanded.find(n => n.id === 'outer')!.width!).toBeGreaterThan(400);

    const bridged = applyEdgeCrossingBridges(['M 0 50 L 200 50', 'M 100 0 L 100 100'], 6);
    expect(bridged[0]).toContain('A 6 6');
    expect(computePointAlongEdge({ x: 0, y: 0 }, { x: 100, y: 50 }, 0.2)).toEqual({ x: 20, y: 10 });

    const adapter = new BroadcastChannelCollabAdapter('ngx-test-room', 'p1');
    const unsub = adapter.onCursors(() => undefined);
    adapter.connect();
    adapter.disconnect();
    unsub();

    const fixture = TestBed.createComponent(FlowEditorComponent);
    const comp = fixture.componentInstance;
    let attemptsSeen = 0;
    fixture.componentRef.setInput('graph', {
      nodes: [
        { id: 's1', type: 'trigger', label: 'Start', x: 0, y: 0, retryCount: 1 },
        {
          id: 's2',
          type: 'output',
          label: 'Sub',
          x: 240,
          y: 0,
          subWorkflow: { nodes: [{ id: 'x', type: 'action', label: 'X', x: 0, y: 0 }], edges: [] },
        },
      ],
      edges: [{ id: 'e1', sourceId: 's1', targetId: 's2', startLabel: '1', endLabel: 'N' }],
    });
    fixture.componentRef.setInput('canConnect', () => false);
    fixture.componentRef.setInput('executeNode', async (n: { id: string }) => {
      if (n.id === 's1' && attemptsSeen++ === 0) throw new Error('transient');
      return { output: { ok: true } };
    });
    fixture.detectChanges();

    comp.startConnection('s2', new MouseEvent('click'));
    comp.completeConnection('s1', new MouseEvent('click'));
    expect(comp.edges().length).toBe(1);
    expect(comp.notice()).toContain('canConnect');

    comp.addNode('action');
    expect(comp.history().length).toBe(1);
    comp.restoreHistoryIndex(0);
    expect(comp.nodes().length).toBe(2);

    await comp.runSimulation();
    const s1Step = comp.executionLog().find(s => s.nodeId === 's1');
    const s2Step = comp.executionLog().find(s => s.nodeId === 's2');
    expect(s1Step?.status).toBe('success');
    expect(s1Step?.attempts).toBe(2);
    expect(s2Step?.output?.['subWorkflowNodes']).toBe(1);

    // Custom iconClass & icon preserved via addPaletteItem and JSON parse
    comp.addPaletteItem({
      id: 'fa-node',
      label: 'Robot',
      icon: 'smart_toy',
      iconClass: 'fa-solid fa-robot',
      accent: '#7c3aed',
      type: 'ai-agent',
      config: { secretRef: 'vault:key-1', apiKey: 'sk-should-redact-123456' },
    });
    const added = comp.nodes()[comp.nodes().length - 1];
    expect(added.icon).toBe('smart_toy');
    expect(added.iconClass).toBe('fa-solid fa-robot');
    const parsed = parseFlowGraph(comp.exportJson());
    const exportedNode = parsed?.nodes.find(n => n.id === added.id);
    expect(exportedNode?.iconClass).toBe('fa-solid fa-robot');
    expect(exportedNode?.config?.['secretRef']).toBe('vault:key-1');
    expect(exportedNode?.config?.['apiKey']).toBe('[REDACTED]');
  });

  it('supports branch ports, validation, alignment, multi-select, readonly, and simulation', () => {
    const branchedGraph: FlowGraph = {
      nodes: [
        { id: 't1', type: 'trigger', label: 'Start', x: 40, y: 100 },
        { id: 'c1', type: 'condition', label: 'Route', x: 300, y: 100, outputs: ['yes', 'no', 'retry'] },
        { id: 'o1', type: 'output', label: 'Done', x: 560, y: 40 },
        { id: 'x1', type: 'action', label: 'Orphan', x: 560, y: 220 },
      ],
      edges: [
        { id: 'e1', sourceId: 't1', targetId: 'c1' },
        { id: 'e2', sourceId: 'c1', targetId: 'o1', sourcePort: 'yes' },
      ],
    };

    expect(getOutputPorts(branchedGraph.nodes[1])).toEqual(['yes', 'no', 'retry']);
    expect(computeEdgePath({ x: 0, y: 0 }, { x: 100, y: 100 }, 'straight')).toBe('M 0 0 L 100 100');

    const issues = validateFlowGraph(branchedGraph.nodes, branchedGraph.edges);
    expect(issues.some(i => i.nodeId === 'x1')).toBeTrue();

    const waves = buildExecutionPlan(branchedGraph.nodes, branchedGraph.edges);
    expect(waves.length).toBeGreaterThanOrEqual(2);

    const aligned = alignNodes(branchedGraph.nodes, new Set(['o1', 'x1']), 'left');
    expect(aligned.find(n => n.id === 'o1')?.x).toBe(aligned.find(n => n.id === 'x1')?.x);

    const fixture = TestBed.createComponent(FlowEditorComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('graph', branchedGraph);
    fixture.detectChanges();

    comp.selectedNodeIds.set(new Set(['t1', 'c1']));
    comp.duplicateSelectedNode();
    expect(comp.nodes().length).toBe(6);

    comp.selectedNodeIds.set(new Set(['o1', 'x1']));
    comp.alignSelected('top');
    const o1 = comp.nodes().find(n => n.id === 'o1');
    const x1 = comp.nodes().find(n => n.id === 'x1');
    expect(o1?.y).toBe(x1?.y);

    comp.runSimulation();
    expect(comp.isRunning()).toBeTrue();
    comp.stopSimulation();
    expect(comp.isRunning()).toBeFalse();

    fixture.componentRef.setInput('readonly', true);
    fixture.detectChanges();
    const countBefore = comp.nodes().length;
    comp.addNode('action');
    expect(comp.nodes().length).toBe(countBefore);
  });

  it('supports cycle prevention, TB layout, duplication, fitView, clear, and import modal', () => {
    expect(wouldCreateCycle(SAMPLE_GRAPH.edges, 'n3', 'n1')).toBeTrue();
    expect(wouldCreateCycle(SAMPLE_GRAPH.edges, 'n1', 'n3')).toBeFalse();
    expect(canAddEdge(SAMPLE_GRAPH.edges, 'n3', 'n1', true)).toBeFalse();

    const bounds = computeGraphBounds(SAMPLE_GRAPH.nodes);
    expect(bounds.width).toBeGreaterThan(500);

    const tbOut = getPortCoords(SAMPLE_GRAPH.nodes[0], 'out', 196, 76, 'TB');
    const tbIn = getPortCoords(SAMPLE_GRAPH.nodes[0], 'in', 196, 76, 'TB');
    expect(tbOut.y).toBeGreaterThan(tbIn.y);

    const fixture = TestBed.createComponent(FlowEditorComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('graph', SAMPLE_GRAPH);
    fixture.componentRef.setInput('preventCycles', true);
    fixture.detectChanges();

    comp.startConnection('n3', new MouseEvent('click'));
    comp.completeConnection('n1', new MouseEvent('click'));
    expect(comp.edges().length).toBe(2);
    expect(comp.notice()).toContain('Cycle blocked');

    comp.selectedNodeId.set('n2');
    comp.duplicateSelectedNode();
    expect(comp.nodes().length).toBe(4);

    comp.toggleLayoutDirection();
    expect(comp.direction()).toBe('TB');

    comp.openImportModal();
    comp.importDraft.set('{ bad json');
    comp.confirmImport();
    expect(comp.importError()).toBeTruthy();
    comp.importDraft.set(JSON.stringify(SAMPLE_GRAPH));
    comp.confirmImport();
    expect(comp.importOpen()).toBeFalse();
    expect(comp.nodes().length).toBe(3);

    comp.fitView();
    expect(comp.zoom()).toBeGreaterThanOrEqual(0.35);

    comp.clearCanvas();
    expect(comp.nodes().length).toBe(0);
    comp.undo();
    expect(comp.nodes().length).toBe(3);
  });

  it('rejects malformed Mermaid/n8n/JSON imports safely and handles keyboard navigation & shortcuts', () => {
    expect(importFromMermaid('not a flowchart')).toBeNull();
    expect(importFromN8n('{ invalid json')).toBeNull();
    expect(importFromN8n(JSON.stringify({ nodes: 'nope' }))).toBeNull();
    expect(parseFlowGraph(JSON.stringify({ nodes: [], edges: 'bad' }))).toBeNull();

    const fixture = TestBed.createComponent(FlowEditorComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('graph', SAMPLE_GRAPH);
    fixture.detectChanges();

    expect(comp.importJson('{broken')).toBeFalse();
    expect(comp.nodes().length).toBe(3);

    comp.selectedNodeId.set('n1');
    comp.selectedNodeIds.set(new Set(['n1']));
    const viewport = fixture.nativeElement.querySelector('.flow-viewport') as HTMLElement | null;
    if (viewport) {
      const startX = comp.nodes().find(n => n.id === 'n1')!.x;
      viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      expect(comp.nodes().find(n => n.id === 'n1')!.x).toBeGreaterThan(startX);
      viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true }));
      expect(comp.selectedNodeId()).toBe('n2');
      viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
      expect(comp.nodes().length).toBe(2);
      viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
      expect(comp.nodes().length).toBe(3);
    } else {
      expect(comp.nodes().length).toBe(3);
    }
  });
});
