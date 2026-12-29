import type { Meta, StoryObj } from '@storybook/angular';
import { SliderComponent } from './slider.component';

const meta: Meta<SliderComponent> = {
  title: 'Inputs & Actions/Form Inputs/Slider',
  component: SliderComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<SliderComponent>;

export const Default: Story = {
  args: {
    label: 'Volume',
    min: 0,
    max: 100,
    step: 1,
    range: false,
    disabled: false,
    showValue: true,
    showTicks: true,
    initialValue: 40,
  },
};

export const RangeSlider: Story = {
  args: {
    label: 'Price Range',
    min: 0,
    max: 1000,
    step: 10,
    range: true,
    disabled: false,
    showValue: true,
    showTicks: true,
    initialLow: 200,
    initialHigh: 750,
  },
};
