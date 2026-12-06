import type { Meta, StoryObj } from '@storybook/angular';
import { ChartBrushZoomComponent } from './chart-brush-zoom.component';

const meta: Meta<ChartBrushZoomComponent> = {
  title: 'Visualizations/Shared Chart Utilities/ChartBrushZoom',
  component: ChartBrushZoomComponent,
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'number', min: 36, max: 120 } },
    startIndex: { control: { type: 'number', min: 0 } },
    endIndex: { control: { type: 'number', min: -1 } },
    color: { control: 'color' },
  },
};

export default meta;
type Story = StoryObj<ChartBrushZoomComponent>;

export const Default: Story = {
  args: {
    data: [12, 18, 15, 24, 30, 26, 38, 42, 35, 48, 52, 61],
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    height: 60,
    startIndex: 2,
    endIndex: 9,
    color: '#4f46e5',
  },
};
