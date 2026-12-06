import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { NgxHeadlessSwitchDirective } from './headless-switch.directive';

const meta: Meta = {
  title: 'Unstyled (Headless)/HeadlessSwitch',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [NgxHeadlessSwitchDirective] })],
  argTypes: {
    checked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

export const TailwindStylePill: Story = {
  render: args => ({
    props: args,
    template: `
      <button
        type="button"
        ngxHeadlessSwitch
        [checked]="checked"
        [disabled]="disabled"
        [readonly]="readonly"
        style="display:inline-flex;align-items:center;gap:10px;padding:8px 14px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;font-family:system-ui,sans-serif;cursor:pointer;"
      >
        <span [style.background]="checked ? '#4f46e5' : '#94a3b8'" style="width:12px;height:12px;border-radius:50%;display:inline-block;"></span>
        <span>Notifications: {{ checked ? 'Enabled' : 'Muted' }}</span>
      </button>
    `,
  }),
  args: {
    checked: true,
    disabled: false,
    readonly: false,
  },
};

export const Disabled: Story = {
  ...TailwindStylePill,
  args: {
    checked: false,
    disabled: true,
    readonly: false,
  },
};
