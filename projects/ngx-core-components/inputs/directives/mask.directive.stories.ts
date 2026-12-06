import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { NgxMaskDirective } from './mask.directive';

const meta: Meta = {
  title: 'Inputs & Actions/Directives/NgxMaskDirective',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [NgxMaskDirective] })],
  argTypes: {
    pattern: { control: 'text', description: 'Mask pattern using 0 (digit), A (alpha), * (alphanumeric)' },
    placeholder: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

export const PhonePattern: Story = {
  render: args => ({
    props: args,
    template: `
      <div style="display:flex;flex-direction:column;gap:8px;max-width:300px;font-family:system-ui,sans-serif;">
        <label style="font-size:13px;font-weight:600;">Masked Native Input ({{ pattern }})</label>
        <input
          [ngxMask]="pattern"
          [placeholder]="placeholder"
          style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;"
        />
      </div>
    `,
  }),
  args: {
    pattern: '(000) 000-0000',
    placeholder: '(555) 123-4567',
  },
};

export const DatePattern: Story = {
  ...PhonePattern,
  args: {
    pattern: '00/00/0000',
    placeholder: 'MM/DD/YYYY',
  },
};
