import type { Meta, StoryObj } from '@storybook/angular';
import { CopyButtonComponent } from './copy-button.component';

const meta: Meta<CopyButtonComponent> = {
  title: 'Feedback & Notifications/CopyButton',
  component: CopyButtonComponent,
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    copiedLabel: { control: 'text' },
    resetDelay: { control: { type: 'number', min: 400, max: 5000 } },
    compact: { control: 'boolean' },
    iconOnly: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<CopyButtonComponent>;

export const Default: Story = {
  args: {
    value: 'npm install ngx-core-components',
    label: 'Copy command',
    copiedLabel: 'Copied!',
    resetDelay: 1800,
    compact: false,
    iconOnly: false,
    disabled: false,
  },
};

export const CompactIconOnly: Story = {
  args: {
    ...Default.args,
    compact: true,
    iconOnly: true,
    label: 'Copy token',
  },
};
