import type { Meta, StoryObj } from '@storybook/angular';
import { CalendarHeatmapComponent, type CalendarHeatmapData } from './calendar-heatmap.component';

const sampleData: CalendarHeatmapData[] = Array.from({ length: 120 }, (_, i) => {
  const d = new Date(2026, 0, 1 + i);
  const iso = d.toISOString().slice(0, 10);
  return { date: iso, value: (i * 7) % 15 };
});

const meta: Meta<CalendarHeatmapComponent> = {
  title: 'Visualizations/Charts & Graphs/CalendarHeatmap',
  component: CalendarHeatmapComponent,
  tags: ['autodocs'],
  argTypes: {
    height: { control: { type: 'number', min: 120, max: 320 } },
    cellSize: { control: { type: 'number', min: 8, max: 20 } },
    cellGap: { control: { type: 'number', min: 1, max: 6 } },
    showMonthLabels: { control: 'boolean' },
    showDayLabels: { control: 'boolean' },
    showExport: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<CalendarHeatmapComponent>;

export const Default: Story = {
  args: {
    data: sampleData,
    height: 160,
    cellSize: 12,
    cellGap: 2,
    showMonthLabels: true,
    showDayLabels: true,
    showExport: true,
  },
};

export const CompactWithoutLabels: Story = {
  args: {
    ...Default.args,
    showMonthLabels: false,
    showDayLabels: false,
    cellSize: 10,
  },
};
