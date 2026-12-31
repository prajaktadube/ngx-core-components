import { Component, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { DEMO_NAV_GROUPS, type DemoNavItem } from '../core/demo-nav.config';

export interface PaletteEntry {
  group: string;
  label: string;
  icon: string;
  desc: string;
  keywords: string;
  routePath: string;
  queryParams: Record<string, string>;
  isNew: boolean;
}

export const NEW_BADGE_ROUTES = new Set([
  '/flow-editor',
  '/diff-viewer',
  '/query-builder',
  '/spreadsheet',
  '/pdf-viewer',
]);

function flattenEntries(): PaletteEntry[] {
  const out: PaletteEntry[] = [];
  const visit = (items: DemoNavItem[], group: string) => {
    for (const item of items) {
      if (item.children?.length) {
        visit(item.children, group);
        continue;
      }
      const [routePath, queryStr] = item.path.split('?');
      const queryParams: Record<string, string> = {};
      if (queryStr) {
        new URLSearchParams(queryStr).forEach((v, k) => (queryParams[k] = v));
      }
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
  selector: 'app-demo-command-palette',
  standalone: true,
  template: `
    @if (open()) {
      <div
        class="cp-backdrop"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-label="Quick jump to component"
        (click)="onBackdropClick($event)"
        (keydown.escape)="closed.emit()"
      >
        <div class="cp-panel" [class.cp-dark]="dark()">
          <div class="cp-input-row">
            <span class="cp-search-icon" aria-hidden="true">⌕</span>
            <input
              #searchInput
              type="text"
              class="cp-input"
              placeholder="Jump to any component, chart, or studio..."
              [value]="query()"
              (input)="onInput($any($event.target).value)"
              (keydown)="onKeydown($event)"
            />
            <kbd class="cp-kbd">Esc</kbd>
          </div>

          <div class="cp-list" role="listbox" aria-label="Matching components">
            @for (entry of results(); track entry.routePath + entry.label; let i = $index) {
              <button
                type="button"
                class="cp-item"
                role="option"
                [attr.aria-selected]="i === activeIndex()"
                [class.active]="i === activeIndex()"
                (mouseenter)="activeIndex.set(i)"
                (click)="selectEntry(entry)"
              >
                <span class="cp-item-icon" aria-hidden="true">{{ entry.icon }}</span>
                <span class="cp-item-body">
                  <span class="cp-item-title">
                    {{ entry.label }}
                    @if (entry.isNew) {
                      <span class="cp-new">NEW</span>
                    }
                  </span>
                  <span class="cp-item-desc">{{ entry.desc }}</span>
                </span>
                <span class="cp-item-group">{{ entry.group }}</span>
              </button>
            } @empty {
              <div class="cp-empty">No components match “{{ query() }}”.</div>
            }
          </div>

          <div class="cp-foot">
            <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
            <span><kbd>Enter</kbd> open</span>
            <span>{{ results().length }} shown of {{ allEntries.length }}</span>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .cp-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1200;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding: 10vh 16px 16px;
        background: rgba(15, 23, 42, 0.48);
        backdrop-filter: blur(4px);
      }
      .cp-panel {
        width: min(100%, 620px);
        max-height: 76vh;
        display: flex;
        flex-direction: column;
        border: 1px solid #cbd5e1;
        border-radius: 14px;
        background: #ffffff;
        color: #0f172a;
        box-shadow: 0 24px 64px rgba(15, 23, 42, 0.28);
        overflow: hidden;
      }
      .cp-panel.cp-dark {
        border-color: #334155;
        background: #0f172a;
        color: #f1f5f9;
      }
      .cp-input-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 14px;
        border-bottom: 1px solid #e2e8f0;
      }
      .cp-dark .cp-input-row {
        border-bottom-color: #1e293b;
      }
      .cp-search-icon {
        font-size: 18px;
        color: #64748b;
      }
      .cp-input {
        flex: 1;
        border: 0;
        outline: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 15px;
      }
      .cp-kbd,
      .cp-foot kbd {
        padding: 2px 6px;
        border: 1px solid #cbd5e1;
        border-radius: 5px;
        background: #f1f5f9;
        color: #475569;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 10.5px;
        font-weight: 700;
      }
      .cp-dark .cp-kbd,
      .cp-dark .cp-foot kbd {
        border-color: #334155;
        background: #1e293b;
        color: #94a3b8;
      }
      .cp-list {
        flex: 1;
        overflow-y: auto;
        padding: 6px;
      }
      .cp-item {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 10px;
        border: 0;
        border-radius: 9px;
        background: transparent;
        color: inherit;
        text-align: left;
        cursor: pointer;
      }
      .cp-item.active {
        background: #e6f7f5;
        color: #0f766e;
      }
      .cp-dark .cp-item.active {
        background: rgba(20, 184, 166, 0.16);
        color: #2dd4bf;
      }
      .cp-item-icon {
        width: 28px;
        height: 28px;
        flex: 0 0 28px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 7px;
        background: #f1f5f9;
        font-size: 14px;
      }
      .cp-dark .cp-item-icon {
        background: #1e293b;
      }
      .cp-item-body {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .cp-item-title {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13.5px;
        font-weight: 700;
      }
      .cp-new {
        padding: 1px 5px;
        border-radius: 999px;
        background: #0d9488;
        color: #fff;
        font-size: 9px;
        font-weight: 800;
      }
      .cp-item-desc {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 11.5px;
        color: #64748b;
      }
      .cp-item-group {
        font-size: 10.5px;
        font-weight: 600;
        color: #94a3b8;
        white-space: nowrap;
      }
      .cp-empty {
        padding: 28px 16px;
        text-align: center;
        color: #64748b;
        font-size: 13px;
      }
      .cp-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 14px;
        border-top: 1px solid #e2e8f0;
        background: #f8fafc;
        color: #64748b;
        font-size: 11px;
      }
      .cp-dark .cp-foot {
        border-top-color: #1e293b;
        background: #0b1220;
      }
      .cp-foot span {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
    `,
  ],
})
export class DemoCommandPaletteComponent {
  private readonly router = inject(Router);
  readonly open = input<boolean>(false);
  readonly dark = input<boolean>(false);
  readonly closed = output<void>();

  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly allEntries = flattenEntries();
  readonly query = signal('');
  readonly activeIndex = signal(0);

  readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.allEntries.slice(0, 24);
    return this.allEntries
      .filter(e => `${e.label} ${e.desc} ${e.group} ${e.keywords}`.toLowerCase().includes(q))
      .slice(0, 30);
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        this.query.set('');
        this.activeIndex.set(0);
        setTimeout(() => this.searchInput()?.nativeElement.focus(), 0);
      }
    });
  }

  onInput(val: string): void {
    this.query.set(val);
    this.activeIndex.set(0);
  }

  onKeydown(ev: KeyboardEvent): void {
    const list = this.results();
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      if (list.length) this.activeIndex.update(i => (i + 1) % list.length);
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (list.length) this.activeIndex.update(i => (i - 1 + list.length) % list.length);
    } else if (ev.key === 'Enter' && list[this.activeIndex()]) {
      ev.preventDefault();
      this.selectEntry(list[this.activeIndex()]);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      this.closed.emit();
    }
  }

  onBackdropClick(ev: MouseEvent): void {
    if (ev.target === ev.currentTarget) this.closed.emit();
  }

  selectEntry(entry: PaletteEntry): void {
    void this.router.navigate([entry.routePath], { queryParams: entry.queryParams });
    this.closed.emit();
  }
}
