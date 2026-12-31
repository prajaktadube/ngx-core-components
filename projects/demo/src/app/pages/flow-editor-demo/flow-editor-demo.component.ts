import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import {
  FlowEditorComponent,
  type FlowBackgroundPattern,
  type FlowCollaborator,
  type FlowComment,
  type FlowConnectorMode,
  type FlowExecuteHandler,
  type FlowGraph,
  type FlowNode,
} from 'ngx-core-components/views';
import {
  AI_LOW_CODE_GRAPH,
  AI_MODEL_GRAPH,
  CALL_CENTER_GRAPH,
  CALL_SCENARIOS,
  CIRCUIT_GRAPH,
  STUDIO_PALETTES,
  computeAiPipelineStats,
  formatParamCount,
  inferNeuralNetwork,
  solveDcCircuit,
} from './flow-editor-studios.data';
import { DEMO_CODE_GUIDES } from './flow-editor-demo.snippets';
import { DemoThemeService } from '../../core/demo-theme.service';
import {
  DemoPlaygroundComponent,
  type PlaygroundChangeEvent,
  type PlaygroundControl,
} from '../../shared/demo-playground.component';

interface DemoExample {
  label: string;
  subtitle: string;
  bg: FlowBackgroundPattern;
  connectorMode: FlowConnectorMode;
  studio?: 'model-builder' | 'call-center' | 'ai-ide' | 'circuit';
  graph: FlowGraph;
}

function buildScaleGraph(count = 120): FlowGraph {
  const nodes: FlowGraph['nodes'] = [];
  const edges: FlowGraph['edges'] = [];
  const cols = 12;
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    nodes.push({
      id: `sc-${i}`,
      type: i === 0 ? 'trigger' : i === count - 1 ? 'output' : i % 5 === 0 ? 'ai-agent' : 'action',
      label: `Step ${i + 1}`,
      description: `Stage ${row + 1}.${col + 1}`,
      x: 40 + col * 240,
      y: 40 + row * 120,
    });
    if (i > 0 && col > 0) edges.push({ id: `se-${i}`, sourceId: `sc-${i - 1}`, targetId: `sc-${i}` });
  }
  return { nodes, edges };
}

const EXAMPLES: Record<string, DemoExample> = {
  'model-builder': {
    label: '🧠 AI Model Builder',
    subtitle: 'Visual neural network designer with live tensor shape inference, parameter counter & validation.',
    bg: 'dots',
    connectorMode: 'directional',
    studio: 'model-builder',
    graph: AI_MODEL_GRAPH,
  },
  'call-center': {
    label: '☎ Call Center IVR',
    subtitle: 'IVR routing studio with custom call nodes, SLA pills, DTMF branches & live caller simulator.',
    bg: 'dots',
    connectorMode: 'directional',
    studio: 'call-center',
    graph: CALL_CENTER_GRAPH,
  },
  'ai-ide': {
    label: '✨ AI Low-Code Platform',
    subtitle: 'Agent orchestration IDE with model badges, cost/latency HUD & JSON schema checks.',
    bg: 'dots',
    connectorMode: 'directional',
    studio: 'ai-ide',
    graph: AI_LOW_CODE_GRAPH,
  },
  circuit: {
    label: '⚡ Circuit Studio (DC)',
    subtitle: 'Live Ohm’s Law schematic editor with SVG parts, glowing LED, clickable switch & overload alerts.',
    bg: 'cross',
    connectorMode: 'auto',
    studio: 'circuit',
    graph: CIRCUIT_GRAPH,
  },
  connectors: {
    label: 'AUTO & Waypoints',
    subtitle: 'Nearest-side adaptive routing with draggable bend waypoints and inline label editing.',
    bg: 'dots',
    connectorMode: 'auto',
    graph: {
      nodes: [
        { id: 'cn1', type: 'trigger', label: 'Center Hub', description: 'AUTO picks best side', x: 320, y: 180 },
        { id: 'cn2', type: 'action', label: 'North Node', description: 'Top side', x: 320, y: 20 },
        { id: 'cn3', type: 'ai-agent', label: 'East Node', description: 'Right side', x: 620, y: 180 },
        { id: 'cn4', type: 'output', label: 'South Node', description: 'Bend waypoints', x: 320, y: 340 },
        { id: 'cn5', type: 'condition', label: 'West Node', description: 'Left side', x: 20, y: 180 },
      ],
      edges: [
        { id: 'ce1', sourceId: 'cn1', targetId: 'cn2', label: 'top' },
        { id: 'ce2', sourceId: 'cn1', targetId: 'cn3', label: 'right' },
        {
          id: 'ce3',
          sourceId: 'cn1',
          targetId: 'cn4',
          label: 'routed',
          waypoints: [
            { x: 560, y: 280 },
            { x: 490, y: 378 },
          ],
        },
        { id: 'ce4', sourceId: 'cn1', targetId: 'cn5', label: 'left' },
      ],
    },
  },
  groups: {
    label: 'Nested Groups',
    subtitle: 'Drag a group to move children, drop nodes in/out, or click Fit to shrink-wrap.',
    bg: 'lines',
    connectorMode: 'directional',
    graph: {
      nodes: [
        {
          id: 'grp1',
          type: 'action',
          kind: 'group',
          label: 'Data Ingestion Cluster',
          x: 20,
          y: 20,
          width: 540,
          height: 260,
        },
        { id: 'g1', type: 'trigger', label: 'Kafka Stream', description: 'events.raw', parentId: 'grp1', x: 50, y: 90 },
        {
          id: 'g2',
          type: 'action',
          label: 'Transform Schema',
          description: 'Normalize JSON',
          parentId: 'grp1',
          x: 310,
          y: 90,
        },
        {
          id: 'g3',
          type: 'action',
          label: 'Deduplicate',
          description: 'Redis bloom',
          parentId: 'grp1',
          x: 310,
          y: 190,
        },
        { id: 'g4', type: 'output', label: 'Warehouse Sink', description: 'Drag into group!', x: 640, y: 120 },
      ],
      edges: [
        { id: 'ge1', sourceId: 'g1', targetId: 'g2' },
        { id: 'ge2', sourceId: 'g1', targetId: 'g3' },
        { id: 'ge3', sourceId: 'g2', targetId: 'g4' },
        { id: 'ge4', sourceId: 'g3', targetId: 'g4' },
      ],
    },
  },
  scale: {
    label: 'Scale (120 Nodes)',
    subtitle: 'Viewport virtualization culls off-screen nodes for smooth 60fps pan & drag.',
    bg: 'dots',
    connectorMode: 'directional',
    graph: buildScaleGraph(120),
  },
};

