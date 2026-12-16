import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { ConfirmDialogComponent, PromptDialogComponent } from './confirm-prompt-dialog.component';

const meta: Meta = {
  title: 'Layout & Overlays/Confirm & Prompt Dialogs',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [ConfirmDialogComponent, PromptDialogComponent],
    }),
  ],
};

export default meta;
type Story = StoryObj;

export const ConfirmDialog: Story = {
  render: args => ({
    props: args,
    template: `
      <div style="max-width:440px;border:1px solid #e2e8f0;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(15,23,42,0.12);">
        <ngx-confirm-dialog [dialogData]="dialogData" />
      </div>
    `,
  }),
  args: {
    dialogData: {
      title: 'Archive Workspace',
      message: 'All dashboards and saved grid layouts will become read-only. You can restore this workspace later.',
      confirmText: 'Archive',
      cancelText: 'Cancel',
      variant: 'danger',
    },
  },
};

export const PromptDialog: Story = {
  render: args => ({
    props: args,
    template: `
      <div style="max-width:440px;border:1px solid #e2e8f0;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(15,23,42,0.12);">
        <ngx-prompt-dialog [dialogData]="dialogData" />
      </div>
    `,
  }),
  args: {
    dialogData: {
      title: 'Create Snapshot',
      message: 'Give this release configuration snapshot a recognizable name.',
      label: 'Snapshot Name',
      placeholder: 'e.g. v0.4.0-prod',
      initialValue: 'v0.4.0-rc1',
      required: true,
      confirmText: 'Save Snapshot',
      cancelText: 'Cancel',
    },
  },
};
