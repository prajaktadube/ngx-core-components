import type { Meta, StoryObj } from '@storybook/angular';
import { FormDesignerComponent } from './form-designer.component';
import { type FormBuilderField } from './form-builder.component';

const starterFields: FormBuilderField[] = [
  { key: 'fullName', label: 'Full Name', type: 'text', required: true, placeholder: 'Ada Lovelace' },
  {
    key: 'department',
    label: 'Department',
    type: 'select',
    options: [
      { label: 'Engineering', value: 'eng' },
      { label: 'Product', value: 'pm' },
    ],
  },
  { key: 'startDate', label: 'Start Date', type: 'date' },
];

const meta: Meta<FormDesignerComponent> = {
  title: 'Inputs & Actions/FormDesigner',
  component: FormDesignerComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
    storageKey: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<FormDesignerComponent>;

export const Default: Story = {
  args: {
    theme: 'light',
    storageKey: 'storybook-form-designer',
    initialFields: starterFields,
  },
};

export const DarkTheme: Story = {
  args: {
    ...Default.args,
    theme: 'dark',
    storageKey: 'storybook-form-designer-dark',
  },
};
