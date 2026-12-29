import type { Meta, StoryObj } from '@storybook/angular';
import { AIPromptEditorComponent } from './ai-prompt-editor.component';

const meta: Meta<AIPromptEditorComponent> = {
  title: 'AI/AIPromptEditor',
  component: AIPromptEditorComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<AIPromptEditorComponent>;

export const Default: Story = {
  args: {
    initialSystem: 'You are a concise technical release note writer.',
    initialTemplate: 'Summarize {{feature}} for {{audience}} in 2 bullet points.',
    initialVariables: { feature: 'Spreadsheet formula engine', audience: 'enterprise architects' },
    presets: [
      {
        id: 'exec',
        name: 'Executive Brief',
        system: 'Write crisp executive summaries.',
        template: 'Give a 1-paragraph summary of {{feature}} impact for {{audience}}.',
        variables: { feature: 'Zero-dep PDF Viewer', audience: 'VP Engineering' },
      },
    ],
  },
};

export const JsonSchemaValidation: Story = {
  args: {
    responseFormat: 'json',
    externalResponse: '{"summary":"Checks passed","confidence":0.94}',
    responseSchema: {
      type: 'object',
      required: ['summary', 'confidence'],
      properties: {
        summary: { type: 'string', minLength: 5 },
        confidence: { type: 'number', minimum: 0, maximum: 1 },
      },
    },
  },
};
