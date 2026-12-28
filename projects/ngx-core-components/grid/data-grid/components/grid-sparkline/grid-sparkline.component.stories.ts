import type { Meta, StoryObj } from '@storybook/angular';
import { GridSparklineComponent } from './grid-sparkline.component';

const meta: Meta<GridSparklineComponent> = {
  title: 'Data Presentation/Data Grid/GridSparkline',
  component: GridSparklineComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<GridSparklineComponent>;

export const AreaSparkline: Story = {
  args: {
    values: [42, 48, 44, 56, 52, 68, 74],
    config: { type: 'area', color: '#4f46e5', showMarkers: true, height: 28 },
  },
};

export const LineSparkline: Story = {
  args: {
    values: [12, 19, 15, 28, 24, 31],
    config: { type: 'line', color: '#0ea5e9', showMarkers: true, height: 28 },
  },
};

export const ColumnSparkline: Story = {
  args: {
    values: [20, 45, 32, 60, 48, 75, 58],
    config: { type: 'column', color: '#10b981', height: 28 },
  },
};

export const HorizontalBarSparkline: Story = {
  args: {
    values: [30, 55, 40, 80, 65],
    config: { type: 'bar', color: '#f59e0b', height: 28 },
  },
};
