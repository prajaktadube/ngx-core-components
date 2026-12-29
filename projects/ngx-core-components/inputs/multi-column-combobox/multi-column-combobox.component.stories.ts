import type { Meta, StoryObj } from '@storybook/angular';
import { type ComboBoxColumn, MultiColumnComboBoxComponent } from './multi-column-combobox.component';

interface Contact extends Record<string, unknown> {
  id: string;
  name: string;
  role: string;
  city: string;
}

const contacts: Contact[] = [
  { id: 'c1', name: 'Alice Chen', role: 'Architect', city: 'Seattle' },
  { id: 'c2', name: 'Bob Patel', role: 'Lead Engineer', city: 'London' },
  { id: 'c3', name: 'Clara Diaz', role: 'Product Manager', city: 'Madrid' },
  { id: 'c4', name: 'David Kim', role: 'Staff Designer', city: 'Seoul' },
];

const columns: ComboBoxColumn<Contact>[] = [
  { field: 'name', title: 'Name', width: '40%' },
  { field: 'role', title: 'Role', width: '35%' },
  { field: 'city', title: 'City', width: '25%' },
];

const meta: Meta<MultiColumnComboBoxComponent<Contact>> = {
  title: 'Inputs & Actions/Form Inputs/MultiColumnComboBox',
  component: MultiColumnComboBoxComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<MultiColumnComboBoxComponent<Contact>>;

export const Default: Story = {
  args: {
    label: 'Account Owner',
    placeholder: 'Search name, role, or city...',
    data: contacts,
    columns,
    textField: 'name',
    valueField: 'id',
  },
};
