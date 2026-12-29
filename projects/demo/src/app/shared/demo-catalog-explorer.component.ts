import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface CatalogExplorerItem {
  id: string;
  label: string;
  category: string;
  selector?: string;
  badge?: string;
  route?: string;
}

interface CatalogGroup {
  category: string;
  items: CatalogExplorerItem[];
}

@Component({
  selector: 'app-demo-catalog-explorer',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="catalog-shell" [attr.aria-label]="title()">
      <div class="catalog-top">
        <div class="catalog-heading">
          <span class="catalog-title">{{ title() }}</span>
          <span class="catalog-count">{{ filteredItems().length }} / {{ items().length }}</span>
        </div>

        <div class="catalog-search-wrap">
          <span class="catalog-search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            class="catalog-search"
            [value]="query()"
            [placeholder]="placeholder()"
            [attr.aria-label]="placeholder()"
            (input)="query.set($any($event.target).value)"
          />
          @if (query()) {
            <button type="button" class="catalog-clear" aria-label="Clear filter" (click)="query.set('')">✕</button>
          }
        </div>

        @if (collapsible()) {
          <button
            type="button"
            class="catalog-toggle-btn"
            [attr.aria-expanded]="!collapsed()"
            (click)="collapsed.set(!collapsed())"
          >
            {{ collapsed() ? 'Browse All' : 'Collapse' }}
          </button>
        }
      </div>

      <div class="catalog-categories" role="tablist" aria-label="Categories">
        <button
          type="button"
          role="tab"
          class="cat-pill"
          [class.active]="activeCategory() === 'All'"
          [attr.aria-selected]="activeCategory() === 'All'"
          (click)="selectCategory('All')"
        >
          All <span class="pill-count">{{ items().length }}</span>
        </button>
        @for (cat of categories(); track cat.name) {
          <button
            type="button"
            role="tab"
            class="cat-pill"
            [class.active]="activeCategory() === cat.name"
            [attr.aria-selected]="activeCategory() === cat.name"
            (click)="selectCategory(cat.name)"
          >
            {{ cat.name }} <span class="pill-count">{{ cat.count }}</span>
          </button>
        }
      </div>

      @if (!collapsed()) {
        <div class="catalog-groups" [class.scrollable]="collapsible()">
          @for (group of groupedItems(); track group.category) {
            <div class="catalog-group">
              <div class="group-label">{{ group.category }}</div>
              <div class="group-grid">
                @for (item of group.items; track item.id) {
                  @if (item.route) {
                    <a class="item-chip item-link" [routerLink]="item.route">
                      <span class="item-label">{{ item.label }}</span>
                      @if (item.badge) {
                        <span class="item-badge">{{ item.badge }}</span>
                      }
                      <span class="item-ext" aria-hidden="true">↗</span>
                    </a>
                  } @else {
                    <button
                      type="button"
                      class="item-chip"
                      [class.active]="activeId() === item.id"
                      [attr.aria-pressed]="activeId() === item.id"
                      (click)="selectItem(item)"
                    >
                      <span class="item-label">{{ item.label }}</span>
                      @if (item.badge) {
                        <span class="item-badge">{{ item.badge }}</span>
                      }
                    </button>
                  }
                }
              </div>
            </div>
          } @empty {
            <div class="catalog-empty" role="status">No components match “{{ query() }}”.</div>
          }
        </div>
      }

      @if (activeItem(); as curr) {
        <div class="catalog-active-bar">
          <div class="active-info">
            <span class="active-cat">{{ curr.category }}</span>
            <span class="active-name">{{ curr.label }}</span>
            @if (curr.selector) {
              <code class="active-selector">&lt;{{ curr.selector }}&gt;</code>
            }
          </div>
          <div class="active-nav">
            <button type="button" class="nav-step-btn" [disabled]="!prevItem()" (click)="step(-1)">← Prev</button>
            <button type="button" class="nav-step-btn" [disabled]="!nextItem()" (click)="step(1)">Next →</button>
          </div>
        </div>
      }
    </section>
  `,
  styles: [
    `
      .catalog-shell {
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 12px;
        overflow: hidden;
        margin-bottom: 20px;
      }
      .catalog-top {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        padding: 12px 16px;
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .catalog-heading {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .catalog-title {
        font-size: 13px;
        font-weight: 700;
        color: var(--ngx-color-text, #0f172a);
      }
      .catalog-count {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .catalog-search-wrap {
        position: relative;
        flex: 1;
        min-width: 190px;
        max-width: 340px;
        margin-inline-start: auto;
        display: flex;
        align-items: center;
      }
      .catalog-search-icon {
        position: absolute;
        inset-inline-start: 10px;
        color: var(--ngx-color-text-secondary, #64748b);
        font-size: 15px;
        pointer-events: none;
      }
      .catalog-search {
        width: 100%;
        height: 32px;
        padding-inline: 30px 28px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 8px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 12px;
        font-family: inherit;
      }
      .catalog-search:focus {
        outline: 2px solid var(--ngx-color-primary-light, #c7d2fe);
        border-color: var(--ngx-color-primary, #4f46e5);
      }
      .catalog-clear {
        position: absolute;
        inset-inline-end: 6px;
        border: none;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        font-size: 12px;
        cursor: pointer;
        padding: 2px 4px;
      }
      .catalog-toggle-btn {
        height: 32px;
        padding: 0 12px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 8px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .catalog-toggle-btn:hover {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .catalog-categories {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        padding: 10px 16px;
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .cat-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 10px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 999px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text-secondary, #475569);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        transition: all 0.12s;
      }
      .cat-pill:hover {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .cat-pill.active {
        background: var(--ngx-color-primary, #4f46e5);
        border-color: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
      }
      .pill-count {
        font-size: 10px;
        opacity: 0.8;
      }
      .catalog-groups {
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .catalog-groups.scrollable {
        max-height: 260px;
        overflow-y: auto;
      }
      .group-label {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.7px;
        color: var(--ngx-color-text-secondary, #64748b);
        margin-bottom: 6px;
      }
      .group-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .item-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 11px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 8px;
        background: var(--ngx-color-surface-alt, #f8fafc);
        color: var(--ngx-color-text, #1e293b);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        text-decoration: none;
        font-family: inherit;
        transition: all 0.12s;
      }
      .item-chip:hover {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .item-chip.active {
        background: var(--ngx-color-primary-light, #e0e7ff);
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
        font-weight: 700;
      }
      .item-link {
        border-style: dashed;
      }
      .item-badge {
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 1px 5px;
        border-radius: 999px;
        background: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
      }
      .item-ext {
        font-size: 11px;
        opacity: 0.7;
      }
      .catalog-empty {
        padding: 16px 0;
        text-align: center;
        font-size: 12px;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .catalog-active-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 10px 16px;
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-top: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .active-info {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .active-cat {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        padding: 2px 7px;
        border-radius: 6px;
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .active-name {
        font-size: 14px;
        font-weight: 700;
        color: var(--ngx-color-text, #0f172a);
      }
      .active-selector {
        font-size: 11px;
        padding: 2px 6px;
        border-radius: 4px;
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        color: var(--ngx-color-text-secondary, #475569);
      }
      .active-nav {
        display: inline-flex;
        gap: 6px;
      }
      .nav-step-btn {
        height: 28px;
        padding: 0 10px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .nav-step-btn:hover:not(:disabled) {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .nav-step-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    `,
  ],
})
export class DemoCatalogExplorerComponent {
  readonly title = input('Browse Components');
  readonly placeholder = input('Filter components...');
  readonly items = input.required<CatalogExplorerItem[]>();
  readonly activeId = input.required<string>();
  readonly collapsible = input(false);
  readonly defaultCollapsed = input(false);

  readonly activeChange = output<string>();

  readonly query = signal('');
  readonly activeCategory = signal('All');
  readonly collapsed = signal(false);

  readonly categories = computed(() => {
    const counts = new Map<string, number>();
    for (const item of this.items()) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return [...counts.entries()].map(([name, count]) => ({ name, count }));
  });

  readonly filteredItems = computed(() => {
    const cat = this.activeCategory();
    const q = this.query().trim().toLowerCase();
    return this.items().filter(item => {
      if (cat !== 'All' && item.category !== cat) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.selector?.toLowerCase().includes(q) ?? false)
      );
    });
  });

  readonly groupedItems = computed<CatalogGroup[]>(() => {
    const groups = new Map<string, CatalogExplorerItem[]>();
    for (const item of this.filteredItems()) {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return [...groups.entries()].map(([category, items]) => ({ category, items }));
  });

  private readonly selectableItems = computed(() => this.items().filter(item => !item.route));
  readonly activeItem = computed(() => this.selectableItems().find(item => item.id === this.activeId()) ?? null);

  readonly prevItem = computed(() => {
    const list = this.selectableItems();
    const idx = list.findIndex(item => item.id === this.activeId());
    return idx > 0 ? list[idx - 1] : null;
  });

  readonly nextItem = computed(() => {
    const list = this.selectableItems();
    const idx = list.findIndex(item => item.id === this.activeId());
    return idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
  });

  selectCategory(cat: string): void {
    this.activeCategory.set(cat);
    if (this.collapsed()) {
      this.collapsed.set(false);
    }
  }

  selectItem(item: CatalogExplorerItem): void {
    this.activeChange.emit(item.id);
  }

  step(delta: -1 | 1): void {
    const target = delta === -1 ? this.prevItem() : this.nextItem();
    if (target) this.activeChange.emit(target.id);
  }
}
