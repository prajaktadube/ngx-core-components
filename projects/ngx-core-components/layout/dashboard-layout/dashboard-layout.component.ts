import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  AfterViewInit,
  ViewChild,
  input,
  signal,
  output,
  computed,
  effect,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DEFAULT_EN_I18N, NgxCoreI18nService } from 'ngx-core-components/i18n';
import {
  DashboardBreakpoint,
  DashboardItem,
  DashboardLayoutChangeEvent,
  DashboardLayoutPreset,
  DashboardPanelActionEvent,
} from './models';
import {
  compactLayoutVertically,
  computeResponsiveItems,
  detectBreakpoint,
  resolveCollisions,
} from './dashboard-layout.util';

@Component({
  selector: 'ngx-dashboard-layout',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #wrapperEl
      class="ngx-dashboard-wrapper"
      [class.dark]="theme() === 'dark'"
      [class.has-maximized]="hasMaximizedPanel()"
      [class.bp-tablet]="activeBreakpoint() === 'tablet'"
      [class.bp-mobile]="activeBreakpoint() === 'mobile'"
    >
      @if (showToolbar()) {
        <div class="dashboard-toolbar" role="toolbar" [attr.aria-label]="i18n().layoutToolbar">
          <div class="toolbar-left">
            <span class="bp-badge">{{ activeBreakpoint() }} · {{ effectiveColumns() }} cols</span>
            @if (autoCompact()) {
              <button type="button" class="tb-btn" (click)="compactNow()">⇪ Compact</button>
            }
            <button
              type="button"
              class="tb-btn"
              [disabled]="!canUndo()"
              (click)="undo()"
              [title]="i18n().undo + ' (Ctrl+Z)'"
            >
              ↶ {{ i18n().undo }}
            </button>
            <button
              type="button"
              class="tb-btn"
              [disabled]="!canRedo()"
              (click)="redo()"
              [title]="i18n().redo + ' (Ctrl+Y)'"
            >
              ↷ {{ i18n().redo }}
            </button>
          </div>
          <div class="toolbar-right">
            @if (availableWidgets().length > 0 || closedWidgets().length > 0) {
              <button type="button" class="tb-btn primary" (click)="paletteOpen.set(!paletteOpen())">
                + {{ i18n().widgetPalette }} ({{ addableWidgets().length }})
              </button>
            }
            @if (storageKey()) {
              <input
                type="text"
                class="preset-input"
                [placeholder]="i18n().savePreset + '...'"
                [value]="presetName()"
                (input)="presetName.set($any($event.target).value)"
              />
              <button type="button" class="tb-btn" [disabled]="!presetName().trim()" (click)="savePreset()">
                {{ i18n().savePreset }}
              </button>
              @if (presets().length > 0) {
                <select
                  class="preset-select"
                  [attr.aria-label]="i18n().presets"
                  (change)="loadPreset($any($event.target).value); $any($event.target).value = ''"
                >
                  <option value="">{{ i18n().presets }} ({{ presets().length }})</option>
                  @for (p of presets(); track p.id) {
                    <option [value]="p.id">{{ p.name }}</option>
                  }
                </select>
              }
              <button type="button" class="tb-btn" (click)="resetLayout()">↺ {{ i18n().resetLayout }}</button>
            }
          </div>
        </div>
      }

      @if (paletteOpen()) {
        <div class="widget-palette-drawer" role="region" [attr.aria-label]="i18n().widgetPalette">
          <div class="palette-head">
            <strong>{{ i18n().widgetPalette }}</strong>
            <button type="button" class="tb-btn" (click)="paletteOpen.set(false)">{{ i18n().close }}</button>
          </div>
          @if (addableWidgets().length === 0) {
            <p class="palette-empty">All available widgets are already on the dashboard.</p>
          } @else {
            <div class="palette-grid">
              @for (w of addableWidgets(); track w.id) {
                <div class="palette-card">
                  <div>
                    <strong>{{ w.title }}</strong>
                    <small>{{ w.category || 'general' }} · {{ w.colSpan }}×{{ w.rowSpan }}</small>
                  </div>
                  <button type="button" class="tb-btn primary" (click)="addWidget(w)">+ Add</button>
                </div>
              }
            </div>
          }
        </div>
      }

      @if (hasMaximizedPanel()) {
        <div class="maximized-backdrop" role="presentation" (click)="restoreMaximized()"></div>
      }

      <div
        class="ngx-dashboard-grid"
        [style.grid-template-columns]="'repeat(' + effectiveColumns() + ', 1fr)'"
        [style.grid-auto-rows]="rowHeight()"
        (dragover)="onDragOverGrid($event)"
        (drop)="onDrop($event)"
      >
        <!-- Background grid cells for drop snapping guide -->
        @if (isDragging() && activeBreakpoint() === 'desktop') {
          <div class="grid-background-overlay">
            @for (cell of bgCells(); track cell.key) {
              <div
                class="bg-cell-target"
                [style.grid-column-start]="cell.col + 1"
                [style.grid-row-start]="cell.row + 1"
                (dragover)="onDragOverCell($event)"
                (dragenter)="onDragEnterCell($event, cell.col, cell.row)"
              ></div>
            }
          </div>

          @if (dragPlaceholder(); as placeholder) {
            <div
              class="drag-placeholder-indicator"
              [style.grid-column-start]="placeholder.col + 1"
              [style.grid-column-end]="placeholder.col + 1 + placeholder.colSpan"
              [style.grid-row-start]="placeholder.row + 1"
              [style.grid-row-end]="placeholder.row + 1 + placeholder.rowSpan"
            >
              <div class="placeholder-inner"></div>
            </div>
          }
        }

        <!-- Active Dashboard Cards -->
        @for (item of displayItems(); track item.id) {
          <div
            class="dashboard-panel-card"
            [class.maximized]="item.maximized"
            [class.collapsed]="item.collapsed"
            [class.dragging-active]="activeDraggingId() === item.id"
            [style.grid-column-start]="item.maximized ? null : item.col + 1"
            [style.grid-column-end]="item.maximized ? null : item.col + 1 + item.colSpan"
            [style.grid-row-start]="item.maximized ? null : item.row + 1"
            [style.grid-row-end]="item.maximized ? null : item.row + 1 + item.rowSpan"
            [attr.draggable]="
              allowDragging() &&
              activeBreakpoint() === 'desktop' &&
              item.draggable !== false &&
              !item.maximized &&
              !item.collapsed
                ? 'true'
                : 'false'
            "
            (dragstart)="onDragStart($event, item)"
            (dragend)="onDragEnd()"
          >
            <div
              class="panel-header"
              [class.draggable-handle]="
                allowDragging() &&
                activeBreakpoint() === 'desktop' &&
                item.draggable !== false &&
                !item.maximized &&
                !item.collapsed
              "
            >
              <div class="panel-title-group">
                <span class="panel-icon-dot" [style.background-color]="getCategoryColor(item.category)"></span>
                <span class="panel-title" [title]="item.title">{{ item.title }}</span>
              </div>

              <div class="panel-actions" role="presentation" (click)="$event.stopPropagation()">
                <button
                  class="action-btn"
                  type="button"
                  (click)="emitPanelAction(item, 'settings')"
                  title="Panel Settings"
                >
                  ⚙️
                </button>
                <button
                  class="action-btn"
                  type="button"
                  (click)="toggleCollapse(item)"
                  [title]="item.collapsed ? 'Expand Content' : 'Collapse Content'"
                >
                  {{ item.collapsed ? '▼' : '▲' }}
                </button>
                <button
                  class="action-btn"
                  type="button"
                  (click)="toggleMaximize(item)"
                  [title]="item.maximized ? 'Restore View (Esc)' : 'Maximize Fullscreen'"
                >
                  {{ item.maximized ? '🗗' : '🗖' }}
                </button>
                <button class="action-btn close-btn" type="button" (click)="closePanel(item)" title="Remove Panel">
                  ✕
                </button>
              </div>
            </div>

            <div class="panel-content-body">
              <ng-content [select]="'[panel-id=' + item.id + ']'"></ng-content>
              <div class="fallback-placeholder">
                <span class="fallback-icon">▦</span>
                <h4>{{ item.title }}</h4>
                <p>
                  {{
                    item.description ||
                      'Provide a matching projection container with attribute panel-id="' + item.id + '"'
                  }}
                </p>
              </div>
            </div>

            @if (
              allowResizing() &&
              activeBreakpoint() === 'desktop' &&
              item.resizable !== false &&
              !item.maximized &&
              !item.collapsed
            ) {
              <div class="resize-handle" (mousedown)="onResizeStart($event, item)">
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <path
                    d="M10,0 L0,10 M10,4 L4,10 M10,8 L8,10"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    fill="none"
                    opacity="0.35"
                  ></path>
                </svg>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }
      .ngx-dashboard-wrapper {
        position: relative;
        width: 100%;
        height: 100%;
        background: var(--bg-primary, #f8fafc);
        padding: 16px;
        box-sizing: border-box;
        overflow-y: auto;
      }
      .ngx-dashboard-wrapper.dark {
        background: #0f172a;
        color: #f1f5f9;
      }
      .dashboard-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
        padding: 8px 12px;
        border-radius: 10px;
        background: #ffffff;
        border: 1px solid var(--border-color, #e2e8f0);
      }
      .ngx-dashboard-wrapper.dark .dashboard-toolbar {
        background: #1e293b;
        border-color: #334155;
      }
      .toolbar-left,
      .toolbar-right {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .bp-badge {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 4px 8px;
        border-radius: 99px;
        background: rgba(79, 70, 229, 0.1);
        color: #4f46e5;
      }
      .tb-btn {
        padding: 5px 10px;
        border-radius: 7px;
        border: 1px solid var(--border-color, #cbd5e1);
        background: var(--bg-primary, #ffffff);
        color: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .tb-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .tb-btn.primary {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .preset-input,
      .preset-select {
        height: 30px;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 7px;
        padding: 0 8px;
        font-size: 12px;
        background: var(--bg-primary, #ffffff);
        color: inherit;
      }
      .ngx-dashboard-wrapper.dark :is(.tb-btn:not(.primary), .preset-input, .preset-select) {
        background: #0f172a;
        border-color: #475569;
      }
      .widget-palette-drawer {
        margin-bottom: 14px;
        padding: 12px;
        border-radius: 10px;
        background: #ffffff;
        border: 1px solid var(--border-color, #cbd5e1);
        box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
      }
      .ngx-dashboard-wrapper.dark .widget-palette-drawer {
        background: #1e293b;
        border-color: #475569;
      }
      .palette-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }
      .palette-empty {
        margin: 0;
        font-size: 12px;
        color: #64748b;
      }
      .palette-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
        gap: 8px;
      }
      .palette-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid var(--border-color, #e2e8f0);
      }
      .palette-card strong {
        display: block;
        font-size: 12.5px;
      }
      .palette-card small {
        font-size: 11px;
        color: #64748b;
      }
      .ngx-dashboard-grid {
        position: relative;
        display: grid;
        gap: 16px;
        width: 100%;
      }
      .grid-background-overlay {
        position: absolute;
        inset: 0;
        display: grid;
        grid-template-columns: inherit;
        grid-auto-rows: inherit;
        gap: inherit;
        pointer-events: none;
        z-index: 1;
      }
      .bg-cell-target {
        border: 1px dashed var(--border-color, #cbd5e1);
        border-radius: 8px;
        background: rgba(148, 163, 184, 0.04);
        pointer-events: auto;
      }
      .drag-placeholder-indicator {
        z-index: 2;
        pointer-events: none;
      }
      .placeholder-inner {
        width: 100%;
        height: 100%;
        border-radius: 10px;
        border: 2px dashed #4f46e5;
        background: rgba(79, 70, 229, 0.08);
      }
      .maximized-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        z-index: 1190;
      }
      .dashboard-panel-card {
        position: relative;
        display: flex;
        flex-direction: column;
        background: #ffffff;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
        overflow: hidden;
        z-index: 3;
      }
      .ngx-dashboard-wrapper.dark .dashboard-panel-card {
        background: #1e293b;
        border-color: #334155;
      }
      .dashboard-panel-card.dragging-active {
        opacity: 0.45;
      }
      .dashboard-panel-card.maximized {
        position: fixed;
        inset: 18px;
        z-index: 1200;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.35);
      }
      .dashboard-panel-card.collapsed .panel-content-body {
        display: none;
      }
      .panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        border-bottom: 1px solid var(--border-color, #e2e8f0);
        background: var(--border-light, #f8fafc);
        gap: 8px;
      }
      .ngx-dashboard-wrapper.dark .panel-header {
        background: #0f172a;
        border-bottom-color: #334155;
      }
      .panel-header.draggable-handle {
        cursor: grab;
      }
      .panel-title-group {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .panel-icon-dot {
        width: 8px;
        height: 8px;
        border-radius: 99px;
        flex-shrink: 0;
      }
      .panel-title {
        font-size: 13px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .panel-actions {
        display: inline-flex;
        gap: 3px;
      }
      .action-btn {
        border: none;
        background: transparent;
        color: inherit;
        cursor: pointer;
        padding: 4px 6px;
        border-radius: 6px;
        font-size: 12px;
      }
      .action-btn:hover {
        background: rgba(148, 163, 184, 0.2);
      }
      .action-btn.close-btn:hover {
        background: rgba(239, 68, 68, 0.14);
        color: #ef4444;
      }
      .panel-content-body {
        flex: 1;
        padding: 14px;
        overflow: auto;
        position: relative;
      }
      .fallback-placeholder {
        text-align: center;
        padding: 16px;
        color: #64748b;
        font-size: 12px;
      }
      .fallback-icon {
        font-size: 20px;
        opacity: 0.5;
      }
      .panel-content-body:has([panel-id]) .fallback-placeholder {
        display: none;
      }
      .resize-handle {
        position: absolute;
        right: 2px;
        bottom: 2px;
        width: 14px;
        height: 14px;
        cursor: nwse-resize;
        display: flex;
        align-items: flex-end;
        justify-content: flex-end;
      }
    `,
  ],
})
export class DashboardLayoutComponent implements AfterViewInit, OnDestroy {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(() => this.i18nService.translations().dashboard ?? DEFAULT_EN_I18N.dashboard!);
  @ViewChild('wrapperEl') wrapperEl?: ElementRef<HTMLDivElement>;

  items = input<DashboardItem[]>([]);
  columns = input<number>(12);
  rowHeight = input<string>('150px');
  theme = input<'light' | 'dark'>('light');
  allowDragging = input<boolean>(true);
  allowResizing = input<boolean>(true);
  responsive = input<boolean>(true);
  autoCompact = input<boolean>(true);
  showToolbar = input<boolean>(true);
  storageKey = input<string>('');
  availableWidgets = input<DashboardItem[]>([]);

  layoutChange = output<DashboardLayoutChangeEvent>();
  panelAction = output<DashboardPanelActionEvent>();
  breakpointChange = output<DashboardBreakpoint>();

  readonly itemsState = signal<DashboardItem[]>([]);
  readonly closedWidgets = signal<DashboardItem[]>([]);
  readonly activeBreakpoint = signal<DashboardBreakpoint>('desktop');
  readonly paletteOpen = signal(false);
  readonly presetName = signal('');
  readonly presets = signal<DashboardLayoutPreset[]>([]);

  readonly isDragging = signal(false);
  readonly activeDraggingId = signal<string | null>(null);
  readonly dragPlaceholder = signal<{ col: number; row: number; colSpan: number; rowSpan: number } | null>(null);

  private readonly historyStack = signal<DashboardItem[][]>([]);
  private readonly historyCursor = signal<number>(-1);
  private resizeObserver?: ResizeObserver;
  private loadedStorageKey = '';

  readonly canUndo = computed(() => this.historyCursor() > 0);
  readonly canRedo = computed(() => this.historyCursor() < this.historyStack().length - 1);
  readonly hasMaximizedPanel = computed(() => this.itemsState().some(it => it.maximized));

  readonly effectiveColumns = computed(() => {
    const bp = this.activeBreakpoint();
    if (!this.responsive() || bp === 'desktop') return this.columns();
    if (bp === 'mobile') return 1;
    return Math.min(6, this.columns());
  });

  readonly displayItems = computed(() => {
    const raw = this.itemsState();
    if (!this.responsive()) return raw;
    return computeResponsiveItems(raw, this.activeBreakpoint(), this.columns());
  });

  readonly addableWidgets = computed(() => {
    const activeIds = new Set(this.itemsState().map(it => it.id));
    const map = new Map<string, DashboardItem>();
    for (const w of [...this.closedWidgets(), ...this.availableWidgets()]) {
      if (!activeIds.has(w.id) && !map.has(w.id)) map.set(w.id, w);
    }
    return Array.from(map.values());
  });

  readonly bgCells = computed(() => {
    const cols = this.columns();
    const maxRow = this.itemsState().reduce((m, it) => Math.max(m, it.row + it.rowSpan), 4) + 2;
    const cells: { key: string; col: number; row: number }[] = [];
    for (let r = 0; r < maxRow; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push({ key: `${r}-${c}`, col: c, row: r });
      }
    }
    return cells;
  });

  constructor() {
    effect(() => {
      const incoming = this.items().map(it => ({ ...it }));
      const sKey = this.storageKey().trim();
      if (sKey && sKey !== this.loadedStorageKey && typeof localStorage !== 'undefined') {
        this.loadedStorageKey = sKey;
        this.loadPresetsFromStorage(sKey);
        try {
          const saved = localStorage.getItem(`ngx-dashboard-layout:${sKey}`);
          if (saved) {
            const parsed = JSON.parse(saved) as DashboardItem[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              this.itemsState.set(parsed);
              this.resetHistory(parsed);
              return;
            }
          }
        } catch {
          // Ignore storage errors
        }
      }
      this.itemsState.set(incoming);
      this.resetHistory(incoming);
    });
  }

  ngAfterViewInit(): void {
    const el = this.wrapperEl?.nativeElement;
    if (el && typeof ResizeObserver !== 'undefined') {
      this.updateBreakpoint(el.clientWidth);
      this.resizeObserver = new ResizeObserver(entries => {
        for (const entry of entries) {
          this.updateBreakpoint(entry.contentRect.width);
        }
      });
      this.resizeObserver.observe(el);
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.hasMaximizedPanel()) {
      this.restoreMaximized();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.redo();
    }
  }

  private updateBreakpoint(width: number): void {
    if (!width) return;
    const next = detectBreakpoint(width);
    if (next !== this.activeBreakpoint()) {
      this.activeBreakpoint.set(next);
      this.breakpointChange.emit(next);
    }
  }

  private resetHistory(snapshot: DashboardItem[]): void {
    this.historyStack.set([snapshot.map(it => ({ ...it }))]);
    this.historyCursor.set(0);
  }

  private commitItems(next: DashboardItem[], persist = true): void {
    const cloned = next.map(it => ({ ...it }));
    this.itemsState.set(cloned);
    const sliced = this.historyStack().slice(0, this.historyCursor() + 1);
    sliced.push(cloned.map(it => ({ ...it })));
    if (sliced.length > 40) sliced.shift();
    this.historyStack.set(sliced);
    this.historyCursor.set(sliced.length - 1);
    if (persist) this.persistActiveLayout(cloned);
    this.layoutChange.emit({ items: cloned });
  }

  private persistActiveLayout(items: DashboardItem[]): void {
    const sKey = this.storageKey().trim();
    if (!sKey || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(`ngx-dashboard-layout:${sKey}`, JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
  }

  private loadPresetsFromStorage(sKey: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(`ngx-dashboard-presets:${sKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as DashboardLayoutPreset[];
        if (Array.isArray(parsed)) this.presets.set(parsed);
      }
    } catch {
      // Ignore
    }
  }

  undo(): void {
    if (!this.canUndo()) return;
    const idx = this.historyCursor() - 1;
    this.historyCursor.set(idx);
    const snap = this.historyStack()[idx].map(it => ({ ...it }));
    this.itemsState.set(snap);
    this.persistActiveLayout(snap);
    this.layoutChange.emit({ items: snap });
  }

  redo(): void {
    if (!this.canRedo()) return;
    const idx = this.historyCursor() + 1;
    this.historyCursor.set(idx);
    const snap = this.historyStack()[idx].map(it => ({ ...it }));
    this.itemsState.set(snap);
    this.persistActiveLayout(snap);
    this.layoutChange.emit({ items: snap });
  }

  compactNow(): void {
    this.commitItems(compactLayoutVertically(this.itemsState()));
  }

  savePreset(): void {
    const name = this.presetName().trim();
    const sKey = this.storageKey().trim();
    if (!name) return;
    const preset: DashboardLayoutPreset = {
      id: `preset-${Date.now()}`,
      name,
      items: this.itemsState().map(it => ({ ...it })),
      savedAt: new Date().toISOString(),
    };
    const next = [...this.presets(), preset];
    this.presets.set(next);
    this.presetName.set('');
    if (sKey && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(`ngx-dashboard-presets:${sKey}`, JSON.stringify(next));
      } catch {
        // Ignore
      }
    }
  }

  loadPreset(presetId: string): void {
    const preset = this.presets().find(p => p.id === presetId);
    if (!preset) return;
    this.commitItems(preset.items.map(it => ({ ...it })));
  }

  resetLayout(): void {
    const sKey = this.storageKey().trim();
    if (sKey && typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(`ngx-dashboard-layout:${sKey}`);
      } catch {
        // Ignore
      }
    }
    this.closedWidgets.set([]);
    this.commitItems(
      this.items().map(it => ({ ...it })),
      false
    );
  }

  addWidget(widget: DashboardItem): void {
    const maxRow = this.itemsState().reduce((m, it) => Math.max(m, it.row + it.rowSpan), 0);
    const placed: DashboardItem = {
      ...widget,
      col: Math.min(widget.col ?? 0, Math.max(0, this.columns() - widget.colSpan)),
      row: maxRow,
    };
    this.closedWidgets.update(list => list.filter(it => it.id !== widget.id));
    const next = this.autoCompact()
      ? compactLayoutVertically([...this.itemsState(), placed])
      : [...this.itemsState(), placed];
    this.commitItems(next);
    this.panelAction.emit({ panelId: placed.id, action: 'add', item: placed });
  }

  restoreMaximized(): void {
    const next = this.itemsState().map(it => (it.maximized ? { ...it, maximized: false } : it));
    this.itemsState.set(next);
  }

  getCategoryColor(category?: string): string {
    switch (category) {
      case 'analytics':
        return '#4f46e5';
      case 'revenue':
        return '#10b981';
      case 'alerts':
        return '#ef4444';
      case 'ops':
        return '#f59e0b';
      default:
        return '#64748b';
    }
  }

  onDragStart(event: DragEvent, item: DashboardItem): void {
    if (!this.allowDragging() || item.draggable === false || item.maximized || item.collapsed) return;
    this.activeDraggingId.set(item.id);
    this.isDragging.set(true);
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', item.id);
      event.dataTransfer.effectAllowed = 'move';
    }
    this.dragPlaceholder.set({ col: item.col, row: item.row, colSpan: item.colSpan, rowSpan: item.rowSpan });
  }

  onDragEnd(): void {
    this.isDragging.set(false);
    this.activeDraggingId.set(null);
    this.dragPlaceholder.set(null);
  }

  onDragOverGrid(event: DragEvent): void {
    event.preventDefault();
  }

  onDragOverCell(event: DragEvent): void {
    event.preventDefault();
  }

  onDragEnterCell(event: DragEvent, col: number, row: number): void {
    event.preventDefault();
    const draggedId = this.activeDraggingId();
    if (!draggedId) return;
    const item = this.itemsState().find(it => it.id === draggedId);
    if (!item) return;
    const targetCol = Math.max(0, Math.min(this.columns() - item.colSpan, col));
    this.dragPlaceholder.set({ col: targetCol, row: Math.max(0, row), colSpan: item.colSpan, rowSpan: item.rowSpan });
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const placeholder = this.dragPlaceholder();
    const draggedId = this.activeDraggingId();
    if (placeholder && draggedId) {
      let next = this.itemsState().map(it =>
        it.id === draggedId ? { ...it, col: placeholder.col, row: placeholder.row } : it
      );
      next = resolveCollisions(next, draggedId);
      if (this.autoCompact()) next = compactLayoutVertically(next);
      this.commitItems(next);
    }
    this.onDragEnd();
  }

  onResizeStart(event: MouseEvent, item: DashboardItem): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.allowResizing() || item.resizable === false || item.maximized || item.collapsed) return;
    const startX = event.pageX;
    const startY = event.pageY;
    const startColSpan = item.colSpan;
    const startRowSpan = item.rowSpan;
    const panelEl = (event.target as HTMLElement).closest('.dashboard-panel-card');
    if (!panelEl) return;
    const startWidth = panelEl.clientWidth;
    const startHeight = panelEl.clientHeight;
    const colWidth = startWidth / startColSpan;
    const rowHeight = startHeight / startRowSpan;

    const onMouseMove = (moveEvent: MouseEvent) => {
      let newColSpan = Math.round((startWidth + (moveEvent.pageX - startX)) / colWidth);
      newColSpan = Math.max(item.minColSpan || 1, Math.min(this.columns() - item.col, newColSpan));
      if (item.maxColSpan) newColSpan = Math.min(item.maxColSpan, newColSpan);
      let newRowSpan = Math.round((startHeight + (moveEvent.pageY - startY)) / rowHeight);
      newRowSpan = Math.max(item.minRowSpan || 1, newRowSpan);
      if (item.maxRowSpan) newRowSpan = Math.min(item.maxRowSpan, newRowSpan);
      const next = this.itemsState().map(it =>
        it.id === item.id ? { ...it, colSpan: newColSpan, rowSpan: newRowSpan } : it
      );
      this.itemsState.set(resolveCollisions(next, item.id));
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      const finalItems = this.autoCompact() ? compactLayoutVertically(this.itemsState()) : this.itemsState();
      this.commitItems(finalItems);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  toggleCollapse(item: DashboardItem): void {
    const collapsed = !item.collapsed;
    const next = this.itemsState().map(it => (it.id === item.id ? { ...it, collapsed } : it));
    this.commitItems(next);
    this.panelAction.emit({
      panelId: item.id,
      action: collapsed ? 'minimize' : 'restore',
      item: { ...item, collapsed },
    });
  }

  toggleMaximize(item: DashboardItem): void {
    const maximized = !item.maximized;
    this.itemsState.update(items => items.map(it => (it.id === item.id ? { ...it, maximized } : it)));
    this.panelAction.emit({
      panelId: item.id,
      action: maximized ? 'maximize' : 'restore',
      item: { ...item, maximized },
    });
  }

  closePanel(item: DashboardItem): void {
    this.closedWidgets.update(list => [...list.filter(w => w.id !== item.id), item]);
    const remaining = this.itemsState().filter(it => it.id !== item.id);
    const next = this.autoCompact() ? compactLayoutVertically(remaining) : remaining;
    this.commitItems(next);
    this.panelAction.emit({ panelId: item.id, action: 'close', item });
  }

  emitPanelAction(item: DashboardItem, action: 'settings'): void {
    this.panelAction.emit({ panelId: item.id, action, item });
  }
}
