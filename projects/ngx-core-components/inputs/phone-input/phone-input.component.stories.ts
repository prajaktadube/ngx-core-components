import type { Meta, StoryObj } from '@storybook/angular';
import { PhoneInputComponent } from './phone-input.component';

const meta: Meta<PhoneInputComponent> = {
  title: 'Inputs & Actions/PhoneInput',
  component: PhoneInputComponent,
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    defaultCountry: { control: 'select', options: ['US', 'GB', 'IN', 'DE', 'JP', 'AU'] },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    status: { control: 'select', options: ['default', 'success', 'warning', 'error'] },
  },
};

export default meta;
type Story = StoryObj<PhoneInputComponent>;

export const Default: Story = {
  args: {
    label: 'Primary Contact Phone',
    placeholder: '555 010 9900',
    defaultCountry: 'US',
    disabled: false,
    readonly: false,
    required: true,
    status: 'default',
    value: '+1 5550109900',
  },
};

export const UnitedKingdom: Story = {
  args: {
    ...Default.args,
    label: 'UK Support Number',
    defaultCountry: 'GB',
    value: '+44 2079460958',
  },
};
