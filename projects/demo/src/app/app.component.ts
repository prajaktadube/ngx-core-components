import { Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DEMO_NAV_GROUPS } from './core/demo-nav.config';
import { CHART_CATALOG_CATEGORIES, getChartCategory } from './core/chart-catalog.config';
import { SandboxBarComponent } from './core/sandbox-bar.component';
import { FeedbackWidgetComponent } from './core/feedback-widget.component';
import { DemoI18nService } from './core/demo-i18n.service';
import { DemoAnalyticsService } from './core/demo-analytics.service';
import { DemoThemeService } from './core/demo-theme.service';
import { DemoCommandPaletteComponent, NEW_BADGE_ROUTES } from './shared/demo-command-palette.component';
import type { NgxSupportedLocale } from 'ngx-core-components/i18n';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    CommonModule,
    SandboxBarComponent,
    FeedbackWidgetComponent,
    DemoCommandPaletteComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  private readonly isBrowser = typeof window !== 'undefined';
  private readonly destroyRef = inject(DestroyRef);
  protected readonly demoI18n = inject(DemoI18nService);
  private readonly analytics = inject(DemoAnalyticsService);
  private readonly demoTheme = inject(DemoThemeService);
  readonly contentBody = viewChild<ElementRef<HTMLElement>>('contentBody');
  readonly isDarkMode = this.demoTheme.isDark;
  accent = signal<'teal' | 'indigo' | 'emerald' | 'rose'>('teal');
  density = signal<'comfortable' | 'compact'>('comfortable');
  readonly accentOptions: { id: 'teal' | 'indigo' | 'emerald' | 'rose'; color: string; label: string }[] = [
    { id: 'teal', color: '#0d9488', label: 'Teal accent' },
    { id: 'indigo', color: '#4f46e5', label: 'Indigo accent' },
    { id: 'emerald', color: '#059669', label: 'Emerald accent' },
    { id: 'rose', color: '#e11d48', label: 'Rose accent' },
  ];
  sidebarOpen = signal(true);
  paletteOpen = signal(false);
  searchQuery = signal('');
  currentUrl = signal('/home');

  expandedGroups = signal<Record<string, boolean>>({
    'Start Here': true,
    'Inputs & Controls': true,
    'Layout & Navigation': false,
    'Data & Workflow': true,
    'Charts & Visualization': false,
    'AI & Intelligence': true,
    'Feedback & Utilities': false,
  });
  private router = inject(Router);
  expandedItems = signal<Record<string, boolean>>({});

  constructor() {
    this.currentUrl.set(this.normalizePath(this.router.url));
    this.router.events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationEnd) {
        const cleanRoute = this.normalizePath(event.urlAfterRedirects);
        this.currentUrl.set(cleanRoute);
        this.autoExpandActive();
        this.onRouteChanged(event.urlAfterRedirects);
        this.analytics.track('demo_page_view', {
          route: cleanRoute,
          locale: this.demoI18n.locale(),
        });
      }
    });

    if (this.isBrowser) {
      const onClick = (evt: MouseEvent) => {
        const anchor = (evt.target as HTMLElement | null)?.closest?.('a[href^="http"]') as HTMLAnchorElement | null;
        if (anchor?.href && !anchor.href.startsWith(window.location.origin)) {
          this.analytics.trackOutboundUrl(anchor.href);
        }
      };
      const onKeydown = (evt: KeyboardEvent) => {
        if ((evt.metaKey || evt.ctrlKey) && evt.key.toLowerCase() === 'k') {
          evt.preventDefault();
          this.paletteOpen.update(v => !v);
        }
      };
      document.addEventListener('click', onClick);
      document.addEventListener('keydown', onKeydown);
      this.destroyRef.onDestroy(() => {
        document.removeEventListener('click', onClick);
        document.removeEventListener('keydown', onKeydown);
      });
    }

    if (this.isMobileView()) {
      this.sidebarOpen.set(false);
    }

    this.initTheme();
    this.initDemoPrefs();
    this.autoExpandActive();
  }

  navGroups = DEMO_NAV_GROUPS;

  parseItemPath(item: any): any {
    const parts = item.path.split('?');
    const routePath = parts[0];
    const queryParams: Record<string, string> = {};
    if (parts[1]) {
      const searchParams = new URLSearchParams(parts[1]);
      searchParams.forEach((val, key) => {
        queryParams[key] = val;
      });
    }
    const parsed: any = {
      ...item,
      routePath,
      queryParams,
    };
    if (item.children) {
      parsed.children = item.children.map((child: any) => this.parseItemPath(child));
    }
    return parsed;
  }

  visibleGroups = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    return this.navGroups
      .map(group => {
        const filteredItems: any[] = [];
        const sourceItems = group.items.flatMap(item =>
          item.label === 'Charts & Graphs' && item.children ? this.getChartFamilyItems(item.children) : [item]
        );
        for (const item of sourceItems) {
          if (item.children) {
            const matchingChildren = item.children.filter((child: any) => {
              if (!query) return true;
              const haystack = `${child.label} ${child.desc} ${child.keywords ?? ''}`.toLowerCase();
              return haystack.includes(query);
            });
            const parentMatches = query
              ? `${item.label} ${item.desc} ${item.keywords ?? ''}`.toLowerCase().includes(query)
              : false;
            if (matchingChildren.length > 0 || parentMatches) {
              const parsedParent = this.parseItemPath(item);
              parsedParent.children = (parentMatches ? item.children : matchingChildren).map((child: any) =>
                this.parseItemPath(child)
              );
              filteredItems.push(parsedParent);
            }
          } else {
            if (!query) {
              filteredItems.push(this.parseItemPath(item));
            } else {
              const haystack = `${item.label} ${item.desc} ${item.keywords ?? ''}`.toLowerCase();
              if (haystack.includes(query)) {
                filteredItems.push(this.parseItemPath(item));
              }
            }
          }
        }
        return {
          ...group,
          items: filteredItems,
          count: this.countNavLeaves(filteredItems),
        };
      })
      .filter(group => group.items.length > 0);
  });

  activeItem = computed(() => {
    const flatLeafs: any[] = [];
    const traverse = (items: any[]) => {
      for (const item of items) {
        if (item.children) {
          traverse(item.children);
        } else {
          flatLeafs.push(item);
        }
      }
    };
    this.navGroups.forEach(group => traverse(group.items));
    const items = flatLeafs.map(item => this.parseItemPath(item));
    const exactMatch = items.find(item => decodeURIComponent(item.path) === decodeURIComponent(this.router.url));
    if (exactMatch) return exactMatch;
    const currentBase = this.currentUrl().split('?')[0];
    return items.find(item => item.routePath === currentBase);
  });

  readonly flatNavLeaves = computed(() => {
    const out: {
      group: string;
      label: string;
      icon: string;
      routePath: string;
      queryParams: Record<string, string>;
    }[] = [];
    const seen = new Set<string>();
    const walk = (items: any[], group: string) => {
      for (const item of items) {
        if (item.children?.length) {
          walk(item.children, group);
        } else {
          const parsed = this.parseItemPath(item);
          if (parsed.routePath === '/home' || seen.has(parsed.routePath)) continue;
          seen.add(parsed.routePath);
          out.push({
            group,
            label: parsed.label,
            icon: parsed.icon,
            routePath: parsed.routePath,
            queryParams: parsed.queryParams,
          });
        }
      }
    };
    this.navGroups.forEach(g => walk(g.items, g.title));
    return out;
  });

  readonly activeNavIndex = computed(() => {
    const currentBase = this.currentUrl().split('?')[0];
    return this.flatNavLeaves().findIndex(item => item.routePath === currentBase);
  });

  readonly activeGroupTitle = computed(() => {
    const idx = this.activeNavIndex();
    return idx >= 0 ? this.flatNavLeaves()[idx].group : '';
  });

  readonly prevNavItem = computed(() => {
    const idx = this.activeNavIndex();
    return idx > 0 ? this.flatNavLeaves()[idx - 1] : null;
  });

  readonly nextNavItem = computed(() => {
    const idx = this.activeNavIndex();
    const list = this.flatNavLeaves();
    return idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
  });

  isNewRoute(routePath: string): boolean {
    return NEW_BADGE_ROUTES.has(routePath);
  }

  currentTitle = computed(() => this.activeItem()?.label ?? 'Component Demo');
  currentDescription = computed(() => this.activeItem()?.desc ?? 'Explore the component demo library.');
  totalDemoCount = computed(() => this.navGroups.reduce((total, group) => total + this.countNavLeaves(group.items), 0));

  isSearching = computed(() => this.searchQuery().trim().length > 0);

  searchSummary = computed(() => {
    const query = this.searchQuery().trim();
    const visibleCount = this.visibleGroups().reduce((total, group) => total + group.count, 0);

    if (query) {
      return `Showing ${visibleCount} match${visibleCount === 1 ? '' : 'es'} for “${query}”.`;
    }

    return `Browse ${visibleCount} entries across ${this.navGroups.length} categories.`;
  });

  toggleGroup(title: string): void {
    this.expandedGroups.update(prev => ({
      ...prev,
      [title]: !prev[title],
    }));
  }

  isGroupExpanded(title: string): boolean {
    return this.expandedGroups()[title] !== false || this.isSearching();
  }

  toggleItem(label: string): void {
    this.expandedItems.update(prev => ({
      ...prev,
      [label]: !prev[label],
    }));
  }

  isItemExpanded(label: string): boolean {
    return !!this.expandedItems()[label] || this.isSearching();
  }

  private autoExpandActive(): void {
    const url = decodeURIComponent(this.router.url);
    const traverse = (items: any[], groupTitle: string) => {
      for (const item of items) {
        if (item.children) {
          const hasActiveChild = item.children.some((child: any) => this.matchesCurrentRoute(child.path, url));
          if (hasActiveChild) {
            this.expandedItems.update(prev => ({
              ...prev,
              [item.label]: true,
            }));
            this.expandedGroups.update(prev => ({
              ...prev,
              [groupTitle]: true,
            }));

            if (item.label === 'Charts & Graphs') {
              const activeChild = item.children.find((child: any) => {
                return this.matchesCurrentRoute(child.path, url);
              });
              const tab = activeChild?.path.split('?')[1]
                ? new URLSearchParams(activeChild.path.split('?')[1]).get('tab')
                : null;
              const category = tab ? getChartCategory(tab) : undefined;
              if (category) {
                this.expandedItems.update(prev => ({
                  ...prev,
                  [category.label]: true,
                }));
              }
            }
          }
          traverse(item.children, groupTitle);
        }
      }
    };
    this.navGroups.forEach(group => traverse(group.items, group.title));
  }

  private getChartFamilyItems(chartItems: any[]): any[] {
    return CHART_CATALOG_CATEGORIES.map(category => {
      const children = chartItems.filter(item => {
        const query = item.path.split('?')[1];
        const tab = query ? new URLSearchParams(query).get('tab') : null;
        return tab !== null && category.charts.includes(tab);
      });

      return {
        path: '/charts',
        label: category.label,
        icon: category.icon,
        desc: category.description,
        keywords: `charts chart ${category.label} ${category.description}`,
        children,
      };
    }).filter(category => category.children.length > 0);
  }

  private countNavLeaves(items: any[]): number {
    return items.reduce((total, item) => total + (item.children?.length ? this.countNavLeaves(item.children) : 1), 0);
  }

  private matchesCurrentRoute(path: string, currentUrl: string): boolean {
    const decodedPath = decodeURIComponent(path);
    if (decodedPath.includes('?')) {
      return decodedPath === currentUrl;
    }
    return this.normalizePath(decodedPath) === this.normalizePath(currentUrl);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update(v => !v);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  clearSearch(): void {
    this.searchQuery.set('');
  }

  groupId(title: string): string {
    return this.slugify(title);
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  onNavClick(): void {
    if (this.isMobileView()) {
      this.closeSidebar();
    }
  }

  onFragmentLinkClick(fragment: string): void {
    if (this.currentUrl() === '/home') {
      this.scrollToFragment(fragment);
    }
    this.onNavClick();
  }

  private onRouteChanged(urlAfterRedirects: string): void {
    if (this.isMobileView()) {
      this.closeSidebar();
    }
    if (!this.isBrowser) return;

    const win = window as Window & { dataLayer?: Record<string, unknown>[] };
    if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({
        event: 'page_view',
        page_path: urlAfterRedirects,
      });
    }

    const fragment = this.router.parseUrl(urlAfterRedirects).fragment;
    if (fragment) {
      this.scrollToFragment(fragment);
    } else {
      const container = this.contentBody()?.nativeElement;
      if (container) {
        container.scrollTo({ top: 0 });
      }
    }
  }

  private scrollToFragment(fragment: string): void {
    if (!this.isBrowser) return;
    window.setTimeout(() => {
      const container = this.contentBody()?.nativeElement;
      const target =
        container?.querySelector<HTMLElement>(`#${CSS.escape(fragment)}`) ?? document.getElementById(fragment);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }

  onLocaleChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (select?.value) {
      this.demoI18n.setLocale(select.value as NgxSupportedLocale);
    }
  }

  toggleTheme(): void {
    const nextDark = !this.isDarkMode();
    this.demoTheme.setDark(nextDark);
    if (this.isBrowser) {
      localStorage.setItem('ngx-demo-theme', nextDark ? 'dark' : 'light');
    }
    this.applyTheme(nextDark);
  }

  setAccent(next: 'teal' | 'indigo' | 'emerald' | 'rose'): void {
    this.accent.set(next);
    if (this.isBrowser) {
      localStorage.setItem('ngx-demo-accent', next);
      document.documentElement.setAttribute('data-demo-accent', next);
    }
  }

  toggleDensity(): void {
    const next = this.density() === 'comfortable' ? 'compact' : 'comfortable';
    this.density.set(next);
    if (this.isBrowser) {
      localStorage.setItem('ngx-demo-density', next);
      document.documentElement.setAttribute('data-demo-density', next);
    }
  }

  private initDemoPrefs(): void {
    if (!this.isBrowser) return;
    const savedAccent = localStorage.getItem('ngx-demo-accent');
    if (savedAccent === 'teal' || savedAccent === 'indigo' || savedAccent === 'emerald' || savedAccent === 'rose') {
      this.accent.set(savedAccent);
    }
    document.documentElement.setAttribute('data-demo-accent', this.accent());
    const savedDensity = localStorage.getItem('ngx-demo-density');
    if (savedDensity === 'comfortable' || savedDensity === 'compact') {
      this.density.set(savedDensity);
    }
    document.documentElement.setAttribute('data-demo-density', this.density());
  }

  private initTheme(): void {
    if (!this.isBrowser) return;
    const saved = localStorage.getItem('ngx-demo-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = saved ? saved === 'dark' : prefersDark;
    this.demoTheme.setDark(isDark);
    this.applyTheme(isDark);
  }

  private applyTheme(isDark: boolean): void {
    if (!this.isBrowser) return;
    if (isDark) {
      document.body.classList.add('dark-theme');
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark-theme');
      document.body.classList.remove('dark');
    }
  }

  private normalizePath(path: string): string {
    const base = path.split('?')[0].split('#')[0];
    return base || '/home';
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private isMobileView(): boolean {
    return this.isBrowser ? window.innerWidth <= 960 : false;
  }
}
