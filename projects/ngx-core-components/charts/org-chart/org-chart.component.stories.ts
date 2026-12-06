import type { Meta, StoryObj } from '@storybook/angular';
import { OrgChartComponent, type OrgNode } from './org-chart.component';

const rootNode: OrgNode = {
  id: 'ceo',
  name: 'Alex Morgan',
  title: 'Chief Executive Officer',
  department: 'Executive',
  expanded: true,
  children: [
    {
      id: 'vp-eng',
      name: 'Priya Nair',
      title: 'VP Engineering',
      department: 'Engineering',
      expanded: true,
      children: [
        { id: 'fe-lead', name: 'Samira Chen', title: 'UI Platform Lead', department: 'Frontend' },
        { id: 'be-lead', name: 'David Kim', title: 'API Architect', department: 'Platform' },
      ],
    },
    {
      id: 'vp-design',
      name: 'Lucas Weber',
      title: 'Head of Design',
      department: 'Product Design',
      expanded: true,
    },
  ],
};

const meta: Meta<OrgChartComponent> = {
  title: 'Visualizations/Charts & Graphs/ChartOrgChart',
  component: OrgChartComponent,
  tags: ['autodocs'],
  argTypes: {
    orientation: { control: 'select', options: ['vertical', 'horizontal'] },
    height: { control: { type: 'number', min: 260, max: 700 } },
    nodeWidth: { control: { type: 'number', min: 120, max: 260 } },
    nodeHeight: { control: { type: 'number', min: 44, max: 100 } },
    showExport: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<OrgChartComponent>;

export const Vertical: Story = {
  args: {
    rootNode,
    orientation: 'vertical',
    height: 420,
    nodeWidth: 180,
    nodeHeight: 62,
    showExport: true,
  },
};

export const Horizontal: Story = {
  args: {
    ...Vertical.args,
    orientation: 'horizontal',
  },
};
