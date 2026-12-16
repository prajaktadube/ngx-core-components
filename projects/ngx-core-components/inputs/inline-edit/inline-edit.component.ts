import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  forwardRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Click-to-edit inline text field with Save/Cancel controls, Enter/Escape handling,
 * and `ControlValueAccessor` integration.
 */
@Component({
  selector: 'ngx-inline-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InlineEditComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-inline-edit" [class.editing]="editing()" [class.disabled]="isDisabled()">
      @if (!editing()) {
        <button
          type="button"
          class="ngx-inline-display"
          [disabled]="isDisabled() || readonly()"
          [attr.aria-label]="ariaLabel() || 'Edit value'"
          (click)="startEdit()"
        >
          <span class="ngx-inline-text" [class.empty]="!valueSignal()">{{ valueSignal() || emptyText() }}</span>
          @if (!isDisabled() && !readonly()) {
            <span class="ngx-inline-pencil" aria-hidden="true">✎</span>
          }
        </button>
      } @else {
        <div class="ngx-inline-editor">
          <input
            #editorInput
            type="text"
            class="ngx-inline-input"
            [value]="draftValue()"
            [placeholder]="placeholder()"
            [attr.maxlength]="maxlength() > 0 ? maxlength() : null"
            [attr.aria-label]="ariaLabel() || placeholder()"
            (input)="draftValue.set($any($event.target).value)"
            (keydown.enter)="save()"
            (keydown.escape)="cancel()"
          />
          @if (showActions()) {
            <button type="button" class="ngx-inline-action save" aria-label="Save" (click)="save()">✓</button>
            <button type="button" class="ngx-inline-action cancel" aria-label="Cancel" (click)="cancel()">✕</button>
          }
        </div>
        @if (error()) {
          <div class="ngx-inline-error" role="alert">{{ error() }}</div>
        }
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }
      .ngx-inline-edit {
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-inline-display {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px;
        border: 1px dashed transparent;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text, #0f172a);
        font: inherit;
        cursor: pointer;
      }
      .ngx-inline-display:hover:not(:disabled) {
        border-color: var(--ngx-color-border, #cbd5e1);
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .ngx-inline-text.empty {
        color: var(--ngx-color-text-secondary, #64748b);
        font-style: italic;
      }
      .ngx-inline-pencil {
        font-size: 0.78rem;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .ngx-inline-editor {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .ngx-inline-input {
        border: 1px solid var(--ngx-color-primary, #4f46e5);
        border-radius: 6px;
        padding: 5px 8px;
        font: inherit;
        background: var(--ngx-color-surface, #fff);
        color: var(--ngx-color-text, #0f172a);
      }
      .ngx-inline-action {
        width: 28px;
        height: 28px;
        border-radius: 6px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        background: var(--ngx-color-surface, #fff);
        cursor: pointer;
      }
      .ngx-inline-action.save {
        color: var(--ngx-color-success, #10b981);
      }
      .ngx-inline-action.cancel {
        color: var(--ngx-color-danger, #ef4444);
      }
      .ngx-inline-error {
        margin-top: 4px;
        font-size: 0.78rem;
        color: var(--ngx-color-danger, #dc2626);
      }
    `,
  ],
})
export class InlineEditComponent implements ControlValueAccessor {
  readonly placeholder = input<string>('Enter value');
  readonly emptyText = input<string>('Click to edit');
  readonly ariaLabel = input<string>('');
  readonly required = input<boolean>(false);
  readonly maxlength = input<number>(0);
  readonly disabled = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly showActions = input<boolean>(true);
  readonly value = input<string | undefined>(undefined);

  readonly valueChange = output<string>();
  readonly saved = output<string>();
  readonly cancelled = output<void>();

  readonly editorInput = viewChild<ElementRef<HTMLInputElement>>('editorInput');

  readonly valueSignal = signal<string>('');
  readonly draftValue = signal<string>('');
  readonly editing = signal(false);
  readonly error = signal('');
  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      const ext = this.value();
      if (ext !== undefined) {
        this.valueSignal.set(ext);
      }
    });
  }

  writeValue(value: string | null): void {
    this.valueSignal.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  startEdit(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.draftValue.set(this.valueSignal());
    this.error.set('');
    this.editing.set(true);
    queueMicrotask(() => this.editorInput()?.nativeElement.focus());
  }

  save(): void {
    const next = this.draftValue();
    if (this.required() && !next.trim()) {
      this.error.set('This field is required.');
      return;
    }
    this.valueSignal.set(next);
    this.editing.set(false);
    this.error.set('');
    this.onChange(next);
    this.onTouched();
    this.valueChange.emit(next);
    this.saved.emit(next);
  }

  cancel(): void {
    this.editing.set(false);
    this.error.set('');
    this.onTouched();
    this.cancelled.emit();
  }
}
