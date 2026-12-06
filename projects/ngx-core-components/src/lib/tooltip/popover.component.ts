import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';

let nextPopoverId = 0;

@Component({
  selector: 'ngx-popover',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-popover-wrapper">
      <!-- Trigger slot -->
      <div
        #triggerEl
        class="popover-trigger"
        role="button"
        tabindex="0"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-controls]="panelId"
        (click)="toggle()"
        (keydown.enter)="toggle(); $event.preventDefault()"
        (keydown.space)="toggle(); $event.preventDefault()"
      >
        <ng-content select="[popoverTrigger]" />
      </div>

      <!-- Popup -->
      @if (isOpen()) {
        <div
          #panelEl
          [id]="panelId"
          role="dialog"
          tabindex="-1"
          [attr.aria-label]="title() || null"
          [class]="'popover-panel popover-' + position()"
        >
          @if (title()) {
            <div class="popover-header">
              <span class="popover-title">{{ title() }}</span>
              <button type="button" class="popover-close" [attr.aria-label]="i18n.common.close" (click)="close(true)">
                &#10005;
              </button>
            </div>
          }
          <div class="popover-body">
            <ng-content select="[popoverBody]" />
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }
      .ngx-popover-wrapper {
        position: relative;
        display: inline-block;
      }
      .popover-trigger {
        cursor: pointer;
        display: inline-flex;
        align-items: center;
      }
      .popover-trigger:focus-visible {
        outline: 2px solid var(--ngx-color-primary, #4f46e5);
        outline-offset: 2px;
        border-radius: 4px;
      }
      .popover-panel {
        position: absolute;
        z-index: 1000;
        min-width: 200px;
        max-width: min(320px, calc(100vw - 24px));
        background: var(--ngx-popover-bg, #fff);
        border: 1px solid var(--ngx-popover-border, #dee2e6);
        border-radius: var(--ngx-popover-radius, 6px);
        box-shadow: var(--ngx-popover-shadow, 0 4px 16px rgba(0, 0, 0, 0.12));
        animation: fadeIn 0.12s ease;
        outline: none;
      }
      @keyframes fadeIn {
        from {
          opacity: 0;
          transform: scale(0.96);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
      .popover-bottom {
        top: calc(100% + 8px);
        inset-inline-start: 50%;
        transform: translateX(-50%);
      }
      .popover-top {
        bottom: calc(100% + 8px);
        inset-inline-start: 50%;
        transform: translateX(-50%);
      }
      .popover-right {
        inset-inline-start: calc(100% + 8px);
        top: 50%;
        transform: translateY(-50%);
      }
      .popover-left {
        inset-inline-end: calc(100% + 8px);
        top: 50%;
        transform: translateY(-50%);
      }
      :host-context([dir='rtl']) .popover-bottom,
      :host-context([dir='rtl']) .popover-top {
        transform: translateX(50%);
      }
      .popover-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px 8px;
        border-bottom: 1px solid var(--ngx-popover-border, #dee2e6);
      }
      .popover-title {
        font-size: 14px;
        font-weight: 600;
        color: #212529;
      }
      .popover-close {
        min-width: 28px;
        min-height: 28px;
        background: none;
        border: none;
        cursor: pointer;
        font-size: 12px;
        color: #6c757d;
        padding: 2px 4px;
        border-radius: 4px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .popover-close:hover {
        background: #f1f3f5;
      }
      .popover-close:focus-visible {
        outline: 2px solid var(--ngx-color-primary, #4f46e5);
      }
      .popover-body {
        padding: 12px 14px;
        font-size: 13px;
        color: #495057;
      }
    `,
  ],
})
export class PopoverComponent {
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly el = inject(ElementRef<HTMLElement>);

  readonly title = input<string>('');
  readonly position = input<'top' | 'bottom' | 'left' | 'right'>('bottom');

  readonly triggerEl = viewChild<ElementRef<HTMLElement>>('triggerEl');
  readonly panelEl = viewChild<ElementRef<HTMLElement>>('panelEl');

  readonly panelId = `ngx-popover-${++nextPopoverId}`;
  readonly isOpen = signal(false);

  toggle(): void {
    if (this.isOpen()) {
      this.close(true);
    } else {
      this.isOpen.set(true);
      queueMicrotask(() => {
        this.panelEl()?.nativeElement.focus();
      });
    }
  }

  close(restoreFocus = false): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    if (restoreFocus) {
      this.triggerEl()?.nativeElement.focus();
    }
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.isOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    } else if (event.key === 'Tab') {
      const panel = this.panelEl()?.nativeElement;
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (!this.el.nativeElement.contains(e.target as Node)) {
      this.close(false);
    }
  }
}
