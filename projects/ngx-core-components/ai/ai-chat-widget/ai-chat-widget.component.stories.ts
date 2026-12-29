import type { Meta, StoryObj } from '@storybook/angular';
import { AIChatWidgetComponent } from './ai-chat-widget.component';

const meta: Meta<AIChatWidgetComponent> = {
  title: 'AI/AIChatWidget',
  component: AIChatWidgetComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
    isStreaming: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<AIChatWidgetComponent>;

export const Default: Story = {
  args: {
    agentName: 'Product Copilot',
    welcomeMessage: 'Hi! Ask about pricing, Angular 19–21 compatibility, or components.',
    quickReplies: ['Compare Enterprise', 'Install Guide', 'Talk to Sales'],
  },
};

export const DarkStreaming: Story = {
  args: {
    agentName: 'Docs Assistant',
    theme: 'dark',
    isStreaming: true,
    messages: [
      { sender: 'assistant', text: 'How can I help with ngx-core-components?', timestamp: new Date() },
      { sender: 'user', text: 'How do I stream SSE tokens?', timestamp: new Date() },
    ],
  },
};
