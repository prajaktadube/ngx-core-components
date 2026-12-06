import type { Meta, StoryObj } from '@storybook/angular';
import { ChartSkeletonComponent } from './chart-skeleton.component';

const meta: Meta<ChartSkeletonComponent> = {
  title: 'Visualizations/Shared Chart Utilities/ChartSkeleton',
  component: ChartSkeletonComponent,
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'select', options: ['loading', 'empty'] },
    chartType: { control: 'select', options: ['bar', 'line', 'pie', 'scatter', 'heatmap', 'generic'] },
    height: { control: { type: 'number', min: 160, max: 420 } },
    message: { control: 'text' },
    icon: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<ChartSkeletonComponent>;

export const LoadingBar: Story = {
  args: {
    mode: 'loading',
    chartType: 'bar',
    height: 240,
  },
};

export const EmptyState: Story = {
  args: {
    mode: 'empty',
    chartType: 'line',
    height: 240,
    message: 'No time-series data for this date window',
    icon: '📈',
  },
};
