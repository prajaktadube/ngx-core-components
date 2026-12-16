import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';

export interface TransferListItem<T = unknown> {
  key: string;
  label: string;
  description?: string;
  disabled?: boolean;
  data?: T;
}

/**
 * Accessible dual-listbox transfer control supporting search filtering,
 * keyboard navigation, RTL-aware transfer directions, and ControlValueAccessor.
 */
@Component({
  selector: 'ngx-transfer-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TransferListComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-transfer-list" [class.disabled]="isDisabled()">
      <!-- Available / Source Pane -->
      <section class="transfer-pane" [attr.aria-label]="sourceTitle()">
        <header class="pane-header">
          <span class="pane-title">{{ sourceTitle() }}</span>
          <span class="pane-count">{{ sourceSelectedKeys().length }} / {{ sourceItems().length }}</span>
        </header>

        @if (searchable()) {
          <div class="pane-search">
            <input
              type="search"
              class="pane-search-input"
              [value]="sourceQuery()"
              [placeholder]="i18n.common.search"
              [disabled]="isDisabled()"
              [attr.aria-label]="i18n.common.search + ' ' + sourceTitle()"
              (input)="sourceQuery.set($any($event.target).value)"
            />
          </div>
        }

        <ul
          class="pane-list"
          role="listbox"
          tabindex="-1"
          aria-multiselectable="true"
          [attr.aria-label]="sourceTitle()"
          (keydown)="onListKeydown('source', $event)"
        >
          @for (item of filteredSourceItems(); track item.key) {
            <li
              role="option"
              class="pane-item"
              [class.selected]="isChecked('source', item.key)"
              [class.item-disabled]="item.disabled"
              [attr.tabindex]="item.disabled || isDisabled() ? -1 : 0"
              [attr.aria-selected]="isChecked('source', item.key)"
              [attr.aria-disabled]="item.disabled ? 'true' : null"
              (click)="toggleItem('source', item)"
              (keydown)="onOptionKeydown('source', item, $event)"
            >
              <span class="item-check" aria-hidden="true">{{ isChecked('source', item.key) ? '☑' : '☐' }}</span>
              <span class="item-text">
                <span class="item-label">{{ item.label }}</span>
                @if (item.description) {
                  <span class="item-desc">{{ item.description }}</span>
                }
              </span>
            </li>
          } @empty {
            <li class="pane-empty">{{ i18n.common.noData }}</li>
          }
        </ul>
      </section>

      <!-- Action Buttons -->
      <div class="transfer-actions" role="group" aria-label="Transfer controls">
        <button
          type="button"
          class="transfer-btn"
          aria-label="Move selected to target"
          [disabled]="isDisabled() || sourceSelectedKeys().length === 0"
          (click)="moveSelectedToTarget()"
        >
          {{ isRtl() ? '‹' : '›' }}
        </button>
        @if (showMoveAll()) {
          <button
            type="button"
            class="transfer-btn"
            aria-label="Move all to target"
            [disabled]="isDisabled() || movableSourceCount() === 0"
            (click)="moveAllToTarget()"
          >
            {{ isRtl() ? '«' : '»' }}
          </button>
        }
        <button
          type="button"
          class="transfer-btn"
          aria-label="Move selected to source"
          [disabled]="isDisabled() || targetSelectedKeys().length === 0"
          (click)="moveSelectedToSource()"
        >
          {{ isRtl() ? '›' : '‹' }}
        </button>
        @if (showMoveAll()) {
          <button
            type="button"
            class="transfer-btn"
            aria-label="Move all to source"
            [disabled]="isDisabled() || movableTargetCount() === 0"
            (click)="moveAllToSource()"
          >
            {{ isRtl() ? '»' : '«' }}
          </button>
        }
      </div>

      <!-- Selected / Target Pane -->
      <section class="transfer-pane" [attr.aria-label]="targetTitle()">
        <header class="pane-header">
          <span class="pane-title">{{ targetTitle() }}</span>
          <span class="pane-count">{{ targetSelectedKeys().length }} / {{ targetItems().length }}</span>
        </header>

        @if (searchable()) {
          <div class="pane-search">
            <input
              type="search"
              class="pane-search-input"
              [value]="targetQuery()"
              [placeholder]="i18n.common.search"
              [disabled]="isDisabled()"
              [attr.aria-label]="i18n.common.search + ' ' + targetTitle()"
              (input)="targetQuery.set($any($event.target).value)"
            />
          </div>
        }

        <ul
          class="pane-list"
          role="listbox"
          tabindex="-1"
          aria-multiselectable="true"
          [attr.aria-label]="targetTitle()"
          (keydown)="onListKeydown('target', $event)"
        >
          @for (item of filteredTargetItems(); track item.key) {
            <li
              role="option"
              class="pane-item"
              [class.selected]="isChecked('target', item.key)"
              [class.item-disabled]="item.disabled"
              [attr.tabindex]="item.disabled || isDisabled() ? -1 : 0"
              [attr.aria-selected]="isChecked('target', item.key)"
              [attr.aria-disabled]="item.disabled ? 'true' : null"
              (click)="toggleItem('target', item)"
              (keydown)="onOptionKeydown('target', item, $event)"
            >
              <span class="item-check" aria-hidden="true">{{ isChecked('target', item.key) ? '☑' : '☐' }}</span>
              <span class="item-text">
                <span class="item-label">{{ item.label }}</span>
                @if (item.description) {
                  <span class="item-desc">{{ item.description }}</span>
                }
              </span>
            </li>
          } @empty {
            <li class="pane-empty">{{ i18n.common.noData }}</li>
          }
        </ul>
      </section>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        font-family: var(--ngx-font-family, system-ui, sans-serif);
      }
      .ngx-transfer-list {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
        gap: 12px;
        align-items: stretch;
      }
      .transfer-pane {
        display: flex;
        flex-direction: column;
        border: 1px solid var(--ngx-input-border, #d1d5db);
        border-radius: var(--ngx-input-radius, 10px);
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-input-text, #111827);
        overflow: hidden;
        min-height: 240px;
      }
      .pane-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 12px;
        border-bottom: 1px solid var(--ngx-border, #e5e7eb);
        background: var(--ngx-surface-subtle, #f8fafc);
        font-size: 13px;
        font-weight: 600;
      }
      .pane-count {
        font-size: 12px;
        color: var(--ngx-text-muted, #6b7280);
        font-weight: 500;
      }
      .pane-search {
        padding: 8px 10px;
        border-bottom: 1px solid var(--ngx-border, #e5e7eb);
      }
      .pane-search-input {
        width: 100%;
        min-height: 34px;
        padding: 4px 10px;
        border: 1px solid var(--ngx-input-border, #d1d5db);
        border-radius: 6px;
        background: var(--ngx-input-bg, #ffffff);
        color: inherit;
        font: inherit;
        font-size: 13px;
        box-sizing: border-box;
      }
      .pane-list {
        list-style: none;
        margin: 0;
        padding: 4px;
        flex: 1;
        overflow-y: auto;
        max-height: 260px;
      }
      .pane-item {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        min-height: 36px;
        padding: 8px 10px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 13.5px;
      }
      .pane-item:hover:not(.item-disabled) {
        background: rgba(148, 163, 184, 0.14);
      }
      .pane-item.selected {
        background: rgba(79, 70, 229, 0.12);
      }
      .pane-item:focus-visible {
        outline: 2px solid var(--ngx-color-primary, #4f46e5);
        outline-offset: -2px;
      }
      .pane-item.item-disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .item-text {
        display: flex;
        flex-direction: column;
      }
      .item-desc {
        font-size: 11.5px;
        color: var(--ngx-text-muted, #6b7280);
      }
      .pane-empty {
        padding: 20px 12px;
        text-align: center;
        font-size: 13px;
        color: var(--ngx-text-muted, #6b7280);
      }
      .transfer-actions {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 8px;
      }
      .transfer-btn {
        min-width: 38px;
        min-height: 38px;
        border: 1px solid var(--ngx-input-border, #d1d5db);
        border-radius: 8px;
        background: var(--ngx-input-bg, #ffffff);
        color: inherit;
        font-size: 16px;
        font-weight: 600;
        cursor: pointer;
      }
      .transfer-btn:hover:not(:disabled) {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .transfer-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      @media (max-width: 640px) {
        .ngx-transfer-list {
          grid-template-columns: 1fr;
        }
        .transfer-actions {
          flex-direction: row;
        }
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .transfer-pane,
        .transfer-btn,
        .pane-search-input {
          background: var(--ngx-input-bg, #1f2937);
          color: var(--ngx-input-text, #f9fafb);
          border-color: var(--ngx-input-border, #374151);
        }
        .pane-header {
          background: #111827;
          border-bottom-color: #374151;
        }
      }
    `,
  ],
})
export class TransferListComponent<T = unknown> implements ControlValueAccessor {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;

  readonly items = input<TransferListItem<T>[]>([]);
  readonly targetKeys = model<string[]>([]);
  readonly sourceTitle = input<string>('Available');
  readonly targetTitle = input<string>('Selected');
  readonly searchable = input<boolean>(true);
  readonly showMoveAll = input<boolean>(true);
  readonly disabled = input<boolean>(false);

  readonly targetKeysChange = output<string[]>();

  readonly sourceQuery = signal('');
  readonly targetQuery = signal('');
  readonly sourceSelectedKeys = signal<string[]>([]);
  readonly targetSelectedKeys = signal<string[]>([]);
  private readonly cvaDisabled = signal(false);

  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  readonly sourceItems = computed(() => {
    const selectedSet = new Set(this.targetKeys());
    return this.items().filter(item => !selectedSet.has(item.key));
  });

  readonly targetItems = computed(() => {
    const selectedSet = new Set(this.targetKeys());
    return this.items().filter(item => selectedSet.has(item.key));
  });

  readonly filteredSourceItems = computed(() => {
    const q = this.sourceQuery().trim().toLowerCase();
    return q ? this.sourceItems().filter(item => item.label.toLowerCase().includes(q)) : this.sourceItems();
  });

  readonly filteredTargetItems = computed(() => {
    const q = this.targetQuery().trim().toLowerCase();
    return q ? this.targetItems().filter(item => item.label.toLowerCase().includes(q)) : this.targetItems();
  });

  readonly movableSourceCount = computed(() => this.sourceItems().filter(i => !i.disabled).length);
  readonly movableTargetCount = computed(() => this.targetItems().filter(i => !i.disabled).length);

  private onChange: (keys: string[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  isRtl(): boolean {
    const el = this.hostEl.nativeElement;
    return el.closest('[dir="rtl"]') !== null || getComputedStyle(el).direction === 'rtl';
  }

  isChecked(side: 'source' | 'target', key: string): boolean {
    const list = side === 'source' ? this.sourceSelectedKeys() : this.targetSelectedKeys();
    return list.includes(key);
  }

  toggleItem(side: 'source' | 'target', item: TransferListItem<T>): void {
    if (this.isDisabled() || item.disabled) return;
    const targetSignal = side === 'source' ? this.sourceSelectedKeys : this.targetSelectedKeys;
    const current = targetSignal();
    if (current.includes(item.key)) {
      targetSignal.set(current.filter(k => k !== item.key));
    } else {
      targetSignal.set([...current, item.key]);
    }
  }

  onOptionKeydown(side: 'source' | 'target', item: TransferListItem<T>, event: KeyboardEvent): void {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.toggleItem(side, item);
    }
  }

  onListKeydown(_side: 'source' | 'target', event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const current = document.activeElement as HTMLElement | null;
    if (!current || current.getAttribute('role') !== 'option') return;
    const list = current.parentElement;
    if (!list) return;
    const options = Array.from(list.querySelectorAll<HTMLElement>('[role="option"]:not(.item-disabled)'));
    const idx = options.indexOf(current);
    if (idx < 0 || options.length === 0) return;
    event.preventDefault();
    const nextIdx =
      event.key === 'ArrowDown' ? (idx + 1) % options.length : (idx - 1 + options.length) % options.length;
    options[nextIdx]?.focus();
  }

  moveSelectedToTarget(): void {
    if (this.isDisabled()) return;
    const toMove = new Set(this.sourceSelectedKeys());
    if (toMove.size === 0) return;
    const next = [
      ...this.targetKeys(),
      ...this.sourceItems()
        .filter(i => toMove.has(i.key) && !i.disabled)
        .map(i => i.key),
    ];
    this.sourceSelectedKeys.set([]);
    this.commitTargetKeys(next);
  }

  moveAllToTarget(): void {
    if (this.isDisabled()) return;
    const movable = this.sourceItems()
      .filter(i => !i.disabled)
      .map(i => i.key);
    if (movable.length === 0) return;
    this.sourceSelectedKeys.set([]);
    this.commitTargetKeys([...this.targetKeys(), ...movable]);
  }

  moveSelectedToSource(): void {
    if (this.isDisabled()) return;
    const toRemove = new Set(this.targetSelectedKeys());
    if (toRemove.size === 0) return;
    const disabledTarget = new Set(
      this.targetItems()
        .filter(i => i.disabled)
        .map(i => i.key)
    );
    const next = this.targetKeys().filter(key => !toRemove.has(key) || disabledTarget.has(key));
    this.targetSelectedKeys.set([]);
    this.commitTargetKeys(next);
  }

  moveAllToSource(): void {
    if (this.isDisabled()) return;
    const disabledTarget = new Set(
      this.targetItems()
        .filter(i => i.disabled)
        .map(i => i.key)
    );
    const next = this.targetKeys().filter(key => disabledTarget.has(key));
    this.targetSelectedKeys.set([]);
    this.commitTargetKeys(next);
  }

  writeValue(keys: string[] | null): void {
    this.targetKeys.set(Array.isArray(keys) ? [...keys] : []);
  }

  registerOnChange(fn: (keys: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  private commitTargetKeys(keys: string[]): void {
    const unique = Array.from(new Set(keys));
    this.targetKeys.set(unique);
    this.onChange(unique);
    this.onTouched();
    this.targetKeysChange.emit(unique);
  }
}
