import type { Meta, StoryObj } from '@storybook/angular';
import { FormBuilderComponent, type FormBuilderField } from './form-builder.component';

const contactFields: FormBuilderField[] = [
  {
    key: 'fullName',
    label: 'Full Name',
    type: 'text',
    placeholder: 'John Doe',
    required: true,
  },
  {
    key: 'email',
    label: 'Email Address',
    type: 'email',
    placeholder: 'john.doe@example.com',
    required: true,
  },
  {
    key: 'messageType',
    label: 'Message Category',
    type: 'select',
    required: true,
    options: [
      { label: 'Support Request', value: 'support' },
      { label: 'Sales Inquiry', value: 'sales' },
      { label: 'General Feedback', value: 'feedback' },
    ],
  },
  {
    key: 'message',
    label: 'Your Message',
    type: 'textarea',
    placeholder: 'Type your query here...',
    required: true,
  },
  {
    key: 'subscribe',
    label: 'Subscribe to our monthly developer newsletter',
    type: 'checkbox',
    value: true,
  },
];

const loginFields: FormBuilderField[] = [
  {
    key: 'username',
    label: 'Username',
    type: 'text',
    placeholder: 'dev_ninja',
    required: true,
  },
  {
    key: 'password',
    label: 'Password',
    type: 'password',
    placeholder: '••••••••',
    required: true,
  },
];

const meta: Meta<FormBuilderComponent> = {
  title: 'Inputs & Actions/Form Inputs/FormBuilder',
  component: FormBuilderComponent,
  tags: ['autodocs'],
  argTypes: {
    fields: {
      control: 'object',
      description: 'The schema defining form fields and options',
    },
    value: {
      control: 'object',
      description: 'Initial values of form controls',
    },
    showSubmit: {
      control: 'boolean',
      description: 'Controls visibility of the submit action button',
    },
    submitLabel: {
      control: 'text',
      description: 'Custom text label for the primary submit action',
    },
  },
};

export default meta;
type Story = StoryObj<FormBuilderComponent>;

export const ContactForm: Story = {
  args: {
    fields: contactFields,
    value: {},
    showSubmit: true,
    submitLabel: 'Send Message',
  },
};

export const LoginForm: Story = {
  args: {
    fields: loginFields,
    value: {},
    showSubmit: true,
    submitLabel: 'Log In',
  },
};

export const PrepopulatedForm: Story = {
  args: {
    fields: contactFields,
    value: {
      fullName: 'Antigravity AI',
      email: 'antigravity@deepmind.google',
      messageType: 'feedback',
      message: 'Pair programming session is going fantastic! The visual hierarchy of Storybook looks stellar.',
      subscribe: true,
    },
    showSubmit: true,
    submitLabel: 'Save Changes',
  },
};

export const DisabledForm: Story = {
  args: {
    fields: contactFields.map(f => ({ ...f, disabled: true })),
    value: {
      fullName: 'Jane Doe',
      email: 'jane@acme.com',
      messageType: 'support',
      message: 'Form in readonly state.',
      subscribe: false,
    },
    showSubmit: false,
  },
};

export const EnterpriseInvoiceForm: Story = {
  args: {
    draftKey: 'storybook-invoice-draft',
    autosaveDraft: true,
    submitLabel: 'Submit Invoice',
    fields: [
      { key: 'isBusiness', label: 'Business Account', type: 'switch', value: false, colSpan: 6 },
      {
        key: 'taxId',
        label: 'Tax ID (Required when Business Account is ON)',
        type: 'text',
        placeholder: 'XX-XXXXXXX',
        colSpan: 6,
        conditions: [{ field: 'isBusiness', operator: 'isTrue', action: 'require' }],
      },
      { key: 'budget', label: 'Budget', type: 'currency', currency: 'USD', value: 2500, colSpan: 6 },
      { key: 'taxEstimate', label: 'Estimated Tax (10%)', type: 'number', formula: 'budget * 0.1', colSpan: 6 },
      {
        key: 'items',
        label: 'Line Items',
        type: 'repeater',
        colSpan: 12,
        itemFields: [
          { key: 'description', label: 'Description', type: 'text', required: true },
          { key: 'qty', label: 'Qty', type: 'number', value: 1 },
          { key: 'unitPrice', label: 'Unit Price', type: 'number', value: 100 },
        ],
      },
      { key: 'notes', label: 'Invoice Notes', type: 'rich-text', colSpan: 12 },
    ],
  },
};
