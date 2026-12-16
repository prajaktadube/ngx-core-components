import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import {
  NgxHeadlessDialogBackdropDirective,
  NgxHeadlessDialogDirective,
  NgxHeadlessDialogPanelDirective,
  NgxHeadlessDialogTriggerDirective,
} from './headless-dialog.directive';

const meta: Meta = {
  title: 'Unstyled (Headless)/HeadlessDialog',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        NgxHeadlessDialogDirective,
        NgxHeadlessDialogTriggerDirective,
        NgxHeadlessDialogBackdropDirective,
        NgxHeadlessDialogPanelDirective,
      ],
    }),
  ],
  argTypes: {
    open: { control: 'boolean' },
    closeOnEscape: { control: 'boolean' },
    closeOnBackdrop: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: args => ({
    props: args,
    template: `
      <div
        ngxHeadlessDialog
        #dlg="ngxHeadlessDialog"
        [(open)]="open"
        [closeOnEscape]="closeOnEscape"
        [closeOnBackdrop]="closeOnBackdrop"
        style="min-height:220px;position:relative;font-family:system-ui,sans-serif;"
      >
        <button
          type="button"
          ngxHeadlessDialogTrigger
          style="padding:8px 14px;border-radius:8px;border:1px solid #4f46e5;background:#4f46e5;color:#fff;font-weight:600;cursor:pointer;"
        >
          Open Headless Dialog
        </button>

        <div
          ngxHeadlessDialogBackdrop
          style="position:absolute;inset:0;background:rgba(15,23,42,0.45);display:flex;align-items:center;justify-content:center;border-radius:10px;"
        >
          <div
            ngxHeadlessDialogPanel
            aria-label="Session settings"
            style="background:#fff;padding:20px;border-radius:10px;max-width:340px;box-shadow:0 16px 36px rgba(15,23,42,0.2);"
          >
            <h4 style="margin:0 0 8px;">Headless Modal Panel</h4>
            <p style="margin:0 0 14px;color:#475569;font-size:14px;">
              Handles Escape dismissal, backdrop clicks, ARIA attributes, and trigger focus restoration without prescribed CSS.
            </p>
            <button
              type="button"
              (click)="dlg.close()"
              style="padding:6px 12px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    `,
  }),
  args: {
    open: true,
    closeOnEscape: true,
    closeOnBackdrop: true,
  },
};
