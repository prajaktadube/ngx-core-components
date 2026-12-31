import type { Meta, StoryObj } from '@storybook/angular';
import { DiffViewerComponent } from './diff-viewer.component';

const OLD_TEXT = `export const config = {
  apiUrl: 'https://api.example.com/v1',
  timeoutMs: 5000,
  retries: 2,
  logging: true,
  region: 'us-east-1',
};`;

const NEW_TEXT = `export const config = {
  apiUrl: 'https://api.example.com/v2',
  timeoutMs: 10000,
  retries: 3,
  logging: true,
  region: 'us-east-1',
  enableTracing: true,
};`;

const OLD_JSON = JSON.stringify({
  service: 'billing-api',
  version: '1.4.0',
  limits: { rpm: 600, burst: 60 },
  features: { invoices: true, taxAuto: false },
});

const NEW_JSON = JSON.stringify({
  features: { taxAuto: true, invoices: true, usageMeters: true },
  limits: { burst: 120, rpm: 600 },
  service: 'billing-api',
  version: '2.0.0',
});

const meta: Meta<DiffViewerComponent> = {
  title: 'Data Presentation/Diff Viewer/DiffViewer',
  component: DiffViewerComponent,
  tags: ['autodocs'],
  argTypes: {
    mode: { control: 'select', options: ['text', 'json'] },
    layout: { control: 'select', options: ['split', 'unified'] },
    theme: { control: 'select', options: ['light', 'dark'] },
    ignoreWhitespace: { control: 'boolean' },
    ignoreCase: { control: 'boolean' },
    sortJsonKeys: { control: 'boolean' },
    editable: { control: 'boolean' },
    contextLines: { control: 'select', options: [-1, 0, 2, 3, 5] },
    height: { control: 'number' },
  },
};

export default meta;
type Story = StoryObj<DiffViewerComponent>;

export const SplitTextDiff: Story = {
  args: {
    original: OLD_TEXT,
    modified: NEW_TEXT,
    oldLabel: 'config.v1.ts',
    newLabel: 'config.v2.ts',
  },
};

export const UnifiedJsonDiff: Story = {
  args: {
    original: OLD_JSON,
    modified: NEW_JSON,
    oldLabel: 'billing-v1.json',
    newLabel: 'billing-v2.json',
    mode: 'json',
    layout: 'unified',
    sortJsonKeys: true,
  },
};

export const DarkMode: Story = {
  args: {
    original: OLD_JSON,
    modified: NEW_JSON,
    mode: 'json',
    theme: 'dark',
  },
};

export const EditableCompare: Story = {
  args: {
    original: OLD_TEXT,
    modified: NEW_TEXT,
    editable: true,
  },
};
