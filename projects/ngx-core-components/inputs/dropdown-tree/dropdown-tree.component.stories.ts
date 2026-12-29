import type { Meta, StoryObj } from '@storybook/angular';
import { DropDownTreeComponent, type DropDownTreeNode } from './dropdown-tree.component';

const categories: DropDownTreeNode[] = [
  {
    id: 'furniture',
    label: 'Furniture',
    expanded: true,
    children: [
      { id: 'tables', label: 'Tables' },
      { id: 'chairs', label: 'Chairs' },
      { id: 'sofas', label: 'Sofas' },
    ],
  },
  {
    id: 'decor',
    label: 'Decor',
    expanded: false,
    children: [
      { id: 'lamps', label: 'Floor Lamps' },
      { id: 'rugs', label: 'Woven Rugs' },
    ],
  },
];

const meta: Meta<DropDownTreeComponent> = {
  title: 'Inputs & Actions/Form Inputs/DropDownTree',
  component: DropDownTreeComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<DropDownTreeComponent>;

export const SingleSelect: Story = {
  args: {
    label: 'Category',
    placeholder: 'Select category...',
    nodes: categories,
    multiple: false,
    filterable: true,
  },
};

export const MultiSelectChips: Story = {
  args: {
    label: 'Categories',
    nodes: categories,
    multiple: true,
    value: ['tables', 'chairs'],
  },
};
