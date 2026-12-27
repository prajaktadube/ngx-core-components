import { TemplateRef } from '@angular/core';

export interface GridColumnDef<T = Record<string, unknown>> {
  field: string;
  title: string;
  width?: number;
  sortable?: boolean;
  filterable?: boolean;
  groupable?: boolean;
  editable?: boolean;
  align?: 'left' | 'center' | 'right';
  headerTemplate?: TemplateRef<GridHeaderTemplateContext<T>>;
  cellTemplate?: TemplateRef<GridCellTemplateContext<T>>;
  editCellTemplate?: TemplateRef<GridCellTemplateContext<T>>;
  footerTemplate?: TemplateRef<GridFooterTemplateContext<T>>;
  aggregation?: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'distinct' | 'weightedAvg' | 'percentile';
  /** Optional custom field name for weighted average aggregation (e.g. 'weight'). */
  weightField?: string;
  /** Percentile target (0-100) when aggregation is 'percentile'. Defaults to 90. */
  percentileTarget?: number;
  /** Optional custom footer aggregation callback overriding built-in aggregations. */
  footerAggregator?: (rows: T[]) => string | number;
  pinned?: 'left' | 'right' | null;
  hidden?: boolean;
  category?: string;
  mergeRows?: boolean;
  /** Dynamic horizontal colSpan callback for matrix/summary rows. */
  colSpan?: (params: { row: T; value: unknown; column: GridColumnDef<T>; index: number }) => number;
  minWidth?: number;
  maxWidth?: number;
  columnType?: 'text' | 'number' | 'date' | 'boolean' | 'enum' | 'sparkline';
  sparklineConfig?: GridSparklineConfig;
  enumValues?: string[];
  validators?: GridCellValidator[];
  resizable?: boolean;
  lockPosition?: boolean;
  cellClass?: string | ((params: { value: unknown; row: T }) => string);
  /** Optional derived/calculated value getter used for display, sorting, filtering, search, and export. */
  valueGetter?: (row: T) => unknown;
}

export interface GridSortState {
  field: string;
  dir: 'asc' | 'desc';
}

export interface GridFilterState {
  field: string;
  value: string;
  operator?: 'contains' | 'startsWith' | 'endsWith' | 'eq' | 'in';
  selectedValues?: string[];
}

export interface GridGroupState {
  field: string;
  dir?: 'asc' | 'desc';
}

export interface GridPageChangeEvent {
  page: number;
  pageSize: number;
}

export interface GridSortChangeEvent {
  sort: GridSortState | null;
  sorts?: GridSortState[];
}

export interface GridFilterChangeEvent {
  filters: GridFilterState[];
}

export interface GridGroupChangeEvent {
  group: GridGroupState | null;
}

export interface GridDataStateChangeEvent {
  page: number;
  pageSize: number;
  sort: GridSortState | null;
  filters: GridFilterState[];
  group: GridGroupState | null;
  sorts?: GridSortState[];
  filterExpression?: FilterExpression | null;
}

export interface GridRowClickEvent<T = Record<string, unknown>> {
  row: T;
  index: number;
}

export interface GridRowUpdateEvent<T = Record<string, unknown>> {
  previous: T;
  updated: T;
  index: number;
}

export interface GridGroupResult<T = Record<string, unknown>> {
  key: string;
  value: unknown;
  field: string;
  count: number;
  items: T[];
  subGroups?: GridGroupResult<T>[];
  level?: number;
  aggregates?: Record<string, number | string>;
}

export interface GridHeaderTemplateContext<T = Record<string, unknown>> {
  $implicit: GridColumnDef<T>;
  column: GridColumnDef<T>;
  sort: GridSortState | null;
  filters: GridFilterState[];
  isServerMode: boolean;
}

export interface GridCellTemplateContext<T = Record<string, unknown>> {
  $implicit: unknown;
  value: unknown;
  row: T;
  column: GridColumnDef<T>;
  index: number;
  editing: boolean;
  draftValue?: unknown;
  updateDraft?: (val: unknown) => void;
}

export interface GridRowTemplateContext<T = Record<string, unknown>> {
  $implicit: T;
  row: T;
  index: number;
  editing: boolean;
  expanded: boolean;
}

export interface GridDetailTemplateContext<T = Record<string, unknown>> {
  $implicit: T;
  row: T;
  index: number;
}

export interface GridFooterTemplateContext<T = Record<string, unknown>> {
  $implicit: GridColumnDef<T>;
  column: GridColumnDef<T>;
  aggregationValue: string;
  data: T[];
}

