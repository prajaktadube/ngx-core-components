import type { Meta, StoryObj } from '@storybook/angular';
import { NestedDonutChartComponent, type DonutRing } from './nested-donut-chart.component';

const sampleRings: DonutRing[] = [
  {
    name: '2025',
    data: [
      { label: 'Cloud', value: 45 },
      { label: 'Enterprise', value: 35 },
      { label: 'Services', value: 20 },
    ],
  },
  {
    name: '2026',
    data: [
      { label: 'Cloud', value: 55 },
      { label: 'Enterprise', value: 30 },
      { label: 'Services', value: 15 },
    ],
  },
];

const meta: Meta<NestedDonutChartComponent> = {
  title: 'Visualizations/Charts & Graphs/NestedDonutChart',
  component: NestedDonutChartComponent,
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'number', min: 220, max: 480 } },
    ringWidth: { control: { type: 'number', min: 14, max: 48 } },
    ringGap: { control: { type: 'number', min: 2, max: 20 } },
    showLegend: { control: 'boolean' },
    showLabels: { control: 'boolean' },
    showExport: { control: 'boolean' },
    centerTitle: { control: 'text' },
    centerValue: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<NestedDonutChartComponent>;

export const Default: Story = {
  args: {
    rings: sampleRings,
    height: 320,
    ringWidth: 28,
    ringGap: 8,
    showLegend: true,
    showLabels: true,
    showExport: true,
    centerTitle: 'YoY Mix',
    centerValue: '$4.2M',
  },
};
