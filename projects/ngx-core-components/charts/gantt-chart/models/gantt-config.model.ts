import { GanttTask } from './gantt-task.model';

export enum ZoomLevel {
  Hour = 'hour',
  Day = 'day',
  Week = 'week',
  Month = 'month',
  Quarter = 'quarter',
  Year = 'year',
}

export enum GanttLinkLineType {
  Curve = 'curve',
  Straight = 'straight',
}

export interface GanttLinkOptions {
  dependencyTypes?: ('FS' | 'SS' | 'FF' | 'SF')[];
  showArrow?: boolean;
  lineType?: GanttLinkLineType;
}

export interface GanttToolbarOptions {
  viewTypes?: ZoomLevel[];
}

export interface GanttThemeColors {
  primary?: string;
  danger?: string;
  highlight?: string;
  background?: string;
  text?: {
    main?: string;
    muted?: string;
    light?: string;
    inverse?: string;
  };
  gray?: {
    100?: string;
    200?: string;
    300?: string;
    400?: string;
    500?: string;
    600?: string;
  };
}

export interface GanttStyleOptions {
  primaryColor?: string;
  headerHeight?: number;
  rowHeight?: number;
  barHeight?: number;
  defaultTheme?: string;
  themes?: Record<string, GanttThemeColors>;
}

export interface GanttColumnDef {
  field: string | ((task: GanttTask) => string);
  header: string;
  width: number;
}

export interface GanttCalendarConfig {
  /** Working weekdays (0 = Sunday .. 6 = Saturday). Defaults to Monday–Friday [1, 2, 3, 4, 5]. */
  workingDays?: number[];
  /** Holiday dates in YYYY-MM-DD format skipped during working-day scheduling. */
  holidays?: string[];
}

export interface GanttConfig {
  zoomLevel: ZoomLevel;
  rowHeight: number;
  columnWidth: number;
  sidebarColumns: GanttColumnDef[];
  sidebarWidth: number;
  showTodayMarker: boolean;
  showGrid: boolean;
  collapsible: boolean;
  headerHeight: number;
  snapTo: 'none' | 'day' | 'hour';
  locale: string;
  /** Enable drag to create dependency links between tasks */
  linkable: boolean;
  /** Link rendering options */
  linkOptions: GanttLinkOptions;
  /** Enable task selection (single or multi) */
  selectable: boolean;
  /** Allow selecting multiple tasks (requires selectable: true) */
  multiple: boolean;
  /** Show built-in toolbar with view type switcher */
  showToolbar: boolean;
  /** Toolbar configuration */
  toolbarOptions: GanttToolbarOptions;
  /** Style/theme options */
  styleOptions: GanttStyleOptions;
  /** Enable virtual scrolling for large datasets */
  virtualScrollEnabled: boolean;
  /** Show loading overlay */
  loading: boolean;
  /** Delay in ms before showing loading indicator */
  loadingDelay: number;
  /** Show baseline comparison bars */
  showBaseline: boolean;
  /** Enable table row drag and drop */
  tableDraggable: boolean;
  /** Emit load event when scrolling near edges */
  loadOnScroll: boolean;
  /** Maximum nesting level for tree hierarchy */
  maxLevel: number;
  /** Bar height in pixels */
  barHeight: number;
  /** Enable alternate row colors for better row distinction */
  enableAlternateRowColor: boolean;
  /** Enable alternate column colors for better column distinction */
  enableAlternateColumnColor: boolean;
  /** Enable drag to select area zoom feature */
  enableDragToZoom: boolean;
  /** Automatically cascade successor task dates along dependencies when tasks change */
  autoSchedule?: boolean;
  /** Automatically compute summary parent start, end, and weighted progress from children */
  autoRollupSummary?: boolean;
  /** Show Work Breakdown Structure numbering column (1, 1.1, 1.2...) */
  showWbs?: boolean;
  /** Show task deadline markers on the timeline */
  showDeadlines?: boolean;
  /** Show resource assignee badges/avatars on task bars */
  showAssignees?: boolean;
  /** Show bottom resource workload / utilization histogram panel */
  showResourceHistogram?: boolean;
  /** Show search input and quick filter chips in the toolbar */
  showSearch?: boolean;
  /** Show Export menu (CSV / JSON / MS Project XML / Print) in the toolbar */
  showExport?: boolean;
  /** Show Undo / Redo buttons in the toolbar */
  showUndoRedo?: boolean;
  /** Show Fit to Project button in the toolbar */
  showFitToProject?: boolean;
  /** Show Add Task button in the toolbar */
  showAddTask?: boolean;
  /** Show toggle buttons for Auto-Schedule, WBS, and Resource Histogram in the toolbar */
  showEnterpriseToggles?: boolean;
  /** Open built-in Task Editor modal on double-click or context menu Edit */
  enableTaskEditor?: boolean;
  /** Enable right-click context menu on rows and task bars */
  enableContextMenu?: boolean;
  /** Allow inline renaming of tasks on sidebar name cell double-click */
  enableInlineEdit?: boolean;
  /** Allow sorting sidebar rows by clicking column headers */
  enableColumnSort?: boolean;
  /** Working-time calendar and holiday configuration for scheduling */
  calendar?: GanttCalendarConfig;
}

export const DEFAULT_GANTT_CONFIG: GanttConfig = {
  zoomLevel: ZoomLevel.Day,
  rowHeight: 40,
  columnWidth: 40,
  sidebarColumns: [{ field: 'name', header: 'Task Name', width: 200 }],
  sidebarWidth: 280,
  showTodayMarker: true,
  showGrid: true,
  collapsible: true,
  headerHeight: 60,
  snapTo: 'day',
  locale: 'en-US',
  linkable: false,
  linkOptions: {
    dependencyTypes: ['FS'],
    showArrow: true,
    lineType: GanttLinkLineType.Curve,
  },
  selectable: false,
  multiple: false,
  showToolbar: false,
  toolbarOptions: {
    viewTypes: [ZoomLevel.Day, ZoomLevel.Month, ZoomLevel.Year],
  },
  styleOptions: {
    primaryColor: '#4a90d9',
    headerHeight: 60,
    rowHeight: 40,
    barHeight: 24,
    defaultTheme: 'default',
    themes: {
      default: {
        primary: '#4a90d9',
        danger: '#ff6358',
        highlight: '#ff9f73',
        background: '#ffffff',
        text: { main: '#212529', muted: '#6c757d', light: '#adb5bd', inverse: '#ffffff' },
        gray: { 100: '#f8f9fa', 200: '#f1f3f5', 300: '#e9ecef', 400: '#dee2e6', 500: '#adb5bd', 600: '#6c757d' },
      },
    },
  },
  virtualScrollEnabled: false,
  loading: false,
  loadingDelay: 0,
  showBaseline: false,
  tableDraggable: false,
  loadOnScroll: false,
  maxLevel: 10,
  barHeight: 24,
  enableAlternateRowColor: false,
  enableAlternateColumnColor: false,
  enableDragToZoom: false,
  autoSchedule: false,
  autoRollupSummary: false,
  showWbs: false,
  showDeadlines: true,
  showAssignees: true,
  showResourceHistogram: false,
  showSearch: false,
  showExport: false,
  showUndoRedo: false,
  showFitToProject: false,
  showAddTask: false,
  showEnterpriseToggles: false,
  enableTaskEditor: false,
  enableContextMenu: false,
  enableInlineEdit: false,
  enableColumnSort: false,
  calendar: {
    workingDays: [1, 2, 3, 4, 5],
    holidays: [],
  },
};
