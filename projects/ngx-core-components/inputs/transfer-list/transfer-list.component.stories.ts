import type { Meta, StoryObj } from '@storybook/angular';
import { TransferListComponent, TransferListItem } from './transfer-list.component';

const sampleItems: TransferListItem[] = [
  { key: 'read', label: 'Read Analytics', description: 'View charts and metrics' },
  { key: 'write', label: 'Edit Records', description: 'Create and update entities' },
  { key: 'export', label: 'Export Data', description: 'CSV, XLSX, and PDF exports' },
  { key: 'audit', label: 'Audit Logs', description: 'Inspect compliance trail' },
  { key: 'billing', label: 'Billing Settings', description: 'Protected admin scope', disabled: true },
  { key: 'admin', label: 'Manage Members', description: 'Invite and assign roles' },
];

const meta: Meta<TransferListComponent> = {
  title: 'Inputs & Actions/Form Inputs/TransferList',
  component: TransferListComponent,
  tags: ['autodocs'],
  argTypes: {
    sourceTitle: { control: 'text' },
    targetTitle: { control: 'text' },
    searchable: { control: 'boolean' },
    showMoveAll: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<TransferListComponent>;

export const Default: Story = {
  args: {
    items: sampleItems,
    targetKeys: ['read', 'export'],
    sourceTitle: 'Available Permissions',
    targetTitle: 'Assigned Permissions',
    searchable: true,
    showMoveAll: true,
    disabled: false,
  },
};

export const CompactWithoutSearchOrMoveAll: Story = {
  args: {
    ...Default.args,
    searchable: false,
    showMoveAll: false,
  },
};

export const Disabled: Story = {
  args: {
    ...Default.args,
    disabled: true,
  },
};

export const RtlDirection: Story = {
  render: args => ({
    props: args,
    template: `
      <div dir="rtl" style="padding:12px;">
        <ngx-transfer-list
          [items]="items"
          [targetKeys]="targetKeys"
          [sourceTitle]="sourceTitle"
          [targetTitle]="targetTitle"
          [searchable]="searchable"
        />
      </div>
    `,
  }),
  args: {
    items: sampleItems,
    targetKeys: ['read'],
    sourceTitle: 'الصلاحيات المتاحة',
    targetTitle: 'الصلاحيات المعينة',
    searchable: true,
  },
};
