import type { Meta, StoryObj } from '@storybook/angular';
import { AIModelCompareComponent, type AIModel } from './ai-model-compare.component';

const models: AIModel[] = [
  {
    name: 'GPT-4o',
    provider: 'OpenAI',
    parameters: 'N/A',
    contextWindow: '128k',
    pricingInput: 2.5,
    pricingOutput: 10,
    avgLatency: 1.0,
    capabilities: ['text', 'code', 'vision'],
    rating: 4.9,
    status: 'stable',
    recommended: true,
  },
  {
    name: 'Claude 3.7 Sonnet',
    provider: 'Anthropic',
    parameters: 'N/A',
    contextWindow: '200k',
    pricingInput: 3,
    pricingOutput: 15,
    avgLatency: 1.3,
    capabilities: ['text', 'code', 'vision'],
    rating: 4.9,
    status: 'stable',
  },
  {
    name: 'Gemini 2.5 Flash',
    provider: 'Google',
    parameters: 'N/A',
    contextWindow: '1M',
    pricingInput: 0.15,
    pricingOutput: 0.6,
    avgLatency: 0.6,
    capabilities: ['text', 'code', 'vision', 'audio'],
    rating: 4.7,
    status: 'stable',
  },
];

const meta: Meta<AIModelCompareComponent> = {
  title: 'AI/AIModelCompare',
  component: AIModelCompareComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
  },
};

export default meta;
type Story = StoryObj<AIModelCompareComponent>;

export const Default: Story = {
  args: { models },
};

export const DarkTheme: Story = {
  args: { models, theme: 'dark' },
};
