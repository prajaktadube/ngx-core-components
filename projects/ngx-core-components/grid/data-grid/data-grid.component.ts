import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  effect,
  input,
  output,
  signal,
  inject,
  ElementRef,
  OnInit,
  untracked,
  DestroyRef,
  HostListener,
  ContentChildren,
  Directive,
  Input,
  QueryList,
  Injector,
  afterNextRender,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import { GridExportService } from './grid-export.service';
import { GridExportXlsxService } from './services/grid-export-xlsx.service';
import { GridEditService } from './services/grid-edit.service';
import { GridClipboardService } from './services/grid-clipboard.service';
import { GridVirtualizationService } from './services/grid-virtualization.service';
import { GridStatusBarComponent } from './components/grid-status-bar/grid-status-bar.component';
import { GridFilterBuilderComponent } from './components/grid-filter-builder/grid-filter-builder.component';
import { GridPaginationComponent } from './components/grid-pagination/grid-pagination.component';
import { GridContextMenuComponent } from './components/grid-context-menu/grid-context-menu.component';
import { GridColumnChooserComponent } from './components/grid-column-chooser/grid-column-chooser.component';
import { GridGroupingPanelComponent } from './components/grid-grouping-panel/grid-grouping-panel.component';
import { GridFilterPopoverComponent } from './components/grid-filter-popover/grid-filter-popover.component';
import { GridSavedViewsComponent } from './components/grid-saved-views/grid-saved-views.component';
import { GridFilterChip, GridToolbarBarsComponent } from './components/grid-toolbar-bars/grid-toolbar-bars.component';
import { GridSparklineComponent } from './components/grid-sparkline/grid-sparkline.component';
import { GridFindReplaceComponent } from './components/grid-find-replace/grid-find-replace.component';
import {
  GridChartDatum,
  GridChartSeries,
  GridRangeChartComponent,
} from './components/grid-range-chart/grid-range-chart.component';
import { GridSideBarComponent } from './components/grid-side-bar/grid-side-bar.component';
import { GridImportWizardComponent } from './components/grid-import-wizard/grid-import-wizard.component';
import { GridNotePopoverComponent } from './components/grid-note-popover/grid-note-popover.component';
import { PivotGridComponent } from '../pivot-grid/pivot-grid.component';
import {
  computeExtendedAggregate,
  evaluateGridFormula,
  ExtendedAggregateFn,
  isFormulaInput,
} from './utils/grid-formula.util';
import { buildMultiLevelGroups, collectAllGroupKeys, flattenGroupNodes } from './utils/grid-grouping.util';
import { applyRowTransaction } from './utils/grid-transaction.util';
import { resolveConditionalFormatClasses, validateCellValue } from './utils/grid-validation.util';
import { computeColumnRowSpan, computeRowDragTransform } from './utils/grid-layout.util';
import type {
  TreeDataConfig,
  FilterExpression,
  GridStatusBarAggregates,
  GridInfiniteScrollEvent,
  GridBulkActionEvent,
  GridCellValidationError,
  GridConditionalFormatRule,
  GridDensity,
  GridEditChangeset,
  GridSavedViewPreset,
  GridRowTransaction,
  GridFlashDirection,
  GridCellNoteEvent,
  GridFindMatch,
  GridPivotConfig,
  GridImportEvent,
  GridExternalRowDropEvent,
  GridExportProgress,
  GridMultiGroupNode,
  GridFlatGroupRow,
} from './models';
import { compareValues as compareGridValues } from './utils/grid-sort.util';
import {
  buildGridHeaderRows,
  computeFitColumnWidths,
  computeLeftColumnOffsets,
  computeRightColumnOffsets,
  moveColumnInList,
  orderGridColumns,
} from './utils/grid-columns.util';
import {
  filterClientGridRows,
  flattenTreeGridRows,
  groupClientGridRows,
  sortClientGridRows,
} from './utils/grid-data-pipeline.util';
import { handleContextMenuKeyNavigation, handleGridCellKeyDown } from './utils/grid-keyboard.util';
import {
  PastedCellChange,
  applyTsvPasteToRows,
  computeAutoColumnWidth,
  computeCellRangeText,
  computeColumnAggregateText,
  computeDistinctFieldValues,
  computeVirtualColumnSlice,
  highlightCellSearchHtml,
  isCellWithinRange,
} from './utils/grid-view.util';

// Re-export all model types so existing imports from this file continue to work
export type {
  GridColumnDef,
  GridSortState,
  GridFilterState,
  GridGroupState,
  GridPageChangeEvent,
  GridSortChangeEvent,
  GridFilterChangeEvent,
  GridGroupChangeEvent,
  GridDataStateChangeEvent,
  GridRowClickEvent,
  GridRowUpdateEvent,
  GridGroupResult,
  GridHeaderTemplateContext,
  GridCellTemplateContext,
  GridRowTemplateContext,
  GridDetailTemplateContext,
  GridFooterTemplateContext,
} from './models';

import type {
  GridColumnDef,
  GridSortState,
  GridFilterState,
  GridGroupState,
  GridPageChangeEvent,
  GridSortChangeEvent,
  GridFilterChangeEvent,
  GridGroupChangeEvent,
  GridDataStateChangeEvent,
  GridRowClickEvent,
  GridRowUpdateEvent,
  GridGroupResult,
  GridHeaderTemplateContext,
  GridCellTemplateContext,
  GridRowTemplateContext,
  GridDetailTemplateContext,
  GridFooterTemplateContext,
} from './models';

import { readSavedGridState, writeSavedGridState } from './utils/grid-saved-state.util';
@Directive({
  selector: '[ngxGridCellTemplate]',
  standalone: true,
})
export class NgxGridCellTemplateDirective {
  @Input('ngxGridCellTemplate') columnField!: string;
  templateRef = inject(TemplateRef);
}

@Directive({
  selector: '[ngxGridEditCellTemplate]',
  standalone: true,
})
export class NgxGridEditCellTemplateDirective {
  @Input('ngxGridEditCellTemplate') columnField!: string;
  templateRef = inject(TemplateRef);
}

@Directive({
  selector: '[ngxGridHeaderTemplate]',
  standalone: true,
})
export class NgxGridHeaderTemplateDirective {
  @Input('ngxGridHeaderTemplate') columnField!: string;
  templateRef = inject(TemplateRef);
}

@Directive({
  selector: '[ngxGridFooterTemplate]',
  standalone: true,
})
export class NgxGridFooterTemplateDirective {
  @Input('ngxGridFooterTemplate') columnField!: string;
  templateRef = inject(TemplateRef);
}

@Directive({
  selector: '[ngxGridEmptyTemplate]',
  standalone: true,
})
export class NgxGridEmptyTemplateDirective {
  templateRef = inject(TemplateRef);
}

@Component({
  selector: 'ngx-data-grid',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    GridStatusBarComponent,
    GridFilterBuilderComponent,
    GridPaginationComponent,
    GridContextMenuComponent,
    GridColumnChooserComponent,
    GridGroupingPanelComponent,
    GridFilterPopoverComponent,
    GridSavedViewsComponent,
    GridToolbarBarsComponent,
    GridSparklineComponent,
    GridFindReplaceComponent,
    GridRangeChartComponent,
    GridSideBarComponent,
    GridImportWizardComponent,
    GridNotePopoverComponent,
    PivotGridComponent,
  ],
  providers: [GridExportXlsxService, GridEditService, GridClipboardService, GridVirtualizationService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-grid.component.html',
  styleUrl: './data-grid.component.scss',
})
export class DataGridComponent<T extends object = Record<string, unknown>> implements OnInit {
  private static nextInstanceId = 0;
  readonly instanceId = `ngx-data-grid-${DataGridComponent.nextInstanceId++}`;

  @ContentChildren(NgxGridCellTemplateDirective) cellTemplates!: QueryList<NgxGridCellTemplateDirective>;
  @ContentChildren(NgxGridEditCellTemplateDirective) editCellTemplates!: QueryList<NgxGridEditCellTemplateDirective>;
  @ContentChildren(NgxGridHeaderTemplateDirective) headerTemplates!: QueryList<NgxGridHeaderTemplateDirective>;
  @ContentChildren(NgxGridFooterTemplateDirective) footerTemplates!: QueryList<NgxGridFooterTemplateDirective>;
  @ContentChildren(NgxGridEmptyTemplateDirective) emptyTemplates!: QueryList<NgxGridEmptyTemplateDirective>;

  /**
   * The tabular dataset to render in the grid.
   */
  data = input<T[]>([]);

  /**
   * The column definition metadata specifying header labels, fields, sorting/filtering settings, and templates.
   */
  columns = input<GridColumnDef<T>[]>([]);

  stateKey = input<string>('');
  reorderable = input<boolean>(false);
  multiSort = input<boolean>(false);
  columnReorder = output<{ columns: GridColumnDef<T>[] }>();
  rowReorderable = input<boolean>(false);
  showGlobalSearch = input<boolean>(false);
  globalSearchPlaceholder = input<string>('Search...');
  rowReorder = output<{ previousIndex: number; currentIndex: number; data: T[] }>();

  // Enterprise feature inputs & outputs
  showStatusBar = input<boolean>(false);
  showFilterBuilder = input<boolean>(false);
  showHeaderFilterRow = input<boolean>(false);
  showSavedViews = input<boolean>(false);
  showDensityToggle = input<boolean>(false);
  showBulkActionBar = input<boolean>(true);
  batchEdit = input<boolean>(false);
  enableFillHandle = input<boolean>(false);
  responsiveCardView = input<boolean>(false);
  density = input<GridDensity>('normal');
  errorMessage = input<string | null>(null);
  skeletonRows = input<number>(5);
  conditionalFormatting = input<GridConditionalFormatRule<T>[]>([]);
  emptyTemplate = input<TemplateRef<unknown> | null>(null);
  treeData = input<TreeDataConfig | null>(null);
  treeChildrenRequested = output<T>();
  pinnedTopRows = input<T[]>([]);
  pinnedBottomRows = input<T[]>([]);
  infiniteScroll = input<boolean>(false);
  filterExpression = input<FilterExpression | null>(null);
  retryLoad = output<void>();
  bulkAction = output<GridBulkActionEvent<T>>();
  batchSave = output<GridEditChangeset<T>>();
  batchDiscard = output<void>();
  validationError = output<GridCellValidationError[]>();
  densityChange = output<GridDensity>();
  filterExpressionChange = output<FilterExpression | null>();
  infiniteScrollLoad = output<GridInfiniteScrollEvent>();

  // Paid-tier enterprise feature inputs & outputs
  showSideBar = input<boolean>(false);
  enableRangeCharts = input<boolean>(false);
  enableCellChangeFlash = input<boolean>(false);
  enableCellNotes = input<boolean>(false);
  showFindReplace = input<boolean>(false);
  showImportExportExtras = input<boolean>(false);
  pivotMode = input<boolean>(false);
  pivotConfig = input<GridPivotConfig | null>(null);
  rowIdField = input<string>('id');
  rowDragGroup = input<string>('');
  groupByFields = input<string[]>([]);
  /** Max height of the scrollable grid viewport (e.g. '600px', '70vh', or 'none'). */
  maxHeight = input<string>('600px');
  getRowHeight = input<((row: T, index: number) => number) | null>(null);

  transactionApplied = output<{ data: T[]; addedCount: number; updatedCount: number; removedCount: number }>();
  cellNoteChange = output<GridCellNoteEvent<T>>();
  rowsImport = output<GridImportEvent<T>>();
  externalRowDrop = output<GridExternalRowDropEvent<T>>();
  groupByFieldsChange = output<string[]>();

  // Signals for new enterprise features
  readonly activeGroupFields = signal<string[]>([]);
  readonly collapsedMultiGroupKeys = signal<Set<string>>(new Set());
  readonly cellFlashMap = signal<Map<string, GridFlashDirection>>(new Map());
  readonly cellNotesMap = signal<Map<string, string>>(new Map());
  readonly activeNotePopover = signal<{ row: T; field: string; top: number; left: number } | null>(null);
  readonly isFindOpen = signal<boolean>(false);
  readonly findQuery = signal<string>('');
  readonly findActiveIndex = signal<number>(0);
  readonly isRangeChartOpen = signal<boolean>(false);
  readonly isImportWizardOpen = signal<boolean>(false);
  readonly activePivotMode = signal<boolean>(false);
  readonly exportProgress = signal<GridExportProgress>({ active: false, percent: 0, label: '' });
  private readonly transactionDataOverride = signal<T[] | null>(null);
  private flashTimer: ReturnType<typeof setTimeout> | null = null;

  // Injected services
  private xlsxExportService = inject(GridExportXlsxService);
  private editService = inject(GridEditService);
  private clipboardService = inject(GridClipboardService);
  private virtualizationService = inject(GridVirtualizationService);

  readonly canUndo = this.editService.canUndo;
  readonly canRedo = this.editService.canRedo;

  // Filter builder state
  isFilterBuilderOpen = signal<boolean>(false);
  private filterBuilderTrigger: HTMLElement | null = null;
  internalFilterExpression = signal<FilterExpression | null>(null);

