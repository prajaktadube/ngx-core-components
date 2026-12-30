import type { Meta, StoryObj } from '@storybook/angular';
import { QueryBuilderComponent } from './query-builder.component';
import type { QueryFieldDef, QueryGroup } from './query-builder.util';

const fields: QueryFieldDef[] = [
  { field: 'company', label: 'Company', type: 'text' },
  { field: 'arr', label: 'ARR ($)', type: 'number' },
  { field: 'active', label: 'Active', type: 'boolean' },
  { field: 'renewalDate', label: 'Renewal Date', type: 'date' },
  {
    field: 'tier',
    label: 'Tier',
    type: 'select',
    options: [
      { label: 'Starter', value: 'starter' },
      { label: 'Growth', value: 'growth' },
      { label: 'Enterprise', value: 'enterprise' },
    ],
  },
];

const initial: QueryGroup = {
  id: 'root',
  kind: 'group',
  combinator: 'AND',
  items: [
    { id: 'r1', kind: 'rule', field: 'active', operator: 'equals', value: true },
    {
      id: 'g1',
      kind: 'group',
      combinator: 'OR',
      items: [
        { id: 'r2', kind: 'rule', field: 'arr', operator: 'gte', value: 25000 },
        { id: 'r3', kind: 'rule', field: 'tier', operator: 'equals', value: 'enterprise' },
      ],
    },
  ],
};

const meta: Meta<QueryBuilderComponent> = {
  title: 'Inputs & Actions/Form Inputs/QueryBuilder',
  component: QueryBuilderComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
    showPreview: { control: 'boolean' },
    readonly: { control: 'boolean' },
    maxDepth: { control: 'number' },
  },
};

export default meta;
type Story = StoryObj<QueryBuilderComponent>;

export const Default: Story = {
  args: { fields, value: initial },
};

export const DarkMode: Story = {
  args: { fields, value: initial, theme: 'dark' },
};

export const ReadOnly: Story = {
  args: { fields, value: initial, readonly: true },
};

export const MaxDepthReached: Story = {
  args: { fields, value: initial, maxDepth: 2 },
};
