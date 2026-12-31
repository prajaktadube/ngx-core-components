import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEMO_NAV_GROUPS, type DemoNavItem } from '../../core/demo-nav.config';
import { NEW_BADGE_ROUTES } from '../../shared/demo-command-palette.component';

interface DirectoryCard {
  group: string;
  label: string;
  icon: string;
  desc: string;
  keywords: string;
  routePath: string;
  queryParams: Record<string, string>;
  isNew: boolean;
}

function buildDirectoryCards(): DirectoryCard[] {
  const out: DirectoryCard[] = [];
  const visit = (items: DemoNavItem[], group: string) => {
    for (const item of items) {
      if (item.children?.length) {
        visit(item.children, group);
        continue;
      }
      const [routePath, qs] = item.path.split('?');
      if (routePath === '/home' || routePath === '/components') continue;
      const queryParams: Record<string, string> = {};
      if (qs) new URLSearchParams(qs).forEach((v, k) => (queryParams[k] = v));
      out.push({
        group,
        label: item.label,
        icon: item.icon,
        desc: item.desc,
        keywords: (item.keywords ?? '').toLowerCase(),
        routePath,
        queryParams,
        isNew: NEW_BADGE_ROUTES.has(routePath),
      });
    }
  };
  for (const g of DEMO_NAV_GROUPS) visit(g.items, g.title);
  return out;
}