  /** Live selection aggregates for status bar */
  selectionAggregates = computed<GridStatusBarAggregates>(() => {
    const selectedText = this.getSelectedCellsText();
    if (selectedText === null) {
      const selRows = this.selectedRows();
      return { count: selRows.size, sum: null, average: null, min: null, max: null };
    }
    const numbers = selectedText
      .split(/[\t\n]/)
      .map(str => str.trim())
      .filter(str => str !== '' && !isNaN(Number(str)))
      .map(str => Number(str));

    const rows = this.renderedRowsList();
    const cols = this.orderedColumns();
    const start = this.selectedCellStart();
    const end = this.selectedCellEnd();
    const rowCount = start && end ? Math.abs(rows.indexOf(start.row) - rows.indexOf(end.row)) + 1 : 0;
    const columnCount =
      start && end
        ? Math.abs(
            cols.findIndex(column => column.field === start.colField) -
              cols.findIndex(column => column.field === end.colField)
          ) + 1
        : 0;
    const count = rowCount * columnCount;
    if (numbers.length === 0) return { count, sum: null, average: null, min: null, max: null };
    const sum = numbers.reduce((a, b) => a + b, 0);
    const average = sum / numbers.length;
    const min = Math.min(...numbers);
    const max = Math.max(...numbers);
    return { count, sum, average, min, max };
  });

  onFilterExpressionChange(expr: FilterExpression | null): void {
    this.internalFilterExpression.set(expr);
    this.currentPage.set(1);
    this.filterExpressionChange.emit(expr);
    this.emitDataState();
  }

  exportToXlsx(filename = 'grid-data.xlsx'): void {
    this.xlsxExportService.exportToXlsx(this.clientFilteredData(), this.columns() as GridColumnDef<T>[], filename, {
      groupBy: this.internalGroupBy(),
    });
  }

  /**
   * Number of rows to render per page in paginated mode.
   * @default 10
   */
  pageSize = input<number>(10);

  /**
   * The current active 1-indexed page number.
   * @default 1
   */
  page = input<number>(1);

  total = input<number>(0);

  /**
   * Whether row selection is enabled.
   * @default false
   */
  selectable = input<boolean>(false);

  striped = input<boolean>(true);
  loading = input<boolean>(false);

  /**
   * Whether inline cell/row editing is enabled.
   * @default false
   */
  editable = input<boolean>(false);

  sortMode = input<'client' | 'server'>('client');
  filterMode = input<'client' | 'server'>('client');
  groupMode = input<'client' | 'server'>('client');
  pagingMode = input<'client' | 'server'>('client');

  groupBy = input<GridGroupState | null>(null);
  groupedData = input<GridGroupResult<T>[]>([]);

  headerTemplate = input<TemplateRef<GridHeaderTemplateContext<T>> | null>(null);
  cellTemplate = input<TemplateRef<GridCellTemplateContext<T>> | null>(null);
  editCellTemplate = input<TemplateRef<GridCellTemplateContext<T>> | null>(null);
  rowTemplate = input<TemplateRef<GridRowTemplateContext<T>> | null>(null);
  detailRowTemplate = input<TemplateRef<GridDetailTemplateContext<T>> | null>(null);
  footerTemplate = input<TemplateRef<GridFooterTemplateContext<T>> | null>(null);

  rowClick = output<GridRowClickEvent<T>>();
  selectionChange = output<T[]>();
  sortChange = output<GridSortChangeEvent>();
  filterChange = output<GridFilterChangeEvent>();
  groupChange = output<GridGroupChangeEvent>();
  pageChange = output<GridPageChangeEvent>();
  dataStateChange = output<GridDataStateChangeEvent>();
  rowUpdate = output<GridRowUpdateEvent<T>>();

  // New Enterprise Features
  showColumnChooser = input<boolean>(false);
  cellSelection = input<boolean>(false);
  cellSelectionChange = output<{ start: { row: T; colField: string }; end: { row: T; colField: string } } | null>();
  enableContextMenu = input<boolean>(false);
  keyboardNavigation = input<boolean>(false);
  groupAggregations = input<boolean>(false);
  showGroupingPanel = input<boolean>(false);
  rowClass = input<((row: T) => string) | null>(null);
  compact = input<boolean>(false);

  /**
   * Whether to render only the visible rows using high-performance row virtualization.
   * Useful when rendering large datasets (1,000+ items).
   * @default false
   */
  virtualScroll = input<boolean>(false);
  virtualColumnScroll = input<boolean>(false);

  /**
   * The height of each row in pixels. Required for virtual scrolling viewport calculations.
   * @default 49
   */
  rowHeight = input<number>(49);
  cellPaste = output<PastedCellChange[]>();
  editHistoryChange = output<{ action: 'undo' | 'redo'; row: T; previous: T; index: number }>();

  sortState = signal<GridSortState | null>(null);
  currentPage = signal(1);
  selectedRows = signal<Set<string>>(new Set());
  selectionAnnouncement = signal('');
  expandedRows = signal<Set<string>>(new Set());
  collapsedGroups = signal<Set<string>>(new Set());
  treeExpansionOverrides = signal<Map<string, boolean>>(new Map());
  editingRowKey = signal<string | null>(null);
  editingDraft = signal<Record<string, unknown>>({});
  internalPageSize = signal<number>(10);
  internalGroupBy = signal<GridGroupState | null>(null);
  isGroupingPanelDragOver = signal<boolean>(false);

  scrollTop = signal<number>(0);
  scrollLeft = signal<number>(0);
  viewportHeight = signal<number>(400);
  viewportWidth = signal<number>(1200);

  startIndex = computed(() => {
    if (!this.virtualScroll()) return 0;
    return Math.max(0, Math.floor(this.scrollTop() / Math.max(1, this.rowHeight())) - 3);
  });

  endIndex = computed(() => {
    const totalCount = this.flatRenderedRows().length;
    if (!this.virtualScroll()) return totalCount;
    return Math.min(
      totalCount,
      Math.ceil((this.scrollTop() + this.viewportHeight()) / Math.max(1, this.rowHeight())) + 3
    );
  });

  visibleRows = computed(() => {
    const rendered = this.flatRenderedRows();
    if (!this.virtualScroll()) return rendered;
    return rendered.slice(this.startIndex(), this.endIndex());
  });

  virtualColumnWindow = computed(() => {
    const ordered = this.orderedColumns();
    if (!this.virtualColumnScroll()) {
      return { columns: ordered, leftSpacerWidth: 0, rightSpacerWidth: 0 };
    }
    const leadingControlWidth =
      (this.rowReorderable() ? 44 : 0) + (this.showDetailToggle() ? 44 : 0) + (this.selectable() ? 44 : 0);
    return computeVirtualColumnSlice(
      ordered,
      this.columnWidths(),
      Math.max(0, this.scrollLeft() - leadingControlWidth),
      Math.max(200, this.viewportWidth() - leadingControlWidth - (this.editable() ? 120 : 0))
    );
  });

  displayedColumns = computed(() => this.virtualColumnWindow().columns);

  // Enterprise Extensions
  i18n = inject(NGX_CORE_I18N);
  private injector = inject(Injector);
  private elementRef = inject(ElementRef);
  destroyRef = inject(DestroyRef);
  private gridExportService = inject(GridExportService);
  columnWidths = signal<Record<string, number>>({});
  filterStates = signal<Map<string, GridFilterState>>(new Map());
  sortStates = signal<GridSortState[]>([]);
  columnOrder = signal<string[]>([]);

  // Column Chooser state
  hiddenColumns = signal<Set<string>>(new Set());
  activeColumnChooserPopover = signal<{ top: number; left: number } | null>(null);
  visibleColumnsCount = computed(() => this.columns().length - this.hiddenColumns().size);

  // Cell Selection state
  selectedCellStart = signal<{ row: T; colField: string } | null>(null);
  selectedCellEnd = signal<{ row: T; colField: string } | null>(null);
  isCellDragging = signal<boolean>(false);

  // Context Menu state
  activeContextMenu = signal<{ x: number; y: number; row: T | null; colField: string | null } | null>(null);
  columnPinnedOverrides = signal<Record<string, 'left' | 'right' | null>>({});

  // Keyboard Navigation state
  focusedCell = signal<{ row: T; colField: string } | null>(null);
  focusedCellEditActive = signal<boolean>(false);

  // Drag and drop state
  draggingField = signal<string | null>(null);
  dragOverField = signal<string | null>(null);
  draggingRowIndex = signal<number | null>(null);
  dragOverRowIndex = signal<number | null>(null);

  // Resizing state
  private resizeStartWidth = 0;
  private resizeStartX = 0;
  private resizingField: string | null = null;
  private resizeCleanup: (() => void) | null = null;
  private isInitialPageSync = true;
  private lastInfiniteScrollEnd: number | null = null;
  private previousDataReference: T[] | null = null;

  // Filter Popover state
  activeFilterPopover = signal<{ field: string; top: number; left: number } | null>(null);
  private filterPopoverTrigger: HTMLElement | null = null;
  private contextMenuTrigger: HTMLElement | null = null;
  tempFilterValue = signal<string>('');
  tempFilterOperator = signal<'contains' | 'startsWith' | 'endsWith' | 'eq'>('contains');
  tempSelectedValues = signal<Set<string>>(new Set());
  filterSearchQuery = signal<string>('');

  // Global search state
  searchText = signal<string>('');

  // Saved views, density, error dismiss, batch edits, validation, fill handle
  activeDensity = signal<GridDensity>('normal');
  dismissedErrorText = signal<string | null>(null);
  savedViews = signal<GridSavedViewPreset[]>([]);
  activeViewId = signal<string | null>(null);
  validationErrors = signal<Record<string, string>>({});
  batchDirtyMap = signal<Map<string, { previous: T; current: T; dirtyFields: Set<string>; index: number }>>(new Map());
  isFillDragging = signal(false);
  private fillSource: { row: T; colField: string; value: unknown } | null = null;
  fillPreviewKeys = signal<Set<string>>(new Set());

  skeletonRowItems = computed(() => Array.from({ length: Math.max(1, this.skeletonRows()) }, (_, i) => i));
  batchDirtyCount = computed(() => this.batchDirtyMap().size);
  validationErrorCount = computed(() => Object.keys(this.validationErrors()).length);
  visibleErrorMessage = computed(() => {
    const err = this.errorMessage();
    return err && err !== this.dismissedErrorText() ? err : null;
  });
  activeFilterChips = computed<GridFilterChip[]>(() => {
    const chips: GridFilterChip[] = [];
    const q = this.searchText().trim();
    if (q) chips.push({ key: '__search__', label: 'Search', value: q });
    for (const [field, f] of this.filterStates().entries()) {
      const val = f.selectedValues?.length ? `${f.selectedValues.length} selected` : f.value;
      if (val) chips.push({ key: field, label: this.getColumnTitle(field), value: val });
    }
    if (this.internalFilterExpression()) {
      chips.push({ key: '__expr__', label: 'Filter Rule', value: 'Custom' });
    }
    return chips;
  });

  readonly boundPinnedState = (field: string) => this.getColumnPinnedState(field);
  readonly boundColumnIndex = (field: string) => this.columnIndex(field);

