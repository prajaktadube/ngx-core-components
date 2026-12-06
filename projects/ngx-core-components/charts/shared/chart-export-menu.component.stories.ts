import type { Meta, StoryObj } from '@storybook/angular';
import { ChartExportMenuComponent } from './chart-export-menu.component';

const meta: Meta<ChartExportMenuComponent> = {
  title: 'Visualizations/Shared Chart Utilities/ChartExportMenu',
  component: ChartExportMenuComponent,
  tags: ['autodocs'],
  argTypes: {
    formats: { control: 'object' },
  },
};

export default meta;
type Story = StoryObj<ChartExportMenuComponent>;

export const Default: Story = {
  args: {
    formats: ['json', 'csv', 'svg', 'pdf'],
  },
};
