import { Directive, ElementRef, computed, forwardRef, inject, input, model, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextDropdownId = 0;

/**
 * Headless dropdown state & behavior controller supporting ARIA combobox/listbox
 * semantics, full keyboard navigation, focus restoration, and ControlValueAccessor
 * with zero default styling.
 */
@Directive({
  selector: '[ngxHeadlessDropdown]',
  exportAs: 'ngxHeadlessDropdown',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NgxHeadlessDropdownDirective),
      multi: true,
    },
  ],
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class NgxHeadlessDropdownDirective<T = unknown> implements ControlValueAccessor {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  readonly items = input<readonly T[]>([]);
  readonly value = model<T | null>(null);
  readonly open = model<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly getItemValue = input<(item: T) => unknown>(item => item);
  readonly getItemLabel = input<(item: T) => string>(item => String(item ?? ''));
  readonly isItemDisabled = input<(item: T) => boolean>(() => false);

  private readonly uid = ++nextDropdownId;
  readonly triggerId = `ngx-hl-dd-trigger-${this.uid}`;
  readonly listboxId = `ngx-hl-dd-listbox-${this.uid}`;

  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  readonly activeIndex = signal<number>(-1);

  readonly activeDescendantId = computed(() => {
    const idx = this.activeIndex();
    return this.open() && idx >= 0 && idx < this.items().length ? `${this.listboxId}-opt-${idx}` : null;
  });

  readonly selectedLabel = computed(() => {
    const current = this.value();
    if (current === null || current === undefined) return '';
    const getVal = this.getItemValue();
    const matched = this.items().find(item => Object.is(getVal(item), current) || Object.is(item, current));
    return matched !== undefined ? this.getItemLabel()(matched) : String(current);
  });

  private triggerEl: HTMLElement | null = null;
  private onChange: (value: T | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  registerTrigger(el: HTMLElement): void {
    this.triggerEl = el;
  }

  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && !this.hostEl.nativeElement.contains(target)) {
      this.close(false);
    }
  }

  optionId(index: number): string {
    return `${this.listboxId}-opt-${index}`;
  }

  isSelected(item: T): boolean {
    const current = this.value();
    if (current === null || current === undefined) return false;
    const itemVal = this.getItemValue()(item);
    return Object.is(itemVal, current) || Object.is(item, current);
  }

  toggle(): void {
    if (this.isDisabled()) return;
    if (this.open()) {
      this.close(true);
    } else {
      this.openMenu();
    }
  }

  openMenu(): void {
    if (this.isDisabled() || this.open()) return;
    this.open.set(true);
    const list = this.items();
    const selectedIdx = list.findIndex(item => this.isSelected(item) && !this.isItemDisabled()(item));
    if (selectedIdx >= 0) {
      this.activeIndex.set(selectedIdx);
    } else {
      const firstEnabled = list.findIndex(item => !this.isItemDisabled()(item));
      this.activeIndex.set(firstEnabled);
    }
  }

  close(restoreFocus = false): void {
    if (!this.open()) return;
    this.open.set(false);
    this.activeIndex.set(-1);
    this.onTouched();
    if (restoreFocus) {
      this.triggerEl?.focus();
    }
  }

  selectItem(item: T): void {
    if (this.isDisabled() || this.isItemDisabled()(item)) return;
    const nextVal = this.getItemValue()(item) as T;
    this.value.set(nextVal);
    this.onChange(nextVal);
    this.close(true);
  }

  moveActive(delta: number): void {
    const list = this.items();
    if (list.length === 0) return;
    const isDisabled = this.isItemDisabled();
    let idx = this.activeIndex();
    for (let remaining = list.length; remaining > 0; remaining--) {
      idx = idx < 0 ? (delta > 0 ? 0 : list.length - 1) : (idx + delta + list.length) % list.length;
      if (!isDisabled(list[idx])) {
        this.activeIndex.set(idx);
        return;
      }
    }
  }

  moveActiveToEdge(edge: 'first' | 'last'): void {
    const list = this.items();
    const isDisabled = this.isItemDisabled();
    if (edge === 'first') {
      const idx = list.findIndex(item => !isDisabled(item));
      this.activeIndex.set(idx);
      return;
    }
    for (let i = list.length - 1; i >= 0; i--) {
      if (!isDisabled(list[i])) {
        this.activeIndex.set(i);
        return;
      }
    }
  }

  handleTriggerKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.open()) {
          this.openMenu();
        } else {
          this.moveActive(1);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!this.open()) {
          this.openMenu();
        } else {
          this.moveActive(-1);
        }
        break;
      case 'Home':
        if (this.open()) {
          event.preventDefault();
          this.moveActiveToEdge('first');
        }
        break;
      case 'End':
        if (this.open()) {
          event.preventDefault();
          this.moveActiveToEdge('last');
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!this.open()) {
          this.openMenu();
        } else {
          const idx = this.activeIndex();
          const item = idx >= 0 ? this.items()[idx] : undefined;
          if (item !== undefined) {
            this.selectItem(item);
          } else {
            this.close(true);
          }
        }
        break;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          this.close(true);
        }
        break;
      case 'Tab':
        if (this.open()) {
          this.close(false);
        }
        break;
    }
  }

  writeValue(value: T | null): void {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }
}