  constructor() {
    effect(() => {
      const externalPage = this.page();
      const current = untracked(() => this.currentPage());
      if (this.isInitialPageSync) {
        this.isInitialPageSync = false;
        if (this.stateKey()) {
          return;
        }
      }
      if (externalPage > 0 && externalPage !== current) {
        untracked(() => this.currentPage.set(externalPage));
      }
    });

    effect(() => {
      const max = this.totalPages();
      if (this.currentPage() > max && (this.pagingMode() !== 'server' || this.totalItems() > 0)) {
        this.currentPage.set(max);
      }
    });

    effect(() => {
      const externalPageSize = this.pageSize();
      untracked(() => this.internalPageSize.set(externalPageSize));
    });

    effect(() => {
      const currentData = this.data();
      if (currentData !== this.previousDataReference) {
        this.previousDataReference = currentData;
        this.lastInfiniteScrollEnd = null;
        untracked(() => this.transactionDataOverride.set(null));
      }
    });

    effect(() => {
      const externalGroupBy = this.groupBy();
      untracked(() => this.internalGroupBy.set(externalGroupBy));
    });

    effect(() => {
      const d = this.density();
      untracked(() => this.activeDensity.set(d));
    });

    effect(() => {
      const err = this.errorMessage();
      if (!err) untracked(() => this.dismissedErrorText.set(null));
    });

    effect(() => {
      const expression = this.filterExpression();
      untracked(() => this.internalFilterExpression.set(expression));
    });

    effect(() => {
      const states = this.sortStates();
      const current = untracked(() => this.sortState());
      const first = states.length > 0 ? states[0] : null;
      if (JSON.stringify(first) !== JSON.stringify(current)) {
        untracked(() => this.sortState.set(first));
      }
    });

    effect(() => {
      const single = this.sortState();
      const current = untracked(() => this.sortStates());
      const first = current.length > 0 ? current[0] : null;
      if (JSON.stringify(single) !== JSON.stringify(first)) {
        untracked(() => this.sortStates.set(single ? [single] : []));
      }
    });

    // Initialize hidden columns from definitions
    effect(() => {
      const cols = this.columns();
      untracked(() => {
        const currentHidden = this.hiddenColumns();
        if (currentHidden.size === 0 && !this.stateKey()) {
          const initialHidden = new Set<string>();
          cols.forEach(c => {
            if (c.hidden) {
              initialHidden.add(c.field);
            }
          });
          if (initialHidden.size > 0) {
            this.hiddenColumns.set(initialHidden);
          }
        }
      });
    });

    effect(() => {
      writeSavedGridState(this.stateKey(), {
        columnWidths: this.columnWidths(),
        sortState: this.sortState(),
        sortStates: this.sortStates(),
        columnOrder: this.columnOrder(),
        currentPage: this.currentPage(),
        filters: Array.from(this.filterStates().values()),
        searchText: this.searchText(),
        hiddenColumns: Array.from(this.hiddenColumns()),
        columnPinnedOverrides: this.columnPinnedOverrides(),
      });
    });

    // Window event listeners for closing popovers and copy behavior
    if (typeof window !== 'undefined') {
      const clickListener = (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Node)) return;
        const host = this.elementRef.nativeElement as HTMLElement;
        const insideFilter = host.querySelector('.grid-filter-popover')?.contains(target) ?? false;
        const insideColumnChooser = host.querySelector('.grid-column-chooser-popover')?.contains(target) ?? false;
        const insideContextMenu = host.querySelector('.grid-context-menu')?.contains(target) ?? false;
        const insideFilterTrigger = this.filterPopoverTrigger?.contains(target) ?? false;
        const insideColumnChooserTrigger =
          host.querySelector(`[aria-controls="${this.instanceId}-column-chooser"]`)?.contains(target) ?? false;
        const insideContextTrigger = this.contextMenuTrigger?.contains(target) ?? false;
        if (this.activeFilterPopover() && !insideFilter && !insideFilterTrigger) this.closeFilterPopover(false);
        if (this.activeColumnChooserPopover() && !insideColumnChooser && !insideColumnChooserTrigger) {
          this.closeColumnChooser(false);
        }
        if (this.activeContextMenu() && !insideContextMenu && !insideContextTrigger) this.closeContextMenu(false);
      };
      const mouseUpListener = () => {
        if (this.isCellDragging()) {
          this.isCellDragging.set(false);
        }
        if (this.isFillDragging()) {
          this.commitFillHandle();
        }
      };
      const keydownListener = (e: KeyboardEvent) => {
        const activeEl = document.activeElement as HTMLElement | null;
        if (!activeEl || !this.elementRef.nativeElement.contains(activeEl)) return;
        if (e.key === 'Escape') {
          if (this.activeFilterPopover()) this.closeFilterPopover();
          if (this.activeColumnChooserPopover()) this.closeColumnChooser();
          if (this.isFilterBuilderOpen()) this.closeFilterBuilder();
          if (this.activeContextMenu()) this.closeContextMenu();
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && this.editable()) {
          if (!activeEl?.closest('input, textarea, select') && this.elementRef.nativeElement.contains(activeEl)) {
            e.preventDefault();
            if (e.shiftKey) this.redoEdit();
            else this.undoEdit();
            return;
          }
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && this.editable()) {
          if (!activeEl?.closest('input, textarea, select') && this.elementRef.nativeElement.contains(activeEl)) {
            e.preventDefault();
            this.redoEdit();
            return;
          }
        }
        // Delete/Backspace clears selected cell range when not typing in an input
        if (
          this.editable() &&
          (e.key === 'Delete' || e.key === 'Backspace') &&
          !activeEl.closest('input, textarea, select, [contenteditable="true"]') &&
          this.selectedCellStart() &&
          this.selectedCellEnd()
        ) {
          e.preventDefault();
          this.clearSelectedCellRange();
          return;
        }
        // Type-to-edit on a focused editable cell
        if (
          this.editable() &&
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !activeEl.closest('input, textarea, select, [contenteditable="true"]') &&
          this.focusedCell() &&
          !this.editingRowKey()
        ) {
          const focus = this.focusedCell()!;
          const col = this.columns().find(c => c.field === focus.colField);
          if (col?.editable) {
            const idx = this.renderedRowsList().indexOf(focus.row);
            if (idx >= 0) {
              this.beginEdit(focus.row, idx);
              this.updateDraft(focus.colField, e.key);
              e.preventDefault();
              return;
            }
          }
        }
        if (!this.cellSelection()) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
          if (activeEl.closest('input, textarea, select, [contenteditable="true"]')) return;
          const start = this.selectedCellStart();
          const end = this.selectedCellEnd();
          if (!start || !end) return;

          const text = this.getSelectedCellsText();
          if (text && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            e.preventDefault();
            navigator.clipboard.writeText(text).catch(err => {
              console.error('Failed to copy grid cell range to clipboard', err);
            });
          }
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && this.editable()) {
          if (activeEl?.closest('input, textarea, select')) return;
          if (!this.elementRef.nativeElement.contains(activeEl)) return;
          if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
            e.preventDefault();
            navigator.clipboard
              .readText()
              .then(text => this.pasteFromText(text))
              .catch(err => console.error('Failed to paste grid cell range from clipboard', err));
          }
        }
      };

      window.addEventListener('click', clickListener);
      window.addEventListener('mouseup', mouseUpListener);
      window.addEventListener('keydown', keydownListener);

      this.destroyRef.onDestroy(() => {
        window.removeEventListener('click', clickListener);
        window.removeEventListener('mouseup', mouseUpListener);
        window.removeEventListener('keydown', keydownListener);
        this.resizeCleanup?.();
      });
    }
  }

  ngOnInit(): void {
    this.internalPageSize.set(this.pageSize());
    this.internalGroupBy.set(this.groupBy());
    this.loadState();
  }

  private loadState(): void {
    const state = readSavedGridState(this.stateKey());
    if (state) {
      if (state.columnWidths) this.columnWidths.set(state.columnWidths);
      if (state.columnOrder) this.columnOrder.set(state.columnOrder);
      if (state.sortStates) {
        this.sortStates.set(state.sortStates);
        this.sortState.set(state.sortStates.length > 0 ? state.sortStates[0] : null);
      } else if (state.sortState !== undefined) {
        this.sortState.set(state.sortState);
        this.sortStates.set(state.sortState ? [state.sortState] : []);
      }
      if (state.currentPage !== undefined) this.currentPage.set(state.currentPage);
      if (state.filters) {
        const map = new Map<string, GridFilterState>();
        state.filters.forEach(f => map.set(f.field, f));
        this.filterStates.set(map);
      }
      if (state.searchText !== undefined) this.searchText.set(state.searchText);
      if (state.hiddenColumns) this.hiddenColumns.set(new Set(state.hiddenColumns));
      if (state.columnPinnedOverrides) this.columnPinnedOverrides.set(state.columnPinnedOverrides);
    }
    this.loadPersistedExtras();
  }

  private getExtrasStorageKey(suffix: 'views' | 'notes'): string | null {
    const k = this.stateKey().trim();
    return k ? `ngx-grid-${suffix}:${k}` : null;
  }

  private loadPersistedExtras(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const vKey = this.getExtrasStorageKey('views');
      if (vKey) {
        const raw = localStorage.getItem(vKey);
        if (raw) {
          const parsed = JSON.parse(raw) as GridSavedViewPreset[];
          if (Array.isArray(parsed)) this.savedViews.set(parsed);
        }
      }
      const nKey = this.getExtrasStorageKey('notes');
      if (nKey) {
        const raw = localStorage.getItem(nKey);
        if (raw) {
          const parsed = JSON.parse(raw) as [string, string][];
          if (Array.isArray(parsed)) this.cellNotesMap.set(new Map(parsed));
        }
      }
    } catch {
      // Ignore storage quota or parse errors
    }
  }

  private persistSavedViews(): void {
    if (typeof localStorage === 'undefined') return;
    const vKey = this.getExtrasStorageKey('views');
    if (!vKey) return;
    try {
      localStorage.setItem(vKey, JSON.stringify(this.savedViews()));
    } catch {
      // Ignore quota errors
    }
  }

  private persistCellNotes(): void {
    if (typeof localStorage === 'undefined') return;
    const nKey = this.getExtrasStorageKey('notes');
    if (!nKey) return;
    try {
      localStorage.setItem(nKey, JSON.stringify(Array.from(this.cellNotesMap().entries())));
    } catch {
      // Ignore quota errors
    }
  }

  orderedColumns = computed(() =>
    orderGridColumns(this.columns(), this.columnOrder(), this.hiddenColumns(), this.columnPinnedOverrides())
  );

  hasPinnedColumns = computed(() => this.orderedColumns().some(c => c.pinned === 'left' || c.pinned === 'right'));

  lastPinnedColumnField = computed(() => {
    const pinned = this.orderedColumns().filter(c => c.pinned === 'left');
    return pinned.length > 0 ? pinned[pinned.length - 1].field : null;
  });

  isSelectableLastPinned = computed(() => {
    const hasPinnedCols = this.orderedColumns().some(c => c.pinned === 'left');
    return this.selectable() && !hasPinnedCols;
  });

  isDetailToggleLastPinned = computed(() => {
    const hasPinnedCols = this.orderedColumns().some(c => c.pinned === 'left');
    return this.showDetailToggle() && !this.selectable() && !hasPinnedCols;
  });

  isRowReorderableLastPinned = computed(() => {
    const hasPinnedCols = this.orderedColumns().some(c => c.pinned === 'left');
    return this.rowReorderable() && !this.showDetailToggle() && !this.selectable() && !hasPinnedCols;
  });

  firstPinnedRightColumnField = computed(() => {
    const pinned = this.orderedColumns().filter(c => c.pinned === 'right');
    return pinned.length > 0 ? pinned[0].field : null;
  });

  columnRightOffsets = computed(() =>
    computeRightColumnOffsets(this.orderedColumns(), this.columnWidths(), this.editable())
  );

  /** Exact minimum table width so table-layout:fixed never crushes columns against fixed sticky offsets. */
  totalTableWidth = computed(() => {
    let total = 0;
    if (this.rowReorderable()) total += 44;
    if (this.showDetailToggle()) total += 44;
    if (this.selectable()) total += 44;
    for (const col of this.orderedColumns()) {
      total += this.getColumnWidth(col) ?? col.width ?? 120;
    }
    if (this.editable()) total += 120;
    return total;
  });

  columnOffsets = computed(() =>
    computeLeftColumnOffsets(this.orderedColumns(), this.columnWidths(), {
      rowReorderable: this.rowReorderable(),
      showDetailToggle: this.showDetailToggle(),
      selectable: this.selectable(),
    })
  );

  hasColumnCategories = computed(() => {
    return this.orderedColumns().some(c => !!c.category);
  });

  headerRows = computed(() =>
    buildGridHeaderRows(
      this.displayedColumns(),
      this.hasColumnCategories(),
      this.columnOffsets(),
      this.columnRightOffsets(),
      this.lastPinnedColumnField(),
      this.firstPinnedRightColumnField()
    )
  );

  hasFilterableColumns = computed(() => this.columns().some(column => column.filterable));
  isAnyServerMode = computed(
    () =>
      this.sortMode() === 'server' ||
      this.filterMode() === 'server' ||
      this.groupMode() === 'server' ||
      this.pagingMode() === 'server'
  );
  showDetailToggle = computed(() => this.detailRowTemplate() !== null);

  activeFilters = computed<GridFilterState[]>(() => Array.from(this.filterStates().values()));

  private clientFilteredData = computed(() => {
    const source = this.effectiveData();
    if (this.filterMode() !== 'client') {
      return source;
    }
    return filterClientGridRows(
      source,
      this.activeFilters(),
      this.internalFilterExpression(),
      this.searchText(),
      this.orderedColumns(),
      (row, field) => this.getCellValue(row, field)
    );
  });

  private clientSortedData = computed(() => {
    const rows = this.clientFilteredData();
    if (this.sortMode() !== 'client') {
      return rows;
    }
    return sortClientGridRows(
      rows,
      this.sortStates(),
      (row, field) => this.getCellValue(row, field),
      (left, right) => this.compareValues(left, right)
    );
  });

  private baseFlatData = computed(() => {
    return this.clientSortedData();
  });

  private treeView = computed(() =>
    flattenTreeGridRows(this.clientSortedData(), this.treeData(), this.treeExpansionOverrides(), row => this.keyOf(row))
  );

  totalItems = computed(() => {
    if (this.pagingMode() === 'server') {
      return this.total() > 0 ? this.total() : this.data().length;
    }
    if (this.multiGroupNodes().length > 0) {
      return this.allMultiGroupRows().length;
    }
    return this.treeView().rows.length;
  });

  totalPages = computed(() => {
    const pageSize = Math.max(1, this.internalPageSize());
    return Math.max(1, Math.ceil(this.totalItems() / pageSize));
  });

  flatRenderedRows = computed(() => {
    if (this.hasGrouping()) {
      return [] as T[];
    }

    if (this.pagingMode() === 'server') {
      return this.treeData() ? this.treeView().rows : this.data();
    }

    const pageSize = Math.max(1, this.internalPageSize());
    const start = (this.currentPage() - 1) * pageSize;
    return this.treeView().rows.slice(start, start + pageSize);
  });

  groupedRows = computed(() => {
    if (!this.hasGrouping()) {
      return [] as GridGroupResult<T>[];
    }

    if (this.groupMode() === 'server') {
      return this.groupedData();
    }

    const group = this.internalGroupBy();
    if (!group) {
      return [];
    }

    const source =
      this.pagingMode() === 'server'
        ? this.data()
        : this.paginateRows(this.treeData() ? this.treeView().rows : this.baseFlatData());

    return groupClientGridRows(source, group, (left, right) => this.compareValues(left, right));
  });

  allSelected = computed(() => {
    const rows = this.visibleSelectionRows();
    if (rows.length === 0) {
      return false;
    }
    const selected = this.selectedRows();
    return rows.every(row => selected.has(this.keyOf(row)));
  });

  someSelected = computed(() => {
    const rows = this.visibleSelectionRows();
    const selected = this.selectedRows();
    return rows.some(row => selected.has(this.keyOf(row)));
  });

  pagerRangeStart = computed(() => {
    if (this.totalItems() === 0) {
      return 0;
    }
    return (this.currentPage() - 1) * this.internalPageSize() + 1;
  });

  pagerRangeEnd = computed(() => {
    if (this.totalItems() === 0) {
      return 0;
    }
    return Math.min(this.currentPage() * this.internalPageSize(), this.totalItems());
  });

  pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];
    const from = Math.max(1, current - 2);
    const to = Math.min(total, current + 2);
    for (let page = from; page <= to; page += 1) {
      pages.push(page);
    }
    return pages;
  });

  renderColumnCount = computed(
    () =>
      this.displayedColumns().length +
      (this.virtualColumnWindow().leftSpacerWidth > 0 ? 1 : 0) +
      (this.virtualColumnWindow().rightSpacerWidth > 0 ? 1 : 0) +
      (this.selectable() ? 1 : 0) +
      (this.showDetailToggle() ? 1 : 0) +
      (this.rowReorderable() ? 1 : 0) +
      (this.editable() ? 1 : 0)
  );

  renderBodyColumnCount = computed(
    () =>
      this.displayedColumns().length +
      (this.virtualColumnWindow().leftSpacerWidth > 0 ? 1 : 0) +
      (this.virtualColumnWindow().rightSpacerWidth > 0 ? 1 : 0) +
      (this.editable() ? 1 : 0)
  );

  showPager = computed(() => this.totalItems() > 0);

  renderedRowsList = computed(() => {
    if (this.hasGrouping()) {
      const list: T[] = [];
      this.groupedRows().forEach(group => {
        if (!this.isGroupCollapsed(group.key)) {
          list.push(...group.items);
        }
      });
      return list;
    }
    return this.flatRenderedRows();
  });

  isCellSelected(row: T, colField: string): boolean {
    return isCellWithinRange(
      row,
      colField,
      this.renderedRowsList(),
      this.orderedColumns(),
      this.selectedCellStart(),
      this.selectedCellEnd()
    );
  }

  onCellContextMenu(event: MouseEvent, row: T, colField: string): void {
    if (!this.enableContextMenu()) return;
    event.preventDefault();
    event.stopPropagation();

    this.closeFilterPopover(false);
    this.closeColumnChooser(false);
    this.focusedCell.set({ row, colField });
    this.contextMenuTrigger = event.currentTarget as HTMLElement;
    this.activeContextMenu.set({
      x: Math.max(8, Math.min(event.clientX, window.innerWidth - 220)),
      y: Math.max(8, Math.min(event.clientY, window.innerHeight - 360)),
      row,
      colField,
    });
    afterNextRender(
      () =>
        (this.elementRef.nativeElement as HTMLElement)
          .querySelector<HTMLElement>('.grid-context-menu .menu-item:not(:disabled)')
          ?.focus(),
      { injector: this.injector }
    );
  }

  closeContextMenu(restoreFocus = true): void {
    this.activeContextMenu.set(null);
    const trigger = this.contextMenuTrigger;
    this.contextMenuTrigger = null;
    if (restoreFocus) trigger?.focus();
  }

  onContextMenuKeydown(event: KeyboardEvent): void {
    handleContextMenuKeyNavigation(event, () => this.closeContextMenu());
  }

  isColumnPinned(field: string | null): boolean {
    if (!field) return false;
    const pinOverride = this.columnPinnedOverrides()[field];
    if (pinOverride !== undefined) {
      return pinOverride === 'left';
    }
    const col = this.columns().find(c => c.field === field);
    return col?.pinned === 'left';
  }

  contextMenuTogglePin(field: string | null): void {
    if (!field) return;
    const currentlyPinned = this.isColumnPinned(field);
    const overrides = { ...this.columnPinnedOverrides() };
    overrides[field] = currentlyPinned ? null : 'left';
    this.columnPinnedOverrides.set(overrides);
    this.closeContextMenu();
  }

  contextMenuHideColumn(field: string | null): void {
    if (field) {
      this.toggleColumnVisibility(field);
    }
    this.closeContextMenu();
  }

  contextMenuClearFilters(): void {
    this.filterStates.set(new Map());
    this.currentPage.set(1);
    this.filterChange.emit({ filters: [] });
    this.emitDataState();
    this.closeContextMenu();
  }

  contextMenuCopy(): void {
    const text = this.getSelectedCellsText();
    if (text) {
      navigator.clipboard.writeText(text).catch(err => {
        console.error('Failed to copy to clipboard', err);
      });
    }
    this.closeContextMenu();
  }

  onCellMouseDown(event: MouseEvent, row: T, colField: string): void {
    if (!this.cellSelection()) return;
    if (event.button !== 0) return;

    const target = event.target as HTMLElement;
    if (
      target &&
      (target.closest('.grid-edit-input') ||
        target.closest('.action-btn') ||
        target.closest('.toggle-btn') ||
        target.closest('input[type="checkbox"]'))
    ) {
      return;
    }

    event.preventDefault();

    if (event.shiftKey && this.selectedCellStart()) {
      this.selectedCellEnd.set({ row, colField });
      this.cellSelectionChange.emit({
        start: this.selectedCellStart()!,
        end: { row, colField },
      });
      return;
    }

    this.selectedCellStart.set({ row, colField });
    this.selectedCellEnd.set({ row, colField });
    this.isCellDragging.set(true);

    this.cellSelectionChange.emit({
      start: { row, colField },
      end: { row, colField },
    });
  }

  onCellMouseEnter(row: T, colField: string): void {
    if (this.isFillDragging() && this.fillSource && colField === this.fillSource.colField) {
      const rows = this.renderedRowsList();
      const startIdx = rows.indexOf(this.fillSource.row);
      const endIdx = rows.indexOf(row);
      if (startIdx >= 0 && endIdx >= 0) {
        const min = Math.min(startIdx, endIdx);
        const max = Math.max(startIdx, endIdx);
        const keys = new Set<string>();
        for (let i = min; i <= max; i++) {
          keys.add(`${this.keyOf(rows[i])}::${colField}`);
        }
        this.fillPreviewKeys.set(keys);
      }
      return;
    }

    if (!this.cellSelection() || !this.isCellDragging()) return;

    this.selectedCellEnd.set({ row, colField });

    const start = this.selectedCellStart();
    if (start) {
      this.cellSelectionChange.emit({
        start,
        end: { row, colField },
      });
    }
  }

  openColumnChooser(event: MouseEvent): void {
    event.stopPropagation();
    if (this.activeColumnChooserPopover()) {
      this.closeColumnChooser();
      return;
    }

    this.closeFilterPopover(false);

    const buttonEl = event.currentTarget as HTMLElement;
    const buttonRect = buttonEl.getBoundingClientRect();
    const top = buttonRect.bottom;
    const left = Math.max(8, Math.min(buttonRect.left, window.innerWidth - 368));

    this.activeColumnChooserPopover.set({
      top,
      left,
    });
    afterNextRender(
      () =>
        (
          (this.elementRef.nativeElement as HTMLElement).querySelector(
            `#${this.instanceId}-column-chooser input[type="checkbox"]`
          ) as HTMLInputElement | null
        )?.focus(),
      { injector: this.injector }
    );
  }

  closeColumnChooser(restoreFocus = true): void {
    this.activeColumnChooserPopover.set(null);
    if (restoreFocus) {
      const trigger = (this.elementRef.nativeElement as HTMLElement).querySelector(
        `[aria-controls="${this.instanceId}-column-chooser"]`
      ) as HTMLButtonElement | null;
      trigger?.focus();
    }
  }

  openFilterBuilder(event: MouseEvent): void {
    this.filterBuilderTrigger = event.currentTarget as HTMLElement;
    this.isFilterBuilderOpen.set(true);
    afterNextRender(
      () => (this.elementRef.nativeElement as HTMLElement).querySelector<HTMLElement>('.filter-builder-panel')?.focus(),
      { injector: this.injector }
    );
  }

  closeFilterBuilder(): void {
    this.isFilterBuilderOpen.set(false);
    const trigger = this.filterBuilderTrigger;
    this.filterBuilderTrigger = null;
    trigger?.focus();
  }

  columnIndex(field: string): number {
    return this.fullColumnOrder().indexOf(field);
  }

  moveColumn(field: string, direction: -1 | 1): void {
    const moved = moveColumnInList(this.columns(), this.columnOrder(), field, direction);
    if (!moved) return;
    this.columnOrder.set(moved.order);
    this.columnReorder.emit({ columns: moved.reorderedColumns });
  }

  private fullColumnOrder(): string[] {
    const fields = this.columns().map(column => column.field);
    const currentOrder = this.columnOrder().filter(field => fields.includes(field));
    return [...currentOrder, ...fields.filter(field => !currentOrder.includes(field))];
  }

  toggleColumnVisibility(field: string): void {
    const hidden = new Set(this.hiddenColumns());
    if (hidden.has(field)) {
      hidden.delete(field);
    } else {
      if (hidden.size < this.columns().length - 1) {
        hidden.add(field);
      }
    }
    this.hiddenColumns.set(hidden);
  }

  getSelectedCellsText(): string | null {
    return computeCellRangeText(
      this.renderedRowsList(),
      this.orderedColumns(),
      this.selectedCellStart(),
      this.selectedCellEnd(),
      (row, field) => this.getCellValue(row, field)
    );
  }

  async copySelectedCells(): Promise<string | null> {
    const text = this.getSelectedCellsText();
    if (text && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Ignore clipboard errors in non-browser/restricted environments
      }
    }
    return text;
  }

  pasteFromText(text: string): number {
    if (!this.editable() || !text) return 0;
    const matrix = this.clipboardService.parseClipboardText(text);
    if (matrix.length === 0) return 0;

    const anchor = this.selectedCellStart() ?? this.focusedCell();
    if (!anchor) return 0;

    const rows = this.renderedRowsList();
    const cols = this.orderedColumns();
    const startRowIndex = rows.indexOf(anchor.row);
    const startColIndex = cols.findIndex(c => c.field === anchor.colField);
    const result = applyTsvPasteToRows(rows, cols, startRowIndex, startColIndex, matrix);
    if (result.rowUpdates.length === 0) return 0;

    for (const update of result.rowUpdates) {
      const previousSnapshot = { ...(update.previous as Record<string, unknown>) } as T;
      Object.assign(update.previous as Record<string, unknown>, update.updated);
      this.editService.pushCommand({
        type: 'cell-edit',
        rowIndex: update.index,
        previousValue: previousSnapshot,
        newValue: { ...(update.updated as Record<string, unknown>) },
        row: update.previous as Record<string, unknown>,
      });
      this.rowUpdate.emit({ previous: previousSnapshot, updated: update.updated, index: update.index });
    }
    this.cellPaste.emit(result.pastedCells);
    return result.pastedCells.length;
  }

  getFilter(field: string): string {
    return this.filterStates().get(field)?.value ?? '';
  }

  exportToJson(): void {
    this.gridExportService.exportToJson(this.baseFlatData());
  }

  exportToCsv(): void {
    this.gridExportService.exportToCsv(
      this.baseFlatData(),
      this.orderedColumns(),
      'grid-data.csv',
      this.internalGroupBy()
    );
  }

  exportToExcel(): void {
    this.gridExportService.exportToExcel(
      this.baseFlatData(),
      this.orderedColumns(),
      'grid-data.xls',
      this.internalGroupBy()
    );
  }

  exportToPdf(): void {
    this.gridExportService.exportToPdf(
      this.baseFlatData(),
      this.orderedColumns(),
      'Data Grid Export',
      this.internalGroupBy()
    );
  }

  setFilter(field: string, value: string): void {
    const nextStates = new Map(this.filterStates());
    if (value) {
      nextStates.set(field, { field, value, operator: 'contains' });
    } else {
      nextStates.delete(field);
    }

    this.filterStates.set(nextStates);
    this.currentPage.set(1);

    const filters = this.activeFilters();
    this.filterChange.emit({ filters });
    this.emitDataState();
  }

  getColumnWidth(col: GridColumnDef<T>): number | undefined {
    return this.columnWidths()[col.field] ?? col.width;
  }

  onResizeStart(event: MouseEvent, col: GridColumnDef<T>): void {
    event.stopPropagation();
    event.preventDefault();
    this.resizeCleanup?.();
    this.resizingField = col.field;
    this.resizeStartX = event.clientX;
    this.resizeStartWidth = this.columnWidths()[col.field] ?? col.width ?? 120;

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!this.resizingField) return;
      const deltaX = moveEvent.clientX - this.resizeStartX;
      const newWidth = Math.max(50, this.resizeStartWidth + deltaX);
      this.columnWidths.update(widths => ({
        ...widths,
        [this.resizingField!]: newWidth,
      }));
    };

    const onMouseUp = () => {
      this.resizingField = null;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      this.resizeCleanup = null;
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    this.resizeCleanup = onMouseUp;
  }

  onResizeDoubleClick(event: MouseEvent, col: GridColumnDef<T>): void {
    event.stopPropagation();
    event.preventDefault();
    this.autoSizeColumn(col);
  }

  autoSizeColumn(col: GridColumnDef<T>): void {
    const computedWidth = computeAutoColumnWidth(this.clientFilteredData(), col, (row, field) =>
      this.getCellValue(row, field)
    );
    this.columnWidths.update(widths => ({
      ...widths,
      [col.field]: computedWidth,
    }));
  }

  /** Resize all visible columns proportionally to fit within the available grid width. */
  sizeColumnsToFit(targetWidth?: number): void {
    const cols = this.orderedColumns();
    if (cols.length === 0) return;

    const fixedUtilityWidth =
      (this.rowReorderable() ? 44 : 0) + (this.showDetailToggle() ? 44 : 0) + (this.selectable() ? 44 : 0);
    const available = (targetWidth ?? this.viewportWidth()) - fixedUtilityWidth;
    this.columnWidths.set(computeFitColumnWidths(cols, this.columnWidths(), available));
  }

  getColumnPinnedState(field: string): 'left' | 'right' | null {
    const override = this.columnPinnedOverrides()[field];
    if (override !== undefined) {
      return override;
    }
    const col = this.columns().find(c => c.field === field);
    return col?.pinned ?? null;
  }

  pinColumnPopover(field: string, pin: 'left' | 'right' | null): void {
    const nextOverrides = { ...this.columnPinnedOverrides(), [field]: pin };
    this.columnPinnedOverrides.set(nextOverrides);
  }

  getRowCustomClass(row: T): string {
    const fn = this.rowClass();
    return fn ? fn(row) : '';
  }

  openFilterPopover(event: MouseEvent, field: string): void {
    event.stopPropagation();
    if (this.activeFilterPopover()?.field === field) {
      this.closeFilterPopover(false);
      return;
    }

    this.filterSearchQuery.set('');

    const current = this.filterStates().get(field);
    this.tempFilterValue.set(current?.value ?? '');
    this.tempFilterOperator.set((current?.operator === 'in' ? 'contains' : current?.operator) ?? 'contains');

    const distinct = this.getDistinctValues(field);
    if (current?.selectedValues) {
      this.tempSelectedValues.set(new Set(current.selectedValues));
    } else {
      this.tempSelectedValues.set(new Set(distinct));
    }

    const buttonEl = event.currentTarget as HTMLElement;
    this.filterPopoverTrigger = buttonEl;
    const buttonRect = buttonEl.getBoundingClientRect();
    const top = buttonRect.bottom;
    const left = Math.max(8, Math.min(buttonRect.left, window.innerWidth - 260));

    this.activeFilterPopover.set({
      field,
      top,
      left,
    });
    afterNextRender(
      () =>
        (this.elementRef.nativeElement as HTMLElement)
          .querySelector<HTMLSelectElement>('.grid-filter-popover select')
          ?.focus(),
      { injector: this.injector }
    );
  }

  closeFilterPopover(restoreFocus = true): void {
    this.activeFilterPopover.set(null);
    const trigger = this.filterPopoverTrigger;
    this.filterPopoverTrigger = null;
    if (restoreFocus) trigger?.focus();
  }

  getDistinctValues(field: string): string[] {
    return computeDistinctFieldValues(this.effectiveData(), field);
  }

  getFilteredDistinctValues(field: string): string[] {
    const distinct = this.getDistinctValues(field);
    const search = this.filterSearchQuery().trim().toLowerCase();
    if (!search) return distinct;
    return distinct.filter(v => v.toLowerCase().includes(search));
  }

  areVisibleChecklistItemsSelected(field: string): boolean {
    const values = this.getFilteredDistinctValues(field);
    return values.length > 0 && values.every(value => this.tempSelectedValues().has(value));
  }

  someVisibleChecklistItemsSelected(field: string): boolean {
    const values = this.getFilteredDistinctValues(field);
    const selected = this.tempSelectedValues();
    return values.some(value => selected.has(value)) && !values.every(value => selected.has(value));
  }

  toggleChecklistItem(val: string): void {
    const next = new Set(this.tempSelectedValues());
    if (next.has(val)) {
      next.delete(val);
    } else {
      next.add(val);
    }
    this.tempSelectedValues.set(next);
  }

  toggleSelectAllChecklist(): void {
    const pop = this.activeFilterPopover();
    if (!pop) return;
    const distinct = this.getFilteredDistinctValues(pop.field);
    const current = new Set(this.tempSelectedValues());
    const allSelected = distinct.every(val => current.has(val));

    if (allSelected) {
      distinct.forEach(val => current.delete(val));
    } else {
      distinct.forEach(val => current.add(val));
    }
    this.tempSelectedValues.set(current);
  }

  applyPopoverFilter(): void {
    const pop = this.activeFilterPopover();
    if (!pop) return;

    const field = pop.field;
    const distinct = this.getDistinctValues(field);
    const selected = this.tempSelectedValues();
    let filterState: GridFilterState | null = null;

    if (this.tempFilterValue()) {
      filterState = { field, value: this.tempFilterValue(), operator: this.tempFilterOperator() };
    } else if (selected.size < distinct.length) {
      filterState = { field, value: '', operator: 'in', selectedValues: Array.from(selected) };
    }

    const nextStates = new Map(this.filterStates());
    if (filterState) nextStates.set(field, filterState);
    else nextStates.delete(field);

    this.filterStates.set(nextStates);
    this.currentPage.set(1);
    this.closeFilterPopover();
    this.filterChange.emit({ filters: this.activeFilters() });
    this.emitDataState();
  }

  clearPopoverFilter(): void {
    const pop = this.activeFilterPopover();
    if (!pop) return;

    const nextStates = new Map(this.filterStates());
    nextStates.delete(pop.field);
    this.filterStates.set(nextStates);
    this.currentPage.set(1);
    this.closeFilterPopover();
    this.filterChange.emit({ filters: this.activeFilters() });
    this.emitDataState();
  }

  clearAllFilters(): void {
    this.filterStates.set(new Map());
    this.currentPage.set(1);
    this.closeFilterPopover(false);
    this.filterChange.emit({ filters: [] });
    this.emitDataState();
  }

  hasAggregation = computed(() => this.columns().some(col => col.aggregation));

  getAggregationValue(col: GridColumnDef<T>): string {
    const rows = this.clientFilteredData();
    if (col.footerAggregator) {
      return String(col.footerAggregator(rows));
    }
    if (!rows.length || !col.aggregation) return '-';
    if (['median', 'distinct', 'weightedAvg', 'percentile'].includes(col.aggregation)) {
      const val = computeExtendedAggregate(rows, col.field, col.aggregation as ExtendedAggregateFn, {
        weightField: col.weightField,
        percentileTarget: col.percentileTarget,
      });
      return typeof val === 'number' ? (val % 1 === 0 ? String(val) : val.toFixed(2)) : String(val);
    }
    return computeColumnAggregateText(rows, col);
  }

  onSort(column: GridColumnDef<T>, event?: MouseEvent): void {
    const isMulti = this.multiSort() && event && (event.ctrlKey || event.shiftKey);
    const currentStates = [...this.sortStates()];
    const index = currentStates.findIndex(s => s.field === column.field);

    if (isMulti) {
      if (index !== -1) {
        const current = currentStates[index];
        if (current.dir === 'asc') {
          currentStates[index] = { field: column.field, dir: 'desc' };
        } else {
          currentStates.splice(index, 1);
        }
      } else {
        currentStates.push({ field: column.field, dir: 'asc' });
      }
      this.sortStates.set(currentStates);
    } else {
      if (index !== -1 && currentStates.length === 1) {
        const current = currentStates[0];
        if (current.dir === 'asc') {
          this.sortStates.set([{ field: column.field, dir: 'desc' }]);
        } else {
          this.sortStates.set([]);
        }
      } else {
        this.sortStates.set([{ field: column.field, dir: 'asc' }]);
      }
    }

    this.currentPage.set(1);
    this.sortChange.emit({ sort: this.sortState(), sorts: this.sortStates() });
    this.emitDataState();
  }

  onGroupingPanelDragOver(event: DragEvent): void {
    const field = this.draggingField();
    if (!field) return;
    const col = this.columns().find(c => c.field === field);
    if (col && col.groupable) {
      event.preventDefault();
      this.isGroupingPanelDragOver.set(true);
    }
  }

  onGroupingPanelDragLeave(_event: DragEvent): void {
    this.isGroupingPanelDragOver.set(false);
  }

  onGroupingPanelDrop(event: DragEvent): void {
    event.preventDefault();
    this.isGroupingPanelDragOver.set(false);
    const field = this.draggingField();
    if (field) {
      const col = this.columns().find(c => c.field === field);
      if (col && col.groupable) {
        const current = this.activeGroupFields();
        if (!current.includes(field)) {
          const next = [...current, field];
          this.activeGroupFields.set(next);
          this.groupByFieldsChange.emit(next);
        }
        const newGroup = { field, dir: 'asc' as const };
        this.currentPage.set(1);
        this.internalGroupBy.set(newGroup);
        this.groupChange.emit({ group: newGroup });
        this.emitDataState();
      }
    }
    this.draggingField.set(null);
  }

  clearGrouping(): void {
    this.activeGroupFields.set([]);
    this.collapsedMultiGroupKeys.set(new Set());
    this.groupByFieldsChange.emit([]);
    this.internalGroupBy.set(null);
    this.groupChange.emit({ group: null });
    this.emitDataState();
  }

  getColumnTitle(field: string): string {
    const col = this.columns().find(c => c.field === field);
    return col ? col.title : field;
  }

  onDragStart(event: DragEvent, col: GridColumnDef<T>): void {
    if (!this.reorderable() && !col.groupable) return;
    this.draggingField.set(col.field);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', col.field);
    }
  }

  onDragOver(event: DragEvent, col: GridColumnDef<T>): void {
    if (!this.reorderable() || this.draggingField() === col.field) return;
    event.preventDefault();
    this.dragOverField.set(col.field);
  }

  onDrop(event: DragEvent, targetCol: GridColumnDef<T>): void {
    if (!this.reorderable()) return;
    const sourceField = this.draggingField();
    const targetField = targetCol.field;
    if (sourceField && sourceField !== targetField) {
      const currentOrder = this.columnOrder().length > 0 ? [...this.columnOrder()] : this.columns().map(c => c.field);

      const sourceIndex = currentOrder.indexOf(sourceField);
      const targetIndex = currentOrder.indexOf(targetField);
      if (sourceIndex !== -1 && targetIndex !== -1) {
        currentOrder.splice(sourceIndex, 1);
        currentOrder.splice(targetIndex, 0, sourceField);
        this.columnOrder.set(currentOrder);
        this.columnReorder.emit({ columns: this.orderedColumns() });
      }
    }
    this.draggingField.set(null);
    this.dragOverField.set(null);
  }

  onDragEnd(): void {
    this.draggingField.set(null);
    this.dragOverField.set(null);
  }

  onRowDragStart(event: DragEvent, index: number): void {
    if (!this.rowReorderable() && !this.rowDragGroup()) return;
    this.draggingRowIndex.set(index);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
      const row = this.renderedRowsList()[index];
      if (row && this.rowDragGroup()) {
        event.dataTransfer.setData(
          'application/x-ngx-grid-row',
          JSON.stringify({ sourceGroup: this.rowDragGroup(), row })
        );
      }
    }
  }

  getRenderedRowIndex(row: T): number {
    return this.renderedRowsList().indexOf(row);
  }

  onRowDragOver(event: DragEvent, index: number): void {
    if (!this.rowReorderable() || this.draggingRowIndex() === index) return;
    event.preventDefault();
    this.dragOverRowIndex.set(index);
  }

  onRowDrop(event: DragEvent, targetIndex: number): void {
    const extRaw = event.dataTransfer?.getData('application/x-ngx-grid-row');
    if (extRaw && this.draggingRowIndex() === null) {
      try {
        const parsed = JSON.parse(extRaw) as { sourceGroup: string; row: T };
        if (parsed?.row) {
          event.preventDefault();
          this.externalRowDrop.emit({ sourceGroup: parsed.sourceGroup, row: parsed.row, targetIndex });
          return;
        }
      } catch {
        // Ignore malformed external drag payload
      }
    }
    if (!this.rowReorderable()) return;
    const sourceIndex = this.draggingRowIndex();
    if (sourceIndex !== null && sourceIndex !== targetIndex) {
      const rendered = this.renderedRowsList();
      const sourceItem = rendered[sourceIndex];
      const targetItem = rendered[targetIndex];

      const currentData = [...this.data()];
      const actualSourceIdx = currentData.indexOf(sourceItem);
      const actualTargetIdx = currentData.indexOf(targetItem);

      if (actualSourceIdx !== -1 && actualTargetIdx !== -1 && actualSourceIdx !== actualTargetIdx) {
        currentData.splice(actualSourceIdx, 1);
        const destinationIndex = actualTargetIdx;
        currentData.splice(destinationIndex, 0, sourceItem);
        this.rowReorder.emit({
          previousIndex: actualSourceIdx,
          currentIndex: destinationIndex,
          data: currentData,
        });
      }
    }
    this.draggingRowIndex.set(null);
    this.dragOverRowIndex.set(null);
  }

  onViewportScroll(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target) return;
    if (this.virtualScroll()) {
      this.scrollTop.set(target.scrollTop);
      this.viewportHeight.set(target.clientHeight || 400);
    }
    if (this.virtualColumnScroll()) {
      this.scrollLeft.set(target.scrollLeft);
      this.viewportWidth.set(target.clientWidth || 1200);
    }
    this.virtualizationService.onScroll(target.scrollTop, target.scrollLeft);
    this.virtualizationService.updateViewportSize(target.clientWidth || 1200, target.clientHeight || 400);
    if (
      this.infiniteScroll() &&
      target.scrollHeight - target.scrollTop - target.clientHeight <= 200 &&
      (this.total() <= 0 || this.data().length < this.total())
    ) {
      const startRow = this.data().length;
      const endRow = startRow + Math.max(1, this.internalPageSize());
      if (endRow !== this.lastInfiniteScrollEnd) {
        this.lastInfiniteScrollEnd = endRow;
        const group = this.internalGroupBy();
        this.infiniteScrollLoad.emit({
          startRow,
          endRow,
          sortModel: this.sortStates(),
          filterModel: this.activeFilters(),
          groupModel: group ? [group] : [],
        });
      }
    }
  }

  onRowDragEnd(): void {
    this.draggingRowIndex.set(null);
    this.dragOverRowIndex.set(null);
  }

  getRowTranslation(index: number): string {
    return computeRowDragTransform(
      index,
      this.draggingRowIndex(),
      this.dragOverRowIndex(),
      this.groupedRows().length > 0
    );
  }

  getSortIndex(col: GridColumnDef<T>): number {
    return this.sortStates().findIndex(s => s.field === col.field) + 1;
  }

  getSortDirection(col: GridColumnDef<T>): 'asc' | 'desc' | null {
    const found = this.sortStates().find(s => s.field === col.field);
    return found ? found.dir : null;
  }

  setGroup(state: GridGroupState | null): void {
    this.groupChange.emit({ group: state });
    this.currentPage.set(1);
    this.emitDataState(state);
  }

  toggleGroup(key: string): void {
    const next = new Set(this.collapsedGroups());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.collapsedGroups.set(next);
  }

  hasTreeChildren(row: T): boolean {
    const config = this.treeData();
    if (!config) return false;
    const record = row as Record<string, unknown>;
    const children = record[config.childrenField];
    return (
      (Array.isArray(children) && children.length > 0) ||
      (!!config.hasChildrenField && Boolean(record[config.hasChildrenField]))
    );
  }

  isTreeExpanded(row: T): boolean {
    const config = this.treeData();
    if (!config || !this.hasTreeChildren(row)) return false;
    return this.treeExpansionOverrides().get(this.keyOf(row)) ?? config.expandedByDefault ?? false;
  }

  toggleTreeRow(row: T): void {
    if (!this.hasTreeChildren(row)) return;
    const expanded = !this.isTreeExpanded(row);
    const overrides = new Map(this.treeExpansionOverrides());
    overrides.set(this.keyOf(row), expanded);
    this.treeExpansionOverrides.set(overrides);

    const config = this.treeData();
    const record = row as Record<string, unknown>;
    const children = config ? record[config.childrenField] : undefined;
    if (
      expanded &&
      config?.hasChildrenField &&
      Boolean(record[config.hasChildrenField]) &&
      (!Array.isArray(children) || children.length === 0)
    ) {
      this.treeChildrenRequested.emit(row);
    }
  }

  getTreeLevel(row: T): number {
    return this.treeView().levels.get(this.keyOf(row)) ?? 0;
  }

  getPinnedTopOffset(index: number): number {
    const headerHeight = (this.hasColumnCategories() ? 2 : 1) * 49;
    return headerHeight + index * Math.max(1, this.rowHeight());
  }

  isGroupCollapsed(key: string): boolean {
    return this.collapsedGroups().has(key);
  }

  goPage(page: number): void {
    const safePage = Math.max(1, Math.min(this.totalPages(), page));
    this.currentPage.set(safePage);
    this.pageChange.emit({ page: safePage, pageSize: this.internalPageSize() });
    this.emitDataState();
  }

  changePageSize(size: number): void {
    this.internalPageSize.set(size);
    this.currentPage.set(1);
    this.pageChange.emit({ page: 1, pageSize: size });
    this.emitDataState();
  }

  getColumnDef(field: string | null): GridColumnDef<T> | null {
    if (!field) return null;
    return this.columns().find(c => c.field === field) ?? null;
  }

  contextMenuGroupBy(field: string | null): void {
    if (!field) return;
    const groupState = { field, dir: 'asc' as const };
    this.internalGroupBy.set(groupState);
    this.groupChange.emit({ group: groupState });
    this.emitDataState(groupState);
    this.closeContextMenu();
  }

  contextMenuClearGrouping(): void {
    this.internalGroupBy.set(null);
    this.groupChange.emit({ group: null });
    this.emitDataState(null);
    this.closeContextMenu();
  }

  collapseAllGroups(): void {
    const keys = this.groupedRows().map(g => g.key);
    this.collapsedGroups.set(new Set(keys));
    this.closeContextMenu();
  }

  expandAllGroups(): void {
    this.collapsedGroups.set(new Set());
    this.closeContextMenu();
  }

  contextMenuToggleDetail(row: T): void {
    this.toggleDetail(row);
    this.closeContextMenu();
  }

  expandAllDetails(): void {
    const keys = this.flatRenderedRows().map(r => this.keyOf(r));
    this.expandedRows.set(new Set(keys));
    this.closeContextMenu();
  }

  collapseAllDetails(): void {
    this.expandedRows.set(new Set());
    this.closeContextMenu();
  }

  onRowClick(row: T, index: number): void {
    this.rowClick.emit({ row, index });
  }

  isRowSelected(row: T): boolean {
    return this.selectedRows().has(this.keyOf(row));
  }

  toggleRow(row: T): void {
    const key = this.keyOf(row);
    const next = new Set(this.selectedRows());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.selectedRows.set(next);
    this.selectionAnnouncement.set(this.i18n.grid.selectedRows(next.size));
    this.selectionChange.emit(this.resolveSelectedRows(next));
  }

  toggleAll(): void {
    const next = new Set(this.selectedRows());
    const rows = this.visibleSelectionRows();
    if (this.allSelected()) {
      for (const row of rows) {
        next.delete(this.keyOf(row));
      }
    } else {
      for (const row of rows) {
        next.add(this.keyOf(row));
      }
    }
    this.selectedRows.set(next);
    this.selectionAnnouncement.set(this.i18n.grid.selectedRows(next.size));
    this.selectionChange.emit(this.resolveSelectedRows(next));
  }

  rowSelectionKey(row: T): string {
    return this.keyOf(row);
  }

  toggleDetail(row: T): void {
    const key = this.keyOf(row);
    const next = new Set(this.expandedRows());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.expandedRows.set(next);
  }

  isExpanded(row: T): boolean {
    return this.expandedRows().has(this.keyOf(row));
  }

  beginEdit(row: T, _index: number): void {
    if (!this.editable()) {
      return;
    }

    const key = this.keyOf(row);
    this.editingRowKey.set(key);
    this.editingDraft.set({ ...(row as Record<string, unknown>) });
    this.validationErrors.set({});
  }

  isEditing(row: T): boolean {
    return this.editingRowKey() === this.keyOf(row);
  }

  updateDraft(field: string, value: unknown): void {
    const nextDraft = { ...this.editingDraft(), [field]: value };
    this.editingDraft.set(nextDraft);
    const col = this.columns().find(c => c.field === field);
    const key = this.editingRowKey();
    if (col?.validators?.length && key) {
      const err = validateCellValue(value, nextDraft as T, col);
      const nextErrs = { ...this.validationErrors() };
      if (err) nextErrs[field] = err;
      else delete nextErrs[field];
      this.validationErrors.set(nextErrs);
    }
  }

  getDraftValue(row: T, field: string): unknown {
    if (!this.isEditing(row)) {
      return (row as Record<string, unknown>)[field];
    }

    const draft = this.editingDraft();
    return Object.prototype.hasOwnProperty.call(draft, field) ? draft[field] : (row as Record<string, unknown>)[field];
  }

  getCellValidationError(row: T, field: string): string | null {
    return this.isEditing(row) ? (this.validationErrors()[field] ?? null) : null;
  }

  saveEdit(row: T, index: number): void {
    const rawDraft = this.editingDraft();
    const draft: Record<string, unknown> = { ...rawDraft };
    // Evaluate spreadsheet formulas (e.g. "=salary * 1.1", "=SUM(salary)") before validation
    const allRows = this.effectiveData();
    for (const [field, val] of Object.entries(draft)) {
      if (isFormulaInput(val)) {
        draft[field] = evaluateGridFormula(
          String(val),
          { ...(row as Record<string, unknown>), ...draft } as T,
          allRows
        );
      }
    }
    const errs: Record<string, string> = {};
    const emittedErrors: GridCellValidationError[] = [];
    for (const col of this.columns()) {
      if (!col.editable || !col.validators?.length) continue;
      const val = Object.prototype.hasOwnProperty.call(draft, col.field)
        ? draft[col.field]
        : (row as Record<string, unknown>)[col.field];
      const msg = validateCellValue(val, { ...(row as Record<string, unknown>), ...draft } as T, col);
      if (msg) {
        errs[col.field] = msg;
        emittedErrors.push({ field: col.field, rowIndex: index, message: msg, validator: col.validators[0] });
      }
    }
    if (emittedErrors.length > 0) {
      this.validationErrors.set(errs);
      this.validationError.emit(emittedErrors);
      return;
    }

    const previousSnapshot = { ...(row as Record<string, unknown>) } as T;
    const updated = { ...(row as Record<string, unknown>), ...draft } as T;
    this.editService.pushCommand({
      type: 'cell-edit',
      rowIndex: index,
      previousValue: previousSnapshot,
      newValue: { ...(updated as Record<string, unknown>) },
      row: row as Record<string, unknown>,
    });

    if (this.batchEdit()) {
      const key = this.keyOf(row);
      const nextBatch = new Map(this.batchDirtyMap());
      const existing = nextBatch.get(key);
      const basePrev = existing ? existing.previous : previousSnapshot;
      const dirtyFields = new Set(existing?.dirtyFields ?? []);
      for (const col of this.columns()) {
        if ((basePrev as Record<string, unknown>)[col.field] !== (updated as Record<string, unknown>)[col.field]) {
          dirtyFields.add(col.field);
        }
      }
      if (dirtyFields.size > 0) {
        nextBatch.set(key, { previous: basePrev, current: updated, dirtyFields, index });
      } else {
        nextBatch.delete(key);
      }
      this.batchDirtyMap.set(nextBatch);
    }

    Object.assign(row as Record<string, unknown>, updated);
    this.rowUpdate.emit({ previous: previousSnapshot, updated, index });
    this.cancelEdit();
  }

  commitBatchEdits(): void {
    const map = this.batchDirtyMap();
    if (map.size === 0 || this.validationErrorCount() > 0) return;
    const changeset: GridEditChangeset<T> = {
      added: [],
      updated: [...map.values()].map(entry => ({
        previous: entry.previous,
        current: entry.current,
        dirtyFields: [...entry.dirtyFields],
      })),
      deleted: [],
    };
    this.batchDirtyMap.set(new Map());
    this.batchSave.emit(changeset);
  }

  discardBatchEdits(): void {
    const map = this.batchDirtyMap();
    const rows = this.data();
    for (const entry of map.values()) {
      const match = rows[entry.index] ?? rows.find(r => this.keyOf(r) === this.keyOf(entry.previous));
      if (match) Object.assign(match as Record<string, unknown>, entry.previous);
    }
    this.batchDirtyMap.set(new Map());
    this.validationErrors.set({});
    this.batchDiscard.emit();
  }

  isRowBatchDirty(row: T): boolean {
    return this.batchDirtyMap().has(this.keyOf(row));
  }

  onDensityChange(next: GridDensity): void {
    this.activeDensity.set(next);
    this.densityChange.emit(next);
  }

  dismissGridError(): void {
    this.dismissedErrorText.set(this.errorMessage());
  }

  removeFilterChip(key: string): void {
    if (key === '__search__') {
      this.searchText.set('');
      return;
    }
    if (key === '__expr__') {
      this.onFilterExpressionChange(null);
      return;
    }
    const next = new Map(this.filterStates());
    next.delete(key);
    this.filterStates.set(next);
    this.currentPage.set(1);
    this.filterChange.emit({ filters: Array.from(next.values()) });
    this.emitDataState();
  }

  onHeaderInlineFilter(field: string, value: string): void {
    const next = new Map(this.filterStates());
    const trimmed = value.trim();
    if (!trimmed) {
      next.delete(field);
    } else {
      const col = this.columns().find(c => c.field === field);
      const operator = col?.columnType === 'enum' || col?.columnType === 'boolean' ? 'eq' : 'contains';
      next.set(field, { field, value: trimmed, operator });
    }
    this.filterStates.set(next);
    this.currentPage.set(1);
    this.filterChange.emit({ filters: Array.from(next.values()) });
    this.emitDataState();
  }

  onBulkAction(action: 'export-csv' | 'export-json' | 'delete' | 'clear'): void {
    const selected = this.resolveSelectedRows(this.selectedRows());
    if (action === 'export-csv') {
      this.gridExportService.exportToCsv(selected, this.orderedColumns(), 'grid-selected.csv');
    } else if (action === 'export-json') {
      this.gridExportService.exportToJson(selected, 'grid-selected.json');
    } else if (action === 'clear') {
      this.selectedRows.set(new Set());
      this.selectionChange.emit([]);
    }
    this.bulkAction.emit({ action, rows: selected });
  }

  onSaveViewPreset(name: string): void {
    const id = `view-${Date.now()}`;
    const preset: GridSavedViewPreset = {
      id,
      name,
      state: {
        sortStates: [...this.sortStates()],
        filters: Array.from(this.filterStates().values()),
        searchText: this.searchText(),
        hiddenColumns: Array.from(this.hiddenColumns()),
        columnOrder: [...this.columnOrder()],
        columnPinnedOverrides: { ...this.columnPinnedOverrides() },
        groupBy: this.internalGroupBy(),
      },
    };
    this.savedViews.update(list => [...list, preset]);
    this.activeViewId.set(id);
    this.persistSavedViews();
  }

  onApplyViewPreset(viewId: string): void {
    const preset = this.savedViews().find(v => v.id === viewId);
    if (!preset) return;
    this.sortStates.set([...preset.state.sortStates]);
    this.filterStates.set(new Map(preset.state.filters.map(f => [f.field, f])));
    this.searchText.set(preset.state.searchText);
    this.hiddenColumns.set(new Set(preset.state.hiddenColumns));
    this.columnOrder.set([...preset.state.columnOrder]);
    this.columnPinnedOverrides.set({ ...preset.state.columnPinnedOverrides });
    this.internalGroupBy.set(preset.state.groupBy);
    this.activeViewId.set(viewId);
    this.currentPage.set(1);
    this.emitDataState(preset.state.groupBy);
  }

  onDeleteViewPreset(viewId: string): void {
    this.savedViews.update(list => list.filter(v => v.id !== viewId));
    if (this.activeViewId() === viewId) this.activeViewId.set(null);
    this.persistSavedViews();
  }

  resetGridView(): void {
    this.clearAllFilters();
    this.sortStates.set([]);
    this.hiddenColumns.set(
      new Set(
        this.columns()
          .filter(c => c.hidden)
          .map(c => c.field)
      )
    );
    this.columnOrder.set([]);
    this.columnPinnedOverrides.set({});
    this.internalGroupBy.set(null);
    this.activeViewId.set(null);
    this.currentPage.set(1);
    this.emitDataState(null);
  }

  getConditionalFormatClass(row: T, field: string): string {
    return resolveConditionalFormatClasses(this.getCellValue(row, field), row, field, this.conditionalFormatting());
  }

  onFillHandleMouseDown(event: MouseEvent, row: T, colField: string): void {
    event.preventDefault();
    event.stopPropagation();
    const col = this.columns().find(c => c.field === colField);
    if (!this.editable() || !col?.editable) return;
    this.isFillDragging.set(true);
    this.fillSource = { row, colField, value: (row as Record<string, unknown>)[colField] };
    this.fillPreviewKeys.set(new Set([`${this.keyOf(row)}::${colField}`]));
  }

  private commitFillHandle(): void {
    const src = this.fillSource;
    const keys = this.fillPreviewKeys();
    this.isFillDragging.set(false);
    this.fillSource = null;
    this.fillPreviewKeys.set(new Set());
    if (!src || keys.size <= 1) return;

    const rows = this.renderedRowsList();
    const pasted: PastedCellChange[] = [];
    rows.forEach((row, index) => {
      if (row === src.row) return;
      if (!keys.has(`${this.keyOf(row)}::${src.colField}`)) return;
      const previous = { ...(row as Record<string, unknown>) } as T;
      const oldVal = (row as Record<string, unknown>)[src.colField];
      const updated = { ...previous, [src.colField]: src.value } as T;
      Object.assign(row as Record<string, unknown>, updated);
      this.editService.pushCommand({
        type: 'cell-edit',
        rowIndex: index,
        previousValue: previous,
        newValue: { ...(updated as Record<string, unknown>) },
        row: row as Record<string, unknown>,
      });
      this.rowUpdate.emit({ previous, updated, index });
      pasted.push({
        rowIndex: index,
        field: src.colField,
        previousValue: oldVal,
        newValue: src.value == null ? '' : String(src.value),
      });
    });
    if (pasted.length > 0) this.cellPaste.emit(pasted);
  }

  isFillPreviewCell(row: T, colField: string): boolean {
    return this.fillPreviewKeys().has(`${this.keyOf(row)}::${colField}`);
  }

  private clearSelectedCellRange(): void {
    const start = this.selectedCellStart();
    const end = this.selectedCellEnd();
    if (!start || !end) return;
    const rows = this.renderedRowsList();
    const cols = this.orderedColumns();
    const r0 = rows.indexOf(start.row);
    const r1 = rows.indexOf(end.row);
    const c0 = cols.findIndex(c => c.field === start.colField);
    const c1 = cols.findIndex(c => c.field === end.colField);
    if (r0 < 0 || r1 < 0 || c0 < 0 || c1 < 0) return;

    const minR = Math.min(r0, r1);
    const maxR = Math.max(r0, r1);
    const minC = Math.min(c0, c1);
    const maxC = Math.max(c0, c1);
    const pasted: PastedCellChange[] = [];

    for (let ri = minR; ri <= maxR; ri++) {
      const row = rows[ri];
      const previous = { ...(row as Record<string, unknown>) } as T;
      let changed = false;
      for (let ci = minC; ci <= maxC; ci++) {
        const col = cols[ci];
        if (!col.editable) continue;
        const oldVal = (row as Record<string, unknown>)[col.field];
        (row as Record<string, unknown>)[col.field] = '';
        pasted.push({ rowIndex: ri, field: col.field, previousValue: oldVal, newValue: '' });
        changed = true;
      }
      if (changed) {
        const updated = { ...(row as Record<string, unknown>) } as T;
        this.editService.pushCommand({
          type: 'cell-edit',
          rowIndex: ri,
          previousValue: previous,
          newValue: { ...(updated as Record<string, unknown>) },
          row: row as Record<string, unknown>,
        });
        this.rowUpdate.emit({ previous, updated, index: ri });
      }
    }
    if (pasted.length > 0) this.cellPaste.emit(pasted);
  }

  resolveEmptyTemplate(): TemplateRef<unknown> | null {
    return this.emptyTemplate() ?? this.emptyTemplates?.first?.templateRef ?? null;
  }

  undoEdit(): boolean {
    const cmd = this.editService.undo();
    if (!cmd || cmd.type !== 'cell-edit' || !cmd.row || !cmd.previousValue) return false;
    const currentSnapshot = { ...(cmd.row as Record<string, unknown>) } as T;
    const restored = { ...(cmd.previousValue as Record<string, unknown>) } as T;
    Object.assign(cmd.row, restored);
    this.rowUpdate.emit({ previous: currentSnapshot, updated: restored, index: cmd.rowIndex });
    this.editHistoryChange.emit({ action: 'undo', row: restored, previous: currentSnapshot, index: cmd.rowIndex });
    return true;
  }

  redoEdit(): boolean {
    const cmd = this.editService.redo();
    if (!cmd || cmd.type !== 'cell-edit' || !cmd.row || !cmd.newValue) return false;
    const currentSnapshot = { ...(cmd.row as Record<string, unknown>) } as T;
    const reapplied = { ...(cmd.newValue as Record<string, unknown>) } as T;
    Object.assign(cmd.row, reapplied);
    this.rowUpdate.emit({ previous: currentSnapshot, updated: reapplied, index: cmd.rowIndex });
    this.editHistoryChange.emit({ action: 'redo', row: reapplied, previous: currentSnapshot, index: cmd.rowIndex });
    return true;
  }

  cancelEdit(): void {
    this.editingRowKey.set(null);
    this.editingDraft.set({});
    this.validationErrors.set({});
  }

  getCellValue(row: T, field: string): unknown {
    const col = this.columns().find(c => c.field === field);
    if (col?.valueGetter) {
      return col.valueGetter(row) ?? '';
    }
    return (row as Record<string, unknown>)[field] ?? '';
  }

  resolveHeaderTemplate(column: GridColumnDef<T>): TemplateRef<GridHeaderTemplateContext<T>> | null {
    if (column.headerTemplate) {
      return column.headerTemplate;
    }
    const match = this.headerTemplates?.find(t => t.columnField === column.field);
    if (match) {
      return match.templateRef;
    }
    return this.headerTemplate();
  }

  resolveCellTemplate(column: GridColumnDef<T>): TemplateRef<GridCellTemplateContext<T>> | null {
    if (column.cellTemplate) {
      return column.cellTemplate;
    }
    const match = this.cellTemplates?.find(t => t.columnField === column.field);
    if (match) {
      return match.templateRef;
    }
    return this.cellTemplate();
  }

  resolveEditCellTemplate(column: GridColumnDef<T>): TemplateRef<GridCellTemplateContext<T>> | null {
    if (column.editCellTemplate) {
      return column.editCellTemplate;
    }
    const match = this.editCellTemplates?.find(t => t.columnField === column.field);
    if (match) {
      return match.templateRef;
    }
    return this.editCellTemplate();
  }

  resolveFooterTemplate(column: GridColumnDef<T>): TemplateRef<GridFooterTemplateContext<T>> | null {
    if (column.footerTemplate) {
      return column.footerTemplate;
    }
    const match = this.footerTemplates?.find(t => t.columnField === column.field);
    if (match) {
      return match.templateRef;
    }
    return this.footerTemplate();
  }

  getUpdateDraftCallback(field: string): (val: unknown) => void {
    return (val: unknown) => this.updateDraft(field, val);
  }

  toStringSafe(value: unknown): string {
    return value == null ? '' : String(value);
  }

  highlightSearchText(value: unknown): string {
    return highlightCellSearchHtml(value, this.searchText(), this.showGlobalSearch());
  }

  getKey(row: T, index: number): string {
    const source = row as Record<string, unknown>;
    return String(source['id'] ?? source['key'] ?? index);
  }

  hasGrouping(): boolean {
    return this.internalGroupBy() !== null;
  }

  private paginateRows(rows: T[]): T[] {
    if (this.pagingMode() === 'server') {
      return rows;
    }

    const pageSize = Math.max(1, this.internalPageSize());
    const start = (this.currentPage() - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }

  private compareValues(left: unknown, right: unknown): number {
    return compareGridValues(left, right);
  }

  private visibleSelectionRows(): T[] {
    if (this.groupedRows().length > 0) {
      const rows: T[] = [];
      for (const group of this.groupedRows()) {
        if (!this.isGroupCollapsed(group.key)) {
          rows.push(...group.items);
        }
      }
      return rows;
    }

    return this.flatRenderedRows();
  }

  private resolveSelectedRows(selection: Set<string>): T[] {
    const source = this.data();
    return source.filter(row => selection.has(this.keyOf(row)));
  }

  private keyOf(row: T): string {
    const source = row as Record<string, unknown>;
    return String(source['id'] ?? source['key'] ?? JSON.stringify(row));
  }

  private emitDataState(overrideGroup?: GridGroupState | null): void {
    this.dataStateChange.emit({
      page: this.currentPage(),
      pageSize: this.internalPageSize(),
      sort: this.sortState(),
      filters: this.activeFilters(),
      group: overrideGroup === undefined ? this.internalGroupBy() : overrideGroup,
      sorts: this.sortStates(),
      filterExpression: this.internalFilterExpression(),
    });
  }

  onCellClick(row: T, colField: string, event?: MouseEvent): void {
    if (!this.keyboardNavigation()) return;
    this.focusCell(row, colField);
    this.focusedCellEditActive.set(this.isEditing(row));
    (event?.currentTarget as HTMLElement | null)?.focus();
  }

  @HostListener('keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f' && this.showFindReplace()) {
      event.preventDefault();
      this.isFindOpen.set(true);
      return;
    }
    if (!this.keyboardNavigation()) return;
    handleGridCellKeyDown(event, {
      grid: this.elementRef.nativeElement as HTMLElement,
      focusedCell: this.focusedCell(),
      focusedCellEditActive: this.focusedCellEditActive(),
      editable: this.editable(),
      rows: this.flatRenderedRows(),
      cols: this.orderedColumns(),
      focusCell: (row, colField, extendSelection) => this.focusCell(row, colField, extendSelection),
      clearFocusedCell: () => this.focusedCell.set(null),
      setEditActive: active => this.focusedCellEditActive.set(active),
      beginEdit: (row, rowIndex) => this.beginEdit(row, rowIndex),
      saveEdit: (row, rowIndex) => this.saveEdit(row, rowIndex),
      cancelEdit: () => this.cancelEdit(),
      updateDraft: (field, value) => this.updateDraft(field, value),
    });
  }

  private focusCell(row: T, colField: string, extendSelection = false): void {
    if (extendSelection && this.cellSelection()) {
      if (!this.selectedCellStart()) {
        const anchor = this.focusedCell() ?? { row, colField };
        this.selectedCellStart.set(anchor);
      }
      this.selectedCellEnd.set({ row, colField });
      this.cellSelectionChange.emit({
        start: this.selectedCellStart()!,
        end: { row, colField },
      });
    }
    this.focusedCell.set({ row, colField });
    setTimeout(() => {
      const focusedCell = this.elementRef.nativeElement.querySelector('.grid-td.cell-focused') as HTMLElement | null;
      focusedCell?.focus();
    }, 0);
  }

  getCellRowSpan(row: T, colField: string, rowIndex: number, groupItems?: T[]): number {
    const col = this.columns().find(c => c.field === colField);
    if (!col || !col.mergeRows) return 1;
    const items = groupItems ? groupItems : this.flatRenderedRows();
    return computeColumnRowSpan(items, rowIndex, item => this.getCellValue(item, colField));
  }

  isGroupAllSelected(group: GridGroupResult<T>): boolean {
    const rows = group.items;
    if (rows.length === 0) return false;
    const selected = this.selectedRows();
    return rows.every(row => selected.has(this.keyOf(row)));
  }

  toggleGroupSelection(group: GridGroupResult<T>, event: Event): void {
    event.stopPropagation();
    const checked = (event.target as HTMLInputElement).checked;
    const selected = new Set(this.selectedRows());
    group.items.forEach(row => {
      const key = this.keyOf(row);
      if (checked) {
        selected.add(key);
      } else {
        selected.delete(key);
      }
    });
    this.selectedRows.set(selected);
    this.selectionChange.emit(this.resolveSelectedRows(selected));
  }

  getGroupAggregationValue(group: GridGroupResult<T>, col: GridColumnDef<T>): string {
    return computeColumnAggregateText(group.items, col);
  }

  // ─── Enterprise Paid-Tier Feature APIs ──────────────────────────────────
  readonly effectiveData = computed<T[]>(() => this.transactionDataOverride() ?? this.data());

  readonly effectiveGroupFields = computed<string[]>(() => {
    const internal = this.activeGroupFields();
    if (internal.length) return internal;
    const ext = this.groupByFields();
    return ext.length ? ext : [];
  });

  readonly multiGroupChips = computed(() =>
    this.effectiveGroupFields().map(field => ({ field, title: this.getColumnTitle(field) }))
  );

  readonly multiGroupNodes = computed<GridMultiGroupNode<T>[]>(() => {
    const fields = this.effectiveGroupFields();
    if (fields.length < 2) return [];
    return buildMultiLevelGroups(this.clientSortedData(), fields, this.columns(), (row, field) =>
      this.getCellValue(row, field)
    );
  });

  readonly allMultiGroupRows = computed<GridFlatGroupRow<T>[]>(() => {
    const nodes = this.multiGroupNodes();
    if (!nodes.length) return [];
    return flattenGroupNodes(nodes, this.collapsedMultiGroupKeys());
  });

  readonly flatMultiGroupRows = computed<GridFlatGroupRow<T>[]>(() => {
    const all = this.allMultiGroupRows();
    if (!all.length || this.pagingMode() === 'server') return all;
    const pageSize = Math.max(1, this.internalPageSize());
    const start = (this.currentPage() - 1) * pageSize;
    return all.slice(start, start + pageSize);
  });

  removeGroupField(field: string): void {
    const next = this.effectiveGroupFields().filter(f => f !== field);
    this.activeGroupFields.set(next);
    this.currentPage.set(1);
    this.groupByFieldsChange.emit(next);
    if (next.length === 1) {
      this.internalGroupBy.set({ field: next[0], dir: 'asc' });
    } else if (next.length === 0) {
      this.internalGroupBy.set(null);
    }
    this.emitDataState();
  }

  toggleMultiGroup(key: string): void {
    const next = new Set(this.collapsedMultiGroupKeys());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.collapsedMultiGroupKeys.set(next);
  }

  expandAllMultiGroups(): void {
    this.collapsedMultiGroupKeys.set(new Set());
  }

  collapseAllMultiGroups(): void {
    this.collapsedMultiGroupKeys.set(new Set(collectAllGroupKeys(this.multiGroupNodes())));
  }

  /** Imperative high-frequency delta transaction API with optional cell change flashing. */
  applyTransaction(transaction: GridRowTransaction<T>): void {
    const result = applyRowTransaction(this.effectiveData(), transaction, this.rowIdField());
    this.transactionDataOverride.set(result.rows);
    if (this.enableCellChangeFlash() && result.flashes.size > 0) {
      this.cellFlashMap.set(result.flashes);
      if (this.flashTimer) clearTimeout(this.flashTimer);
      this.flashTimer = setTimeout(() => this.cellFlashMap.set(new Map()), 950);
    }
    this.transactionApplied.emit({
      data: result.rows,
      addedCount: result.addedCount,
      updatedCount: result.updatedCount,
      removedCount: result.removedCount,
    });
  }

  getCellFlashClass(row: T, field: string): string {
    if (!this.enableCellChangeFlash()) return '';
    const id = String((row as Record<string, unknown>)[this.rowIdField()] ?? this.keyOf(row));
    const dir = this.cellFlashMap().get(`${id}::${field}`);
    return dir ? `cell-flash-${dir}` : '';
  }

  getDistinctValueCounts(field: string): ReadonlyMap<string, number> {
    const counts = new Map<string, number>();
    for (const row of this.effectiveData()) {
      const val = (row as Record<string, unknown>)[field];
      const key = val == null || val === '' ? '(Blank)' : String(val);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }

  autoSizeAllColumns(): void {
    const next: Record<string, number> = {};
    for (const col of this.orderedColumns()) {
      next[col.field] = computeAutoColumnWidth(this.clientFilteredData(), col, (row, field) =>
        this.getCellValue(row, field)
      );
    }
    this.columnWidths.set(next);
  }

  getCellNote(row: T, field: string): string {
    return this.cellNotesMap().get(`${this.keyOf(row)}::${field}`) ?? '';
  }

  openCellNotePopover(row?: T | null, field?: string | null): void {
    const menu = this.activeContextMenu();
    const targetRow = row ?? menu?.row ?? null;
    const targetField = field ?? menu?.colField ?? null;
    if (!targetRow || !targetField) return;
    this.activeNotePopover.set({
      row: targetRow,
      field: targetField,
      top: Math.min(window.innerHeight - 190, menu?.y ?? 140),
      left: Math.min(window.innerWidth - 280, menu?.x ?? 180),
    });
    this.closeContextMenu();
  }

  saveCellNote(note: string): void {
    const pop = this.activeNotePopover();
    if (!pop) return;
    const rowKey = this.keyOf(pop.row);
    const mapKey = `${rowKey}::${pop.field}`;
    const next = new Map(this.cellNotesMap());
    if (note) next.set(mapKey, note);
    else next.delete(mapKey);
    this.cellNotesMap.set(next);
    this.persistCellNotes();
    this.cellNoteChange.emit({ rowKey, field: pop.field, note, row: pop.row });
    this.activeNotePopover.set(null);
  }

  getBatchDiffTooltip(row: T, field: string): string | null {
    const entry = this.batchDirtyMap().get(this.keyOf(row));
    if (!entry || !entry.dirtyFields.has(field)) return null;
    const prev = (entry.previous as Record<string, unknown>)[field];
    const curr = (entry.current as Record<string, unknown>)[field];
    return `Changed: ${prev ?? '(empty)'} → ${curr ?? '(empty)'}`;
  }

  // Find & Replace (searches across ALL filtered rows and jumps pages to active match)
  readonly findMatches = computed<GridFindMatch[]>(() => {
    const q = this.findQuery().trim().toLowerCase();
    if (!q) return [];
    const matches: GridFindMatch[] = [];
    const rows = this.clientSortedData();
    const cols = this.orderedColumns();
    rows.forEach((row, rowIndex) => {
      for (const col of cols) {
        const val = String(this.getCellValue(row, col.field) ?? '');
        if (val.toLowerCase().includes(q)) {
          matches.push({ rowIndex, field: col.field, value: val });
        }
      }
    });
    return matches;
  });

  isActiveFindMatch(pageRowIndex: number, field: string): boolean {
    const matches = this.findMatches();
    if (!matches.length) return false;
    const globalRowIndex =
      this.pagingMode() === 'server'
        ? pageRowIndex
        : (this.currentPage() - 1) * Math.max(1, this.internalPageSize()) + pageRowIndex;
    const active = matches[this.findActiveIndex() % matches.length];
    return active?.rowIndex === globalRowIndex && active?.field === field;
  }

  private jumpToActiveFindMatch(): void {
    const matches = this.findMatches();
    if (!matches.length || this.pagingMode() === 'server') return;
    const active = matches[this.findActiveIndex() % matches.length];
    const targetPage = Math.floor(active.rowIndex / Math.max(1, this.internalPageSize())) + 1;
    if (targetPage !== this.currentPage()) {
      this.currentPage.set(targetPage);
    }
  }

  highlightFindText(value: unknown): string {
    return highlightCellSearchHtml(value, this.findQuery(), this.isFindOpen() && !!this.findQuery().trim());
  }

  findNext(): void {
    const total = this.findMatches().length;
    if (!total) return;
    this.findActiveIndex.update(i => (i + 1) % total);
    this.jumpToActiveFindMatch();
  }

  findPrev(): void {
    const total = this.findMatches().length;
    if (!total) return;
    this.findActiveIndex.update(i => (i - 1 + total) % total);
    this.jumpToActiveFindMatch();
  }

  replaceCurrentFindMatch(replacement: string): void {
    const matches = this.findMatches();
    if (!matches.length || !this.editable()) return;
    const target = matches[this.findActiveIndex() % matches.length];
    const row = this.clientSortedData()[target.rowIndex];
    if (!row) return;
    const q = this.findQuery().trim();
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const prev = { ...(row as Record<string, unknown>) } as T;
    const nextVal = target.value.replace(regex, replacement);
    const updated = { ...(row as Record<string, unknown>), [target.field]: nextVal } as T;
    this.rowUpdate.emit({ previous: prev, updated, index: target.rowIndex });
    this.findNext();
  }

  replaceAllFindMatches(replacement: string): void {
    const matches = this.findMatches();
    if (!matches.length || !this.editable()) return;
    const q = this.findQuery().trim();
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const rows = [...this.clientSortedData()];
    for (const m of matches) {
      const row = rows[m.rowIndex];
      if (!row) continue;
      const prev = { ...(row as Record<string, unknown>) } as T;
      const nextVal = String(this.getCellValue(row, m.field) ?? '').replace(regex, replacement);
      const updated = { ...(row as Record<string, unknown>), [m.field]: nextVal } as T;
      this.rowUpdate.emit({ previous: prev, updated, index: m.rowIndex });
    }
    this.findActiveIndex.set(0);
  }

  // Range Charts (respects dragged cell-selection range or selected rows, with multi-series support)
  private resolveRangeChartRows(): T[] {
    const start = this.selectedCellStart();
    const end = this.selectedCellEnd();
    if (start && end && start.row !== end.row) {
      const all = this.flatRenderedRows();
      const i1 = all.indexOf(start.row);
      const i2 = all.indexOf(end.row);
      if (i1 !== -1 && i2 !== -1) {
        return all.slice(Math.min(i1, i2), Math.max(i1, i2) + 1).slice(0, 14);
      }
    }
    const selected = this.resolveSelectedRows(this.selectedRows());
    return (selected.length ? selected : this.clientFilteredData()).slice(0, 14);
  }

  readonly rangeChartSeries = computed<GridChartSeries[]>(() => {
    const sourceRows = this.resolveRangeChartRows();
    const cols = this.orderedColumns();
    const labelCol = cols.find(c => c.columnType !== 'number' && c.columnType !== 'sparkline') ?? cols[0];
    if (!labelCol || !sourceRows.length) return [];
    const numericCols = cols
      .filter(
        c =>
          c.columnType !== 'sparkline' &&
          c.field !== labelCol.field &&
          (c.columnType === 'number' ||
            sourceRows.some(r => {
              const v = this.getCellValue(r, c.field);
              return typeof v === 'number' && Number.isFinite(v);
            }))
      )
      .slice(0, 4);
    return numericCols.map(nc => ({
      name: nc.title,
      data: sourceRows.map(r => ({
        label: String(this.getCellValue(r, labelCol.field) ?? ''),
        value: Number(this.getCellValue(r, nc.field)) || 0,
      })),
    }));
  });

  readonly rangeChartData = computed<GridChartDatum[]>(() => {
    const series = this.rangeChartSeries();
    return series.length > 0 ? series[0].data : [];
  });

  readonly effectivePivotConfig = computed<GridPivotConfig>(() => {
    const cfg = this.pivotConfig();
    if (cfg) return cfg;
    const cols = this.columns();
    const sample = this.clientFilteredData().slice(0, 200);
    const dimCandidates = cols.filter(c => c.columnType !== 'number' && c.columnType !== 'sparkline');
    const preferred = dimCandidates.filter(c => c.groupable || c.columnType === 'enum');
    const pool = preferred.length >= 2 ? preferred : dimCandidates;
    const ranked = [...pool].sort((a, b) => {
      const cardA = new Set(sample.map(r => String(this.getCellValue(r, a.field) ?? ''))).size;
      const cardB = new Set(sample.map(r => String(this.getCellValue(r, b.field) ?? ''))).size;
      return cardA - cardB;
    });
    const numCol =
      cols.find(c => c.aggregation === 'sum' || c.aggregation === 'avg')?.field ??
      cols.find(c => c.columnType === 'number' && c.field !== 'id')?.field ??
      cols.find(c => c.columnType === 'number')?.field ??
      cols[0]?.field ??
      'value';
    return {
      rows: ranked[0] ? [ranked[0].field] : [],
      columns: ranked[1] ? [ranked[1].field] : [],
      values: [{ field: numCol, label: this.getColumnTitle(numCol), aggregate: 'sum' }],
    };
  });

  readonly pivotRowsInput = computed(() => this.clientFilteredData() as unknown as Record<string, unknown>[]);

  // Export & Import Polish
  exportSelectedToCsv(): void {
    const selected = this.resolveSelectedRows(this.selectedRows());
    if (!selected.length) return;
    this.exportProgress.set({ active: true, percent: 50, label: `Exporting ${selected.length} rows…` });
    this.gridExportService.exportToCsv(selected, this.orderedColumns(), 'grid-selected.csv');
    setTimeout(() => this.exportProgress.set({ active: false, percent: 100, label: '' }), 400);
  }

  printGrid(): void {
    const selected = this.resolveSelectedRows(this.selectedRows());
    const rows = selected.length ? selected : this.clientSortedData();
    this.gridExportService.printTable(rows, this.orderedColumns(), this.i18n.grid.dataGrid, this.internalGroupBy());
  }

  onImportComplete(event: GridImportEvent<T>): void {
    this.isImportWizardOpen.set(false);
    this.rowsImport.emit(event);
    if (event.rows.length) {
      this.applyTransaction({ add: event.rows });
    }
  }

  // Dynamic colSpan & custom row heights
  getCellColSpan(row: T, col: GridColumnDef<T>, index: number): number {
    if (!col.colSpan) return 1;
    const span = col.colSpan({ row, value: this.getCellValue(row, col.field), column: col, index });
    return Math.max(1, span);
  }

  isCellCoveredByColSpan(row: T, colIndex: number, rowIndex: number): boolean {
    const cols = this.displayedColumns();
    for (let i = 0; i < colIndex; i++) {
      const span = this.getCellColSpan(row, cols[i], rowIndex);
      if (i + span > colIndex) return true;
    }
    return false;
  }

  getCustomRowHeight(row: T, index: number): number | null {
    const fn = this.getRowHeight();
    return fn ? fn(row, index) : null;
  }
}
