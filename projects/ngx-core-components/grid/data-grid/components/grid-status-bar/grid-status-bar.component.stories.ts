import type { Meta, StoryObj } from '@storybook/angular';
import { GridStatusBarComponent } from './grid-status-bar.component';

const meta: Meta<GridStatusBarComponent> = {
  title: 'Data Presentation/Data Grid Enterprise/GridStatusBar',
  component: GridStatusBarComponent,
  tags: ['autodocs'],
  argTypes: {
    aggregates: { control: 'object' },
    visible: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<GridStatusBarComponent>;

export const ActiveSelection: Story = {
  args: {
    visible: true,
    aggregates: {
      count: 6,
      sum: 642000,
      average: 107000,
      min: 88000,
      max: 145000,
    },
  },
};
