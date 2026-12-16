import type { Meta, StoryObj } from '@storybook/angular';
import { InlineEditComponent } from './inline-edit.component';

const meta: Meta<InlineEditComponent> = {
  title: 'Inputs & Actions/InlineEdit',
  component: InlineEditComponent,
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'text' },
    placeholder: { control: 'text' },
    emptyText: { control: 'text' },
    required: { control: 'boolean' },
    showActions: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<InlineEditComponent>;

export const Default: Story = {
  args: {
    value: 'Q4 Platform Modernization',
    placeholder: 'Enter project title',
    emptyText: 'Click to rename',
    required: true,
    showActions: true,
    disabled: false,
    readonly: false,
  },
};

export const EmptyState: Story = {
  args: {
    ...Default.args,
    value: '',
    required: false,
  },
};
