import type { Meta, StoryObj } from '@storybook/angular';
import { PyramidChartComponent } from './pyramid-chart.component';

const sampleData = [
  { label: 'Enterprise', value: 120 },
  { label: 'Mid-Market', value: 240 },
  { label: 'SMB', value: 420 },
  { label: 'Self-Serve', value: 780 },
];

const meta: Meta<PyramidChartComponent> = {
  title: 'Visualizations/Charts & Graphs/PyramidChart',
  component: PyramidChartComponent,
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'select', options: ['pyramid', 'inverted'] },
    height: { control: { type: 'number', min: 200, max: 460 } },
    showLabels: { control: 'boolean' },
    showLegend: { control: 'boolean' },
    showValues: { control: 'boolean' },
    showExport: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<PyramidChartComponent>;

export const Pyramid: Story = {
  args: {
    data: sampleData,
    mode: 'pyramid',
    height: 300,
    showLabels: true,
    showLegend: true,
    showValues: true,
    showExport: true,
  },
};

export const InvertedFunnel: Story = {
  args: {
    ...Pyramid.args,
    mode: 'inverted',
  },
};
