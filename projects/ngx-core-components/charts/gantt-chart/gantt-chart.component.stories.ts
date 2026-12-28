import type { Meta, StoryObj } from '@storybook/angular';
import { GanttChartComponent } from './gantt-chart.component';

// Base Mock Tasks (typed as any[] to prevent acorn typescript import/cast issues)
const mockTasks: any[] = [
  {
    id: '1',
    name: 'Project Roadmap',
    start: new Date(2026, 6, 1),
    end: new Date(2026, 6, 25),
    progress: 45,
    parentId: null,
    collapsed: false,
    isMilestone: false,
    color: '#4f46e5',
  },
  {
    id: '2',
    name: 'UX Design Wireframes',
    start: new Date(2026, 6, 2),
    end: new Date(2026, 6, 8),
    progress: 90,
    parentId: '1',
    collapsed: false,
    isMilestone: false,
    color: '#818cf8',
  },
  {
    id: '3',
    name: 'API Development',
    start: new Date(2026, 6, 9),
    end: new Date(2026, 6, 18),
    progress: 30,
    parentId: '1',
    collapsed: false,
    isMilestone: false,
    color: '#10b981',
  },
  {
    id: '4',
    name: 'Testing & QA Review',
    start: new Date(2026, 6, 19),
    end: new Date(2026, 6, 24),
    progress: 0,
    parentId: '1',
    collapsed: false,
    isMilestone: false,
    color: '#f59e0b',
  },
  {
    id: '5',
    name: 'Production Release',
    start: new Date(2026, 6, 25),
    end: new Date(2026, 6, 25),
    progress: 0,
    parentId: null,
    collapsed: false,
    isMilestone: true,
    color: '#ef4444',
  },
];

const mockDependencies: any[] = [
  { fromId: '2', toId: '3', type: 'FS' },
  { fromId: '3', toId: '4', type: 'FS' },
  { fromId: '4', toId: '5', type: 'FS' },
];

const mockBaselineItems: any[] = [
  { id: '1', start: new Date(2026, 6, 1), end: new Date(2026, 6, 22) },
  { id: '2', start: new Date(2026, 6, 2), end: new Date(2026, 6, 7) },
  { id: '3', start: new Date(2026, 6, 8), end: new Date(2026, 6, 16) },
  { id: '4', start: new Date(2026, 6, 17), end: new Date(2026, 6, 22) },
];

const enterpriseTasks: any[] = [
  {
    id: 'p1',
    name: 'Platform Launch 2.0',
    start: new Date(2026, 0, 5),
    end: new Date(2026, 0, 23),
    progress: 40,
    parentId: null,
    collapsed: false,
    isMilestone: false,
  },
  {
    id: 't1',
    name: 'Architecture & RFC',
    start: new Date(2026, 0, 5),
    end: new Date(2026, 0, 9),
    progress: 100,
    parentId: 'p1',
    collapsed: false,
    isMilestone: false,
    color: '#4338ca',
    assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 80, color: '#0ea5e9' }],
    notes: 'Approved architecture blueprint for multi-tenant scheduling.',
  },
  {
    id: 't2',
    name: 'Core API & Auth',
    start: new Date(2026, 0, 12),
    end: new Date(2026, 0, 16),
    progress: 55,
    parentId: 'p1',
    collapsed: false,
    isMilestone: false,
    color: '#0284c7',
    deadline: new Date(2026, 0, 19),
    assignees: [{ id: 'bob', name: 'Bob Patel', allocation: 90, color: '#f59e0b' }],
    segments: [
      { id: 's1', start: new Date(2026, 0, 12), end: new Date(2026, 0, 13), color: '#0284c7' },
      { id: 's2', start: new Date(2026, 0, 14), end: new Date(2026, 0, 16), color: '#6366f1' },
    ],
  },
  {
    id: 't3',
    name: 'QA & Load Testing',
    start: new Date(2026, 0, 19),
    end: new Date(2026, 0, 22),
    progress: 15,
    parentId: 'p1',
    collapsed: false,
    isMilestone: false,
    color: '#059669',
    constraintType: 'SNET',
    constraintDate: new Date(2026, 0, 19),
    assignees: [
      { id: 'alice', name: 'Alice Chen', allocation: 60, color: '#0ea5e9' },
      { id: 'dana', name: 'Dana Kim', allocation: 100, color: '#ec4899' },
    ],
  },
  {
    id: 'm1',
    name: 'Production Release',
    start: new Date(2026, 0, 23),
    end: new Date(2026, 0, 23),
    progress: 0,
    parentId: null,
    collapsed: false,
    isMilestone: true,
    color: '#dc2626',
    deadline: new Date(2026, 0, 26),
  },
];

const enterpriseDeps: any[] = [
  { fromId: 't1', toId: 't2', type: 'FS', lagDays: 0 },
  { fromId: 't2', toId: 't3', type: 'FS', lagDays: 1 },
  { fromId: 't3', toId: 'm1', type: 'FS', lagDays: 0 },
];

