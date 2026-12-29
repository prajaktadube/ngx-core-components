import type { Meta, StoryObj } from '@storybook/angular';
import { DatePickerComponent } from './date-picker.component';

const meta: Meta<DatePickerComponent> = {
  title: 'Inputs & Actions/Form Inputs/DatePicker',
  component: DatePickerComponent,
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<DatePickerComponent>;

export const Default: Story = {
  args: {
    label: 'Birth Date',
    placeholder: 'Select your birth date...',
    disabled: false,
  },
};

export const SelectedDate: Story = {
  args: {
    ...Default.args,
    value: new Date(2026, 6, 14), // July 14, 2026
  },
};

export const Disabled: Story = {
  args: {
    ...Default.args,
    disabled: true,
  },
};

export const WithStatus: Story = {
  args: {
    ...Default.args,
    value: new Date(2026, 6, 14),
    status: 'success',
    hint: 'Date looks good!',
  },
};

export const WithMinMaxBounds: Story = {
  args: {
    label: 'Booking Date',
    value: new Date(2026, 11, 15),
    min: new Date(2026, 11, 10),
    max: new Date(2026, 11, 25),
    hint: 'Click the month title to drill up to Month or Year decade views.',
  },
};
