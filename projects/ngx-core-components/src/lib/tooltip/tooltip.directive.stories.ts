import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { TooltipDirective } from './tooltip.directive';

const meta: Meta = {
  title: 'Layout & Overlays/Tooltip & Popover/Tooltip',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [TooltipDirective],
    }),
  ],
  argTypes: {
    ngxTooltip: { control: 'text' },
    tooltipPosition: { control: 'select', options: ['top', 'bottom', 'left', 'right'] },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: args => ({
    props: args,
    template: `
      <div style="padding:64px;text-align:center;font-family:system-ui,sans-serif;">
        <button
          type="button"
          [ngxTooltip]="ngxTooltip"
          [tooltipPosition]="tooltipPosition"
          style="padding:10px 18px;border:none;border-radius:8px;background:#4f46e5;color:#fff;font-weight:600;cursor:pointer;"
        >
          Hover or focus me
        </button>
      </div>
    `,
  }),
  args: {
    ngxTooltip: 'Keyboard Escape or blur closes this tooltip cleanly.',
    tooltipPosition: 'top',
  },
};
