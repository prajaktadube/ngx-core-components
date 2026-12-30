import type { Meta, StoryObj } from '@storybook/angular';
import { FlowEditorComponent } from './flow-editor.component';
import type { FlowGraph, FlowPaletteItem } from './flow-editor.util';

const pipeline: FlowGraph = {
  nodes: [
    { id: 't1', type: 'trigger', label: 'New GitHub Issue', description: 'issues.opened', x: 40, y: 120 },
    { id: 'a1', type: 'ai-agent', label: 'Classify & Summarize', description: 'GPT-4o / Gemini', x: 300, y: 120 },
    {
      id: 'c1',
      type: 'condition',
      label: 'Is Bug?',
      description: 'severity >= high',
      outputs: ['true', 'false'],
      x: 560,
      y: 120,
    },
    { id: 'o1', type: 'output', label: 'Page On-Call', description: 'Slack #incidents', x: 820, y: 40 },
    { id: 'o2', type: 'action', label: 'Add to Backlog', description: 'Kanban Board', x: 820, y: 200 },
  ],
  edges: [
    { id: 'e1', sourceId: 't1', targetId: 'a1', label: 'payload' },
    { id: 'e2', sourceId: 'a1', targetId: 'c1' },
    { id: 'e3', sourceId: 'c1', targetId: 'o1', sourcePort: 'true', label: 'true' },
    { id: 'e4', sourceId: 'c1', targetId: 'o2', sourcePort: 'false', label: 'false' },
  ],
};

const groupedGraph: FlowGraph = {
  nodes: [
    { id: 'grp1', type: 'action', kind: 'group', label: 'Ingestion Cluster', x: 20, y: 20, width: 520, height: 240 },
    { id: 'g1', type: 'trigger', label: 'Kafka', parentId: 'grp1', x: 50, y: 90 },
    { id: 'g2', type: 'action', label: 'Transform', parentId: 'grp1', x: 300, y: 90 },
    { id: 'g3', type: 'output', label: 'Warehouse', x: 620, y: 90 },
  ],
  edges: [
    { id: 'ge1', sourceId: 'g1', targetId: 'g2' },
    { id: 'ge2', sourceId: 'g2', targetId: 'g3' },
  ],
};

const customPalette: FlowPaletteItem[] = [
  {
    id: 'p-webhook',
    label: 'Webhook',
    icon: '⚡',
    iconClass: 'webhook',
    accent: '#10b981',
    type: 'trigger',
    category: 'Sources',
    description: 'HTTP POST trigger',
  },
  {
    id: 'p-db',
    label: 'Vector DB',
    icon: '🗄',
    iconClass: 'database',
    accent: '#3b82f6',
    type: 'action',
    category: 'Data',
    description: 'Similarity lookup',
  },
  {
    id: 'p-agent',
    label: 'LLM Agent',
    icon: '🤖',
    iconClass: 'spark',
    accent: '#7c3aed',
    type: 'ai-agent',
    category: 'AI',
    description: 'Tool-calling model',
  },
];

const iconGraph: FlowGraph = {
  nodes: [
    {
      id: 'i1',
      type: 'trigger',
      label: 'Webhook',
      icon: '⚡',
      iconClass: 'webhook',
      description: 'POST /events',
      x: 40,
      y: 120,
    },
    {
      id: 'i2',
      type: 'action',
      label: 'Vector DB',
      icon: '🗄',
      iconClass: 'database',
      description: 'Top-K = 5',
      x: 310,
      y: 120,
    },
    {
      id: 'i3',
      type: 'ai-agent',
      label: 'LLM Agent',
      icon: '🤖',
      iconClass: 'spark',
      description: 'Summarize & route',
      x: 580,
      y: 120,
    },
  ],
  edges: [
    { id: 'ie1', sourceId: 'i1', targetId: 'i2', startLabel: 'raw', label: 'embed', endLabel: 'vec' },
    { id: 'ie2', sourceId: 'i2', targetId: 'i3', label: 'context' },
  ],
};

const crossingGraph: FlowGraph = {
  nodes: [
    { id: 's1', type: 'trigger', label: 'Sensor A', x: 40, y: 40 },
    { id: 's2', type: 'trigger', label: 'Sensor B', x: 40, y: 240 },
    { id: 't1', type: 'output', label: 'Actuator B', x: 460, y: 40 },
    { id: 't2', type: 'output', label: 'Actuator A', x: 460, y: 240 },
  ],
  edges: [
    { id: 'xe1', sourceId: 's1', targetId: 't2', startLabel: 'A1', label: 'crosses', endLabel: 'out' },
    { id: 'xe2', sourceId: 's2', targetId: 't1', startLabel: 'B1', label: 'bridge', endLabel: 'out' },
  ],
};

const meta: Meta<FlowEditorComponent> = {
  title: 'Data Presentation/Flow Editor/FlowEditor',
  component: FlowEditorComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
    background: { control: 'select', options: ['dots', 'lines', 'cross', 'none'] },
    connectorMode: { control: 'select', options: ['directional', 'auto'] },
    height: { control: 'number' },
    showMinimap: { control: 'boolean' },
    preventCycles: { control: 'boolean' },
    edgeBridges: { control: 'boolean' },
    readonly: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<FlowEditorComponent>;

export const AiAgentPipeline: Story = {
  args: { graph: pipeline, height: 480, preventCycles: true },
};

export const DarkMode: Story = {
  args: { graph: pipeline, height: 480, theme: 'dark', background: 'cross' },
};

export const AutoConnectorsAndWaypoints: Story = {
  args: {
    height: 480,
    connectorMode: 'auto',
    background: 'lines',
    graph: {
      nodes: [
        { id: 'n1', type: 'trigger', label: 'Hub', x: 260, y: 160 },
        { id: 'n2', type: 'action', label: 'North', x: 260, y: 20 },
        { id: 'n3', type: 'output', label: 'South', x: 260, y: 310 },
      ],
      edges: [
        { id: 'e1', sourceId: 'n1', targetId: 'n2', label: 'top' },
        {
          id: 'e2',
          sourceId: 'n1',
          targetId: 'n3',
          label: 'routed',
          waypoints: [
            { x: 500, y: 220 },
            { x: 480, y: 348 },
          ],
        },
      ],
    },
  },
};

export const NestedGroups: Story = {
  args: { graph: groupedGraph, height: 480, background: 'lines' },
};

export const ReadOnlyViewer: Story = {
  args: { graph: pipeline, height: 480, readonly: true },
};

export const CustomIconsAndPalette: Story = {
  args: {
    graph: iconGraph,
    paletteItems: customPalette,
    height: 480,
    background: 'dots',
  },
  render: args => ({
    props: args,
    template: `
      <ng-template #iconTpl let-icon let-iconClass="iconClass" let-accent="accent">
        <span
          [attr.data-icon-class]="iconClass || null"
          [style.color]="accent || 'inherit'"
          style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px"
        >
          @switch (iconClass) {
            @case ('webhook') {
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            }
            @case ('database') {
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2">
                <ellipse cx="12" cy="5" rx="8" ry="3" />
                <path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
                <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
              </svg>
            }
            @case ('spark') {
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z" />
              </svg>
            }
            @default {
              {{ icon }}
            }
          }
        </span>
      </ng-template>
      <ngx-flow-editor
        [graph]="graph"
        [paletteItems]="paletteItems"
        [iconTemplate]="iconTpl"
        [height]="height"
        [background]="background"
      />
    `,
  }),
};

export const CrossingBridgesAndMultiLabels: Story = {
  args: {
    graph: crossingGraph,
    height: 440,
    edgeBridges: true,
    background: 'lines',
  },
};