/**
 * Trigger directive paired with `NgxHeadlessDropdownDirective`.
 */
@Directive({
  selector: '[ngxHeadlessDropdownTrigger]',
  standalone: true,
  host: {
    '[attr.id]': 'dropdown.triggerId',
    role: 'combobox',
    'aria-haspopup': 'listbox',
    '[attr.tabindex]': 'dropdown.isDisabled() ? -1 : 0',
    '[attr.aria-expanded]': 'dropdown.open()',
    '[attr.aria-controls]': 'dropdown.listboxId',
    '[attr.aria-activedescendant]': 'dropdown.activeDescendantId()',
    '[attr.aria-disabled]': 'dropdown.isDisabled() ? "true" : null',
    '[attr.data-state]': 'dropdown.open() ? "open" : "closed"',
    '(click)': 'dropdown.toggle()',
    '(keydown)': 'dropdown.handleTriggerKeydown($event)',
  },
})
export class NgxHeadlessDropdownTriggerDirective {
  readonly dropdown = inject(NgxHeadlessDropdownDirective);
  private readonly el = inject(ElementRef<HTMLElement>);

  constructor() {
    this.dropdown.registerTrigger(this.el.nativeElement);
  }
}

/**
 * Listbox container directive paired with `NgxHeadlessDropdownDirective`.
 */
@Directive({
  selector: '[ngxHeadlessDropdownListbox]',
  standalone: true,
  host: {
    '[attr.id]': 'dropdown.listboxId',
    role: 'listbox',
    '[hidden]': '!dropdown.open()',
    '[attr.data-state]': 'dropdown.open() ? "open" : "closed"',
  },
})
export class NgxHeadlessDropdownListboxDirective {
  readonly dropdown = inject(NgxHeadlessDropdownDirective);
}

/**
 * Option directive paired with `NgxHeadlessDropdownDirective`.
 */
@Directive({
  selector: '[ngxHeadlessDropdownOption]',
  standalone: true,
  host: {
    '[attr.id]': 'dropdown.optionId(index())',
    role: 'option',
    '[attr.aria-selected]': 'dropdown.isSelected(option())',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.data-selected]': 'dropdown.isSelected(option()) ? "" : null',
    '[attr.data-active]': 'dropdown.activeIndex() === index() ? "" : null',
    '(click)': 'onClick($event)',
    '(mouseenter)': 'onMouseEnter()',
  },
})
export class NgxHeadlessDropdownOptionDirective<T = unknown> {
  readonly dropdown = inject<NgxHeadlessDropdownDirective<T>>(NgxHeadlessDropdownDirective);
  readonly option = input.required<T>({ alias: 'ngxHeadlessDropdownOption' });
  readonly index = input<number>(0);

  readonly isDisabled = computed(() => this.dropdown.isItemDisabled()(this.option()));

  onClick(event: Event): void {
    event.stopPropagation();
    if (this.isDisabled()) return;
    this.dropdown.selectItem(this.option());
  }

  onMouseEnter(): void {
    if (!this.isDisabled()) {
      this.dropdown.activeIndex.set(this.index());
    }
  }
}