@Component({
  selector: 'app-components-directory',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="dir-page">
      <header class="dir-head">
        <div>
          <span class="dir-eyebrow">DIRECTORY</span>
          <h1>All Components &amp; Studios</h1>
          <p>
            Filter all {{ allCards.length }} live demos by category or keyword — or press <kbd>Ctrl+K</kbd> anytime.
          </p>
        </div>
        <div class="dir-search-wrap">
          <input
            type="text"
            class="dir-search"
            placeholder="Filter components, charts, or studios..."
            [value]="query()"
            (input)="query.set($any($event.target).value)"
          />
          @if (query() || activeCategory() !== 'All') {
            <button type="button" class="dir-reset" (click)="reset()">Reset</button>
          }
        </div>
      </header>

      <div class="dir-pills" role="tablist" aria-label="Component categories">
        @for (cat of categories; track cat) {
          <button
            type="button"
            class="dir-pill"
            role="tab"
            [attr.aria-selected]="activeCategory() === cat"
            [class.active]="activeCategory() === cat"
            (click)="activeCategory.set(cat)"
          >
            {{ cat }}
            <span class="pill-count">{{ countFor(cat) }}</span>
          </button>
        }
      </div>

      <div class="dir-grid">
        @for (card of filtered(); track card.routePath + card.label) {
          <a class="dir-card" [routerLink]="card.routePath" [queryParams]="card.queryParams">
            <div class="dir-card-top">
              <span class="dir-icon" aria-hidden="true">{{ card.icon }}</span>
              <span class="dir-cat">{{ card.group }}</span>
              @if (card.isNew) {
                <span class="dir-new">NEW</span>
              }
            </div>
            <h2>{{ card.label }}</h2>
            <p>{{ card.desc }}</p>
            <span class="dir-cta">Open demo →</span>
          </a>
        } @empty {
          <div class="dir-empty">
            No matches for “{{ query() }}”.
            <button type="button" class="dir-reset" (click)="reset()">Reset filters</button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .dir-page {
        display: flex;
        flex-direction: column;
        gap: 18px;
        padding: 12px 0 32px;
      }
      .dir-head {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 14px;
        border-bottom: 1px solid #e2e8f0;
      }
      .dir-eyebrow {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #0d9488;
      }
      .dir-head h1 {
        margin: 4px 0 4px;
        font-size: 26px;
        font-weight: 800;
        color: #0f172a;
      }
      .dir-head p {
        margin: 0;
        font-size: 13.5px;
        color: #64748b;
      }
      .dir-head kbd {
        padding: 1px 5px;
        border: 1px solid #cbd5e1;
        border-radius: 5px;
        background: #f1f5f9;
        font-size: 11px;
        font-weight: 700;
      }
      .dir-search-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        max-width: 380px;
        min-width: 240px;
      }
      .dir-search {
        flex: 1;
        height: 38px;
        padding: 0 12px;
        border: 1px solid #cbd5e1;
        border-radius: 9px;
        background: #ffffff;
        color: #0f172a;
        font: inherit;
        font-size: 13px;
      }
      .dir-reset {
        height: 34px;
        padding: 0 12px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        color: #334155;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .dir-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .dir-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border: 1px solid #e2e8f0;
        border-radius: 999px;
        background: #f8fafc;
        color: #334155;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .dir-pill.active {
        border-color: #0d9488;
        background: #0d9488;
        color: #ffffff;
      }
      .pill-count {
        opacity: 0.78;
        font-size: 11px;
      }
      .dir-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        gap: 12px;
      }
      .dir-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 15px;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        background: #ffffff;
        color: inherit;
        text-decoration: none;
        transition:
          transform 0.15s ease,
          border-color 0.15s ease,
          box-shadow 0.15s ease;
      }
      .dir-card:hover {
        transform: translateY(-2px);
        border-color: #0d9488;
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
      }
      .dir-card-top {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .dir-icon {
        width: 30px;
        height: 30px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        background: #f1f5f9;
        font-size: 15px;
      }
      .dir-cat {
        font-size: 10.5px;
        font-weight: 600;
        color: #64748b;
        margin-right: auto;
      }
      .dir-new {
        padding: 1px 6px;
        border-radius: 999px;
        background: #e6f7f5;
        color: #0f766e;
        font-size: 9px;
        font-weight: 800;
      }
      .dir-card h2 {
        margin: 0;
        font-size: 14.5px;
        font-weight: 750;
        color: #0f172a;
      }
      .dir-card p {
        margin: 0;
        font-size: 12px;
        color: #64748b;
        line-height: 1.45;
        flex: 1;
      }
      .dir-cta {
        font-size: 12px;
        font-weight: 700;
        color: #0d9488;
      }
      .dir-empty {
        grid-column: 1 / -1;
        padding: 36px 16px;
        text-align: center;
        color: #64748b;
      }
      :host-context(body.dark-theme) {
        .dir-head {
          border-bottom-color: #23324a;
        }
        .dir-head h1,
        .dir-card h2 {
          color: #f1f5f9;
        }
        .dir-head p,
        .dir-card p,
        .dir-cat {
          color: #94a3b8;
        }
        .dir-search,
        .dir-reset,
        .dir-card {
          border-color: #23324a;
          background: #131f33;
          color: #f1f5f9;
        }
        .dir-pill {
          border-color: #23324a;
          background: #131f33;
          color: #cbd5e1;
        }
        .dir-icon,
        .dir-head kbd {
          border-color: #334155;
          background: #1e293b;
          color: #cbd5e1;
        }
      }
    `,
  ],
})
export class ComponentsDirectoryComponent {
  readonly allCards = buildDirectoryCards();
  readonly categories = ['All', 'New in v0.5', ...DEMO_NAV_GROUPS.map(g => g.title)];
  readonly activeCategory = signal('All');
  readonly query = signal('');

  readonly filtered = computed(() => {
    const cat = this.activeCategory();
    const q = this.query().trim().toLowerCase();
    return this.allCards.filter(card => {
      if (cat === 'New in v0.5' && !card.isNew) return false;
      if (cat !== 'All' && cat !== 'New in v0.5' && card.group !== cat) return false;
      if (!q) return true;
      return `${card.label} ${card.desc} ${card.group} ${card.keywords}`.toLowerCase().includes(q);
    });
  });

  countFor(cat: string): number {
    if (cat === 'All') return this.allCards.length;
    if (cat === 'New in v0.5') return this.allCards.filter(c => c.isNew).length;
    return this.allCards.filter(c => c.group === cat).length;
  }

  reset(): void {
    this.activeCategory.set('All');
    this.query.set('');
  }
}
