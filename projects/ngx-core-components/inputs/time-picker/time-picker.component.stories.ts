import type { Meta, StoryObj } from '@storybook/angular';
import { TimePickerComponent } from './time-picker.component';

const meta: Meta<TimePickerComponent> = {
  title: 'Inputs & Actions/Form Inputs/TimePicker',
  component: TimePickerComponent,
  tags: ['autodocs'],
  argTypes: {
    use12h: { control: 'boolean' },
    minuteStep: { control: { type: 'number', min: 1, max: 30 } },
    label: { control: 'text' },
    value: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<TimePickerComponent>;

export const Default: Story = {
  args: {
    label: 'Meeting Time',
    use12h: false,
    minuteStep: 1,
    value: '14:30',
  },
};

export const TwelveHourStep: Story = {
  args: {
    label: 'Appointment (15-min step)',
    use12h: true,
    minuteStep: 15,
    value: '14:30',
  },
};
