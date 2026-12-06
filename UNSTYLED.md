# Headless & Unstyled Component Architecture Proposal

This proposal outlines the strategy for introducing unstyled/headless primitives into `ngx-core-components`. The goal is to allow enterprise consumers to leverage the robust, fully-tested, accessible behavior of the library while bringing their own CSS (TailwindCSS, Vanilla CSS, Styled Components, etc.).

---

## 🚀 1. The Strategy: Why Headless?

Enterprise developers face a common dilemma: they want the complex logic (keyboard navigation, focus traps, aria-state, form bindings) of a library but need it to look exactly like their company's custom design system. Standard themed components often require heavy CSS overrides (with `::ng-deep` or `!important`) which are fragile and hard to maintain.

A **headless** component separating **behavior & state** from **visual presentation** solves this:

- **Zero Default Styles**: No CSS classes, no inline styles, no default borders/colors.
- **Full Behavior**: Handles ARIA roles, states, keydown events, and `ControlValueAccessor` (Angular Forms).
- **Style Agnostic**: Consumers style the DOM elements directly using their utility classes (e.g. Tailwind) or custom CSS variables.

---

## 🛠️ 2. Architectural Patterns for Angular

We explore two primary patterns for headless components in Angular:

### Pattern A: Behavior-Only Directives (Recommended)

Expose attributes that can be applied to standard HTML tags. This mirrors the Radix UI or React Aria model.

**Usage:**

```html
<button
  ngxHeadlessSwitch
  [checked]="isActive"
  (checkedChange)="toggleActive($event)"
  class="w-11 h-6 bg-gray-200 rounded-full transition-colors relative focus:outline-none"
  [class.bg-blue-600]="isActive"
>
  <span
    class="block w-4 h-4 bg-white rounded-full transition-transform"
    [class.translate-x-6]="isActive"
    [class.translate-x-1]="!isActive"
  ></span>
</button>
```

**Benefits:**

- Complete DOM freedom: Consumer controls the wrapper tag (`<button>`, `<div>`, etc.).
- Perfect integration with utility CSS (TailwindCSS) or custom markup structures.

---

### Pattern B: Unstyled Shell Components

Provide standard components that render a clean DOM structure but omit all visual styling from their `@Component` decorator.

**Usage:**

```html
<ngx-unstyled-dropdown [options]="items" [(value)]="selectedItem">
  <ng-template #trigger let-label="label">
    <button class="custom-trigger-class">{{ label }}</button>
  </ng-template>
</ngx-unstyled-dropdown>
```

**Benefits:**

- Easier to drop in for developers who still want component tags but prefer to style it via high-level CSS class selectors (e.g. `.ngx-unstyled-dropdown-popup`).

---

## 💻 3. Signal-First Implementation: Headless Switch Directive

`NgxHeadlessSwitchDirective` (available from `ngx-core-components/unstyled`) follows the signals-first architecture:

1. ARIA attributes (`role="switch"`, `aria-checked`, `aria-disabled`, `aria-readonly`) and `data-state` attributes.
2. Keyboard handling (`Space` / `Enter` to toggle).
3. Focus management (`tabindex="0"` / `-1` when disabled).
4. Full Angular Form integration (`ControlValueAccessor`) with `model()` / `input()` signals and `host` bindings.

```typescript
import { Directive, computed, forwardRef, input, model, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Directive({
  selector: '[ngxHeadlessSwitch]',
  exportAs: 'ngxHeadlessSwitch',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NgxHeadlessSwitchDirective),
      multi: true,
    },
  ],
  host: {
    role: 'switch',
    '[attr.tabindex]': 'isDisabled() ? -1 : 0',
    '[attr.aria-checked]': 'checked()',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-readonly]': 'readonly() ? "true" : null',
    '[attr.data-state]': 'checked() ? "checked" : "unchecked"',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '(click)': 'onHostClick($event)',
    '(keydown)': 'onHostKeydown($event)',
    '(blur)': 'onHostBlur()',
  },
})
export class NgxHeadlessSwitchDirective implements ControlValueAccessor {
  checked = model<boolean>(false);
  disabled = input<boolean>(false);
  readonly = input<boolean>(false);

  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private onChange: (val: boolean) => void = () => {};
  private onTouched: () => void = () => {};

  onHostClick(event: Event): void {
    if (this.isDisabled()) {
      event.preventDefault();
      return;
    }
    this.toggle();
  }

  onHostKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.toggle();
    }
  }

  onHostBlur(): void {
    this.onTouched();
  }

  toggle(): void {
    if (this.isDisabled() || this.readonly()) return;
    const next = !this.checked();
    this.checked.set(next);
    this.onChange(next);
    this.onTouched();
  }

  writeValue(value: boolean): void {
    this.checked.set(Boolean(value));
  }

  registerOnChange(fn: (val: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }
}
```

---

## 📈 4. Delivery Status

1. **Phase 1: Foundation (Implemented)**
   - `ngx-core-components/unstyled` secondary entry point created.
   - Exported `NgxHeadlessSwitchDirective`, `NgxHeadlessDropdownDirective` (+ Trigger/Listbox/Option directives), and `NgxHeadlessAccordionDirective` (+ Item/Trigger/Panel directives).
2. **Phase 2: Expand Scope**
   - Add state services for complex multi-part widgets (e.g. Headless Tab Strip, Headless Tree View).
3. **Phase 3: Community & Examples**
   - Provide a suite of TailwindCSS and CSS Modules examples in our documentation site.
