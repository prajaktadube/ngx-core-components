export type DashboardBreakpoint = 'desktop' | 'tablet' | 'mobile';

export interface DashboardItem {
  id: string;
  title: string;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;

  // Controls
  draggable?: boolean;
  resizable?: boolean;
  maximized?: boolean;
  collapsed?: boolean;

  // Meta data
  category?: string;
  description?: string;
  minColSpan?: number;
  maxColSpan?: number;
  minRowSpan?: number;
  maxRowSpan?: number;
}

export interface DashboardLayoutPreset {
  id: string;
  name: string;
  items: DashboardItem[];
  savedAt: string;
}

export interface DashboardLayoutChangeEvent {
  items: DashboardItem[];
}

export interface DashboardPanelActionEvent {
  panelId: string;
  action: 'close' | 'minimize' | 'maximize' | 'restore' | 'settings' | 'add';
  item: DashboardItem;
}
