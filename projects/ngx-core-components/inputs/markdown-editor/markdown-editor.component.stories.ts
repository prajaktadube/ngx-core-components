import type { Meta, StoryObj } from '@storybook/angular';
import { MarkdownEditorComponent } from './markdown-editor.component';

const sampleMarkdown = `## Release Notes

- **Signal-first** architecture
- *Zero* external Markdown dependencies
- Shortcuts: \`Ctrl+B\`, \`Ctrl+I\`, \`Ctrl+K\`

> Built with XSS-safe rendering for links and inline code.`;

const meta: Meta<MarkdownEditorComponent> = {
  title: 'Inputs & Actions/Form Inputs/MarkdownEditor',
  component: MarkdownEditorComponent,
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'select', options: ['write', 'preview', 'split'] },
    rows: { control: { type: 'number', min: 3, max: 20 } },
    showToolbar: { control: 'boolean' },
    maxLength: { control: 'number' },
    status: { control: 'select', options: ['default', 'error'] },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'text' },
    error: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<MarkdownEditorComponent>;

export const SplitMode: Story = {
  args: {
    label: 'Release Notes',
    mode: 'split',
    value: sampleMarkdown,
    rows: 8,
    showToolbar: true,
    hint: 'Live side-by-side editing and XSS-sanitized HTML preview',
  },
};

export const WriteOnly: Story = {
  args: {
    ...SplitMode.args,
    mode: 'write',
    maxLength: 500,
    hint: 'Character limit enabled (500 chars)',
  },
};

export const PreviewMode: Story = {
  args: {
    ...SplitMode.args,
    mode: 'preview',
    showToolbar: false,
  },
};

export const ErrorAndDisabled: Story = {
  args: {
    label: 'Description',
    mode: 'write',
    value: '',
    status: 'error',
    error: 'Release notes cannot be empty',
  },
};
