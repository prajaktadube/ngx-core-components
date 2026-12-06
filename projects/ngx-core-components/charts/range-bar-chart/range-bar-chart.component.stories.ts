import type { Meta, StoryObj } from '@storybook/angular';
import { RangeBarChartComponent } from './range-bar-chart.component';

const sampleData = [
  { label: 'Discovery', start: 0, end: 25, category: 'Phase 1' },
  { label: 'Design', start: 20, end: 52, category: 'Phase 1' },
  { label: 'Core Build', start: 40, end: 82, category: 'Phase 2' },
  { label: 'QA & Release', start: 75, end: 100, category: 'Phase 3' },
];

const meta: Meta<RangeBarChartComponent> = {
  title: 'Visualizations/Charts & Graphs/RangeBarChart',
  component: RangeBarChartComponent,
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'number', min: 200, max: 480 } },
    barHeight: { control: { type: 'number', min: 14, max: 40 } },
    barGap: { control: { type: 'number', min: 4, max: 20 } },
    showGrid: { control: 'boolean' },
    showLabels: { control: 'boolean' },
    showLegend: { control: 'boolean' },
    showExport: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<RangeBarChartComponent>;

export const Default: Story = {
  args: {
    data: sampleData,
    height: 280,
    barHeight: 24,
    barGap: 8,
    showGrid: true,
    showLabels: true,
    showLegend: true,
    showExport: true,
  },
};