const resourceTasks: any[] = [
  {
    id: 'r1',
    name: 'Design System Audit',
    start: new Date(2026, 0, 5),
    end: new Date(2026, 0, 9),
    progress: 80,
    parentId: null,
    collapsed: false,
    isMilestone: false,
    color: '#6366f1',
    assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 70, color: '#0ea5e9' }],
  },
  {
    id: 'r2',
    name: 'API Gateway Hardening',
    start: new Date(2026, 0, 7),
    end: new Date(2026, 0, 13),
    progress: 45,
    parentId: null,
    collapsed: false,
    isMilestone: false,
    color: '#0284c7',
    assignees: [
      { id: 'alice', name: 'Alice Chen', allocation: 60, color: '#0ea5e9' },
      { id: 'bob', name: 'Bob Patel', allocation: 90, color: '#f59e0b' },
    ],
  },
  {
    id: 'r3',
    name: 'Performance Benchmarking',
    start: new Date(2026, 0, 8),
    end: new Date(2026, 0, 14),
    progress: 20,
    parentId: null,
    collapsed: false,
    isMilestone: false,
    color: '#10b981',
    assignees: [{ id: 'carol', name: 'Carol Diaz', allocation: 50, color: '#10b981' }],
  },
];

const meta: Meta<GanttChartComponent> = {
  title: 'Visualizations/Gantt Chart System/GanttChart',
  component: GanttChartComponent,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `Native SVG enterprise Gantt chart built with Angular Signals and \`OnPush\` change detection.

**Key Capabilities**
- **Auto-Scheduling & Working Calendars:** Forward-cascades \`FS\`, \`SS\`, \`FF\`, and \`SF\` links with \`lagDays\`, scheduling constraints (\`ASAP\`, \`SNET\`, \`FNLT\`, \`MSO\`, \`MFO\`), custom \`workingDays\` / \`holidays\`, and automatic dependency cycle detection (\`cycleDetected\`). Moving tasks with Auto-Schedule enabled preserves working-day duration across weekends and holidays.
- **Summary Roll-up & WBS:** Auto-computes summary parent dates and duration-weighted progress (\`autoRollupSummary\`), and renders hierarchical WBS codes (\`1\`, \`1.1\`, \`1.2\`) when \`showWbs\` is enabled.
- **Resource Workload Histogram:** Bottom capacity panel (\`showResourceHistogram\`) highlights healthy (\`<=80%\`), near-capacity (\`81–100%\`), and over-allocated (\`>100%\`) resource days.
- **Interactive Editing:** Drag/resize bars (with aligned arrow & split-segment sync), inline sidebar rename (\`enableInlineEdit\`), sortable headers (\`enableColumnSort\`), built-in Task Editor modal (\`enableTaskEditor\`), right-click context menu (\`enableContextMenu\`), Undo/Redo (\`Ctrl+Z\` / \`Ctrl+Y\`), and Fit-to-Project.
- **Search, Filters & Export:** Toolbar search, quick filter chips (\`All\` / \`Critical\` / \`Milestones\` / \`Overdue\`), and formula-safe CSV, JSON, escaped MS Project XML, and Print/PDF exports.
- **Split Tasks & Deadlines:** Paused/resumed task \`segments\`, vertical dashed \`deadline\` flags, assignee avatar badges, baseline comparison tracks, and Critical Path highlighting.`,
      },
    },
  },
  argTypes: {
    tasks: { control: 'object', description: 'Array of hierarchical GanttTask items' },
    dependencies: {
      control: 'object',
      description: 'Array of dependency links (FS/SS/FF/SF) with optional lagDays',
    },
    config: {
      control: 'object',
      description: 'GanttConfig options (zoom, toolbar, autoSchedule, calendar, WBS, histogram, editor, exports)',
    },
    groups: { control: 'object', description: 'Array of grouping parameters for task grouping' },
    baselineItems: {
      control: 'object',
      description: 'Baseline comparison bars ({ id, start, end }) for actual vs planned schedule',
    },
    tooltipTemplate: {
      control: false,
      description: 'Optional custom ng-template for task and subtask tooltips',
    },
    enableDragToZoom: { control: 'boolean', description: 'Enables area-select drag to zoom' },
    taskChange: { action: 'taskChange', description: 'Emitted when a task is moved or resized' },
    tasksChange: { action: 'tasksChange', description: 'Emitted with the updated full task list after edits/cascades' },
    dependenciesChange: {
      action: 'dependenciesChange',
      description: 'Emitted with the updated dependency list after edits',
    },
    taskCrud: { action: 'taskCrud', description: 'Emitted for add/edit/split/indent/outdent/milestone/delete actions' },
    cycleDetected: {
      action: 'cycleDetected',
      description: 'Emitted when a user tries to create a circular dependency link',
    },
  },
};

export default meta;
type Story = StoryObj<GanttChartComponent>;

export const Default: Story = {
  args: {
    tasks: mockTasks,
    dependencies: mockDependencies,
    config: {
      zoomLevel: 'day' as any,
      showGrid: true,
      showTodayMarker: true,
      showToolbar: true,
      linkable: true,
      selectable: true,
      rowHeight: 45,
      barHeight: 24,
      sidebarWidth: 280,
      sidebarColumns: [
        { field: 'name', header: 'Task Name', width: 180 },
        { field: 'progress', header: 'Progress', width: 80 },
      ],
    },
    enableDragToZoom: true,
  },
};

