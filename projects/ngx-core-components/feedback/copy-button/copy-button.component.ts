import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  PLATFORM_ID,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

/**
 * SSR-safe copy-to-clipboard button with accessible live confirmation feedback.
 */
@Component({
  selector: 'ngx-copy-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="ngx-copy-btn"
      [class.copied]="copied()"
      [class.compact]="compact()"
      [disabled]="disabled()"
      [attr.aria-label]="copied() ? copiedLabel() : label()"
      (click)="copyValue()"
    >
      <span class="ngx-copy-icon" aria-hidden="true">{{ copied() ? '✓' : '⧉' }}</span>
      @if (!iconOnly()) {
        <span class="ngx-copy-label">{{ copied() ? copiedLabel() : label() }}</span>
      }
    </button>
    <span class="ngx-sr-only" aria-live="polite">{{ copied() ? copiedLabel() : '' }}</span>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }
      .ngx-copy-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: var(--ngx-radius-lg, 6px);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 0.85rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 150ms ease;
      }
      .ngx-copy-btn.compact {
        padding: 4px 8px;
        font-size: 0.78rem;
      }
      .ngx-copy-btn:hover:not(:disabled) {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .ngx-copy-btn.copied {
        border-color: var(--ngx-color-success, #10b981);
        color: var(--ngx-color-success, #10b981);
      }
      .ngx-copy-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .ngx-sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        border: 0;
      }
    `,
  ],
})
export class CopyButtonComponent implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private resetTimer: ReturnType<typeof setTimeout> | null = null;

  readonly value = input<string>('');
  readonly label = input<string>('Copy');
  readonly copiedLabel = input<string>('Copied');
  readonly resetDelay = input<number>(1800);
  readonly compact = input<boolean>(false);
  readonly iconOnly = input<boolean>(false);
  readonly disabled = input<boolean>(false);

  readonly copiedChange = output<string>();
  readonly copyError = output<unknown>();

  readonly copied = signal(false);

  ngOnDestroy(): void {
    if (this.resetTimer) {
      clearTimeout(this.resetTimer);
    }
  }

  async copyValue(): Promise<void> {
    if (this.disabled() || !isPlatformBrowser(this.platformId)) {
      return;
    }

    const text = this.value();
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      this.copied.set(true);
      this.copiedChange.emit(text);

      if (this.resetTimer) clearTimeout(this.resetTimer);
      this.resetTimer = setTimeout(() => this.copied.set(false), this.resetDelay());
    } catch (error) {
      this.copyError.emit(error);
    }
  }
}
