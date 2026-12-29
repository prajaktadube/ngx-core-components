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
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';
import { useFloatingPopup } from '../shared/floating-popup.util';

export interface ComboBoxColumn<T = Record<string, unknown>> {
  field: keyof T & string;
  title: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

@Component({
  selector: 'ngx-multi-column-combobox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MultiColumnComboBoxComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-mcc" [class.disabled]="disabled()">
      @if (label()) {
        <label class="mcc-label" [attr.for]="inputId">{{ label() }}</label>
      }
      <div class="mcc-wrap" [class.focused]="focused() || isOpen()" [class.disabled]="disabled()">
        <input
          class="mcc-input"
          [id]="inputId"
          type="text"
          role="combobox"
          [value]="displayText()"
          [placeholder]="placeholder() || i18n.dropdown.searchPlaceholder"
          [disabled]="disabled()"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-controls]="popupId"
          [attr.aria-autocomplete]="'list'"
          (focus)="onFocus()"
          (blur)="onBlur()"
          (input)="onInput($event)"
          (keydown)="onKeydown($event)"
        />
        @if (
          clearable() && (displayText() || (resolvedValue() !== null && resolvedValue() !== undefined)) && !disabled()
        ) {
          <button
            type="button"
            class="mcc-icon-btn"
            [attr.aria-label]="i18n.dropdown.clearSelection"
            (mousedown)="$event.preventDefault()"
            (click)="clear($event)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        }
        <button
          type="button"
          class="mcc-icon-btn"
          aria-label="Toggle options"
          [disabled]="disabled()"
          (mousedown)="$event.preventDefault()"
          (click)="toggleOpen()"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            [style.transform]="isOpen() ? 'rotate(180deg)' : null"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      @if (isOpen()) {
        <div
          class="mcc-popup"
          [id]="popupId"
          role="listbox"
          tabindex="-1"
          [style.top]="floatingStyle().top"
          [style.bottom]="floatingStyle().bottom"
          [style.left]="floatingStyle().left"
          [style.max-height]="floatingStyle().maxHeight"
          [style.z-index]="floatingStyle().zIndex"
          (mousedown)="$event.preventDefault()"
          (click)="$event.stopPropagation()"
          (keydown.escape)="isOpen.set(false)"
        >
          @if (filteredData().length === 0) {
            <div class="mcc-empty">{{ i18n.dropdown.noResults }}</div>
          } @else {
            <table class="mcc-table">
              <thead>
                <tr>
                  @for (col of columns(); track col.field) {
                    <th [style.width]="col.width || null" [style.text-align]="col.align || 'start'">
                      {{ col.title }}
                    </th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of filteredData(); track getRowKey(row); let idx = $index) {
                  <tr
                    role="option"
                    [class.active]="activeIndex() === idx"
                    [class.selected]="isSelected(row)"
                    [attr.aria-selected]="isSelected(row)"
                    (mouseenter)="activeIndex.set(idx)"
                    (click)="selectRow(row)"
                  >
                    @for (col of columns(); track col.field) {
                      <td [style.text-align]="col.align || 'start'">{{ row[col.field] }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          }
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
      .mcc-label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-input-label, var(--ngx-color-text, #334155));
        margin-bottom: 6px;
      }
      .mcc-wrap {
        display: flex;
        align-items: center;
        height: var(--ngx-input-height, 38px);
        border: 1px solid var(--ngx-input-border, var(--ngx-color-border, #cbd5e1));
        border-radius: var(--ngx-input-radius, 8px);
        background: var(--ngx-input-bg, var(--ngx-color-surface, #ffffff));
        padding-inline: 12px 4px;
        gap: 2px;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }
      .mcc-wrap:hover:not(.disabled) {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .mcc-wrap.focused {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        box-shadow: 0 0 0 3px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.16));
      }
      .mcc-wrap.disabled {
        opacity: 0.6;
        cursor: not-allowed;
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .mcc-input {
        flex: 1;
        min-width: 0;
        border: none;
        background: transparent;
        outline: none;
        font-size: 13px;
        font-weight: 500;
        color: var(--ngx-input-text, var(--ngx-color-text, #0f172a));
        font-family: inherit;
      }
      .mcc-input::placeholder {
        color: var(--ngx-color-text-disabled, #94a3b8);
      }
      .mcc-icon-btn {
        width: 26px;
        height: 26px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
      }
      .mcc-icon-btn:hover:not(:disabled) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .mcc-popup {
        position: fixed;
        width: min(460px, calc(100vw - 16px));
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.14);
        overflow: auto;
        z-index: 1100;
        max-height: 280px;
      }
      .mcc-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12.5px;
      }
      thead th {
        position: sticky;
        top: 0;
        background: var(--ngx-color-surface-alt, #f8fafc);
        color: var(--ngx-color-text-secondary, #475569);
        font-size: 10.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        padding: 8px 12px;
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
        white-space: nowrap;
      }
      tbody tr {
        cursor: pointer;
        border-bottom: 1px solid var(--ngx-color-border, #f1f5f9);
      }
      tbody tr:last-child {
        border-bottom: none;
      }
      tbody tr.active {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      tbody tr.selected {
        background: var(--ngx-color-primary-light, #eef2ff);
        color: var(--ngx-color-primary, #4f46e5);
        font-weight: 600;
      }
      tbody td {
        padding: 8px 12px;
        white-space: nowrap;
      }
      .mcc-empty {
        padding: 18px 12px;
        text-align: center;
        font-size: 12px;
        color: var(--ngx-color-text-secondary, #64748b);
      }
    `,
  ],
})
export class MultiColumnComboBoxComponent<
  T extends Record<string, unknown> = Record<string, unknown>,
> implements ControlValueAccessor {
  private static nextId = 0;
  readonly inputId = `ngx-mcc-${MultiColumnComboBoxComponent.nextId++}`;
  readonly popupId = `${this.inputId}-listbox`;
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  data = input<T[]>([]);
  columns = input<ComboBoxColumn<T>[]>([]);
  textField = input<keyof T & string>('name' as keyof T & string);
  valueField = input<keyof T & string>('id' as keyof T & string);
  value = input<unknown>(null);
  label = input('');
  placeholder = input('');
  clearable = input(true);
  disabled = input(false);

  valueChange = output<unknown>();
  selectionChange = output<T | null>();

  isOpen = signal(false);
  focused = signal(false);
  activeIndex = signal(0);
  private _search = signal<string | null>(null);
  private _cvaActive = signal(false);
  private _cvaValue = signal<unknown>(null);

  readonly floatingStyle = useFloatingPopup(this.hostEl, this.isOpen, {
    anchorSelector: '.mcc-wrap',
    preferredWidth: 460,
    estimatedHeight: 280,
    maxHeightCap: 300,
    onClose: () => this.isOpen.set(false),
  });

  private onChange: (v: unknown) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  resolvedValue = computed(() => (this._cvaActive() ? this._cvaValue() : this.value()));

  selectedItem = computed<T | null>(() => {
    const val = this.resolvedValue();
    if (val == null) return null;
    const vf = this.valueField();
    return this.data().find(row => row[vf] === val) ?? null;
  });

  displayText = computed(() => {
    const typing = this._search();
    if (typing !== null) return typing;
    const item = this.selectedItem();
    return item ? String(item[this.textField()] ?? '') : '';
  });

  filteredData = computed(() => {
    const q = (this._search() ?? '').trim().toLowerCase();
    if (!q) return this.data();
    const cols = this.columns();
    return this.data().filter(row =>
      cols.some(c =>
        String(row[c.field] ?? '')
          .toLowerCase()
          .includes(q)
      )
    );
  });

  writeValue(v: unknown): void {
    this._cvaActive.set(true);
    this._cvaValue.set(v);
  }

  registerOnChange(fn: (v: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (this.isOpen() && !this.hostEl.nativeElement.contains(e.target as Node)) {
      this.isOpen.set(false);
      this._search.set(null);
    }
  }

  getRowKey(row: T): string {
    return String(row[this.valueField()] ?? '');
  }

  isSelected(row: T): boolean {
    return this.resolvedValue() === row[this.valueField()];
  }

  onFocus(): void {
    this.focused.set(true);
    if (!this.disabled()) this.isOpen.set(true);
  }

  onBlur(): void {
    this.focused.set(false);
    this._search.set(null);
    this.onTouched();
  }

  toggleOpen(): void {
    if (this.disabled()) return;
    this.isOpen.update(v => !v);
    if (this.isOpen()) this.activeIndex.set(0);
  }

  onInput(e: Event): void {
    this._search.set((e.target as HTMLInputElement).value);
    this.isOpen.set(true);
    this.activeIndex.set(0);
  }

  onKeydown(e: KeyboardEvent): void {
    const rows = this.filteredData();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.isOpen.set(true);
      this.activeIndex.update(i => Math.min(rows.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.activeIndex.update(i => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && this.isOpen() && rows[this.activeIndex()]) {
      e.preventDefault();
      this.selectRow(rows[this.activeIndex()]);
    } else if (e.key === 'Escape') {
      this.isOpen.set(false);
      this._search.set(null);
    }
  }

  selectRow(row: T): void {
    const nextVal = row[this.valueField()];
    this._cvaActive.set(true);
    this._cvaValue.set(nextVal);
    this._search.set(null);
    this.isOpen.set(false);
    this.onChange(nextVal);
    this.valueChange.emit(nextVal);
    this.selectionChange.emit(row);
  }

  clear(e: Event): void {
    e.stopPropagation();
    this._cvaActive.set(true);
    this._cvaValue.set(null);
    this._search.set(null);
    this.onChange(null);
    this.valueChange.emit(null);
    this.selectionChange.emit(null);
  }
}
