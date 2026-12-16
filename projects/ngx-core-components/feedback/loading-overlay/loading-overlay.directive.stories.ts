import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { LoadingOverlayDirective } from './loading-overlay.directive';

const meta: Meta = {
  title: 'Feedback & Notifications/LoadingOverlay',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [LoadingOverlayDirective],
    }),
  ],
  argTypes: {
    ngxLoading: { control: 'boolean' },
    ngxLoadingLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: args => ({
    props: args,
    template: `
      <div
        [ngxLoading]="ngxLoading"
        [ngxLoadingLabel]="ngxLoadingLabel"
        style="padding:24px;max-width:420px;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;font-family:system-ui,sans-serif;"
      >
        <h4 style="margin:0 0 8px;">Customer Analytics</h4>
        <p style="margin:0;color:#475569;font-size:14px;">
          Toggle <strong>ngxLoading</strong> in Controls to preview the accessible loading mask and ARIA busy state.
        </p>
      </div>
    `,
  }),
  args: {
    ngxLoading: true,
    ngxLoadingLabel: 'Synchronizing metrics...',
  },
};

export const Idle: Story = {
  ...Default,
  args: {
    ngxLoading: false,
    ngxLoadingLabel: 'Loading...',
  },
};
