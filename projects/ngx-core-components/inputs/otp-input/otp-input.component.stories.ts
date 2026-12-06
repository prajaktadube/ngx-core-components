import type { Meta, StoryObj } from '@storybook/angular';
import { OtpInputComponent } from './otp-input.component';

const meta: Meta<OtpInputComponent> = {
  title: 'Inputs & Actions/Form Inputs/OtpInput',
  component: OtpInputComponent,
  tags: ['autodocs'],
  argTypes: {
    length: { control: { type: 'number', min: 3, max: 10 } },
    value: { control: 'text' },
    masked: { control: 'boolean' },
    inputType: { control: 'select', options: ['numeric', 'alphanumeric'] },
    status: { control: 'select', options: ['default', 'error'] },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    label: { control: 'text' },
    hint: { control: 'text' },
    error: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<OtpInputComponent>;

export const DefaultSixDigit: Story = {
  args: {
    label: 'Two-Factor Code',
    length: 6,
    inputType: 'numeric',
    hint: 'Supports Ctrl+V paste distribution across all cells',
  },
};

export const MaskedPin: Story = {
  args: {
    label: 'Security PIN',
    length: 4,
    masked: true,
    value: '1234',
    hint: 'Characters are hidden in PIN mode',
  },
};

export const AlphanumericToken: Story = {
  args: {
    label: 'Invite Code',
    length: 5,
    inputType: 'alphanumeric',
    value: 'A7B9Z',
  },
};

export const ErrorState: Story = {
  args: {
    label: 'Verification Code',
    length: 6,
    value: '1209',
    status: 'error',
    error: 'Verification code expired. Request a new code.',
  },
};

export const RtlDirection: Story = {
  render: args => ({
    props: args,
    template: `
      <div dir="rtl" style="padding:12px;">
        <ngx-otp-input [label]="label" [length]="length" [value]="value" [hint]="hint" />
      </div>
    `,
  }),
  args: {
    label: 'رمز التحقق (RTL)',
    length: 6,
    value: '987654',
    hint: 'Left/Right arrow navigation reverses automatically in RTL',
  },
};
