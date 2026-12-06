import {
  ApplicationRef,
  ComponentRef,
  EnvironmentInjector,
  Injectable,
  PLATFORM_ID,
  computed,
  createComponent,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TourOverlayComponent, TourSpotlightRect } from './tour-overlay.component';

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right' | 'auto';

export interface TourStep {
  id: string;
  target: string | HTMLElement;
  title: string;
  content: string;
  placement?: TourPlacement;
  padding?: number;
  disableBackdropClose?: boolean;
  beforeEnter?: () => void | Promise<void>;
}

/**
 * Interactive onboarding / feature tour service rendering a spotlight highlight
 * and accessible popover around target elements.
 */
@Injectable({ providedIn: 'root' })
export class TourService {
  private readonly appRef = inject(ApplicationRef);
  private readonly envInjector = inject(EnvironmentInjector);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly stepsSignal = signal<TourStep[]>([]);
  private readonly indexSignal = signal<number>(-1);

  readonly steps = this.stepsSignal.asReadonly();
  readonly activeIndex = this.indexSignal.asReadonly();
  readonly totalSteps = computed(() => this.stepsSignal().length);
  readonly isActive = computed(() => this.indexSignal() >= 0 && this.indexSignal() < this.stepsSignal().length);
  readonly activeStep = computed(() => {
    const idx = this.indexSignal();
    return idx >= 0 ? (this.stepsSignal()[idx] ?? null) : null;
  });

  private overlayRef: ComponentRef<TourOverlayComponent> | null = null;
  private hostEl: HTMLElement | null = null;
  private previouslyFocused: HTMLElement | null = null;

  async start(steps: TourStep[], startIndex = 0): Promise<void> {
    if (!isPlatformBrowser(this.platformId) || steps.length === 0) return;

    this.previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.stepsSignal.set([...steps]);
    this.ensureOverlayMounted();
    await this.goTo(Math.min(Math.max(0, startIndex), steps.length - 1));
    queueMicrotask(() => this.overlayRef?.instance.focusPanel());
  }

  async next(): Promise<void> {
    if (!this.isActive()) return;
    if (this.indexSignal() >= this.stepsSignal().length - 1) {
      this.stop();
      return;
    }
    await this.goTo(this.indexSignal() + 1);
  }

  async prev(): Promise<void> {
    if (!this.isActive() || this.indexSignal() <= 0) return;
    await this.goTo(this.indexSignal() - 1);
  }

  async goTo(index: number): Promise<void> {
    const list = this.stepsSignal();
    if (index < 0 || index >= list.length) {
      this.stop();
      return;
    }
    const step = list[index];
    if (step.beforeEnter) {
      await step.beforeEnter();
    }
    this.indexSignal.set(index);
    this.syncOverlay(step, index, list.length);
  }

  stop(): void {
    this.indexSignal.set(-1);
    this.stepsSignal.set([]);
    if (this.overlayRef) {
      this.appRef.detachView(this.overlayRef.hostView);
      this.overlayRef.destroy();
      this.overlayRef = null;
    }
    this.hostEl?.remove();
    this.hostEl = null;
    this.previouslyFocused?.focus();
    this.previouslyFocused = null;
  }

  private ensureOverlayMounted(): void {
    if (this.overlayRef) return;
    const host = document.createElement('ngx-tour-host');
    document.body.appendChild(host);
    const ref = createComponent(TourOverlayComponent, {
      environmentInjector: this.envInjector,
      hostElement: host,
    });
    ref.instance.onNextCallback = () => {
      void this.next();
    };
    ref.instance.onPrevCallback = () => {
      void this.prev();
    };
    ref.instance.onCloseCallback = () => {
      this.stop();
    };
    this.appRef.attachView(ref.hostView);
    this.hostEl = host;
    this.overlayRef = ref;
  }

  private syncOverlay(step: TourStep, index: number, total: number): void {
    if (!this.overlayRef) return;
    const targetEl = typeof step.target === 'string' ? document.querySelector<HTMLElement>(step.target) : step.target;

    const padding = step.padding ?? 6;
    let rect: TourSpotlightRect | null = null;
    if (targetEl) {
      targetEl.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      const raw = targetEl.getBoundingClientRect();
      rect = {
        top: Math.max(0, raw.top - padding),
        left: Math.max(0, raw.left - padding),
        width: Math.max(0, raw.width + padding * 2),
        height: Math.max(0, raw.height + padding * 2),
      };
    }

    this.overlayRef.instance.step.set(step);
    this.overlayRef.instance.activeIndex.set(index);
    this.overlayRef.instance.totalSteps.set(total);
    this.overlayRef.instance.highlightRect.set(rect);
    this.overlayRef.instance.popoverPosition.set(this.computePopoverPosition(rect, step.placement ?? 'auto'));
    this.overlayRef.changeDetectorRef.detectChanges();
  }

  private computePopoverPosition(
    rect: TourSpotlightRect | null,
    placement: TourPlacement
  ): { top: number; left: number } {
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportH = typeof window !== 'undefined' ? window.innerHeight : 768;
    const popW = Math.min(340, viewportW - 24);
    const popH = 190;
    const gap = 12;

    if (!rect) {
      return {
        top: Math.max(16, (viewportH - popH) / 2),
        left: Math.max(12, (viewportW - popW) / 2),
      };
    }

    const resolvedPlacement =
      placement === 'auto'
        ? rect.top + rect.height + gap + popH <= viewportH
          ? 'bottom'
          : rect.top - gap - popH >= 12
            ? 'top'
            : 'bottom'
        : placement;

    let top = rect.top + rect.height + gap;
    let left = rect.left;

    if (resolvedPlacement === 'top') {
      top = rect.top - popH - gap;
    } else if (resolvedPlacement === 'left') {
      top = rect.top;
      left = rect.left - popW - gap;
    } else if (resolvedPlacement === 'right') {
      top = rect.top;
      left = rect.left + rect.width + gap;
    }

    return {
      top: Math.min(Math.max(12, top), Math.max(12, viewportH - popH - 12)),
      left: Math.min(Math.max(12, left), Math.max(12, viewportW - popW - 12)),
    };
  }
}