@Component({
  selector: 'app-flow-editor-demo',
  standalone: true,
  imports: [FlowEditorComponent, DemoPlaygroundComponent],
  template: `
    <div class="demo-page">
      <div class="page-header">
        <div class="page-header-text">
          <h1>Flow Editor</h1>
          <p>
            Zero-dependency Angular workflow studio with <strong>domain-specific node palettes</strong> and 4 full
            reference studios: <strong>AI Model Builder</strong>, <strong>Call Center IVR</strong>,
            <strong>AI Low-Code Platform</strong>, and a live <strong>Circuit Studio</strong>.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-green">Zero Deps</span>
          <span class="badge badge-blue">4 Reference Studios</span>
          <span class="badge badge-purple">Custom Palettes</span>
        </div>
      </div>

      <div class="tab-nav">
        @for (tab of tabs; track tab) {
          <button type="button" class="tab-btn" [class.active]="activeTab() === tab" (click)="activeTab.set(tab)">
            {{ tab }}
          </button>
        }
      </div>

      @if (activeTab() === 'Demo') {
        <div class="tab-content" [class.studio-dark]="darkMode()">
          <div class="example-gallery" role="tablist" aria-label="Flow editor studio examples">
            @for (key of exampleKeys; track key) {
              <button
                type="button"
                role="tab"
                class="ex-pill"
                [class.is-studio]="!!examples[key].studio"
                [class.active]="activeKey() === key"
                [attr.aria-selected]="activeKey() === key"
                (click)="selectExample(key)"
              >
                {{ examples[key].label }}
              </button>
            }
          </div>

          <div class="demo-controls">
            <div class="studio-left">
              <span class="ex-subtitle">{{ examples[activeKey()].subtitle }}</span>

              @if (activeKey() === 'model-builder') {
                <div class="studio-bar">
                  <label class="metric-chip">
                    Filters:
                    <select class="mini-sel" [value]="mlFilters()" (change)="onMlFiltersChange($event)">
                      <option value="16">16</option>
                      <option value="32">32</option>
                      <option value="64">64</option>
                    </select>
                  </label>
                  <label class="metric-chip">
                    Dense:
                    <select class="mini-sel" [value]="mlDense()" (change)="onMlDenseChange($event)">
                      <option value="64">64</option>
                      <option value="128">128</option>
                      <option value="256">256</option>
                    </select>
                  </label>
                  <label class="metric-chip">
                    Classes:
                    <select class="mini-sel" [value]="mlClasses()" (change)="onMlClassesChange($event)">
                      <option value="10">10</option>
                      <option value="100">100</option>
                      <option value="1000">1000</option>
                    </select>
                  </label>
                  <span class="metric-chip chip-indigo"
                    >Params: <strong>{{ formattedTotalParams() }}</strong></span
                  >
                  <span
                    class="metric-chip"
                    [class.chip-ok]="mlInference().valid"
                    [class.chip-danger]="!mlInference().valid"
                  >
                    {{ mlInference().valid ? '✓ Valid Model' : '⚠ ' + mlInference().warnings[0] }}
                  </span>
                </div>
              }

              @if (activeKey() === 'call-center') {
                <div class="studio-bar">
                  <label class="ctrl-label" for="cc-scen">Caller:</label>
                  <select
                    id="cc-scen"
                    class="studio-select"
                    [value]="callScenarioId()"
                    (change)="onScenarioChange($event)"
                  >
                    @for (s of callScenarios; track s.id) {
                      <option [value]="s.id">{{ s.label }}</option>
                    }
                  </select>
                </div>
              }

              @if (activeKey() === 'ai-ide') {
                <div class="studio-metrics">
                  <span class="metric-chip"
                    >Cost: <strong>\${{ aiStats().totalCost }}</strong></span
                  >
                  <span class="metric-chip"
                    >Latency: <strong>{{ aiStats().totalLatencyMs }}ms</strong></span
                  >
                  <span class="metric-chip"
                    >Tokens: <strong>{{ aiStats().totalTokens }}</strong></span
                  >
                </div>
              }

              @if (activeKey() === 'circuit') {
                <div class="studio-bar">
                  <label class="metric-chip">
                    V: <strong>{{ circuitVoltage() }}V</strong>
                    <input
                      type="range"
                      min="3"
                      max="24"
                      step="1"
                      [value]="circuitVoltage()"
                      (input)="onVoltageInput($event)"
                    />
                  </label>
                  <label class="metric-chip">
                    R1: <strong>{{ circuitOhms() }}Ω</strong>
                    <input
                      type="range"
                      min="100"
                      max="2200"
                      step="50"
                      [value]="circuitOhms()"
                      (input)="onOhmsInput($event)"
                    />
                  </label>
                  <button
                    type="button"
                    class="ctrl-btn"
                    [class.active]="switchClosed()"
                    (click)="switchClosed.set(!switchClosed())"
                  >
                    Switch: {{ switchClosed() ? 'CLOSED' : 'OPEN' }}
                  </button>
                  <span
                    class="metric-chip"
                    [class.chip-danger]="circuitMetrics().ledOverload || circuitMetrics().resistorOverload"
                    [class.chip-ok]="
                      circuitMetrics().hasCompletePath &&
                      switchClosed() &&
                      !circuitMetrics().ledOverload &&
                      !circuitMetrics().resistorOverload
                    "
                  >
                    {{ circuitMetrics().statusText }}
                  </span>
                </div>
              }
            </div>

            <div class="ctrl-group">
              <label class="ctrl-check"
                ><input type="checkbox" [checked]="darkMode()" (change)="darkModeOverride.set(!darkMode())" />
                Dark</label
              >
              <label class="ctrl-check"
                ><input type="checkbox" [checked]="readonlyMode()" (change)="readonlyMode.set(!readonlyMode())" />
                Read-Only</label
              >
              <label class="ctrl-check"
                ><input type="checkbox" [checked]="liveCursors()" (change)="toggleCursors()" /> Cursors</label
              >
              <button type="button" class="ctrl-btn view-code-btn" (click)="openCurrentCodeGuide()">
                &lt;/&gt; View Code
              </button>
            </div>
          </div>

          <!-- Template 1: AI Model Builder Layer Cards -->
          <ng-template #modelBuilderTpl let-node let-accent="accent">
            <div class="st-card">
              <div class="st-head">
                <span class="st-badge" [style.background]="accent">{{ node.config?.['layer'] || 'layer' }}</span>
                <span class="ml-param">{{ formatParams(mlInference().paramsByNode[node.id]) }}</span>
              </div>
              <div class="st-title">{{ node.label }}</div>
              <div class="ml-shape">{{ mlInference().shapes[node.id] || '[B, ?]' }}</div>
            </div>
          </ng-template>

          <!-- Template 2: Call Center IVR Cards -->
          <ng-template #callCenterTpl let-node let-status="status" let-accent="accent">
            <div class="st-card">
              <div class="st-head">
                <span class="st-badge" [style.background]="accent">{{ node.type }}</span>
                <span class="st-meta">{{ status !== 'idle' ? status : 'IVR' }}</span>
              </div>
              <div class="st-title">{{ node.label }}</div>
              <div class="st-sub">{{ node.description }}</div>
              @if (node.config?.['agents']) {
                <div class="st-pills">
                  <span class="st-pill">{{ node.config?.['agents'] }} agents</span>
                  <span class="st-pill">SLA {{ node.config?.['slaSec'] }}s</span>
                </div>
              }
            </div>
          </ng-template>

          <!-- Template 3: AI Low-Code Platform Cards -->
          <ng-template #aiIdeTpl let-node let-status="status" let-accent="accent">
            <div class="st-card">
              <div class="st-head">
                <span class="st-badge" [style.background]="accent">{{ node.config?.['model'] || node.type }}</span>
                <span class="st-ok">{{ node.config?.['valid'] !== false ? '✓ Valid' : '⚠ Check' }}</span>
              </div>
              <div class="st-title">{{ node.label }}</div>
              <div class="st-pills">
                <span class="st-pill">{{ node.config?.['latencyMs'] ?? 0 }}ms</span>
                @if (node.config?.['costUsd']) {
                  <span class="st-pill">\${{ node.config?.['costUsd'] }}</span>
                }
                @if (status !== 'idle') {
                  <span class="st-pill st-run">{{ status }}</span>
                }
              </div>
            </div>
          </ng-template>

          <!-- Template 4: Circuit Studio SVG Schematics -->
          <ng-template #circuitTpl let-node>
            <div class="cir-card" [class.overload]="isPartOverloaded(node)">
              <div class="cir-top">
                <span class="cir-title">{{ node.label }}</span>
                @if (node.config?.['part'] === 'battery') {
                  <span class="cir-val">{{ circuitVoltage() }}V</span>
                } @else if (node.config?.['part'] === 'resistor') {
                  <span class="cir-val">{{ circuitOhms() }}Ω</span>
                } @else if (node.config?.['part'] === 'meter') {
                  <span class="cir-val">{{ circuitMetrics().currentMa }}mA</span>
                }
              </div>
              <div class="cir-sym">
                @switch (node.config?.['part']) {
                  @case ('battery') {
                    <svg viewBox="0 0 120 34" width="120" height="34">
                      <line x1="8" y1="17" x2="48" y2="17" stroke="#f59e0b" stroke-width="2.5" />
                      <line x1="48" y1="6" x2="48" y2="28" stroke="#f59e0b" stroke-width="3" />
                      <line x1="62" y1="11" x2="62" y2="23" stroke="#f59e0b" stroke-width="2.5" />
                      <line x1="62" y1="17" x2="112" y2="17" stroke="#f59e0b" stroke-width="2.5" />
                    </svg>
                  }
                  @case ('switch') {
                    <button
                      type="button"
                      class="cir-sw-btn"
                      [class.closed]="switchClosed()"
                      (click)="toggleSwitch($event)"
                    >
                      {{ switchClosed() ? '━━●━━ CLOSED' : '━╱  ●━ OPEN' }}
                    </button>
                  }
                  @case ('resistor') {
                    <svg viewBox="0 0 120 34" width="120" height="34">
                      <polyline
                        points="8,17 28,17 34,7 44,27 54,7 64,27 74,7 84,27 90,17 112,17"
                        fill="none"
                        [attr.stroke]="circuitMetrics().resistorOverload ? '#ef4444' : '#8b5cf6'"
                        stroke-width="2.5"
                        stroke-linejoin="round"
                      />
                    </svg>
                  }
                  @case ('led') {
                    <div class="led-wrap">
                      <span
                        class="led-bulb"
                        [class.lit]="
                          circuitMetrics().hasCompletePath && switchClosed() && circuitMetrics().currentMa > 0
                        "
                        [class.danger]="circuitMetrics().ledOverload"
                        [style.opacity]="ledBrightness()"
                      ></span>
                      <span class="cir-sub">
                        {{
                          circuitMetrics().ledOverload
                            ? 'OVERLOAD!'
                            : circuitMetrics().currentMa > 0
                              ? 'ON · ' + circuitMetrics().currentMa + 'mA'
                              : 'OFF'
                        }}
                      </span>
                    </div>
                  }
                  @default {
                    <div class="cir-sub">
                      P = {{ circuitMetrics().powerMw }} mW ·
                      {{ circuitMetrics().hasCompletePath ? 'Loop OK' : 'Broken' }}
                    </div>
                  }
                }
              </div>
            </div>
          </ng-template>

          <ngx-flow-editor
            [graph]="currentGraph()"
            [height]="editorHeight()"
            [theme]="darkMode() ? 'dark' : 'light'"
            [readonly]="readonlyMode()"
            [showMinimap]="showMinimap()"
            [edgeBridges]="edgeBridges()"
            [background]="currentBg()"
            [connectorMode]="currentConnectorMode()"
            [paletteItems]="currentPalette()"
            [preventCycles]="preventCycles()"
            [autoSaveKey]="'ngx-flow-studio-' + activeKey()"
            [nodeTemplate]="
              activeKey() === 'model-builder'
                ? modelBuilderTpl
                : activeKey() === 'call-center'
                  ? callCenterTpl
                  : activeKey() === 'ai-ide'
                    ? aiIdeTpl
                    : activeKey() === 'circuit'
                      ? circuitTpl
                      : null
            "
            [executeNode]="executeHook"
            [collaborators]="collaborators()"
            [comments]="initialComments"
            (graphChange)="liveGraph.set($event)"
          />

          <app-demo-playground
            title="Flow Editor Playground — live config & copyable snippet"
            [controls]="playgroundControls()"
            [code]="liveFlowSnippet()"
            [dark]="darkMode()"
            [controlChange]="onPlaygroundChange"
          />
        </div>
      }

      @if (activeTab() === 'How to Use') {
        <div class="tab-content">
          <div class="section-label">
            Built-In Node Types (and unlimited custom kinds via [paletteItems] + [nodeTemplate])
          </div>
          <div class="catalog-grid">
            @for (item of nodeCatalog; track item.kind) {
              <div class="cat-card" [style.border-left-color]="item.accent">
                <div class="cat-head" [style.color]="item.accent">{{ item.icon }} {{ item.kind }}</div>
                <div class="cat-desc">{{ item.desc }}</div>
              </div>
            }
          </div>

          <div class="section-label">Implementation Code by Studio</div>
          <div class="example-gallery" role="tablist" aria-label="Implementation code guides">
            @for (g of codeGuides; track g.id) {
              <button
                type="button"
                role="tab"
                class="ex-pill"
                [class.active]="activeGuideId() === g.id"
                [attr.aria-selected]="activeGuideId() === g.id"
                (click)="activeGuideId.set(g.id)"
              >
                {{ g.label }}
              </button>
            }
          </div>

          <div class="code-guide-head">
            <span class="ex-subtitle">{{ activeGuide().description }}</span>
            <button type="button" class="ctrl-btn" (click)="copyGuideCode()">
              {{ copiedGuide() ? '✓ Copied' : 'Copy Code' }}
            </button>
          </div>
          <pre class="code-block">{{ activeGuide().code }}</pre>
        </div>
      }

      @if (activeTab() === 'API Reference') {
        <div class="tab-content">
          <div class="api-table-wrap">
            <table class="api-table">
              <thead>
                <tr>
                  <th>Input / Output</th>
                  <th>Type</th>
                  <th>Default</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (row of apiRows; track row.name) {
                  <tr>
                    <td>
                      <code>{{ row.name }}</code>
                    </td>
                    <td>
                      <code>{{ row.type }}</code>
                    </td>
                    <td>
                      <code>{{ row.default }}</code>
                    </td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styleUrl: './flow-editor-demo.component.css',
})
export class FlowEditorDemoComponent implements OnDestroy {
  readonly examples = EXAMPLES;
  readonly exampleKeys = Object.keys(EXAMPLES);
  readonly callScenarios = CALL_SCENARIOS;
  readonly codeGuides = DEMO_CODE_GUIDES;
  readonly nodeCatalog = [
    { kind: 'trigger', icon: '⚡', accent: '#10b981', desc: 'Entry point (webhook, call, input tensor, battery).' },
    { kind: 'action', icon: '⚙', accent: '#3b82f6', desc: 'Processing step (RAG, queue, Conv2D, resistor).' },
    { kind: 'condition', icon: '◇', accent: '#f59e0b', desc: 'Multi-branch decision with custom outputs[].' },
    { kind: 'ai-agent', icon: '✨', accent: '#7c3aed', desc: 'LLM / Dense layer / smart orchestration step.' },
    { kind: 'output', icon: '↗', accent: '#06b6d4', desc: 'Sink node (Slack, voicemail, softmax, LED).' },
    { kind: 'group', icon: '▭', accent: '#6366f1', desc: 'Collapsible nested container with Fit & auto-expand.' },
    { kind: 'note', icon: '📝', accent: '#eab308', desc: 'Editable sticky note annotation card.' },
  ];

  activeTab = signal('Demo');
  tabs = ['Demo', 'How to Use', 'API Reference'];
  activeGuideId = signal('model-builder');
  copiedGuide = signal(false);
  readonly activeGuide = computed(() => this.codeGuides.find(g => g.id === this.activeGuideId()) ?? this.codeGuides[0]);
  activeKey = signal('model-builder');
  currentGraph = signal<FlowGraph>(EXAMPLES['model-builder'].graph);
  liveGraph = signal<FlowGraph>(EXAMPLES['model-builder'].graph);
  currentBg = signal<FlowBackgroundPattern>(EXAMPLES['model-builder'].bg);
  currentConnectorMode = signal<FlowConnectorMode>(EXAMPLES['model-builder'].connectorMode);
  currentPalette = computed(() => STUDIO_PALETTES[this.activeKey()] ?? null);
  private readonly demoTheme = inject(DemoThemeService);
  readonly darkModeOverride = signal<boolean | null>(null);
  readonly darkMode = computed(() => this.darkModeOverride() ?? this.demoTheme.isDark());
  readonlyMode = signal(false);
  showMinimap = signal(true);
  edgeBridges = signal(true);
  preventCycles = signal(true);
  editorHeight = signal(590);
  liveCursors = signal(false);

  readonly playgroundControls = computed<PlaygroundControl[]>(() => [
    {
      kind: 'select',
      key: 'theme',
      label: 'Theme',
      value: this.darkMode() ? 'dark' : 'light',
      options: [
        { label: 'Light', value: 'light' },
        { label: 'Dark', value: 'dark' },
      ],
    },
    {
      kind: 'select',
      key: 'background',
      label: 'Grid',
      value: this.currentBg(),
      options: [
        { label: 'Dots', value: 'dots' },
        { label: 'Lines', value: 'lines' },
        { label: 'Cross', value: 'cross' },
        { label: 'None', value: 'none' },
      ],
    },
    {
      kind: 'select',
      key: 'connectorMode',
      label: 'Connectors',
      value: this.currentConnectorMode(),
      options: [
        { label: 'Directional', value: 'directional' },
        { label: 'Auto', value: 'auto' },
      ],
    },
    {
      kind: 'range',
      key: 'height',
      label: 'Height',
      value: this.editorHeight(),
      min: 380,
      max: 720,
      step: 10,
      unit: 'px',
    },
    { kind: 'toggle', key: 'showMinimap', label: 'Minimap', value: this.showMinimap() },
    { kind: 'toggle', key: 'edgeBridges', label: 'Edge Bridges', value: this.edgeBridges() },
    { kind: 'toggle', key: 'preventCycles', label: 'Prevent Cycles', value: this.preventCycles() },
    { kind: 'toggle', key: 'readonly', label: 'Readonly', value: this.readonlyMode() },
  ]);

  readonly onPlaygroundChange = (ev: PlaygroundChangeEvent): void => {
    switch (ev.key) {
      case 'theme':
        this.darkModeOverride.set(ev.value === 'dark');
        break;
      case 'background':
        this.currentBg.set(ev.value as FlowBackgroundPattern);
        break;
      case 'connectorMode':
        this.currentConnectorMode.set(ev.value as FlowConnectorMode);
        break;
      case 'height':
        this.editorHeight.set(Number(ev.value));
        break;
      case 'showMinimap':
        this.showMinimap.set(Boolean(ev.value));
        break;
      case 'edgeBridges':
        this.edgeBridges.set(Boolean(ev.value));
        break;
      case 'preventCycles':
        this.preventCycles.set(Boolean(ev.value));
        break;
      case 'readonly':
        this.readonlyMode.set(Boolean(ev.value));
        break;
    }
  };

  readonly liveFlowSnippet = computed(() => {
    const attrs: string[] = [`  [graph]="graph"`, `  [height]="${this.editorHeight()}"`];
    if (this.darkMode()) attrs.push(`  theme="dark"`);
    if (this.currentBg() !== 'dots') attrs.push(`  background="${this.currentBg()}"`);
    if (this.currentConnectorMode() !== 'directional') attrs.push(`  connectorMode="${this.currentConnectorMode()}"`);
    if (!this.showMinimap()) attrs.push(`  [showMinimap]="false"`);
    if (!this.edgeBridges()) attrs.push(`  [edgeBridges]="false"`);
    if (this.preventCycles()) attrs.push(`  [preventCycles]="true"`);
    if (this.readonlyMode()) attrs.push(`  [readonly]="true"`);
    attrs.push(`  (graphChange)="onGraphChange($event)"`);
    return `import { FlowEditorComponent, type FlowGraph } from 'ngx-core-components/views';\n\n<ngx-flow-editor\n${attrs.join('\n')}\n/>`;
  });
  collaborators = signal<FlowCollaborator[]>([]);

  // Studio-specific live state
  mlFilters = signal(32);
  mlDense = signal(128);
  mlClasses = signal(10);
  callScenarioId = signal('sales');
  circuitVoltage = signal(9);
  circuitOhms = signal(470);
  switchClosed = signal(true);

  readonly mlInference = computed(() =>
    inferNeuralNetwork(this.liveGraph(), {
      filters: this.mlFilters(),
      denseUnits: this.mlDense(),
      dropout: 0.25,
      classes: this.mlClasses(),
    })
  );
  readonly formattedTotalParams = computed(() => formatParamCount(this.mlInference().totalParams));
  readonly circuitMetrics = computed(() =>
    solveDcCircuit(this.liveGraph(), this.circuitVoltage(), this.circuitOhms(), this.switchClosed())
  );
  readonly ledBrightness = computed(() => {
    const m = this.circuitMetrics();
    if (!m.hasCompletePath || !m.switchClosed || m.currentMa <= 0) return 0.45;
    return Math.min(1, 0.4 + m.currentMa / 25);
  });
  readonly aiStats = computed(() => computeAiPipelineStats(this.liveGraph().nodes));

  initialComments: FlowComment[] = [
    {
      id: 'cm1',
      nodeId: 'ml-conv',
      author: 'Maya',
      text: 'Try switching Filters to 64 and watch Dense params jump!',
      timestamp: '2026-12-30T10:00:00Z',
    },
  ];

  private cursorTimer: ReturnType<typeof setInterval> | null = null;

  executeHook: FlowExecuteHandler = async (node, input) => {
    await new Promise(r => setTimeout(r, 160));
    if (this.activeKey() === 'call-center') {
      const scen = CALL_SCENARIOS.find(s => s.id === this.callScenarioId()) ?? CALL_SCENARIOS[0];
      if (node.id === 'cc-hrs')
        return { branch: scen.openHours ? 'open' : 'closed', output: { openHours: scen.openHours } };
      if (node.id === 'cc-ivr') return { branch: scen.dtmf === '1' ? 'sales' : 'support', output: { dtmf: scen.dtmf } };
    }
    if (this.activeKey() === 'model-builder') {
      return {
        output: { shape: this.mlInference().shapes[node.id], params: this.mlInference().paramsByNode[node.id] ?? 0 },
      };
    }
    if (node.type === 'condition') {
      return { branch: node.outputs?.[0] ?? 'true', output: { evaluated: true, received: Object.keys(input) } };
    }
    return { output: { ...(node.mockOutput ?? node.config ?? {}), executed: node.label } };
  };

  formatParams(n: number): string {
    return n > 0 ? `${formatParamCount(n)} p` : '0 p';
  }
  isPartOverloaded(node: FlowNode): boolean {
    const part = node.config?.['part'];
    const m = this.circuitMetrics();
    return (part === 'led' && m.ledOverload) || (part === 'resistor' && m.resistorOverload);
  }
  toggleSwitch(event: Event): void {
    event.stopPropagation();
    this.switchClosed.update(v => !v);
    this.patchNodeConfig('sw', { closed: this.switchClosed() }, this.switchClosed() ? 'CLOSED' : 'OPEN');
  }
  onScenarioChange(event: Event): void {
    this.callScenarioId.set((event.target as HTMLSelectElement).value);
  }
  openCurrentCodeGuide(): void {
    const match = this.codeGuides.find(g => g.id === this.activeKey());
    this.activeGuideId.set(match ? match.id : 'model-builder');
    this.activeTab.set('How to Use');
  }
  copyGuideCode(): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    navigator.clipboard.writeText(this.activeGuide().code).then(() => {
      this.copiedGuide.set(true);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => this.copiedGuide.set(false), 1600);
      }
    });
  }
  onVoltageInput(event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    this.circuitVoltage.set(v);
    this.patchNodeConfig('bat', { voltage: v }, `${v}V Supply`);
  }
  onOhmsInput(event: Event): void {
    const o = Number((event.target as HTMLInputElement).value);
    this.circuitOhms.set(o);
    this.patchNodeConfig('res', { ohms: o }, `${o} Ω`);
  }
  onMlFiltersChange(event: Event): void {
    const f = Number((event.target as HTMLSelectElement).value);
    this.mlFilters.set(f);
    this.patchNodeConfig('ml-conv', { filters: f });
  }
  onMlDenseChange(event: Event): void {
    const u = Number((event.target as HTMLSelectElement).value);
    this.mlDense.set(u);
    this.patchNodeConfig('ml-dense', { units: u });
  }
  onMlClassesChange(event: Event): void {
    const c = Number((event.target as HTMLSelectElement).value);
    this.mlClasses.set(c);
    this.patchNodeConfig('ml-out', { classes: c });
  }
  private patchNodeConfig(nodeId: string, configPatch: Record<string, unknown>, description?: string): void {
    const apply = (g: FlowGraph): FlowGraph => ({
      ...g,
      nodes: g.nodes.map(n =>
        n.id === nodeId
          ? {
              ...n,
              ...(description !== undefined ? { description } : {}),
              config: { ...(n.config ?? {}), ...configPatch },
            }
          : n
      ),
    });
    this.liveGraph.update(apply);
    this.currentGraph.update(apply);
  }
  selectExample(key: string): void {
    const ex = EXAMPLES[key];
    this.activeKey.set(key);
    this.currentGraph.set(ex.graph);
    this.liveGraph.set(ex.graph);
    this.currentBg.set(ex.bg);
    this.currentConnectorMode.set(ex.connectorMode);
    this.preventCycles.set(key !== 'circuit');
    this.setCursorsEnabled(false);
  }
  toggleCursors(): void {
    this.setCursorsEnabled(!this.liveCursors());
  }
  private setCursorsEnabled(enabled: boolean): void {
    this.liveCursors.set(enabled);
    if (this.cursorTimer) {
      clearInterval(this.cursorTimer);
      this.cursorTimer = null;
    }
    if (!enabled) {
      this.collaborators.set([]);
      return;
    }
    let tick = 0;
    const update = () => {
      tick++;
      this.collaborators.set([
        {
          id: 'u1',
          name: 'Aarav',
          color: '#ec4899',
          x: 180 + Math.sin(tick * 0.6) * 140,
          y: 120 + Math.cos(tick * 0.4) * 60,
        },
        {
          id: 'u2',
          name: 'Maya',
          color: '#0ea5e9',
          x: 520 + Math.cos(tick * 0.5) * 130,
          y: 190 + Math.sin(tick * 0.5) * 70,
        },
      ]);
    };
    update();
    this.cursorTimer = setInterval(update, 900);
  }
  ngOnDestroy(): void {
    if (this.cursorTimer) clearInterval(this.cursorTimer);
  }

  apiRows = [
    { name: 'graph', type: 'FlowGraph', default: '{ nodes: [], edges: [] }', description: 'Nodes & edges.' },
    {
      name: 'paletteItems',
      type: 'FlowPaletteItem[] | null',
      default: 'null',
      description: 'Custom domain-specific node palette.',
    },
    {
      name: 'nodeTemplate',
      type: 'TemplateRef<FlowNodeTemplateContext> | null',
      default: 'null',
      description: 'Custom Angular UI inside nodes.',
    },
    {
      name: 'background',
      type: "'dots' | 'lines' | 'cross' | 'none'",
      default: "'dots'",
      description: 'Canvas grid style.',
    },
    {
      name: 'connectorMode',
      type: "'directional' | 'auto'",
      default: "'directional'",
      description: 'Nearest-side AUTO connector routing.',
    },
    { name: 'layoutFn', type: 'FlowLayoutFn | null', default: 'null', description: 'Pluggable external layout hook.' },
    {
      name: 'executeNode',
      type: 'FlowExecuteHandler | null',
      default: 'null',
      description: 'Async hook for branching execution.',
    },
    {
      name: 'virtualize',
      type: "boolean | 'auto'",
      default: "'auto'",
      description: 'Cull off-screen nodes (auto > 60).',
    },
    { name: 'autoSaveKey', type: 'string | null', default: 'null', description: 'Optional localStorage persistence.' },
    { name: 'collaborators', type: 'FlowCollaborator[]', default: '[]', description: 'Live remote cursors.' },
    { name: 'comments', type: 'FlowComment[]', default: '[]', description: 'Node comment threads.' },
  ];
}
