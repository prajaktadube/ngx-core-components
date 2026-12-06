import type { Meta, StoryObj } from '@storybook/angular';
import { MaskedInputComponent } from './masked-input.component';

const meta: Meta<MaskedInputComponent> = {
  title: 'Inputs & Actions/Form Inputs/MaskedInput',
  component: MaskedInputComponent,
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'select', options: ['pattern', 'currency'] },
    mask: { control: 'select', options: ['phone', 'ssn', 'credit-card', 'date', 'time', 'zip'] },
    currencySymbol: { control: 'text' },
    decimals: { control: { type: 'number', min: 0, max: 4 } },
    emitMasked: { control: 'boolean' },
    status: { control: 'select', options: ['default', 'success', 'warning', 'error'] },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    clearable: { control: 'boolean' },
    compact: { control: 'boolean' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'text' },
    error: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<MaskedInputComponent>;

export const PhoneMask: Story = {
  args: {
    label: 'Phone Number',
    mask: 'phone',
    mode: 'pattern',
    value: '4155550199',
    hint: 'US/Intl phone mask preset',
    clearable: true,
    required: true,
  },
};

export const CreditCardMask: Story = {
  args: {
    label: 'Card Number',
    mask: 'credit-card',
    mode: 'pattern',
    value: '4242424242424242',
    hint: 'Grouped 16-digit card pattern',
  },
};

export const CurrencyMode: Story = {
  args: {
    label: 'Monthly Budget',
    mode: 'currency',
    currencySymbol: '$',
    decimals: 2,
    value: '12450.50',
    hint: 'Formatted currency input with configurable symbol & decimals',
  },
};

export const ValidationStates: Story = {
  args: {
    label: 'Social Security Number',
    mask: 'ssn',
    mode: 'pattern',
    status: 'error',
    error: 'Please enter all 9 digits',
  },
};

export const DisabledAndReadonly: Story = {
  render: args => ({
    props: args,
    template: `
      <div style="display:flex;flex-direction:column;gap:12px;max-width:340px;">
        <ngx-masked-input label="Disabled" mask="phone" value="5551234567" [disabled]="true" />
        <ngx-masked-input label="Readonly Currency" mode="currency" currencySymbol="€" value="8900.00" [readonly]="true" />
      </div>
    `,
  }),
};
