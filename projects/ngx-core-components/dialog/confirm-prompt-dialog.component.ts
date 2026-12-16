import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';
import type { DialogRef } from './dialog.service';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'danger';
  closeOnBackdrop?: boolean;
}

export interface PromptDialogOptions {
  title: string;
  message?: string;
  label?: string;
  placeholder?: string;
  initialValue?: string;
  required?: boolean;
  confirmText?: string;
  cancelText?: string;
  closeOnBackdrop?: boolean;
}

@Component({
  selector: 'ngx-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-preset-dialog">
      <div class="ngx-preset-header">
        <h3 class="ngx-preset-title">{{ dialogData?.title }}</h3>
        <button type="button" class="ngx-preset-close" [attr.aria-label]="i18n.dialog.close" (click)="close(false)">
          ✕
        </button>
      </div>
      <p class="ngx-preset-message">{{ dialogData?.message }}</p>
      <div class="ngx-preset-actions">
        <button type="button" class="ngx-preset-btn ngx-preset-btn-ghost" (click)="close(false)">
          {{ dialogData?.cancelText || 'Cancel' }}
        </button>
        <button
          type="button"
          class="ngx-preset-btn"
          [class.ngx-preset-btn-danger]="dialogData?.variant === 'danger'"
          [class.ngx-preset-btn-primary]="dialogData?.variant !== 'danger'"
          (click)="close(true)"
        >
          {{ dialogData?.confirmText || 'Confirm' }}
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .ngx-preset-dialog {
        padding: 20px;
        color: var(--ngx-color-text, #0f172a);
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-preset-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 10px;
      }
      .ngx-preset-title {
        margin: 0;
        font-size: 1.05rem;
        font-weight: 700;
      }
      .ngx-preset-close {
        border: none;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        cursor: pointer;
        border-radius: 6px;
        width: 28px;
        height: 28px;
      }
      .ngx-preset-close:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .ngx-preset-message {
        margin: 0 0 18px;
        font-size: 0.92rem;
        line-height: 1.5;
        color: var(--ngx-color-text-secondary, #475569);
      }
      .ngx-preset-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .ngx-preset-btn {
        padding: 8px 14px;
        border-radius: 7px;
        font-size: 0.875rem;
        font-weight: 600;
        border: 1px solid transparent;
        cursor: pointer;
      }
      .ngx-preset-btn-ghost {
        background: var(--ngx-color-surface, #fff);
        border-color: var(--ngx-color-border, #cbd5e1);
        color: var(--ngx-color-text, #334155);
      }
      .ngx-preset-btn-primary {
        background: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-text-inverse, #fff);
      }
      .ngx-preset-btn-danger {
        background: var(--ngx-color-danger, #dc2626);
        color: #fff;
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  @Input() dialogData?: ConfirmDialogOptions;
  @Input() dialogRef?: DialogRef<boolean>;

  close(confirmed: boolean): void {
    this.dialogRef?.close(confirmed);
  }
}

@Component({
  selector: 'ngx-prompt-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-preset-dialog">
      <div class="ngx-preset-header">
        <h3 class="ngx-preset-title">{{ dialogData?.title }}</h3>
        <button type="button" class="ngx-preset-close" [attr.aria-label]="i18n.dialog.close" (click)="cancel()">
          ✕
        </button>
      </div>
      @if (dialogData?.message) {
        <p class="ngx-preset-message">{{ dialogData?.message }}</p>
      }
      <div class="ngx-preset-field">
        @if (dialogData?.label) {
          <label class="ngx-preset-label" for="ngx-prompt-input">{{ dialogData?.label }}</label>
        }
        <input
          id="ngx-prompt-input"
          type="text"
          class="ngx-preset-input"
          [value]="value()"
          [placeholder]="dialogData?.placeholder || ''"
          (input)="onInput($event)"
          (keydown.enter)="submit()"
        />
        @if (error()) {
          <div class="ngx-preset-error" role="alert">{{ error() }}</div>
        }
      </div>
      <div class="ngx-preset-actions">
        <button type="button" class="ngx-preset-btn ngx-preset-btn-ghost" (click)="cancel()">
          {{ dialogData?.cancelText || 'Cancel' }}
        </button>
        <button type="button" class="ngx-preset-btn ngx-preset-btn-primary" (click)="submit()">
          {{ dialogData?.confirmText || 'OK' }}
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .ngx-preset-dialog {
        padding: 20px;
        color: var(--ngx-color-text, #0f172a);
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-preset-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 10px;
      }
      .ngx-preset-title {
        margin: 0;
        font-size: 1.05rem;
        font-weight: 700;
      }
      .ngx-preset-close {
        border: none;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        cursor: pointer;
        border-radius: 6px;
        width: 28px;
        height: 28px;
      }
      .ngx-preset-message {
        margin: 0 0 12px;
        font-size: 0.9rem;
        color: var(--ngx-color-text-secondary, #475569);
      }
      .ngx-preset-field {
        margin-bottom: 16px;
      }
      .ngx-preset-label {
        display: block;
        margin-bottom: 6px;
        font-size: 0.85rem;
        font-weight: 600;
      }
      .ngx-preset-input {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 10px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 7px;
        font-size: 0.9rem;
        background: var(--ngx-color-surface, #fff);
        color: var(--ngx-color-text, #0f172a);
      }
      .ngx-preset-error {
        margin-top: 4px;
        font-size: 0.8rem;
        color: var(--ngx-color-danger, #dc2626);
      }
      .ngx-preset-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .ngx-preset-btn {
        padding: 8px 14px;
        border-radius: 7px;
        font-size: 0.875rem;
        font-weight: 600;
        border: 1px solid transparent;
        cursor: pointer;
      }
      .ngx-preset-btn-ghost {
        background: var(--ngx-color-surface, #fff);
        border-color: var(--ngx-color-border, #cbd5e1);
        color: var(--ngx-color-text, #334155);
      }
      .ngx-preset-btn-primary {
        background: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-text-inverse, #fff);
      }
    `,
  ],
})
export class PromptDialogComponent {
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  readonly value = signal('');
  readonly error = signal('');
  private initialized = false;

  private _dialogData?: PromptDialogOptions;
  @Input() set dialogData(val: PromptDialogOptions | undefined) {
    this._dialogData = val;
    if (!this.initialized && val?.initialValue !== undefined) {
      this.value.set(val.initialValue);
      this.initialized = true;
    }
  }
  get dialogData(): PromptDialogOptions | undefined {
    return this._dialogData;
  }

  @Input() dialogRef?: DialogRef<string | null>;

  onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
    if (this.error()) {
      this.error.set('');
    }
  }

  submit(): void {
    const val = this.value().trim();
    if (this.dialogData?.required && !val) {
      this.error.set(this.i18n.common.required);
      return;
    }
    this.dialogRef?.close(this.value());
  }

  cancel(): void {
    this.dialogRef?.close(null);
  }
}