export interface GridCellValidator {
  type: 'required' | 'min' | 'max' | 'minLength' | 'maxLength' | 'pattern' | 'custom';
  value?: unknown;
  message: string;
  validate?: (value: unknown, row: Record<string, unknown>) => boolean;
}

export interface TreeDataConfig {
  childrenField: string;
  hasChildrenField?: string;
  levelField?: string;
  expandedByDefault?: boolean;
}

export interface FilterExpression {
  operator: 'AND' | 'OR';
  conditions: (FilterCondition | FilterExpression)[];
}

export interface FilterCondition {
  field: string;
  type:
    | 'contains'
    | 'eq'
    | 'neq'
    | 'gt'
    | 'gte'
    | 'lt'
    | 'lte'
    | 'between'
    | 'startsWith'
    | 'endsWith'
    | 'in'
    | 'before'
    | 'after'
    | 'isTrue'
    | 'isFalse'
    | 'isEmpty'
    | 'isNotEmpty';
  value: unknown;
  valueTo?: unknown;
}

export interface GridInfiniteScrollEvent {
  startRow: number;
  endRow: number;
  sortModel: GridSortState[];
  filterModel: GridFilterState[];
  groupModel: GridGroupState[];
}

export interface GridCellValidationError {
  field: string;
  rowIndex: number;
  message: string;
  validator: GridCellValidator;
}

export interface GridEditChangeset<T = Record<string, unknown>> {
  added: T[];
  updated: { previous: T; current: T; dirtyFields: string[] }[];
  deleted: T[];
}

export interface GridStatusBarAggregates {
  count: number;
  sum: number | null;
  average: number | null;
  min: number | null;
  max: number | null;
}

export type GridDensity = 'compact' | 'normal' | 'comfortable';

export interface GridConditionalFormatRule<T = Record<string, unknown>> {
  field: string;
  operator: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq' | 'contains' | 'custom';
  value?: unknown;
  className: string;
  predicate?: (value: unknown, row: T) => boolean;
}

export interface GridBulkActionEvent<T = Record<string, unknown>> {
  action: 'export-csv' | 'export-json' | 'delete' | 'clear';
  rows: T[];
}

export interface GridSavedViewPreset {
  id: string;
  name: string;
  state: {
    sortStates: GridSortState[];
    filters: GridFilterState[];
    searchText: string;
    hiddenColumns: string[];
    columnOrder: string[];
    columnPinnedOverrides: Record<string, 'left' | 'right' | null>;
    groupBy: GridGroupState | null;
    groupByFields?: string[];
  };
}

export interface GridSparklineConfig {
  type: 'line' | 'area' | 'bar' | 'column';
  color?: string;
  fillColor?: string;
  height?: number;
  showMarkers?: boolean;
  formatter?: (val: number) => string;
}

export interface GridRowTransaction<T = Record<string, unknown>> {
  add?: T[];
  addIndex?: number;
  update?: T[];
  remove?: T[];
}

export type GridFlashDirection = 'up' | 'down' | 'neutral';

export interface GridCellNoteEvent<T = Record<string, unknown>> {
  rowKey: string;
  field: string;
  note: string;
  row?: T;
}

export interface GridFindMatch {
  rowIndex: number;
  field: string;
  value: string;
}

export type GridRangeChartType = 'bar' | 'line' | 'area' | 'pie';

export interface GridRangeChartConfig {
  type: GridRangeChartType;
  title?: string;
  labelField: string;
  valueFields: string[];
}

export interface GridPivotConfig {
  rows: string[];
  columns: string[];
  values: { field: string; label?: string; aggregate?: 'sum' | 'count' | 'avg' | 'min' | 'max' }[];
}

export interface GridSideBarTab {
  id: 'columns' | 'filters' | 'views' | 'pivot';
  label: string;
}

export interface GridImportEvent<T = Record<string, unknown>> {
  rows: T[];
  mapping: Record<string, string>;
  invalidCount: number;
}

export interface GridExportProgress {
  active: boolean;
  percent: number;
  label: string;
}

export interface GridExternalRowDropEvent<T = Record<string, unknown>> {
  sourceGroup: string;
  row: T;
  targetIndex: number;
}

export interface GridFilterCountOption {
  value: string;
  count: number;
}

export interface GridMultiGroupNode<T = Record<string, unknown>> {
  key: string;
  field: string;
  value: unknown;
  level: number;
  count: number;
  items: T[];
  subGroups: GridMultiGroupNode<T>[];
  aggregates: Record<string, number | string>;
}

export interface GridFlatGroupRow<T = Record<string, unknown>> {
  kind: 'group' | 'data';
  groupKey: string;
  level: number;
  group?: GridMultiGroupNode<T>;
  row?: T;
  dataIndex?: number;
}
