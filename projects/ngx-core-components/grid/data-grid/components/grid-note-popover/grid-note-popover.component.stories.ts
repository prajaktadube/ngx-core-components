import type { Meta, StoryObj } from '@storybook/angular';
import { GridNotePopoverComponent } from './grid-note-popover.component';

const meta: Meta<GridNotePopoverComponent> = {
  title: 'Data Presentation/Data Grid/GridNotePopover',
  component: GridNotePopoverComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<GridNotePopoverComponent>;

export const Default: Story = {
  args: {
    top: 24,
    left: 24,
    fieldLabel: 'Salary',
    note: 'Pending Q4 merit adjustment approval.',
  },
};
