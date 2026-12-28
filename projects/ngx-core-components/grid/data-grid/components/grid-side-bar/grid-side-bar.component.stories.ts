import type { Meta, StoryObj } from '@storybook/angular';
import { GridSideBarComponent } from './grid-side-bar.component';

const meta: Meta<GridSideBarComponent> = {
  title: 'Data Presentation/Data Grid/GridSideBar',
  component: GridSideBarComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<GridSideBarComponent>;

export const Default: Story = {
  args: {
    columns: [
      { field: 'name', title: 'Name', pinned: 'left' },
      { field: 'department', title: 'Department' },
      { field: 'salary', title: 'Salary', pinned: 'right' },
      { field: 'status', title: 'Status' },
    ],
    hiddenFields: new Set(),
    filters: [{ field: 'department', value: 'Engineering', operator: 'contains' }],
    pivotMode: false,
  },
};
