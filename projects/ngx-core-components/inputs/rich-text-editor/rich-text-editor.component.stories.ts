import type { Meta, StoryObj } from '@storybook/angular';
import { RichTextEditorComponent } from './rich-text-editor.component';

const sampleHtml = `<h2>Product Spec</h2>
<p>Welcome to <strong>ngx-rich-text-editor</strong> — zero external dependencies, <em>signal-first</em>, and XSS-safe.</p>
<ul>
  <li>Type <code>/</code> for slash commands</li>
  <li>Type <code>@</code> to mention a teammate</li>
  <li>Switch between Visual, HTML, Markdown, and JSON output</li>
</ul>
<table><thead><tr><th>Feature</th><th>Status</th></tr></thead><tbody><tr><td>Tables</td><td>Ready</td></tr><tr><td>AI Hook</td><td>Ready</td></tr></tbody></table>`;

const meta: Meta<RichTextEditorComponent> = {
  title: 'Inputs & Actions/Form Inputs/RichTextEditor',
  component: RichTextEditorComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
    minHeight: { control: { type: 'number', min: 120, max: 600 } },
    readOnly: { control: 'boolean' },
    disabled: { control: 'boolean' },
    enableAiAssistant: { control: 'boolean' },
    placeholder: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<RichTextEditorComponent>;

export const Default: Story = {
  args: {
    value: sampleHtml,
    theme: 'light',
    minHeight: 240,
    enableAiAssistant: true,
  },
};

export const DarkMode: Story = {
  args: {
    value: sampleHtml,
    theme: 'dark',
    minHeight: 240,
    enableAiAssistant: true,
  },
};

export const ReadOnly: Story = {
  args: {
    value: sampleHtml,
    readOnly: true,
    minHeight: 200,
  },
};
