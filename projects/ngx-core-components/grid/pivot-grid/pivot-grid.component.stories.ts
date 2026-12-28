import type { Meta, StoryObj } from '@storybook/angular';
import { PivotGridComponent } from './pivot-grid.component';

const salesData = [
  { region: 'North America', category: 'Software', quarter: 'Q1', revenue: 120000, units: 40 },
  { region: 'North America', category: 'Software', quarter: 'Q2', revenue: 145000, units: 48 },
  { region: 'North America', category: 'Hardware', quarter: 'Q1', revenue: 80000, units: 22 },
  { region: 'North America', category: 'Hardware', quarter: 'Q2', revenue: 95000, units: 26 },
  { region: 'Europe', category: 'Software', quarter: 'Q1', revenue: 98000, units: 33 },
  { region: 'Europe', category: 'Software', quarter: 'Q2', revenue: 112000, units: 37 },
  { region: 'Europe', category: 'Hardware', quarter: 'Q1', revenue: 54000, units: 16 },
  { region: 'Europe', category: 'Hardware', quarter: 'Q2', revenue: 61000, units: 18 },
  { region: 'APAC', category: 'Software', quarter: 'Q1', revenue: 72000, units: 28 },
  { region: 'APAC', category: 'Software', quarter: 'Q2', revenue: 89000, units: 34 },
  { region: 'APAC', category: 'Hardware', quarter: 'Q1', revenue: 41000, units: 14 },
  { region: 'APAC', category: 'Hardware', quarter: 'Q2', revenue: 49000, units: 17 },
];

const meta: Meta<PivotGridComponent> = {
  title: 'Data Presentation/Data Grid Enterprise/PivotGrid',
  component: PivotGridComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<PivotGridComponent>;

export const Default: Story = {
  args: {
    data: salesData,
    rows: ['region'],
    columns: ['quarter'],
    values: [{ field: 'revenue', label: 'Revenue', aggregate: 'sum' }],
    showGrandTotals: true,
    showFieldChooser: true,
  },
};

export const HeatmapPercentOfRow: Story = {
  args: {
    data: salesData,
    rows: ['region', 'category'],
    columns: ['quarter'],
    values: [{ field: 'revenue', label: 'Revenue', aggregate: 'sum' }],
    showHeatmap: true,
    showSubtotals: true,
    displayMode: 'pct-row',
  },
};

export const DarkModeStudio: Story = {
  args: {
    data: salesData,
    rows: ['region', 'category'],
    columns: ['quarter'],
    values: [
      { field: 'revenue', label: 'Revenue', aggregate: 'sum' },
      { field: 'units', label: 'Units', aggregate: 'sum' },
    ],
    showHeatmap: true,
    showSubtotals: true,
    theme: 'dark',
  },
};
