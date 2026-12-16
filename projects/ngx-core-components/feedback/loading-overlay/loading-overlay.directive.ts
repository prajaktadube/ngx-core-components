import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Directive, ElementRef, OnDestroy, PLATFORM_ID, Renderer2, effect, inject, input } from '@angular/core';

/**
 * Structural overlay directive that displays an accessible loading mask over any host element.
 */
@Directive({
  selector: '[ngxLoading]',
  exportAs: 'ngxLoading',
  standalone: true,
  host: {
    '[attr.aria-busy]': 'ngxLoading() ? "true" : null',
  },
})
export class LoadingOverlayDirective implements OnDestroy {
  readonly ngxLoading = input<boolean>(false);
  readonly ngxLoadingLabel = input<string>('Loading...');

  private readonly elRef = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);
  private readonly documentRef = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  private overlayEl: HTMLElement | null = null;
  private labelEl: HTMLElement | null = null;
  private previousPosition = '';

  constructor() {
    effect(() => {
      const loading = this.ngxLoading();
      const label = this.ngxLoadingLabel();
      if (!isPlatformBrowser(this.platformId)) return;
      if (loading) {
        this.mountOverlay(label);
      } else {
        this.unmountOverlay();
      }
    });
  }

  ngOnDestroy(): void {
    this.unmountOverlay();
  }

  private mountOverlay(label: string): void {
    const host = this.elRef.nativeElement;
    if (!this.overlayEl) {
      this.previousPosition = host.style.position;
      const computedPos = typeof window !== 'undefined' ? window.getComputedStyle(host).position : '';
      if (!this.previousPosition && (!computedPos || computedPos === 'static')) {
        this.renderer.setStyle(host, 'position', 'relative');
      }

      const overlay = this.documentRef.createElement('div');
      overlay.className = 'ngx-loading-overlay';
      overlay.setAttribute('role', 'status');
      overlay.setAttribute('aria-live', 'polite');
      overlay.style.cssText =
        'position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(255,255,255,0.72);backdrop-filter:blur(1px);border-radius:inherit;color:var(--ngx-color-text,#0f172a);';

      const spinner = this.documentRef.createElement('span');
      spinner.className = 'ngx-loading-spinner';
      spinner.setAttribute('aria-hidden', 'true');
      spinner.style.cssText =
        'width:22px;height:22px;border-radius:50%;border:2.5px solid var(--ngx-color-border,#cbd5e1);border-top-color:var(--ngx-color-primary,#4f46e5);display:inline-block;';
      if (typeof spinner.animate === 'function') {
        spinner.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
          duration: 750,
          iterations: Infinity,
        });
      }

      const textEl = this.documentRef.createElement('span');
      textEl.className = 'ngx-loading-label';
      textEl.style.cssText = 'font-size:0.82rem;font-weight:600;';

      overlay.appendChild(spinner);
      overlay.appendChild(textEl);
      this.renderer.appendChild(host, overlay);
      this.overlayEl = overlay;
      this.labelEl = textEl;
    }

    if (this.labelEl) {
      this.labelEl.textContent = label;
      this.labelEl.style.display = label ? 'inline' : 'none';
    }
  }

  private unmountOverlay(): void {
    const host = this.elRef.nativeElement;
    if (this.overlayEl && this.overlayEl.parentNode === host) {
      this.renderer.removeChild(host, this.overlayEl);
    }
    if (this.overlayEl) {
      if (this.previousPosition) {
        this.renderer.setStyle(host, 'position', this.previousPosition);
      } else {
        this.renderer.removeStyle(host, 'position');
      }
    }
    this.overlayEl = null;
    this.labelEl = null;
  }
}
