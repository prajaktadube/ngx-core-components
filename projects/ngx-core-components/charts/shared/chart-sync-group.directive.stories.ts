import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { LineChartComponent } from '../line-chart/line-chart.component';
import { BarChartComponent } from '../bar-chart/bar-chart.component';
import { ChartSyncGroupDirective } from './chart-sync-group.directive';

const meta: Meta = {
  title: 'Visualizations/Shared Chart Utilities/ChartSyncGroup',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [ChartSyncGroupDirective, LineChartComponent, BarChartComponent] })],
};

export default meta;
type Story = StoryObj;

export const SynchronizedCrosshair: Story = {
  render: () => ({
    props: {
      categories: ['Q1', 'Q2', 'Q3', 'Q4'],
      lineSeries: [{ name: 'Latency (ms)', data: [42, 36, 31, 28] }],
      barSeries: [{ name: 'Throughput (k)', data: [120, 145, 180, 210] }],
    },
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;">
        <div ngxChartSyncGroup="telemetry">
          <ngx-line-chart [series]="lineSeries" [categories]="categories" [height]="220" />
        </div>
        <div ngxChartSyncGroup="telemetry">
          <ngx-bar-chart [series]="barSeries" [categories]="categories" [height]="220" />
        </div>
      </div>
    `,
  }),
};
