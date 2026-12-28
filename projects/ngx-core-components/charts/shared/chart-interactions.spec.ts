import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNgxLocale } from 'ngx-core-components/i18n/locales';
import { ChartBrushZoomComponent } from './chart-brush-zoom.component';
import { ChartSyncGroupDirective } from './chart-sync-group.directive';
import { ChartSkeletonComponent } from './chart-skeleton.component';
import { computeFocusTooltipCoords, computeSyncNormalizedX } from './chart-interactions.util';

@Component({
  standalone: true,
  imports: [ChartSyncGroupDirective],
  template: `
    <div id="c1" ngxChartSyncGroup="sales"><button type="button">A</button></div>
    <div id="c2" ngxChartSyncGroup="sales"></div>
  `,
})
class SyncHostComponent {}

describe('Shared chart interactions', () => {
  it('ChartBrushZoomComponent supports keyboard sliding, resizing, Home/End, and Escape reset', () => {
    const fixture = TestBed.createComponent(ChartBrushZoomComponent);
    fixture.componentRef.setInput('data', [10, 20, 30, 40, 50]);
    fixture.componentRef.setInput('categories', ['A', 'B', 'C', 'D', 'E']);
    fixture.componentRef.setInput('startIndex', 1);
    fixture.componentRef.setInput('endIndex', 2);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    const slider = fixture.nativeElement.querySelector('[role="slider"]') as HTMLElement;

    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(comp.sIdx()).toBe(2);
    expect(comp.eIdx()).toBe(3);

    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
    expect(comp.eIdx()).toBe(4);

    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(comp.sIdx()).toBe(0);

    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(comp.sIdx()).toBe(0);
    expect(comp.eIdx()).toBe(4);
  });

  it('ChartSyncGroupDirective syncs focusin/focusout events across grouped charts', () => {
    const fixture = TestBed.createComponent(SyncHostComponent);
    fixture.detectChanges();
    const c1 = fixture.nativeElement.querySelector('#c1') as HTMLElement;
    const c2 = fixture.nativeElement.querySelector('#c2') as HTMLElement;
    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    const hoverSpy = jasmine.createSpy('hover');
    const clearSpy = jasmine.createSpy('clear');
    c2.addEventListener('chart-sync-hover', hoverSpy);
    c2.addEventListener('chart-sync-clear', clearSpy);

    spyOn(c1, 'getBoundingClientRect').and.returnValue(new DOMRect(0, 0, 200, 100));
    spyOn(btn, 'getBoundingClientRect').and.returnValue(new DOMRect(90, 10, 20, 20));

    btn.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(hoverSpy).toHaveBeenCalled();

    btn.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(clearSpy).toHaveBeenCalled();

    expect(computeSyncNormalizedX(50, c1)).toBeCloseTo(0.25, 2);
    expect(computeFocusTooltipCoords(btn, c1)).toEqual({ x: 100, y: 20 });
  });

  it('ChartSkeletonComponent uses localized noData fallback when message is omitted', () => {
    TestBed.configureTestingModule({ providers: [provideNgxLocale('fr')] });
    const fixture = TestBed.createComponent(ChartSkeletonComponent);
    fixture.componentRef.setInput('mode', 'empty');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty-message').textContent).toContain('Aucune donnée');
  });
});
