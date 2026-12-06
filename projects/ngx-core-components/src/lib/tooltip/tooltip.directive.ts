import { Directive, ElementRef, HostListener, OnDestroy, Renderer2, inject, input } from '@angular/core';
import { isElementRtl } from 'ngx-core-components/i18n';

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

let nextTooltipId = 0;

@Directive({
  selector: '[ngxTooltip]',
  standalone: true,
})
export class TooltipDirective implements OnDestroy {
  readonly ngxTooltip = input<string>('');
  readonly tooltipPosition = input<TooltipPosition>('top');

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);
  private tooltipEl: HTMLElement | null = null;
  private readonly tooltipId = `ngx-tooltip-${++nextTooltipId}`;

  @HostListener('mouseenter')
  @HostListener('focus')
  onShow(): void {
    const text = this.ngxTooltip();
    if (!text) return;
    this.showTooltip(text);
  }

  @HostListener('mouseleave')
  @HostListener('blur')
  onHide(): void {
    this.hideTooltip();
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    this.hideTooltip();
  }

  ngOnDestroy(): void {
    this.hideTooltip();
  }

  private showTooltip(text: string): void {
    this.hideTooltip();
    const tip = this.renderer.createElement('div') as HTMLElement;
    tip.id = this.tooltipId;
    tip.className = 'ngx-tooltip';
    tip.setAttribute('role', 'tooltip');
    tip.textContent = text;
    document.body.appendChild(tip);
    this.tooltipEl = tip;
    this.el.nativeElement.setAttribute('aria-describedby', this.tooltipId);

    const rect = this.el.nativeElement.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    let pos = this.tooltipPosition();
    if (isElementRtl(this.el.nativeElement)) {
      if (pos === 'left') pos = 'right';
      else if (pos === 'right') pos = 'left';
    }
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    const OFFSET = 8;
    let top = 0;
    let left = 0;

    switch (pos) {
      case 'top':
        top = rect.top + scrollY - tipRect.height - OFFSET;
        left = rect.left + scrollX + rect.width / 2 - tipRect.width / 2;
        break;
      case 'bottom':
        top = rect.bottom + scrollY + OFFSET;
        left = rect.left + scrollX + rect.width / 2 - tipRect.width / 2;
        break;
      case 'left':
        top = rect.top + scrollY + rect.height / 2 - tipRect.height / 2;
        left = rect.left + scrollX - tipRect.width - OFFSET;
        break;
      case 'right':
        top = rect.top + scrollY + rect.height / 2 - tipRect.height / 2;
        left = rect.right + scrollX + OFFSET;
        break;
    }

    if (top < 0) top = rect.bottom + scrollY + OFFSET;
    if (left < 0) left = 4;
    if (left + tipRect.width > window.innerWidth) left = Math.max(4, window.innerWidth - tipRect.width - 4);

    tip.style.top = top + 'px';
    tip.style.left = left + 'px';
    tip.style.setProperty('--pos', pos);
    requestAnimationFrame(() => {
      if (tip) tip.classList.add('visible');
    });
  }

  private hideTooltip(): void {
    if (this.el.nativeElement.getAttribute('aria-describedby') === this.tooltipId) {
      this.el.nativeElement.removeAttribute('aria-describedby');
    }
    if (this.tooltipEl) {
      this.tooltipEl.remove();
      this.tooltipEl = null;
    }
  }
}
