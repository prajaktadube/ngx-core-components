import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';
import type { TourStep } from './tour.service';

export interface TourSpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Floating spotlight overlay rendered by `TourService` to highlight target elements
 * step-by-step with keyboard focus trapping and Escape dismissal.
 */
@Component({
  selector: 'ngx-tour-overlay',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (step(); as activeStep) {
      <div class="ngx-tour-root" role="presentation">
        <div class="ngx-tour-backdrop" role="presentation" (click)="onBackdropClick()"></div>

        @if (highlightRect(); as rect) {
          <div
            class="ngx-tour-spotlight"
            [style.top.px]="rect.top"
            [style.left.px]="rect.left"
            [style.width.px]="rect.width"
            [style.height.px]="rect.height"
            aria-hidden="true"
          ></div>
        }

        <div
          #popoverPanel
          class="ngx-tour-popover"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          [attr.aria-label]="activeStep.title"
          [style.top.px]="popoverPosition().top"
          [style.left.px]="popoverPosition().left"
        >
          <header class="tour-header">
            <span class="tour-step-badge">{{ stepLabel() }}</span>
            <button type="button" class="tour-close-btn" [attr.aria-label]="closeLabel()" (click)="onClose()">✕</button>
          </header>

          <h4 class="tour-title">{{ activeStep.title }}</h4>
          <p class="tour-body">{{ activeStep.content }}</p>

          <footer class="tour-footer">
            <button type="button" class="tour-btn secondary" (click)="onClose()">
              {{ skipLabel() }}
            </button>
            <div class="tour-nav-btns">
              @if (activeIndex() > 0) {
                <button type="button" class="tour-btn secondary" (click)="onPrev()">
                  {{ previousLabel() }}
                </button>
              }
              <button type="button" class="tour-btn primary" (click)="onNext()">
                {{ isLastStep() ? finishLabel() : nextLabel() }}
              </button>
            </div>
          </footer>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .ngx-tour-root {
        position: fixed;
        inset: 0;
        z-index: 10050;
        font-family: var(--ngx-font-family, system-ui, sans-serif);
      }
      .ngx-tour-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.56);
      }
      .ngx-tour-spotlight {
        position: fixed;
        border-radius: 10px;
        box-shadow:
          0 0 0 9999px rgba(15, 23, 42, 0.56),
          0 0 0 3px var(--ngx-color-primary, #4f46e5);
        background: transparent;
        pointer-events: none;
        transition:
          top 0.2s ease,
          left 0.2s ease,
          width 0.2s ease,
          height 0.2s ease;
        z-index: 10051;
      }
      .ngx-tour-popover {
        position: fixed;
        width: min(340px, calc(100vw - 24px));
        padding: 16px;
        border-radius: 12px;
        background: var(--ngx-surface, #ffffff);
        color: var(--ngx-text-primary, #0f172a);
        border: 1px solid var(--ngx-border, #e2e8f0);
        box-shadow: 0 20px 35px -10px rgba(15, 23, 42, 0.35);
        z-index: 10052;
        outline: none;
      }
      .tour-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
      }
      .tour-step-badge {
        font-size: 11px;
        font-weight: 700;
        color: var(--ngx-color-primary, #4f46e5);
        background: rgba(79, 70, 229, 0.1);
        padding: 3px 8px;
        border-radius: 999px;
      }
      .tour-close-btn {
        min-width: 28px;
        min-height: 28px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-text-muted, #64748b);
        cursor: pointer;
      }
      .tour-title {
        margin: 0 0 6px;
        font-size: 15px;
        font-weight: 600;
      }
      .tour-body {
        margin: 0 0 14px;
        font-size: 13px;
        line-height: 1.5;
        color: var(--ngx-text-muted, #475569);
      }
      .tour-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .tour-nav-btns {
        display: flex;
        gap: 6px;
      }
      .tour-btn {
        min-height: 34px;
        padding: 6px 12px;
        border-radius: 8px;
        font: inherit;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .tour-btn.primary {
        border: 0;
        background: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
      }
      .tour-btn.secondary {
        border: 1px solid var(--ngx-border, #cbd5e1);
        background: transparent;
        color: inherit;
      }
      .tour-btn:focus-visible,
      .tour-close-btn:focus-visible {
        outline: 2px solid var(--ngx-color-primary, #4f46e5);
        outline-offset: 2px;
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .ngx-tour-popover {
          background: #1e293b;
          color: #f8fafc;
          border-color: #334155;
        }
        .tour-body {
          color: #cbd5e1;
        }
      }
    `,
  ],
})
export class TourOverlayComponent {
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  readonly step = signal<TourStep | null>(null);
  readonly activeIndex = signal(0);
  readonly totalSteps = signal(0);
  readonly highlightRect = signal<TourSpotlightRect | null>(null);
  readonly popoverPosition = signal<{ top: number; left: number }>({ top: 24, left: 24 });

  readonly popoverPanel = viewChild<ElementRef<HTMLElement>>('popoverPanel');

  onNextCallback: () => void = () => undefined;
  onPrevCallback: () => void = () => undefined;
  onCloseCallback: () => void = () => undefined;

  readonly isLastStep = computed(() => this.activeIndex() >= this.totalSteps() - 1);

  readonly stepLabel = computed(() => {
    const idx = this.activeIndex() + 1;
    const total = Math.max(1, this.totalSteps());
    return this.i18n.tour?.stepOf(idx, total) ?? `${idx} / ${total}`;
  });

  readonly closeLabel = computed(() => this.i18n.common.close);
  readonly skipLabel = computed(() => this.i18n.tour?.skip ?? 'Skip');
  readonly previousLabel = computed(() => this.i18n.pagination.previousPage);
  readonly nextLabel = computed(() => this.i18n.pagination.nextPage);
  readonly finishLabel = computed(() => this.i18n.tour?.finish ?? this.i18n.common.ok);

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.step()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.onClose();
      return;
    }
    if (event.key === 'Tab') {
      const panel: HTMLElement = this.popoverPanel()?.nativeElement ?? this.hostEl.nativeElement;
      const focusable = Array.from(
        panel.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')
      ).filter((el): el is HTMLElement => el instanceof HTMLElement);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  focusPanel(): void {
    this.popoverPanel()?.nativeElement.focus();
  }

  onBackdropClick(): void {
    if (!this.step()?.disableBackdropClose) {
      this.onClose();
    }
  }

  onNext(): void {
    this.onNextCallback();
  }

  onPrev(): void {
    this.onPrevCallback();
  }

  onClose(): void {
    this.onCloseCallback();
  }
}
