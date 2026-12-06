import type { Meta, StoryObj } from '@storybook/angular';
import { StepLineChartComponent } from './step-line-chart.component';

const meta: Meta<StepLineChartComponent> = {
  title: 'Visualizations/Charts & Graphs/StepLineChart',
  component: StepLineChartComponent,
  tags: ['autodocs'],
  argTypes: {
    stepMode: { control: 'select', options: ['before', 'after', 'middle'] },
    height: { control: { type: 'number', min: 200, max: 460 } },
    showGrid: { control: 'boolean' },
    showLegend: { control: 'boolean' },
    showLabels: { control: 'boolean' },
    showMarkers: { control: 'boolean' },
    showArea: { control: 'boolean' },
    showExport: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<StepLineChartComponent>;

export const AfterStep: Story = {
  args: {
    categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    series: [
      { name: 'Active Nodes', data: [4, 4, 6, 6, 10, 8, 8] },
      { name: 'Queued Jobs', data: [2, 5, 3, 7, 4, 2, 1] },
    ],
    stepMode: 'after',
    height: 260,
    showGrid: true,
    showLegend: true,
    showMarkers: true,
    showArea: false,
    showExport: true,
  },
};

export const MiddleWithArea: Story = {
  args: {
    ...AfterStep.args,
    stepMode: 'middle',
    showArea: true,
  },
};
