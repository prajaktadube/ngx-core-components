import type { Meta, StoryObj } from '@storybook/angular';
import { TreeListComponent, type TreeListColumnDef, type TreeListNode } from './tree-list.component';

interface OrgRow {
  name: string;
  role: string;
  headcount: number;
  status: string;
}

const orgNodes: TreeListNode<OrgRow>[] = [
  {
    id: 'exec',
    expanded: true,
    data: { name: 'Product & Engineering', role: 'Organization', headcount: 42, status: 'Active' },
    children: [
      {
        id: 'eng',
        expanded: true,
        data: { name: 'Engineering', role: 'Department', headcount: 30, status: 'Active' },
        children: [
          { id: 'fe', data: { name: 'UI Platform', role: 'Team', headcount: 12, status: 'Active' } },
          { id: 'be', data: { name: 'Core APIs', role: 'Team', headcount: 18, status: 'In Progress' } },
        ],
      },
      {
        id: 'design',
        expanded: false,
        data: { name: 'Design Systems', role: 'Department', headcount: 12, status: 'Active' },
        children: [{ id: 'ux', data: { name: 'UX Research', role: 'Team', headcount: 4, status: 'Pending' } }],
      },
    ],
  },
];

const orgColumns: TreeListColumnDef<OrgRow>[] = [
  { field: 'name', title: 'Unit', width: '40%' },
  { field: 'role', title: 'Type', width: '20%' },
  { field: 'headcount', title: 'Headcount', align: 'right', width: '15%' },
  { field: 'status', title: 'Status', badge: true, width: '25%' },
];

const meta: Meta<TreeListComponent<OrgRow>> = {
  title: 'Data Presentation/Data Grid Enterprise/TreeList',
  component: TreeListComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<TreeListComponent<OrgRow>>;

export const Default: Story = {
  args: {
    nodes: orgNodes,
    columns: orgColumns,
    checkable: false,
    searchable: true,
    showToolbar: true,
  },
};

export const CheckableCascade: Story = {
  args: {
    ...Default.args,
    checkable: true,
    cascadeCheck: true,
  },
};
