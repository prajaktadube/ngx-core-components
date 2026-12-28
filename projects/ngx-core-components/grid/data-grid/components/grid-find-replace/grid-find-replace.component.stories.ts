import type { Meta, StoryObj } from '@storybook/angular';
import { GridFindReplaceComponent } from './grid-find-replace.component';

const meta: Meta<GridFindReplaceComponent> = {
  title: 'Data Presentation/Data Grid/GridFindReplace',
  component: GridFindReplaceComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<GridFindReplaceComponent>;

export const Default: Story = {
  args: {
    query: 'Engineer',
    activeIndex: 1,
    totalMatches: 6,
    editable: true,
  },
};

export const ReadOnly: Story = {
  args: {
    query: 'Berlin',
    activeIndex: 0,
    totalMatches: 3,
    editable: false,
  },
};
