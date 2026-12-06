import type { Meta, StoryObj } from '@storybook/angular';
import { GridFilterBuilderComponent } from './grid-filter-builder.component';

const meta: Meta<GridFilterBuilderComponent> = {
  title: 'Data Presentation/Data Grid Enterprise/GridFilterBuilder',
  component: GridFilterBuilderComponent,
  tags: ['autodocs'],
  argTypes: {
    columns: { control: 'object' },
    expression: { control: 'object' },
  },
};

export default meta;
type Story = StoryObj<GridFilterBuilderComponent>;

export const Default: Story = {
  args: {
    columns: [
      { field: 'name', title: 'Name', columnType: 'text', filterable: true },
      { field: 'salary', title: 'Salary', columnType: 'number', filterable: true },
      { field: 'active', title: 'Active', columnType: 'boolean', filterable: true },
    ],
    expression: {
      operator: 'AND',
      conditions: [{ field: 'name', type: 'contains', value: 'Alice' }],
    },
  },
};
