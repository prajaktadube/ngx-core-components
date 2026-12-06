import type { Meta, StoryObj } from '@storybook/angular';
import { MultiNeedleGaugeComponent } from './multi-needle-gauge.component';

const meta: Meta<MultiNeedleGaugeComponent> = {
  title: 'Visualizations/Charts & Graphs/MultiNeedleGauge',
  component: MultiNeedleGaugeComponent,
  tags: ['autodocs'],
  argTypes: {
    min: { control: 'number' },
    max: { control: 'number' },
    height: { control: { type: 'number', min: 180, max: 400 } },
    dialAngle: { control: { type: 'number', min: 120, max: 320 } },
    units: { control: 'text' },
    showLegend: { control: 'boolean' },
    showExport: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<MultiNeedleGaugeComponent>;

export const Default: Story = {
  args: {
    min: 0,
    max: 100,
    dialAngle: 240,
    units: '%',
    height: 260,
    showLegend: true,
    showExport: true,
    needles: [
      { label: 'CPU Load', value: 68, color: '#4f46e5', type: 'needle' },
      { label: 'Memory', value: 52, color: '#06b6d4', type: 'pointer' },
      { label: 'SLA Target', value: 80, color: '#ef4444', type: 'target-line' },
    ],
    thresholds: [
      { value: 50, color: '#10b981' },
      { value: 80, color: '#f59e0b' },
      { value: 100, color: '#ef4444' },
    ],
  },
};

export const WideArc: Story = {
  args: {
    ...Default.args,
    dialAngle: 270,
    units: 'req/s',
    max: 500,
    needles: [
      { label: 'Primary Cluster', value: 340, color: '#6366f1', type: 'needle' },
      { label: 'Fallback Cluster', value: 190, color: '#14b8a6', type: 'pointer' },
    ],
    thresholds: [
      { value: 250, color: '#10b981' },
      { value: 400, color: '#f59e0b' },
      { value: 500, color: '#ef4444' },
    ],
  },
};
