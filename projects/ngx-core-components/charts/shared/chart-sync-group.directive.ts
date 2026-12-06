import { Directive, ElementRef, HostListener, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import { computeSyncNormalizedX } from './chart-interactions.util';

@Directive({
  selector: '[ngxChartSyncGroup]',
  standalone: true,
})
export class ChartSyncGroupDirective implements OnInit, OnDestroy {
  @Input('ngxChartSyncGroup') groupName: string = '';

  private static groups = new Map<string, Set<ElementRef<HTMLElement>>>();
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly i18n = inject(NGX_CORE_I18N, { optional: true });

  ngOnInit(): void {
    if (!this.groupName) return;
    if (!ChartSyncGroupDirective.groups.has(this.groupName)) {
      ChartSyncGroupDirective.groups.set(this.groupName, new Set());
    }
    ChartSyncGroupDirective.groups.get(this.groupName)!.add(this.el);
  }

  ngOnDestroy(): void {
    if (this.groupName && ChartSyncGroupDirective.groups.has(this.groupName)) {
      ChartSyncGroupDirective.groups.get(this.groupName)!.delete(this.el);
      if (ChartSyncGroupDirective.groups.get(this.groupName)!.size === 0) {
        ChartSyncGroupDirective.groups.delete(this.groupName);
      }
    }
  }

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (!this.groupName) return;
    const normalizedX = computeSyncNormalizedX(event.clientX, this.el.nativeElement, this.i18n);
    this.broadcast('chart-sync-hover', { normalizedX });
  }

  @HostListener('focusin', ['$event'])
  onFocusIn(event: FocusEvent): void {
    if (!this.groupName) return;
    const target = event.target as Element | null;
    if (!target || target === this.el.nativeElement) return;
    const targetRect = target.getBoundingClientRect();
    const centerX = targetRect.left + targetRect.width / 2;
    const normalizedX = computeSyncNormalizedX(centerX, this.el.nativeElement, this.i18n);
    this.broadcast('chart-sync-hover', { normalizedX });
  }

  @HostListener('mouseleave')
  @HostListener('focusout')
  onLeave(): void {
    if (!this.groupName) return;
    this.broadcast('chart-sync-clear');
  }

  private broadcast(eventName: string, detail?: Record<string, unknown>): void {
    const group = ChartSyncGroupDirective.groups.get(this.groupName);
    if (!group) return;
    group.forEach(chartEl => {
      if (chartEl !== this.el) {
        chartEl.nativeElement.dispatchEvent(new CustomEvent(eventName, detail ? { detail } : undefined));
      }
    });
  }
}
