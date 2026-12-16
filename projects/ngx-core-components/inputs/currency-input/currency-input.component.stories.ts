import type { Meta, StoryObj } from '@storybook/angular';
import { CurrencyInputComponent } from './currency-input.component';

const meta: Meta<CurrencyInputComponent> = {
  title: 'Inputs & Actions/CurrencyInput',
  component: CurrencyInputComponent,
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    currency: { control: 'select', options: ['USD', 'EUR', 'GBP', 'JPY', 'INR'] },
    locale: { control: 'text' },
    decimals: { control: { type: 'number', min: 0, max: 4 } },
    allowNegative: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    status: { control: 'select', options: ['default', 'success', 'warning', 'error'] },
    value: { control: 'number' },
  },
};

export default meta;
type Story = StoryObj<CurrencyInputComponent>;

export const Default: Story = {
  args: {
    label: 'Annual Contract Value',
    currency: 'USD',
    locale: 'en-US',
    decimals: 2,
    allowNegative: false,
    disabled: false,
    readonly: false,
    required: true,
    status: 'default',
    value: 12500.5,
  },
};

export const EuroFormatting: Story = {
  args: {
    ...Default.args,
    label: 'Invoice Total (EUR)',
    currency: 'EUR',
    locale: 'de-DE',
    value: 8420.75,
  },
};

export const ValidationError: Story = {
  args: {
    ...Default.args,
    label: 'Budget Cap',
    status: 'error',
    value: 95000,
  },
};
