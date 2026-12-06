import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { RouterModule } from '@angular/router';
import { DEMO_NAV_GROUPS } from './core/demo-nav.config';
import { CHART_CATALOG_CATEGORIES } from './core/chart-catalog.config';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent, RouterModule.forRoot([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should toggle sidebarOpen when toggleSidebar is called', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const initialValue = app.sidebarOpen();
    app.toggleSidebar();
    expect(app.sidebarOpen()).toBe(!initialValue);
  });

  it('summarizes singular and empty navigation search results', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.navGroups = [
      {
        title: 'Only group',
        icon: 'group',
        items: [
          {
            path: '/unique',
            label: 'Unique item',
            icon: 'item',
            desc: 'A single searchable item',
          },
        ],
      },
    ];

    app.searchQuery.set('unique');
    expect(app.searchSummary()).toBe('Showing 1 match for “unique”.');

    app.searchQuery.set('absent');
    expect(app.searchSummary()).toBe('Showing 0 matches for “absent”.');
  });

  it('groups the chart catalog into searchable families without losing chart links', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const originalCharts =
      DEMO_NAV_GROUPS.find(group => group.title === 'Charts & Visualization')?.items.find(
        item => item.label === 'Charts & Graphs'
      )?.children ?? [];
    const visualizations = app.visibleGroups().find(group => group.title === 'Charts & Visualization');

    expect(visualizations?.items.map(item => item.label)).toEqual(
      CHART_CATALOG_CATEGORIES.map(category => category.label)
    );
    expect(visualizations?.count).toBe(originalCharts.length);
    expect(
      visualizations?.items
        .filter(item => item.children)
        .reduce((count, item) => count + (item.children?.length ?? 0), 0)
    ).toBe(originalCharts.length);
  });

  it('keeps chart search results inside the matching family', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    app.searchQuery.set('violin plot');

    const visualizations = app.visibleGroups().find(group => group.title === 'Charts & Visualization');
    expect(visualizations?.count).toBe(1);
    expect(visualizations?.items.find((item: any) => item.children)?.children?.map((item: any) => item.label)).toEqual([
      'Violin Plot',
    ]);
  });
});
