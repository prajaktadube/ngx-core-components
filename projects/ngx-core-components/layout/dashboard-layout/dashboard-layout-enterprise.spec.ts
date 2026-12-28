import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardLayoutComponent } from './dashboard-layout.component';
import {
  compactLayoutVertically,
  computeResponsiveItems,
  detectBreakpoint,
  resolveCollisions,
} from './dashboard-layout.util';
import type { DashboardItem } from './models';

describe('DashboardLayout Enterprise Features', () => {
  const baseItems: DashboardItem[] = [
    { id: 'a', title: 'Alpha', col: 0, row: 0, colSpan: 6, rowSpan: 2, category: 'analytics' },
    { id: 'b', title: 'Beta', col: 6, row: 0, colSpan: 6, rowSpan: 2, category: 'revenue' },
    { id: 'c', title: 'Gamma', col: 0, row: 4, colSpan: 4, rowSpan: 1, category: 'ops' },
  ];

  it('resolves collisions, compacts vertically, and reflows across breakpoints', () => {
    const collided = resolveCollisions(
      [
        { id: 'a', title: 'A', col: 0, row: 0, colSpan: 6, rowSpan: 2 },
        { id: 'b', title: 'B', col: 0, row: 0, colSpan: 6, rowSpan: 2 },
      ],
      'a'
    );
    expect(collided.find(x => x.id === 'b')!.row).toBe(2);

    const compacted = compactLayoutVertically(baseItems);
    expect(compacted.find(x => x.id === 'c')!.row).toBe(2);

    expect(detectBreakpoint(1200)).toBe('desktop');
    expect(detectBreakpoint(800)).toBe('tablet');
    expect(detectBreakpoint(480)).toBe('mobile');

    const mobile = computeResponsiveItems(baseItems, 'mobile', 12);
    expect(mobile.every(x => x.col === 0 && x.colSpan === 1)).toBeTrue();
    const tablet = computeResponsiveItems(baseItems, 'tablet', 12);
    expect(tablet.every(x => x.col + x.colSpan <= 6)).toBeTrue();
  });

  it('supports undo/redo, widget palette add/restore, maximize/escape, and preset persistence', async () => {
    const key = 'dash-spec-' + Date.now();
    await TestBed.configureTestingModule({
      imports: [DashboardLayoutComponent],
    }).compileComponents();

    const fixture: ComponentFixture<DashboardLayoutComponent> = TestBed.createComponent(DashboardLayoutComponent);
    fixture.componentRef.setInput('items', baseItems);
    fixture.componentRef.setInput('storageKey', key);
    fixture.componentRef.setInput('availableWidgets', [
      { id: 'extra', title: 'Extra KPI', col: 0, row: 0, colSpan: 4, rowSpan: 1 },
    ]);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.addableWidgets().length).toBe(1);

    // Add widget & undo/redo
    comp.addWidget(comp.addableWidgets()[0]);
    expect(comp.itemsState().length).toBe(4);
    expect(comp.canUndo()).toBeTrue();
    comp.undo();
    expect(comp.itemsState().length).toBe(3);
    comp.redo();
    expect(comp.itemsState().length).toBe(4);

    // Close panel puts it back in addable widgets
    comp.closePanel(comp.itemsState()[0]);
    expect(comp.addableWidgets().some(w => w.id === 'a')).toBeTrue();

    // Maximize & restore via helper
    comp.toggleMaximize(comp.itemsState()[0]);
    expect(comp.hasMaximizedPanel()).toBeTrue();
    comp.restoreMaximized();
    expect(comp.hasMaximizedPanel()).toBeFalse();

    // Save preset to localStorage
    comp.presetName.set('Exec View');
    comp.savePreset();
    expect(localStorage.getItem(`ngx-dashboard-presets:${key}`)).toContain('Exec View');

    localStorage.removeItem(`ngx-dashboard-layout:${key}`);
    localStorage.removeItem(`ngx-dashboard-presets:${key}`);
  });
});
