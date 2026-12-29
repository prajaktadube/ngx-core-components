import type { Meta, StoryObj } from '@storybook/angular';
import { DateTimePickerComponent } from './date-time-picker.component';

const meta: Meta<DateTimePickerComponent> = {
  title: 'Inputs & Actions/Form Inputs/DateTimePicker',
  component: DateTimePickerComponent,
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    clearable: { control: 'boolean' },
    use12h: { control: 'boolean' },
    showNow: { control: 'boolean' },
    minuteStep: { control: { type: 'number', min: 1, max: 30 } },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    status: { control: 'select', options: ['normal', 'success', 'warning', 'error'] },
    error: { control: 'text' },
    hint: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<DateTimePickerComponent>;

export const Default: Story = {
  args: {
    label: 'Meeting Start',
    placeholder: 'Select date & time...',
    value: new Date(2026, 11, 29, 14, 30),
    hint: 'Switch between Date and Time tabs; changes commit on Set.',
  },
};

export const TwelveHourStep: Story = {
  args: {
    label: 'Appointment',
    value: new Date(2026, 11, 30, 10, 15),
    use12h: true,
    minuteStep: 15,
  },
};

export const WithBounds: Story = {
  args: {
    label: 'Booking Window',
    value: new Date(2026, 11, 15, 9, 0),
    min: new Date(2026, 11, 10, 0, 0),
    max: new Date(2026, 11, 25, 23, 59),
    hint: 'Selectable dates: Dec 10–25, 2026.',
  },
};

export const ErrorState: Story = {
  args: {
    label: 'Required Timestamp',
    value: null,
    status: 'error',
    error: 'Date and time are required',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Locked Schedule',
    value: new Date(2026, 11, 29, 14, 30),
    disabled: true,
  },
};
