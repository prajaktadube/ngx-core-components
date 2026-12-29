import type { Meta, StoryObj } from '@storybook/angular';
import { AIAudioWaveComponent } from './ai-audio-wave.component';

const meta: Meta<AIAudioWaveComponent> = {
  title: 'AI/AIAudioWave',
  component: AIAudioWaveComponent,
  tags: ['autodocs'],
  argTypes: {
    state: { control: 'select', options: ['idle', 'listening', 'thinking', 'speaking'] },
    theme: { control: 'select', options: ['light', 'dark'] },
    muted: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<AIAudioWaveComponent>;

export const Listening: Story = {
  args: { state: 'listening' },
};

export const Thinking: Story = {
  args: { state: 'thinking', theme: 'dark' },
};

export const Speaking: Story = {
  args: { state: 'speaking', color: '#10b981' },
};
