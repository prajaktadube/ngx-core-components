import { LineChartComponent } from './line-chart.component';

const meta = {
  title: 'Visualizations/Charts & Graphs/LineChart',
  component: LineChartComponent,
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'number', min: 160, max: 480 } },
    showGrid: { control: 'boolean' },
    showArea: { control: 'boolean' },
    showMarkers: { control: 'boolean' },
    showLegend: { control: 'boolean' },
    showExport: { control: 'boolean' },
    showLabels: { control: 'boolean' },
    zoomEnabled: { control: 'boolean' },
    panEnabled: { control: 'boolean' },
    selectedCategory: { control: 'text' },
  },
};

export default meta;

export const Default = {
  args: {
    series: [
      { name: 'Active Users', data: [31, 40, 28, 51, 42, 109, 100] },
      { name: 'Conversions', data: [14, 22, 19, 30, 27, 68, 72] },
    ],
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    height: 260,
    showGrid: true,
    showArea: false,
    showMarkers: true,
    showLegend: true,
    colors: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444'],
    showExport: true,
    showLabels: false,
    zoomEnabled: false,
    panEnabled: false,
    selectedCategory: null,
    referenceLines: [],
  },
};

export const AreaZoomPanAndSelection = {
  args: {
    ...Default.args,
    showArea: true,
    zoomEnabled: true,
    panEnabled: true,
    selectedCategory: 'Jun',
    referenceLines: [{ value: 90, label: 'Benchmark', color: '#f59e0b' }],
  },
};
