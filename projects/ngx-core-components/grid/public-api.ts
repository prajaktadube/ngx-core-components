/*
 * Public API Surface — secondary entry point: ngx-core-components/grid
 */

export { GridRemoteDataController } from './data-grid/grid-data-source';
export type {
  GridDataSource,
  GridDataSourceRequest,
  GridDataSourceResult,
  GridDataSourceState,
  GridRemoteCacheOptions,
  GridRemoteStatus,
} from './data-grid/grid-data-source';

// ─── Core Component & Directives ──────────────────────────────────────────
export {
  DataGridComponent,
  NgxGridCellTemplateDirective,
  NgxGridEditCellTemplateDirective,
  NgxGridHeaderTemplateDirective,
  NgxGridFooterTemplateDirective,
  NgxGridEmptyTemplateDirective,
} from './data-grid/data-grid.component';

// ─── Models & Interfaces ──────────────────────────────────────────────────
export type {
  // Core models
  GridColumnDef,
  GridFilterState,
  GridGroupState,
  GridGroupResult,
  GridSortState,
  // Event interfaces
  GridPageChangeEvent,
  GridSortChangeEvent,
  GridFilterChangeEvent,
  GridGroupChangeEvent,
  GridDataStateChangeEvent,
  GridRowClickEvent,
  GridRowUpdateEvent,
  // Template contexts
  GridHeaderTemplateContext,
  GridCellTemplateContext,
  GridRowTemplateContext,
  GridDetailTemplateContext,
  GridFooterTemplateContext,
  // Enterprise interfaces
  GridCellValidator,
  TreeDataConfig,
  FilterExpression,
  FilterCondition,
  GridInfiniteScrollEvent,
  GridCellValidationError,
  GridEditChangeset,
  GridStatusBarAggregates,
  GridDensity,
  GridConditionalFormatRule,
  GridBulkActionEvent,
  GridSavedViewPreset,
  GridSparklineConfig,
  GridRowTransaction,
  GridFlashDirection,
  GridCellNoteEvent,
  GridFindMatch,
  GridRangeChartType,
  GridRangeChartConfig,
  GridPivotConfig,
  GridSideBarTab,
  GridImportEvent,
  GridExportProgress,
  GridExternalRowDropEvent,
  GridFilterCountOption,
  GridMultiGroupNode,
  GridFlatGroupRow,
} from './data-grid/models';

// ─── Services ─────────────────────────────────────────────────────────────
export { GridExportService } from './data-grid/grid-export.service';
export { GridExportXlsxService } from './data-grid/services/grid-export-xlsx.service';
export type { XlsxExportOptions, PdfExportOptions } from './data-grid/services/grid-export-xlsx.service';
export { GridStateService } from './data-grid/services/grid-state.service';
export type { GridPersistedState, GridSavedView } from './data-grid/services/grid-state.service';
export { GridSelectionService } from './data-grid/services/grid-selection.service';
export { GridEditService } from './data-grid/services/grid-edit.service';
export { GridClipboardService } from './data-grid/services/grid-clipboard.service';
export { GridVirtualizationService } from './data-grid/services/grid-virtualization.service';
export { GridKeyboardService } from './data-grid/services/grid-keyboard.service';
export type {
  GridKeyboardConfig,
  GridKeyboardAction,
  GridKeyboardHandlers,
} from './data-grid/services/grid-keyboard.service';

// ─── Sub-Components ───────────────────────────────────────────────────────
export { GridStatusBarComponent } from './data-grid/components/grid-status-bar/grid-status-bar.component';
export { GridFilterBuilderComponent } from './data-grid/components/grid-filter-builder/grid-filter-builder.component';
export { GridSparklineComponent } from './data-grid/components/grid-sparkline/grid-sparkline.component';
export { GridFindReplaceComponent } from './data-grid/components/grid-find-replace/grid-find-replace.component';
export { GridRangeChartComponent } from './data-grid/components/grid-range-chart/grid-range-chart.component';
export { GridSideBarComponent } from './data-grid/components/grid-side-bar/grid-side-bar.component';
export { GridImportWizardComponent } from './data-grid/components/grid-import-wizard/grid-import-wizard.component';
export { GridNotePopoverComponent } from './data-grid/components/grid-note-popover/grid-note-popover.component';

// ─── Utilities ────────────────────────────────────────────────────────────
export { naturalCompare, compareValues, sortByField, sortByMultipleFields } from './data-grid/utils/grid-sort.util';
export type { SortDirection, SortDescriptor } from './data-grid/utils/grid-sort.util';
export {
  evaluateCondition,
  evaluateExpression,
  applyLegacyFilters,
  applyFilterExpression,
  applyGlobalSearch,
} from './data-grid/utils/grid-filter.util';
export {
  computeAggregate,
  computeStatusBarAggregates,
  computeGroupAggregates,
  formatAggregateValue,
} from './data-grid/utils/grid-aggregate.util';
export type { AggregateFunction } from './data-grid/utils/grid-aggregate.util';
export { computeExtendedAggregate, evaluateGridFormula, isFormulaInput } from './data-grid/utils/grid-formula.util';
export type { ExtendedAggregateFn } from './data-grid/utils/grid-formula.util';
export { buildMultiLevelGroups, flattenGroupNodes, collectAllGroupKeys } from './data-grid/utils/grid-grouping.util';
export { applyRowTransaction } from './data-grid/utils/grid-transaction.util';

// ─── Pivot Grid ───────────────────────────────────────────────────────────
export { PivotGridComponent } from './pivot-grid/pivot-grid.component';
export {
  computePivotAggregate,
  computeHeatmapColor,
  formatPivotCell,
  pivotMatrixToCsv,
  transformDisplayValue,
} from './pivot-grid/pivot-grid.util';
export type {
  PivotAggregateFn,
  PivotDisplayMode,
  PivotDrillDownEvent,
  PivotSortMode,
  PivotValueDef,
} from './pivot-grid/pivot-grid.util';

// ─── Tree List (Hierarchical TreeGrid) ────────────────────────────────────
export { TreeListComponent } from './tree-list/tree-list.component';
export type {
  TreeListNode,
  TreeListColumnDef,
  TreeListSortState,
  FlatTreeListRow,
} from './tree-list/tree-list.component';

// ─── Spreadsheet (Excel-like Grid & Formula Engine) ───────────────────────
export { SpreadsheetComponent } from './spreadsheet/spreadsheet.component';
export {
  colIndexToLabel,
  labelToColIndex,
  makeCellKey,
  parseCellRef,
  expandCellRange,
  evaluateSheetCell,
  computeRangeStats,
  formatCellValue,
  sheetToCsv,
  shiftFormulaRefs,
  rangeToTsv,
  parseTsv,
} from './spreadsheet/spreadsheet-formula.util';
export type {
  SpreadsheetCell,
  SpreadsheetCellStyle,
  SpreadsheetSheet,
  SpreadsheetRangeStats,
} from './spreadsheet/spreadsheet-formula.util';
