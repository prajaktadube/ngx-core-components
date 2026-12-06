import type { Meta, StoryObj } from '@storybook/angular';
import { TimelineChartComponent, type TimelineEvent } from './timeline-chart.component';

const sampleEvents: TimelineEvent[] = [
  {
    id: '1',
    title: 'Alpha Kickoff',
    category: 'Engineering',
    startDate: '2026-10-01',
    endDate: '2026-10-14',
    status: 'completed',
  },
  {
    id: '2',
    title: 'API Freeze',
    category: 'Platform',
    startDate: '2026-10-12',
    endDate: '2026-10-25',
    status: 'in-progress',
  },
  {
    id: '3',
    title: 'Accessibility Audit',
    category: 'QA',
    startDate: '2026-10-20',
    endDate: '2026-11-04',
    status: 'pending',
  },
];

const meta: Meta<TimelineChartComponent> = {
  title: 'Visualizations/Charts & Graphs/TimelineChart',
  component: TimelineChartComponent,
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'number', min: 200, max: 460 } },
    groupCategories: { control: 'boolean' },
    showLegend: { control: 'boolean' },
    showExport: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<TimelineChartComponent>;

export const Default: Story = {
  args: {
    events: sampleEvents,
    height: 280,
    groupCategories: true,
    showLegend: true,
    showExport: true,
  },
};
