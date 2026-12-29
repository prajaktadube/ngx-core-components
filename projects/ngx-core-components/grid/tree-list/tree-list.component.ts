import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { DEFAULT_EN_I18N, NGX_CORE_I18N, isElementRtl } from 'ngx-core-components/i18n';

export interface TreeListNode<T = Record<string, unknown>> {
  id: string;
  data: T;
  children?: TreeListNode<T>[];
  expanded?: boolean;
  disabled?: boolean;
}

export interface TreeListColumnDef<T = Record<string, unknown>> {
  field: keyof T & string;
  title: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  format?: (value: unknown, row: T, node: TreeListNode<T>) => string;
  badge?: boolean;
}

export interface TreeListSortState {
  field: string;
  direction: 'asc' | 'desc' | null;
}

export interface FlatTreeListRow<T = Record<string, unknown>> {
  id: string;
  node: TreeListNode<T>;
  level: number;
  hasChildren: boolean;
  expanded: boolean;
  parentId: string | null;
  checked: boolean;
  indeterminate: boolean;
}

@Component({
  selector: 'ngx-tree-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-tree-list" [class.loading]="loading()">
      @if (showToolbar()) {
        <div class="tl-toolbar">
          @if (searchable()) {
            <div class="tl-search-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                class="tl-search"
                [value]="searchQuery()"
                [placeholder]="searchPlaceholder() || i18n.treeView?.searchPlaceholder || 'Search...'"
                (input)="onSearch($event)"
              />
              @if (searchQuery()) {
                <button type="button" class="tl-clear-btn" aria-label="Clear search" (click)="searchQuery.set('')">
                  ×
                </button>
              }
            </div>
          }
          <div class="tl-toolbar-actions">
            <span class="tl-count">{{ visibleRows().length }} rows</span>
            <button type="button" class="tl-btn" (click)="expandAll()">
              {{ i18n.treeView?.expandAll ?? 'Expand All' }}
            </button>
            <button type="button" class="tl-btn" (click)="collapseAll()">
              {{ i18n.treeView?.collapseAll ?? 'Collapse All' }}
            </button>
          </div>
        </div>
      }

      <div class="tl-scroll" role="treegrid" [attr.aria-label]="ariaLabel()">
        <table class="tl-table">
          <thead>
            <tr>
              @if (checkable()) {
                <th class="tl-check-col">
                  <input
                    type="checkbox"
                    [checked]="allChecked()"
                    [indeterminate]="someChecked()"
                    [attr.aria-label]="i18n.grid.selectAll"
                    (change)="toggleAll($event)"
                  />
                </th>
              }
              @for (col of columns(); track col.field) {
                <th
                  [style.width]="col.width || null"
                  [style.text-align]="col.align || 'start'"
                  [class.sortable]="col.sortable !== false"
                  [attr.aria-sort]="getAriaSort(col.field)"
                  (click)="col.sortable !== false && toggleSort(col.field)"
                >
                  <span class="tl-th-inner" [style.justify-content]="getJustify(col.align)">
                    <span>{{ col.title }}</span>
                    @if (col.sortable !== false) {
                      <span class="tl-sort-icon" [class.active]="sortState().field === col.field">
                        @if (sortState().field === col.field && sortState().direction === 'asc') {
                          ▲
                        } @else if (sortState().field === col.field && sortState().direction === 'desc') {
                          ▼
                        } @else {
                          ⇅
                        }
                      </span>
                    }
                  </span>
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @if (visibleRows().length === 0) {
              <tr>
                <td class="tl-empty" [attr.colspan]="columns().length + (checkable() ? 1 : 0)">
                  {{ emptyMessage() || i18n.treeView?.noResults || i18n.grid.noData }}
                </td>
              </tr>
            } @else {
              @for (row of visibleRows(); track row.id; let idx = $index) {
                <tr
                  role="row"
                  tabindex="0"
                  [class.selected]="selectedId() === row.id"
                  [class.checked]="row.checked"
                  [attr.aria-level]="row.level + 1"
                  [attr.aria-expanded]="row.hasChildren ? row.expanded : null"
                  [attr.data-row-id]="row.id"
                  (click)="onRowClick(row)"
                  (keydown)="onRowKeydown($event, row, idx)"
                >
                  @if (checkable()) {
                    <td class="tl-check-col" (click)="$event.stopPropagation()">
                      <input
                        type="checkbox"
                        [checked]="row.checked"
                        [indeterminate]="row.indeterminate"
                        [disabled]="row.node.disabled"
                        (change)="toggleCheck(row.node, $event)"
                      />
                    </td>
                  }
                  @for (col of columns(); track col.field; let cIdx = $index) {
                    <td [style.text-align]="col.align || 'start'">
                      @if (cIdx === 0) {
                        <div class="tl-tree-cell" [style.padding-inline-start.px]="row.level * 22">
                          @if (row.hasChildren) {
                            <button
                              type="button"
                              class="tl-expander"
                              [class.expanded]="row.expanded"
                              [attr.aria-label]="row.expanded ? 'Collapse row' : 'Expand row'"
                              (click)="toggleExpand(row.id, $event)"
                            >
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="2.4"
                              >
                                <path [attr.d]="isRtl() ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'" />
                              </svg>
                            </button>
                          } @else {
                            <span class="tl-expander-spacer"></span>
                          }
                          <span class="tl-cell-text" [class.tl-parent-text]="row.hasChildren">
                            {{ formatCell(col, row.node) }}
                          </span>
                        </div>
                      } @else if (col.badge) {
                        <span class="tl-badge" [attr.data-val]="formatCell(col, row.node).toLowerCase()">
                          {{ formatCell(col, row.node) }}
                        </span>
                      } @else {
                        <span class="tl-cell-text">{{ formatCell(col, row.node) }}</span>
                      }
                    </td>
                  }
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-tree-list {
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 12px;
        background: var(--ngx-color-surface, #ffffff);
        overflow: hidden;
        color: var(--ngx-color-text, #0f172a);
      }
      .tl-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 10px 14px;
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .tl-search-wrap {
        position: relative;
        display: flex;
        align-items: center;
        min-width: 220px;
        flex: 1;
        max-width: 320px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 8px;
        background: var(--ngx-color-surface, #ffffff);
        padding-inline: 10px 6px;
        height: 34px;
        gap: 6px;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .tl-search-wrap:focus-within {
        border-color: var(--ngx-color-primary, #4f46e5);
        box-shadow: 0 0 0 3px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.14));
      }
      .tl-search {
        flex: 1;
        border: none;
        outline: none;
        background: transparent;
        font-size: 13px;
        color: var(--ngx-color-text, #0f172a);
        font-family: inherit;
        min-width: 0;
      }
      .tl-clear-btn {
        border: none;
        background: transparent;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .tl-toolbar-actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .tl-count {
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-color-text-secondary, #64748b);
        font-variant-numeric: tabular-nums;
      }
      .tl-btn {
        height: 30px;
        padding: 0 10px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 7px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #334155);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .tl-btn:hover {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .tl-scroll {
        overflow-x: auto;
        max-height: 520px;
        overflow-y: auto;
      }
      .tl-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--ngx-color-surface-alt, #f8fafc);
        color: var(--ngx-color-text-secondary, #475569);
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        padding: 10px 14px;
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
        white-space: nowrap;
        user-select: none;
      }
      thead th.sortable {
        cursor: pointer;
      }
      thead th.sortable:hover {
        color: var(--ngx-color-text, #0f172a);
      }
      .tl-th-inner {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        width: 100%;
      }
      .tl-sort-icon {
        font-size: 10px;
        opacity: 0.45;
      }
      .tl-sort-icon.active {
        opacity: 1;
        color: var(--ngx-color-primary, #4f46e5);
      }
      .tl-check-col {
        width: 40px;
        text-align: center !important;
        padding-inline: 10px !important;
      }
      tbody tr {
        border-bottom: 1px solid var(--ngx-color-border, #f1f5f9);
        transition: background 0.1s;
      }
      tbody tr:last-child {
        border-bottom: none;
      }
      tbody tr:hover {
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      tbody tr.selected {
        background: var(--ngx-color-primary-light, #eef2ff);
      }
      tbody tr:focus-visible {
        outline: 2px solid var(--ngx-color-primary, #4f46e5);
        outline-offset: -2px;
      }
      tbody td {
        padding: 10px 14px;
        vertical-align: middle;
        white-space: nowrap;
      }
      .tl-tree-cell {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .tl-expander {
        width: 22px;
        height: 22px;
        border: none;
        border-radius: 5px;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 0.15s ease;
      }
      .tl-expander:hover {
        background: var(--ngx-color-border, #e2e8f0);
        color: var(--ngx-color-text, #0f172a);
      }
      .tl-expander.expanded {
        transform: rotate(90deg);
      }
      .tl-expander-spacer {
        width: 22px;
        height: 22px;
        flex-shrink: 0;
      }
      .tl-parent-text {
        font-weight: 600;
      }
      .tl-badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text-secondary, #475569);
      }
      .tl-badge[data-val='active'],
      .tl-badge[data-val='done'],
      .tl-badge[data-val='complete'] {
        background: #dcfce7;
        color: #166534;
      }
      .tl-badge[data-val='in progress'],
      .tl-badge[data-val='pending'] {
        background: #fef3c7;
        color: #92400e;
      }
      .tl-badge[data-val='blocked'],
      .tl-badge[data-val='inactive'] {
        background: #fee2e2;
        color: #991b1b;
      }
      .tl-empty {
        text-align: center;
        padding: 36px 16px;
        color: var(--ngx-color-text-secondary, #64748b);
      }
    `,
  ],
})
export class TreeListComponent<T = Record<string, unknown>> {
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  nodes = input<TreeListNode<T>[]>([]);
  columns = input<TreeListColumnDef<T>[]>([]);
  selectable = input(true);
  checkable = input(false);
  cascadeCheck = input(true);
  searchable = input(true);
  showToolbar = input(true);
  expandAllByDefault = input(false);
  emptyMessage = input('');
  searchPlaceholder = input('');
  ariaLabel = input('Tree list');
  loading = input(false);

  nodeExpand = output<{ node: TreeListNode<T>; expanded: boolean }>();
  nodeClick = output<TreeListNode<T>>();
  selectionChange = output<string[]>();
  sortChange = output<TreeListSortState>();

  searchQuery = signal('');
  selectedId = signal<string | null>(null);
  sortState = signal<TreeListSortState>({ field: '', direction: null });
  private expandedOverrides = signal<Map<string, boolean>>(new Map());
  private checkedSet = signal<Set<string>>(new Set());

  isRtl(): boolean {
    return isElementRtl(this.hostEl.nativeElement, this.i18n);
  }

  private allIds = computed(() => {
    const ids: string[] = [];
    const walk = (list: TreeListNode<T>[]) => {
      for (const n of list) {
        ids.push(n.id);
        if (n.children?.length) walk(n.children);
      }
    };
    walk(this.nodes());
    return ids;
  });

  allChecked = computed(() => {
    const ids = this.allIds();
    const set = this.checkedSet();
    return ids.length > 0 && ids.every(id => set.has(id));
  });

  someChecked = computed(() => {
    const ids = this.allIds();
    const set = this.checkedSet();
    const count = ids.filter(id => set.has(id)).length;
    return count > 0 && count < ids.length;
  });

  visibleRows = computed<FlatTreeListRow<T>[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const sort = this.sortState();
    const overrides = this.expandedOverrides();
    const checked = this.checkedSet();
    const rows: FlatTreeListRow<T>[] = [];

    const matchesNode = (node: TreeListNode<T>): boolean => {
      if (!q) return true;
      const cols = this.columns();
      return cols.some(col => this.formatCell(col, node).toLowerCase().includes(q));
    };

    const hasMatchingDescendant = (node: TreeListNode<T>): boolean => {
      if (!node.children?.length) return false;
      return node.children.some(child => matchesNode(child) || hasMatchingDescendant(child));
    };

    const sortSiblings = (list: TreeListNode<T>[]): TreeListNode<T>[] => {
      if (!sort.field || !sort.direction) return list;
      const dir = sort.direction === 'asc' ? 1 : -1;
      const key = sort.field as keyof T;
      return [...list].sort((a, b) => {
        const av = a.data[key];
        const bv = b.data[key];
        if (av === bv) return 0;
        if (av == null) return -dir;
        if (bv == null) return dir;
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
        return String(av).localeCompare(String(bv)) * dir;
      });
    };

    const getCheckState = (node: TreeListNode<T>): { checked: boolean; indeterminate: boolean } => {
      if (!this.cascadeCheck() || !node.children?.length) {
        return { checked: checked.has(node.id), indeterminate: false };
      }
      const descendantIds: string[] = [];
      const collect = (n: TreeListNode<T>) => {
        for (const c of n.children ?? []) {
          descendantIds.push(c.id);
          collect(c);
        }
      };
      collect(node);
      const count = descendantIds.filter(id => checked.has(id)).length;
      if (count === descendantIds.length && descendantIds.length > 0) {
        return { checked: true, indeterminate: false };
      }
      if (count > 0) {
        return { checked: false, indeterminate: true };
      }
      return { checked: false, indeterminate: false };
    };

    const walk = (list: TreeListNode<T>[], level: number, parentId: string | null) => {
      for (const node of sortSiblings(list)) {
        const selfMatch = matchesNode(node);
        const childMatch = hasMatchingDescendant(node);
        if (q && !selfMatch && !childMatch) continue;

        const hasChildren = Boolean(node.children?.length);
        const expanded =
          q && childMatch ? true : (overrides.get(node.id) ?? node.expanded ?? this.expandAllByDefault());
        const checkState = getCheckState(node);

        rows.push({
          id: node.id,
          node,
          level,
          hasChildren,
          expanded,
          parentId,
          checked: checkState.checked,
          indeterminate: checkState.indeterminate,
        });

        if (hasChildren && expanded) {
          walk(node.children!, level + 1, node.id);
        }
      }
    };

    walk(this.nodes(), 0, null);
    return rows;
  });

  formatCell(col: TreeListColumnDef<T>, node: TreeListNode<T>): string {
    const val = node.data[col.field];
    if (col.format) return col.format(val, node.data, node);
    return val == null ? '' : String(val);
  }

  getJustify(align?: 'left' | 'center' | 'right'): string {
    if (align === 'right') return 'flex-end';
    if (align === 'center') return 'center';
    return 'flex-start';
  }

  getAriaSort(field: string): string | null {
    const s = this.sortState();
    if (s.field !== field || !s.direction) return 'none';
    return s.direction === 'asc' ? 'ascending' : 'descending';
  }

  toggleSort(field: string): void {
    const prev = this.sortState();
    let direction: 'asc' | 'desc' | null = 'asc';
    if (prev.field === field) {
      direction = prev.direction === 'asc' ? 'desc' : prev.direction === 'desc' ? null : 'asc';
    }
    const next: TreeListSortState = { field: direction ? field : '', direction };
    this.sortState.set(next);
    this.sortChange.emit(next);
  }

  toggleExpand(id: string, event?: Event): void {
    event?.stopPropagation();
    const row = this.visibleRows().find(r => r.id === id);
    const nextExpanded = row ? !row.expanded : true;
    this.expandedOverrides.update(map => {
      const copy = new Map(map);
      copy.set(id, nextExpanded);
      return copy;
    });
    if (row) this.nodeExpand.emit({ node: row.node, expanded: nextExpanded });
  }

  expandAll(): void {
    const next = new Map<string, boolean>();
    const walk = (list: TreeListNode<T>[]) => {
      for (const n of list) {
        if (n.children?.length) {
          next.set(n.id, true);
          walk(n.children);
        }
      }
    };
    walk(this.nodes());
    this.expandedOverrides.set(next);
  }

  collapseAll(): void {
    const next = new Map<string, boolean>();
    const walk = (list: TreeListNode<T>[]) => {
      for (const n of list) {
        if (n.children?.length) {
          next.set(n.id, false);
          walk(n.children);
        }
      }
    };
    walk(this.nodes());
    this.expandedOverrides.set(next);
  }

  toggleCheck(node: TreeListNode<T>, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.checkedSet.update(prev => {
      const next = new Set(prev);
      const updateSubtree = (n: TreeListNode<T>) => {
        if (checked) next.add(n.id);
        else next.delete(n.id);
        if (this.cascadeCheck() && n.children?.length) {
          for (const c of n.children) updateSubtree(c);
        }
      };
      updateSubtree(node);
      if (this.cascadeCheck()) {
        const syncParents = (n: TreeListNode<T>): boolean => {
          if (!n.children?.length) return next.has(n.id);
          const allChildren = n.children.filter(c => !c.disabled).map(syncParents);
          const allChecked = allChildren.length > 0 && allChildren.every(Boolean);
          if (allChecked) next.add(n.id);
          else next.delete(n.id);
          return allChecked;
        };
        for (const root of this.nodes()) syncParents(root);
      }
      return next;
    });
    this.selectionChange.emit(Array.from(this.checkedSet()));
  }

  toggleAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.checkedSet.set(checked ? new Set(this.allIds()) : new Set());
    this.selectionChange.emit(Array.from(this.checkedSet()));
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  onRowClick(row: FlatTreeListRow<T>): void {
    if (this.selectable()) this.selectedId.set(row.id);
    this.nodeClick.emit(row.node);
  }

  onRowKeydown(event: KeyboardEvent, row: FlatTreeListRow<T>, index: number): void {
    const rows = this.visibleRows();
    if (event.key === 'ArrowDown' && index < rows.length - 1) {
      event.preventDefault();
      this.focusRow(rows[index + 1].id);
    } else if (event.key === 'ArrowUp' && index > 0) {
      event.preventDefault();
      this.focusRow(rows[index - 1].id);
    } else if (event.key === 'ArrowRight') {
      if (row.hasChildren && !row.expanded) {
        event.preventDefault();
        this.toggleExpand(row.id);
      } else if (row.hasChildren && row.expanded && index < rows.length - 1) {
        event.preventDefault();
        this.focusRow(rows[index + 1].id);
      }
    } else if (event.key === 'ArrowLeft') {
      if (row.hasChildren && row.expanded) {
        event.preventDefault();
        this.toggleExpand(row.id);
      } else if (row.parentId) {
        event.preventDefault();
        this.focusRow(row.parentId);
      }
    }
  }

  private focusRow(id: string): void {
    const el = this.hostEl.nativeElement.querySelector(`tr[data-row-id="${id}"]`) as HTMLElement | null;
    el?.focus();
  }
}
