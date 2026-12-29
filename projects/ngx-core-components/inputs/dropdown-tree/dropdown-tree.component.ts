import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DEFAULT_EN_I18N, NGX_CORE_I18N, isElementRtl } from 'ngx-core-components/i18n';
import { useFloatingPopup } from '../shared/floating-popup.util';

export interface DropDownTreeNode {
  id: string;
  label: string;
  children?: DropDownTreeNode[];
  disabled?: boolean;
  expanded?: boolean;
}

interface FlatTreeOption {
  node: DropDownTreeNode;
  level: number;
  hasChildren: boolean;
  expanded: boolean;
  checked: boolean;
  indeterminate: boolean;
}

@Component({
  selector: 'ngx-dropdown-tree',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DropDownTreeComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-ddt" [class.disabled]="disabled()">
      @if (label()) {
        <label class="ddt-label" [attr.for]="triggerId">{{ label() }}</label>
      }
      <div
        class="ddt-trigger"
        [id]="triggerId"
        role="combobox"
        tabindex="0"
        [class.open]="isOpen()"
        [class.disabled]="disabled()"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-controls]="popupId"
        [attr.aria-haspopup]="'tree'"
        (click)="toggleOpen()"
        (keydown.enter)="toggleOpen()"
        (keydown.space)="toggleOpen(); $event.preventDefault()"
        (keydown.escape)="isOpen.set(false)"
      >
        <div class="ddt-value-area">
          @if (multiple() && selectedNodes().length > 0) {
            <div class="ddt-chips">
              @for (item of visibleChips(); track item.id) {
                <span class="ddt-chip">
                  {{ item.label }}
                  <button
                    type="button"
                    class="ddt-chip-x"
                    [attr.aria-label]="'Remove ' + item.label"
                    (click)="removeChip(item.id, $event)"
                  >
                    ×
                  </button>
                </span>
              }
              @if (overflowCount() > 0) {
                <span class="ddt-chip more">+{{ overflowCount() }}</span>
              }
            </div>
          } @else if (!multiple() && selectedNodes().length > 0) {
            <span class="ddt-single-text">{{ selectedNodes()[0].label }}</span>
          } @else {
            <span class="ddt-placeholder">{{ placeholder() || i18n.dropdown.selectPlaceholder }}</span>
          }
        </div>
        @if (clearable() && selectedIds().length > 0 && !disabled()) {
          <button
            type="button"
            class="ddt-icon-btn"
            [attr.aria-label]="i18n.dropdown.clearSelection"
            (click)="clear($event)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        }
        <span class="ddt-chevron" [class.open]="isOpen()" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </div>

      @if (isOpen()) {
        <div
          class="ddt-popup"
          role="dialog"
          tabindex="-1"
          [style.top]="floatingStyle().top"
          [style.bottom]="floatingStyle().bottom"
          [style.left]="floatingStyle().left"
          [style.width]="floatingStyle().width"
          [style.max-height]="floatingStyle().maxHeight"
          [style.z-index]="floatingStyle().zIndex"
          (click)="$event.stopPropagation()"
          (keydown.escape)="isOpen.set(false)"
        >
          @if (filterable()) {
            <div class="ddt-search-wrap">
              <input
                type="search"
                class="ddt-search"
                [value]="searchQuery()"
                [placeholder]="i18n.dropdown.searchPlaceholder"
                (input)="searchQuery.set($any($event.target).value)"
              />
            </div>
          }
          <div class="ddt-list" [id]="popupId" role="tree" [attr.aria-multiselectable]="multiple()">
            @if (flatOptions().length === 0) {
              <div class="ddt-empty">{{ i18n.dropdown.noResults }}</div>
            } @else {
              @for (opt of flatOptions(); track opt.node.id) {
                <div
                  class="ddt-row"
                  role="treeitem"
                  tabindex="0"
                  [class.selected]="opt.checked"
                  [class.indeterminate]="opt.indeterminate"
                  [class.disabled]="opt.node.disabled"
                  [attr.aria-level]="opt.level + 1"
                  [attr.aria-selected]="opt.checked"
                  [style.padding-inline-start.px]="8 + opt.level * 18"
                  (click)="onSelect(opt.node)"
                  (keydown.enter)="onSelect(opt.node)"
                  (keydown.space)="onSelect(opt.node); $event.preventDefault()"
                >
                  @if (opt.hasChildren) {
                    <button
                      type="button"
                      class="ddt-exp"
                      [class.expanded]="opt.expanded"
                      [attr.aria-label]="opt.expanded ? 'Collapse' : 'Expand'"
                      (click)="toggleExpand(opt.node.id, $event)"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.2"
                      >
                        <path [attr.d]="isRtl() ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'" />
                      </svg>
                    </button>
                  } @else {
                    <span class="ddt-exp-spacer"></span>
                  }
                  @if (multiple()) {
                    <input
                      type="checkbox"
                      class="ddt-check"
                      [checked]="opt.checked"
                      [indeterminate]="opt.indeterminate"
                      [disabled]="opt.node.disabled"
                      (click)="$event.stopPropagation()"
                      (change)="onSelect(opt.node)"
                    />
                  }
                  <span class="ddt-node-label">{{ opt.node.label }}</span>
                </div>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: relative;
        font-family: var(--ngx-font-family, inherit);
      }
      .ddt-label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-input-label, var(--ngx-color-text, #334155));
        margin-bottom: 6px;
      }
      .ddt-trigger {
        display: flex;
        align-items: center;
        min-height: var(--ngx-input-height, 38px);
        border: 1px solid var(--ngx-input-border, var(--ngx-color-border, #cbd5e1));
        border-radius: var(--ngx-input-radius, 8px);
        background: var(--ngx-input-bg, var(--ngx-color-surface, #ffffff));
        padding: 4px 8px 4px 12px;
        gap: 6px;
        cursor: pointer;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }
      .ddt-trigger:hover:not(.disabled) {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .ddt-trigger.open,
      .ddt-trigger:focus-visible {
        outline: none;
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        box-shadow: 0 0 0 3px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.16));
      }
      .ddt-trigger.disabled {
        opacity: 0.6;
        cursor: not-allowed;
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .ddt-value-area {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
      }
      .ddt-single-text {
        font-size: 13px;
        font-weight: 500;
        color: var(--ngx-input-text, var(--ngx-color-text, #0f172a));
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ddt-placeholder {
        font-size: 13px;
        color: var(--ngx-color-text-disabled, #94a3b8);
      }
      .ddt-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .ddt-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 600;
        background: var(--ngx-color-primary-light, #eef2ff);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .ddt-chip.more {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text-secondary, #475569);
      }
      .ddt-chip-x {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 13px;
        line-height: 1;
        cursor: pointer;
        padding: 0;
      }
      .ddt-icon-btn {
        width: 24px;
        height: 24px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .ddt-icon-btn:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .ddt-chevron {
        color: var(--ngx-color-text-secondary, #64748b);
        display: inline-flex;
        transition: transform 0.15s ease;
      }
      .ddt-chevron.open {
        transform: rotate(180deg);
      }
      .ddt-popup {
        position: fixed;
        min-width: 240px;
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.14);
        z-index: 1100;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .ddt-search-wrap {
        padding: 8px;
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .ddt-search {
        width: 100%;
        height: 32px;
        padding: 0 10px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 7px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 13px;
        outline: none;
        box-sizing: border-box;
      }
      .ddt-search:focus {
        border-color: var(--ngx-color-primary, #4f46e5);
      }
      .ddt-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        max-height: 280px;
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ddt-row {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 8px;
        border-radius: 7px;
        font-size: 13px;
        color: var(--ngx-color-text, #0f172a);
        cursor: pointer;
        user-select: none;
      }
      .ddt-row:hover:not(.disabled) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .ddt-row.selected {
        background: var(--ngx-color-primary-light, #eef2ff);
        color: var(--ngx-color-primary, #4f46e5);
        font-weight: 600;
      }
      .ddt-row.indeterminate {
        color: var(--ngx-color-primary, #4f46e5);
        font-weight: 600;
      }
      .ddt-row.disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .ddt-exp {
        width: 20px;
        height: 20px;
        border: none;
        border-radius: 5px;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 0.15s;
      }
      .ddt-exp.expanded {
        transform: rotate(90deg);
      }
      .ddt-exp-spacer {
        width: 20px;
        height: 20px;
        flex-shrink: 0;
      }
      .ddt-check {
        margin: 0;
        cursor: pointer;
      }
      .ddt-empty {
        padding: 18px 12px;
        text-align: center;
        font-size: 12px;
        color: var(--ngx-color-text-secondary, #64748b);
      }
    `,
  ],
})
export class DropDownTreeComponent implements ControlValueAccessor {
  private static nextId = 0;
  readonly triggerId = `ngx-ddt-${DropDownTreeComponent.nextId++}`;
  readonly popupId = `${this.triggerId}-tree`;
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  nodes = input<DropDownTreeNode[]>([]);
  value = input<string | string[] | null>(null);
  label = input('');
  placeholder = input('');
  multiple = input(false);
  cascadeCheck = input(true);
  filterable = input(true);
  clearable = input(true);
  disabled = input(false);
  maxVisibleChips = input(2);

  valueChange = output<string | string[] | null>();

  isOpen = signal(false);
  searchQuery = signal('');
  private expandedOverrides = signal<Map<string, boolean>>(new Map());
  private _cvaActive = signal(false);
  private _cvaValue = signal<string | string[] | null>(null);

  readonly floatingStyle = useFloatingPopup(this.hostEl, this.isOpen, {
    anchorSelector: '.ddt-trigger',
    estimatedHeight: 310,
    maxHeightCap: 340,
    onClose: () => this.isOpen.set(false),
  });

  private onChange: (v: string | string[] | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  selectedIds = computed<string[]>(() => {
    const raw = this._cvaActive() ? this._cvaValue() : this.value();
    if (!raw) return [];
    return Array.isArray(raw) ? raw : [raw];
  });

  selectedNodes = computed<DropDownTreeNode[]>(() => {
    const ids = new Set(this.selectedIds());
    const found: DropDownTreeNode[] = [];
    const walk = (list: DropDownTreeNode[]) => {
      for (const n of list) {
        if (ids.has(n.id)) found.push(n);
        if (n.children?.length) walk(n.children);
      }
    };
    walk(this.nodes());
    return found;
  });

  visibleChips = computed(() => this.selectedNodes().slice(0, this.maxVisibleChips()));
  overflowCount = computed(() => Math.max(0, this.selectedNodes().length - this.maxVisibleChips()));

  flatOptions = computed<FlatTreeOption[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const overrides = this.expandedOverrides();
    const selectedSet = new Set(this.selectedIds());
    const out: FlatTreeOption[] = [];

    const hasMatch = (n: DropDownTreeNode): boolean =>
      n.label.toLowerCase().includes(q) || (n.children?.some(hasMatch) ?? false);

    const getCheckState = (node: DropDownTreeNode): { checked: boolean; indeterminate: boolean } => {
      if (!this.multiple() || !this.cascadeCheck() || !node.children?.length) {
        return { checked: selectedSet.has(node.id), indeterminate: false };
      }
      const leaves: string[] = [];
      const collect = (n: DropDownTreeNode) => {
        if (n.children?.length) {
          for (const c of n.children) collect(c);
        } else if (!n.disabled) {
          leaves.push(n.id);
        }
      };
      collect(node);
      if (leaves.length === 0) {
        return { checked: selectedSet.has(node.id), indeterminate: false };
      }
      const count = leaves.filter(id => selectedSet.has(id)).length;
      if (count === leaves.length) return { checked: true, indeterminate: false };
      if (count > 0) return { checked: false, indeterminate: true };
      return { checked: selectedSet.has(node.id), indeterminate: false };
    };

    const walk = (list: DropDownTreeNode[], level: number) => {
      for (const node of list) {
        if (q && !hasMatch(node)) continue;
        const hasChildren = Boolean(node.children?.length);
        const childMatches = q ? Boolean(node.children?.some(hasMatch)) : false;
        const expanded = q && childMatches ? true : (overrides.get(node.id) ?? node.expanded ?? true);
        const state = getCheckState(node);
        out.push({ node, level, hasChildren, expanded, checked: state.checked, indeterminate: state.indeterminate });
        if (hasChildren && expanded) walk(node.children!, level + 1);
      }
    };
    walk(this.nodes(), 0);
    return out;
  });

  isRtl(): boolean {
    return isElementRtl(this.hostEl.nativeElement, this.i18n);
  }

  writeValue(v: string | string[] | null): void {
    this._cvaActive.set(true);
    this._cvaValue.set(v);
  }

  registerOnChange(fn: (v: string | string[] | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (this.isOpen() && !this.hostEl.nativeElement.contains(e.target as Node)) {
      this.isOpen.set(false);
    }
  }

  toggleOpen(): void {
    if (this.disabled()) return;
    this.isOpen.update(v => !v);
    if (!this.isOpen()) this.onTouched();
  }

  toggleExpand(id: string, e: Event): void {
    e.stopPropagation();
    const opt = this.flatOptions().find(o => o.node.id === id);
    this.expandedOverrides.update(map => {
      const next = new Map(map);
      next.set(id, !(opt?.expanded ?? true));
      return next;
    });
  }

  isSelected(id: string): boolean {
    return this.selectedIds().includes(id);
  }

  onSelect(node: DropDownTreeNode): void {
    if (node.disabled) return;
    if (this.multiple()) {
      const set = new Set(this.selectedIds());
      if (this.cascadeCheck() && node.children?.length) {
        const opt = this.flatOptions().find(o => o.node.id === node.id);
        const shouldCheck = !(opt?.checked ?? false);
        const applySubtree = (n: DropDownTreeNode) => {
          if (n.disabled) return;
          if (shouldCheck) set.add(n.id);
          else set.delete(n.id);
          for (const c of n.children ?? []) applySubtree(c);
        };
        applySubtree(node);
      } else {
        if (set.has(node.id)) set.delete(node.id);
        else set.add(node.id);
        this.syncParentCheckStates(this.nodes(), set);
      }
      this.emitValue(Array.from(set));
    } else {
      this.emitValue(node.id);
      this.isOpen.set(false);
    }
  }

  removeChip(id: string, e: Event): void {
    e.stopPropagation();
    const set = new Set(this.selectedIds());
    if (this.cascadeCheck()) {
      const target = this.findNode(this.nodes(), id);
      if (target) {
        const clearSubtree = (n: DropDownTreeNode) => {
          set.delete(n.id);
          for (const c of n.children ?? []) clearSubtree(c);
        };
        clearSubtree(target);
      } else {
        set.delete(id);
      }
      this.syncParentCheckStates(this.nodes(), set);
    } else {
      set.delete(id);
    }
    this.emitValue(Array.from(set));
  }

  private findNode(list: DropDownTreeNode[], id: string): DropDownTreeNode | null {
    for (const n of list) {
      if (n.id === id) return n;
      if (n.children?.length) {
        const found = this.findNode(n.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  private syncParentCheckStates(list: DropDownTreeNode[], set: Set<string>): void {
    if (!this.cascadeCheck()) return;
    const visit = (n: DropDownTreeNode): boolean => {
      if (!n.children?.length) return set.has(n.id);
      const enabledChildren = n.children.filter(c => !c.disabled);
      const results = enabledChildren.map(visit);
      const allChecked = results.length > 0 && results.every(Boolean);
      if (allChecked) set.add(n.id);
      else set.delete(n.id);
      return allChecked;
    };
    for (const n of list) visit(n);
  }

  clear(e: Event): void {
    e.stopPropagation();
    this.emitValue(this.multiple() ? [] : null);
  }

  private emitValue(val: string | string[] | null): void {
    this._cvaActive.set(true);
    this._cvaValue.set(val);
    this.onChange(val);
    this.valueChange.emit(val);
  }
}
