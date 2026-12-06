import type { Meta, StoryObj } from '@storybook/angular';
import { PaginatorComponent } from './paginator.component';

const meta: Meta<PaginatorComponent> = {
  title: 'Navigation/Paginator',
  component: PaginatorComponent,
  tags: ['autodocs'],
  argTypes: {
    total: { control: { type: 'number', min: 0, max: 5000 } },
    page: { control: { type: 'number', min: 1, max: 100 } },
    pageSize: { control: { type: 'number', min: 5, max: 100 } },
    maxVisiblePages: { control: { type: 'number', min: 3, max: 11 } },
    showFirstLast: { control: 'boolean' },
    showPageSize: { control: 'boolean' },
    showSummary: { control: 'boolean' },
    compact: { control: 'boolean' },
    disabled: { control: 'boolean' },
    ariaLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<PaginatorComponent>;

export const Default: Story = {
  args: {
    total: 245,
    page: 3,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50, 100],
    maxVisiblePages: 5,
    showFirstLast: true,
    showPageSize: true,
    showSummary: true,
    compact: false,
    disabled: false,
  },
};

export const CompactMinimal: Story = {
  args: {
    ...Default.args,
    compact: true,
    showFirstLast: false,
    showPageSize: false,
  },
};

export const EmptyDataset: Story = {
  args: {
    ...Default.args,
    total: 0,
    page: 1,
  },
};

export const RtlDirection: Story = {
  render: args => ({
    props: args,
    template: `
      <div dir="rtl" style="padding:12px;">
        <ngx-paginator
          [total]="total"
          [page]="page"
          [pageSize]="pageSize"
          [showFirstLast]="showFirstLast"
          [showPageSize]="showPageSize"
        />
      </div>
    `,
  }),
  args: {
    ...Default.args,
  },
};
