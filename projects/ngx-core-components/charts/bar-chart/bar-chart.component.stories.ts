import { BarChartComponent } from './bar-chart.component';

const meta = {
  title: 'Visualizations/Charts & Graphs/BarChart',
  component: BarChartComponent,
  tags: ['autodocs'],
  argTypes: {
    stackMode: { control: 'select', options: ['none', 'normal', 'percent'] },
    height: { control: { type: 'number', min: 160, max: 480 } },
    showGrid: { control: 'boolean' },
    showLabels: { control: 'boolean' },
    showLegend: { control: 'boolean' },
    showExport: { control: 'boolean' },
    selectedCategory: { control: 'text' },
  },
};

export default meta;

export const Default = {
  args: {
    series: [
      { name: 'Revenue', data: [31, 40, 28, 51, 42, 109, 100] },
      { name: 'Expenses', data: [18, 25, 21, 32, 29, 64, 58] },
    ],
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    height: 260,
    showGrid: true,
    showLabels: false,
    showLegend: true,
    stackMode: 'none',
    selectedCategory: null,
    colors: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444'],
    showExport: true,
    referenceLines: [],
  },
};

export const StackedWithCategorySelection = {
  args: {
    ...Default.args,
    stackMode: 'normal',
    selectedCategory: 'Jun',
    showLabels: true,
    referenceLines: [{ value: 120, label: 'Target', color: '#ef4444' }],
  },
};
