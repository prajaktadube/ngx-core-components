export interface DemoCodeGuide {
  id: string;
  label: string;
  description: string;
  code: string;
}

export const DEMO_CODE_GUIDES: DemoCodeGuide[] = [
  {
    id: 'model-builder',
    label: '🧠 AI Model Builder',
    description: 'Runnable ML layer palette + custom layer card template + starter CNN graph.',
    code: `import { Component, signal } from '@angular/core';
import { FlowEditorComponent, type FlowGraph, type FlowPaletteItem } from 'ngx-core-components/views';

@Component({
  selector: 'app-model-builder',
  standalone: true,
  imports: [FlowEditorComponent],
  template: \`
    <ng-template #layerTpl let-node let-accent="accent">
      <div class="layer-card">
        <span class="badge" [style.background]="accent">{{ node.config?.['layer'] || 'layer' }}</span>
        <strong>{{ node.label }}</strong>
        <code>{{ node.config?.['shape'] || '[B, ?]' }}</code>
      </div>
    </ng-template>

    <ngx-flow-editor
      [graph]="graph()"
      [height]="520"
      [paletteItems]="layers"
      [nodeTemplate]="layerTpl"
      (graphChange)="graph.set($event)"
    />
  \`,
})
export class ModelBuilderComponent {
  layers: FlowPaletteItem[] = [
    { id: 'in', label: 'Input', icon: '▣', accent: '#10b981', type: 'trigger', config: { layer: 'input', shape: '[B, 3, 64, 64]' } },
    { id: 'conv', label: 'Conv2D', icon: '▦', accent: '#6366f1', type: 'action', config: { layer: 'conv2d', filters: 32, shape: '[B, 32, 62, 62]' } },
    { id: 'pool', label: 'MaxPool', icon: '⊞', accent: '#0ea5e9', type: 'action', config: { layer: 'maxpool', shape: '[B, 32, 31, 31]' } },
    { id: 'flat', label: 'Flatten', icon: '▬', accent: '#8b5cf6', type: 'action', config: { layer: 'flatten', shape: '[B, 30752]' } },
    { id: 'dense', label: 'Dense', icon: '⬡', accent: '#ec4899', type: 'ai-agent', config: { layer: 'dense', units: 128, shape: '[B, 128]' } },
    { id: 'out', label: 'Softmax', icon: '◉', accent: '#14b8a6', type: 'output', config: { layer: 'softmax', classes: 10, shape: '[B, 10]' } },
  ];

  graph = signal<FlowGraph>({
    nodes: [
      { id: 'n1', type: 'trigger', label: 'Input Tensor', x: 40, y: 120, color: '#10b981', config: { layer: 'input', shape: '[B, 3, 64, 64]' } },
      { id: 'n2', type: 'action', label: 'Conv2D', x: 280, y: 120, color: '#6366f1', config: { layer: 'conv2d', filters: 32, shape: '[B, 32, 62, 62]' } },
      { id: 'n3', type: 'output', label: 'Softmax', x: 520, y: 120, color: '#14b8a6', config: { layer: 'softmax', classes: 10, shape: '[B, 10]' } },
    ],
    edges: [
      { id: 'e1', sourceId: 'n1', targetId: 'n2' },
      { id: 'e2', sourceId: 'n2', targetId: 'n3' },
    ],
  });
}`,
  },
  {
    id: 'call-center',
    label: '☎ Call Center IVR',
    description: 'Branching DTMF output ports + SLA node cards + runnable call simulator via executeNode.',
    code: `import { Component, signal } from '@angular/core';
import {
  FlowEditorComponent,
  type FlowExecuteHandler,
  type FlowGraph,
  type FlowPaletteItem,
} from 'ngx-core-components/views';

@Component({
  selector: 'app-call-center',
  standalone: true,
  imports: [FlowEditorComponent],
  template: \`
    <ng-template #ivrTpl let-node let-status="status" let-accent="accent">
      <div>
        <span [style.color]="accent">{{ node.type }} · {{ status }}</span>
        <strong>{{ node.label }}</strong>
        @if (node.config?.['agents']) {
          <small>{{ node.config?.['agents'] }} agents · SLA {{ node.config?.['slaSec'] }}s</small>
        }
      </div>
    </ng-template>

    <ngx-flow-editor
      [graph]="graph()"
      [height]="520"
      [paletteItems]="palette"
      [nodeTemplate]="ivrTpl"
      [executeNode]="simulateCall"
    />
  \`,
})
export class CallCenterComponent {
  palette: FlowPaletteItem[] = [
    { id: 'in', label: 'Incoming Call', icon: '☎', accent: '#10b981', type: 'trigger' },
    { id: 'hrs', label: 'Hours Check', icon: '◷', accent: '#f59e0b', type: 'condition', outputs: ['open', 'closed'] },
    { id: 'menu', label: 'IVR Menu', icon: '◈', accent: '#7c3aed', type: 'condition', outputs: ['sales', 'support'] },
    { id: 'q', label: 'Queue', icon: '▤', accent: '#3b82f6', type: 'action', config: { agents: 5, slaSec: 60 } },
    { id: 'vm', label: 'Voicemail', icon: '✉', accent: '#f59e0b', type: 'output' },
  ];

  graph = signal<FlowGraph>({
    nodes: [
      { id: 'in', type: 'trigger', label: 'Incoming Call', x: 40, y: 120, color: '#10b981' },
      { id: 'hrs', type: 'condition', label: 'Hours Check', outputs: ['open', 'closed'], x: 280, y: 120, color: '#f59e0b' },
      { id: 'sales', type: 'action', label: 'Sales Queue', x: 540, y: 40, color: '#3b82f6', config: { agents: 4, slaSec: 60 } },
      { id: 'vm', type: 'output', label: 'Voicemail', x: 540, y: 200, color: '#f59e0b' },
    ],
    edges: [
      { id: 'e1', sourceId: 'in', targetId: 'hrs' },
      { id: 'e2', sourceId: 'hrs', targetId: 'sales', sourcePort: 'open', label: 'open' },
      { id: 'e3', sourceId: 'hrs', targetId: 'vm', sourcePort: 'closed', label: 'closed' },
    ],
  });

  simulateCall: FlowExecuteHandler = async node => {
    if (node.id === 'hrs') return { branch: 'open', output: { open: true } };
    return { output: { routedTo: node.label } };
  };
}`,
  },
  {
    id: 'ai-ide',
    label: '✨ AI Low-Code Platform',
    description: 'Model badges, validation ticks, cost/latency metadata & retry policy per node.',
    code: `import { Component, signal } from '@angular/core';
import { FlowEditorComponent, type FlowGraph, type FlowPaletteItem } from 'ngx-core-components/views';

@Component({
  selector: 'app-ai-studio',
  standalone: true,
  imports: [FlowEditorComponent],
  template: \`
    <ng-template #aiTpl let-node let-accent="accent">
      <div>
        <span [style.background]="accent">{{ node.config?.['model'] || node.type }}</span>
        <strong>{{ node.label }}</strong>
        <small>{{ node.config?.['latencyMs'] ?? 0 }}ms · \${{ node.config?.['costUsd'] ?? 0 }}</small>
      </div>
    </ng-template>

    <ngx-flow-editor
      [graph]="graph()"
      [height]="520"
      [paletteItems]="palette"
      [nodeTemplate]="aiTpl"
      [preventCycles]="true"
      [autoSaveKey]="'ai-ide-draft'"
    />
  \`,
})
export class AiStudioComponent {
  palette: FlowPaletteItem[] = [
    { id: 'wh', label: 'Webhook', icon: '⚡', accent: '#10b981', type: 'trigger', config: { latencyMs: 10, costUsd: 0 } },
    { id: 'rag', label: 'Vector RAG', icon: '◉', accent: '#06b6d4', type: 'action', config: { model: 'embed-3', latencyMs: 75, costUsd: 0.0003 } },
    { id: 'llm', label: 'LLM Agent', icon: '✨', accent: '#7c3aed', type: 'ai-agent', config: { model: 'gpt-4.1', latencyMs: 520, costUsd: 0.004 } },
    { id: 'grd', label: 'Guardrail', icon: '◇', accent: '#f59e0b', type: 'condition', outputs: ['pass', 'block'] },
  ];

  graph = signal<FlowGraph>({
    nodes: [
      { id: 'wh', type: 'trigger', label: 'Webhook', x: 40, y: 120, color: '#10b981', config: { latencyMs: 10, costUsd: 0 } },
      { id: 'rag', type: 'action', label: 'Vector RAG', x: 280, y: 120, color: '#06b6d4', config: { model: 'embed-3', latencyMs: 75, costUsd: 0.0003 } },
      { id: 'llm', type: 'ai-agent', label: 'Triage Agent', x: 520, y: 120, color: '#7c3aed', retryCount: 2, config: { model: 'gpt-4.1', latencyMs: 520, costUsd: 0.004 } },
    ],
    edges: [
      { id: 'e1', sourceId: 'wh', targetId: 'rag' },
      { id: 'e2', sourceId: 'rag', targetId: 'llm' },
    ],
  });
}`,
  },
  {
    id: 'circuit',
    label: '⚡ Circuit Studio (DC)',
    description: 'Inline SVG schematic symbols, interactive switch inside node & AUTO connectors with bridges.',
    code: `import { Component, signal } from '@angular/core';
import { FlowEditorComponent, type FlowGraph, type FlowPaletteItem } from 'ngx-core-components/views';

@Component({
  selector: 'app-circuit',
  standalone: true,
  imports: [FlowEditorComponent],
  template: \`
    <ng-template #partTpl let-node>
      @switch (node.config?.['part']) {
        @case ('switch') {
          <button type="button" (click)="toggleSwitch($event)">
            {{ closed() ? 'CLOSED' : 'OPEN' }}
          </button>
        }
        @case ('resistor') {
          <svg viewBox="0 0 120 34" width="120" height="34">
            <polyline points="8,17 28,17 34,7 44,27 54,7 64,27 90,17 112,17" fill="none" stroke="#8b5cf6" stroke-width="2.5" />
          </svg>
        }
        @default { <strong>{{ node.label }}</strong> }
      }
    </ng-template>

    <ngx-flow-editor
      [graph]="graph()"
      [height]="520"
      [background]="'cross'"
      [connectorMode]="'auto'"
      [edgeBridges]="true"
      [paletteItems]="parts"
      [nodeTemplate]="partTpl"
      (graphChange)="graph.set($event)"
    />
  \`,
})
export class CircuitComponent {
  closed = signal(true);
  parts: FlowPaletteItem[] = [
    { id: 'bat', label: 'Battery', icon: '🔋', accent: '#f59e0b', type: 'trigger', config: { part: 'battery', voltage: 9 } },
    { id: 'sw', label: 'Switch', icon: '⏻', accent: '#3b82f6', type: 'condition', outputs: ['out'], config: { part: 'switch', closed: true } },
    { id: 'res', label: 'Resistor', icon: '〰', accent: '#8b5cf6', type: 'action', config: { part: 'resistor', ohms: 470 } },
    { id: 'led', label: 'LED', icon: '💡', accent: '#10b981', type: 'output', config: { part: 'led', maxMa: 25 } },
  ];

  graph = signal<FlowGraph>({
    nodes: [
      { id: 'bat', type: 'trigger', label: '9V Battery', x: 40, y: 120, color: '#f59e0b', config: { part: 'battery', voltage: 9 } },
      { id: 'sw', type: 'condition', label: 'Switch', outputs: ['out'], x: 280, y: 60, color: '#3b82f6', config: { part: 'switch', closed: true } },
      { id: 'res', type: 'action', label: '470Ω Resistor', x: 520, y: 60, color: '#8b5cf6', config: { part: 'resistor', ohms: 470 } },
      { id: 'led', type: 'output', label: 'LED', x: 760, y: 120, color: '#10b981', config: { part: 'led', maxMa: 25 } },
    ],
    edges: [
      { id: 'e1', sourceId: 'bat', targetId: 'sw' },
      { id: 'e2', sourceId: 'sw', targetId: 'res' },
      { id: 'e3', sourceId: 'res', targetId: 'led' },
    ],
  });

  toggleSwitch(e: Event) {
    e.stopPropagation();
    const next = !this.closed();
    this.closed.set(next);
    this.graph.update(g => ({
      ...g,
      nodes: g.nodes.map(n => (n.id === 'sw' ? { ...n, config: { ...(n.config ?? {}), closed: next } } : n)),
    }));
  }
}`,
  },
  {
    id: 'directives',
    label: '🧩 Low-Level Directives',
    description: 'Foblex-style composable Angular markup using [ngxFlowCanvas], [ngxFlowNode], [ngxFlowPort].',
    code: `import { Component, signal } from '@angular/core';
import {
  NgxFlowCanvasDirective,
  NgxFlowNodeDirective,
  NgxFlowPortDirective,
} from 'ngx-core-components/views';

@Component({
  selector: 'app-custom-canvas',
  standalone: true,
  imports: [NgxFlowCanvasDirective, NgxFlowNodeDirective, NgxFlowPortDirective],
  template: \`
    <div ngxFlowCanvas [zoom]="1" style="height: 400px; border: 1px solid #cbd5e1">
      @for (n of nodes(); track n.id) {
        <div [ngxFlowNode]="n.id" [x]="n.x" [y]="n.y" (positionChange)="onMove($event)">
          {{ n.label }}
          <button [ngxFlowPort]="'out'" portSide="out" (portConnect)="onConnect($event)">●</button>
        </div>
      }
    </div>
  \`,
})
export class CustomCanvasComponent {
  nodes = signal([
    { id: 'n1', label: 'Custom Node A', x: 40, y: 80 },
    { id: 'n2', label: 'Custom Node B', x: 280, y: 120 },
  ]);
  onMove(e: { id: string; x: number; y: number }) {
    this.nodes.update(list => list.map(n => (n.id === e.id ? { ...n, x: e.x, y: e.y } : n)));
  }
  onConnect(e: { portId: string; side: 'in' | 'out' }) {
    console.log('Port clicked:', e);
  }
}`,
  },
  {
    id: 'custom-icons',
    label: '🎨 Custom Icons (FA / BS / Material)',
    description: 'Use Font Awesome, Bootstrap Icons, Angular Material <mat-icon>, Lucide, or inline SVGs cleanly.',
    code: `import { Component, signal } from '@angular/core';
import { FlowEditorComponent, type FlowGraph, type FlowPaletteItem } from 'ngx-core-components/views';

@Component({
  selector: 'app-icon-flow',
  standalone: true,
  imports: [FlowEditorComponent],
  template: \`
    <!-- Option A: Font Awesome / Bootstrap Icons via iconClass (no template needed!) -->
    <ngx-flow-editor [graph]="graph()" [paletteItems]="faPalette" [height]="480" />

    <!-- Option B: Angular Material / Lucide / Custom SVG via [iconTemplate] -->
    <ng-template #iconTpl let-icon let-iconClass="iconClass">
      @if (iconClass) {
        <i [class]="iconClass" aria-hidden="true"></i>
      } @else {
        <span class="material-icons">{{ icon }}</span>
      }
    </ng-template>
    <ngx-flow-editor [graph]="graph()" [paletteItems]="matPalette" [iconTemplate]="iconTpl" [height]="480" />
  \`,
})
export class IconFlowComponent {
  faPalette: FlowPaletteItem[] = [
    { id: 'f1', label: 'Trigger', icon: '', iconClass: 'fa-solid fa-bolt', accent: '#10b981', type: 'trigger' },
    { id: 'f2', label: 'Database', icon: '', iconClass: 'bi bi-database', accent: '#3b82f6', type: 'action' },
    { id: 'f3', label: 'AI Agent', icon: '', iconClass: 'fa-solid fa-robot', accent: '#7c3aed', type: 'ai-agent' },
  ];
  matPalette: FlowPaletteItem[] = [
    { id: 'm1', label: 'Webhook', icon: 'bolt', accent: '#10b981', type: 'trigger' },
    { id: 'm2', label: 'Check', icon: 'rule', accent: '#f59e0b', type: 'condition', outputs: ['true', 'false'] },
  ];
  graph = signal<FlowGraph>({
    nodes: [
      { id: 'n1', type: 'trigger', label: 'Start', iconClass: 'fa-solid fa-bolt', x: 40, y: 100 },
      { id: 'n2', type: 'action', label: 'Query DB', iconClass: 'bi bi-database', x: 280, y: 100 },
    ],
    edges: [{ id: 'e1', sourceId: 'n1', targetId: 'n2' }],
  });
}`,
  },
  {
    id: 'collab',
    label: '👥 Live Collaboration',
    description: 'Runnable multi-tab BroadcastChannel sync (or swap in WebSocketCollabAdapter).',
    code: `import { Component, signal } from '@angular/core';
import {
  BroadcastChannelCollabAdapter,
  FlowEditorComponent,
  type FlowGraph,
} from 'ngx-core-components/views';

@Component({
  selector: 'app-collab-flow',
  standalone: true,
  imports: [FlowEditorComponent],
  template: \`
    <ngx-flow-editor
      [graph]="graph()"
      [height]="520"
      [collabAdapter]="collab"
      (graphChange)="graph.set($event)"
    />
  \`,
})
export class CollabFlowComponent {
  // Zero-backend multi-tab sync (open two tabs to test!)
  readonly collab = new BroadcastChannelCollabAdapter('my-flow-room');
  // Or use WebSocket relay:
  // readonly collab = new WebSocketCollabAdapter('wss://example.com/flow-ws');

  graph = signal<FlowGraph>({
    nodes: [{ id: 'n1', type: 'trigger', label: 'Shared Node', x: 80, y: 120 }],
    edges: [],
  });
}`,
  },
];
