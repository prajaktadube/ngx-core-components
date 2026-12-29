import type { Meta, StoryObj } from '@storybook/angular';
import { AICodeEditorComponent } from './ai-code-editor.component';

const meta: Meta<AICodeEditorComponent> = {
  title: 'AI/AICodeEditor',
  component: AICodeEditorComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
    language: { control: 'select', options: ['typescript', 'javascript', 'json', 'css', 'html'] },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<AICodeEditorComponent>;

export const GhostSuggestion: Story = {
  args: {
    code: 'export function sum(values: number[]): number {\n  return values.',
    suggestion: 'reduce((acc, n) => acc + n, 0);\n}',
    suggestions: ['reduce((acc, n) => acc + n, 0);\n}', 'filter(Boolean).reduce((a, b) => a + b, 0);\n}'],
    language: 'typescript',
    explanation: 'Uses Array.prototype.reduce for a single-pass O(N) sum with zero intermediate allocations.',
  },
};

export const HunkDiffReview: Story = {
  args: {
    code: [
      'export interface User {',
      '  id: string;',
      '  name: string;',
      '  role: string;',
      '}',
      '',
      'export function formatUser(u: User): string {',
      '  return u.name;',
      '}',
    ].join('\n'),
    proposedCode: [
      'export interface User {',
      '  id: string;',
      '  name: string;',
      "  role: 'admin' | 'member';",
      '}',
      '',
      'export function formatUser(u: User): string {',
      '  return `${u.name} (${u.role})`;',
      '}',
    ].join('\n'),
    language: 'typescript',
    theme: 'dark',
  },
};

export const ReadOnly: Story = {
  args: {
    code: 'const config = { zeroDeps: true, angular: "19-21" };',
    language: 'typescript',
    config: { readOnly: true, showLineNumbers: true, showCopy: true },
  },
};
