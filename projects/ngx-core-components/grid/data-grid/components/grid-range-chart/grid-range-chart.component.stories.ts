import type { Meta, StoryObj } from '@storybook/angular';
import { GridRangeChartComponent } from './grid-range-chart.component';

const meta: Meta<GridRangeChartComponent> = {
  title: 'Data Presentation/Data Grid/GridRangeChart',
  component: GridRangeChartComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<GridRangeChartComponent>;

export const MultiSeriesBar: Story = {
  args: {
    title: 'Quarterly Revenue vs Cost',
    initialType: 'bar',
    series: [
      {
        name: 'Revenue',
        data: [
          { label: 'Q1', value: 120 },
          { label: 'Q2', value: 155 },
          { label: 'Q3', value: 140 },
          { label: 'Q4', value: 195 },
        ],
      },
      {
        name: 'Cost',
        data: [
          { label: 'Q1', value: 80 },
          { label: 'Q2', value: 92 },
          { label: 'Q3', value: 88 },
          { label: 'Q4', value: 110 },
        ],
      },
    ],
  },
};

export const AreaTrend: Story = {
  args: {
    title: 'Monthly Active Users',
    initialType: 'area',
    data: [
      { label: 'Jan', value: 420 },
      { label: 'Feb', value: 510 },
      { label: 'Mar', value: 495 },
      { label: 'Apr', value: 640 },
      { label: 'May', value: 720 },
    ],
  },
};

export const PieBreakdown: Story = {
  args: {
    title: 'Department Headcount',
    initialType: 'pie',
    data: [
      { label: 'Engineering', value: 45 },
      { label: 'Product', value: 18 },
      { label: 'Design', value: 12 },
      { label: 'Sales', value: 25 },
    ],
  },
};