export const EnterpriseStudio: Story = {
  name: 'Enterprise Scheduling Studio',
  parameters: {
    docs: {
      description: {
        story:
          'Full enterprise suite: Auto-Schedule with lagDays & holiday calendar, Summary Roll-up, WBS numbering, Undo/Redo, Search & Quick Filters, Inline Rename (dblclick name), Task Editor modal (dblclick bar), Context Menu (right-click), Split Tasks, Deadline Flags, Resource Histogram, and CSV/JSON/XML/Print export.',
      },
    },
  },
  args: {
    tasks: enterpriseTasks,
    dependencies: enterpriseDeps,
    config: {
      zoomLevel: 'day' as any,
      showGrid: true,
      showTodayMarker: false,
      showToolbar: true,
      linkable: true,
      selectable: true,
      enableDragToZoom: true,
      autoSchedule: true,
      autoRollupSummary: true,
      showWbs: true,
      showDeadlines: true,
      showAssignees: true,
      showResourceHistogram: true,
      showSearch: true,
      showExport: true,
      showUndoRedo: true,
      showFitToProject: true,
      showAddTask: true,
      showEnterpriseToggles: true,
      enableTaskEditor: true,
      enableContextMenu: true,
      enableInlineEdit: true,
      enableColumnSort: true,
      rowHeight: 44,
      barHeight: 24,
      columnWidth: 42,
      sidebarWidth: 344,
      sidebarColumns: [
        { field: 'wbs', header: 'WBS', width: 64 },
        { field: 'name', header: 'Task Name', width: 200 },
        { field: 'progress', header: '%', width: 64 },
      ],
      calendar: {
        workingDays: [1, 2, 3, 4, 5],
        holidays: ['2026-01-01'],
      },
    },
  },
};

export const ResourceWorkload: Story = {
  name: 'Resource Workload & Over-Allocation',
  parameters: {
    docs: {
      description: {
        story:
          'Highlights daily assignee utilization in the bottom Resource Workload panel: Alice Chen peaks at 130% (over-allocated, red), Bob Patel at 90% (amber), and Carol Diaz at 50% (green).',
      },
    },
  },
  args: {
    tasks: resourceTasks,
    dependencies: [],
    config: {
      zoomLevel: 'day' as any,
      showGrid: true,
      showTodayMarker: false,
      showToolbar: true,
      showAssignees: true,
      showResourceHistogram: true,
      showSearch: true,
      showFitToProject: true,
      enableTaskEditor: true,
      rowHeight: 46,
      barHeight: 24,
      columnWidth: 46,
      sidebarWidth: 280,
      sidebarColumns: [
        { field: 'name', header: 'Task Name', width: 200 },
        { field: 'progress', header: '%', width: 64 },
      ],
      calendar: {
        workingDays: [1, 2, 3, 4, 5],
      },
    },
  },
};

export const SplitTasksAndConstraints: Story = {
  name: 'Split Tasks, Deadlines & Constraints',
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates paused/resumed split-task segments, SNET constraint dates, dependency lagDays, and dashed deadline flag markers. Dragging Core API & Auth keeps its split segments and arrows aligned.',
      },
    },
  },
  args: {
    tasks: enterpriseTasks,
    dependencies: enterpriseDeps,
    config: {
      zoomLevel: 'day' as any,
      showGrid: true,
      showTodayMarker: false,
      showToolbar: true,
      linkable: true,
      selectable: true,
      autoSchedule: true,
      autoRollupSummary: true,
      showDeadlines: true,
      showAssignees: true,
      showUndoRedo: true,
      showFitToProject: true,
      rowHeight: 46,
      barHeight: 26,
      columnWidth: 44,
      sidebarWidth: 280,
      sidebarColumns: [
        { field: 'name', header: 'Task Name', width: 200 },
        { field: 'progress', header: '%', width: 64 },
      ],
    },
  },
};

export const WithBaselineComparison: Story = {
  args: {
    tasks: mockTasks,
    dependencies: mockDependencies,
    baselineItems: mockBaselineItems,
    config: {
      zoomLevel: 'day' as any,
      showGrid: true,
      showTodayMarker: true,
      showToolbar: true,
      showBaseline: true,
      rowHeight: 50,
      barHeight: 20,
      sidebarWidth: 240,
      sidebarColumns: [{ field: 'name', header: 'Task Name', width: 180 }],
    },
  },
};

export const MonthViewScale: Story = {
  args: {
    tasks: mockTasks,
    dependencies: mockDependencies,
    config: {
      zoomLevel: 'month' as any,
      showGrid: true,
      showTodayMarker: true,
      showToolbar: true,
      columnWidth: 60,
      rowHeight: 45,
      sidebarWidth: 240,
      sidebarColumns: [{ field: 'name', header: 'Task Name', width: 180 }],
    },
  },
};
