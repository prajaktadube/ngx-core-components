import type { Meta, StoryObj } from '@storybook/angular';
import { AIRagInspectorComponent } from './ai-rag-inspector.component';
import type { RAGSource } from './models';

const sampleSources: RAGSource[] = [
  {
    id: 'chunk-1',
    title: 'Angular Signals Architecture.pdf',
    sourceType: 'pdf',
    score: 0.94,
    snippet: 'Signal inputs and OnPush change detection keep zoneless Angular apps responsive with minimal overhead.',
    metadata: { author: 'Frontend Guild', publishDate: '2026', pageNumber: 12, chunkIndex: 1 },
  },
  {
    id: 'chunk-2',
    title: 'Security Guidelines.docx',
    sourceType: 'docx',
    score: 0.87,
    snippet: 'Never render untrusted HTML via [innerHTML]; split highlight segments into safe text and <mark> nodes.',
    metadata: { author: 'AppSec Team', publishDate: '2026', pageNumber: 4, chunkIndex: 2 },
  },
  {
    id: 'chunk-3',
    title: 'Release Notes',
    sourceType: 'web',
    score: 0.72,
    snippet: 'Optional locale presets live in ngx-core-components/i18n/locales to keep initial bundles under 500 kB.',
    metadata: { url: 'https://example.com/releases', chunkIndex: 3 },
  },
];

const meta: Meta<AIRagInspectorComponent> = {
  title: 'AI/AIRagInspector',
  component: AIRagInspectorComponent,
  tags: ['autodocs'],
  argTypes: {
    theme: { control: 'select', options: ['light', 'dark'] },
    maxContextTokens: { control: 'number' },
    query: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<AIRagInspectorComponent>;

export const Default: Story = {
  args: {
    sources: sampleSources,
    query: 'Signals',
    maxContextTokens: 200,
  },
};

export const BudgetExceeded: Story = {
  args: {
    sources: sampleSources,
    maxContextTokens: 40,
    theme: 'dark',
    title: 'Context Budget Monitor',
  },
};
