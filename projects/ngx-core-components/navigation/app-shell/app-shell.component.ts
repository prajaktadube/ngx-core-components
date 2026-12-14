import { ChangeDetectionStrategy, Component, computed, input, model, output, signal } from '@angular/core';
import { RouterModule } from '@angular/router';

export interface AppShellNavItem {
  id: string;
  label: string;
  icon?: string;
  route?: string | unknown[];
  badge?: string | number;
  disabled?: boolean;
  children?: AppShellNavItem[];
}

/**
 * Responsive enterprise application shell with collapsible sidebar navigation,
 * rail mode, mobile drawer overlay, header slots, and skip-to-content support.
 */
@Component({
  selector: 'ngx-app-shell',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-app-shell" [class.sidebar-collapsed]="collapsed()" [class.mobile-open]="mobileOpen()">
      <a class="ngx-skip-link" href="#ngx-shell-main">{{ skipLinkLabel() }}</a>

      @if (mobileOpen()) {
        <div class="ngx-shell-backdrop" role="presentation" (click)="mobileOpen.set(false)"></div>
      }

      <aside class="ngx-shell-sidebar" [attr.aria-label]="sidebarAriaLabel()">
        <div class="ngx-shell-brand">
          <ng-content select="[shell-brand]">
            <span class="ngx-shell-brand-title">{{ appTitle() }}</span>
          </ng-content>
          <button
            type="button"
            class="ngx-shell-collapse-btn"
            [attr.aria-label]="collapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
            [attr.aria-expanded]="!collapsed()"
            (click)="toggleCollapsed()"
          >
            {{ collapsed() ? '»' : '«' }}
          </button>
        </div>

        <nav class="ngx-shell-nav">
          <ul class="ngx-shell-nav-list" role="list">
            @for (item of navItems(); track item.id) {
              <li class="ngx-shell-nav-entry">
                @if (item.children?.length) {
                  <button
                    type="button"
                    class="ngx-shell-nav-item ngx-shell-nav-group"
                    [class.active]="activeId() === item.id"
                    [disabled]="item.disabled"
                    [attr.aria-expanded]="isGroupExpanded(item.id)"
                    (click)="toggleGroup(item)"
                  >
                    @if (item.icon) {
                      <span class="ngx-shell-icon" aria-hidden="true">{{ item.icon }}</span>
                    }
                    @if (!collapsed()) {
                      <span class="ngx-shell-label">{{ item.label }}</span>
                      @if (item.badge !== undefined && item.badge !== '') {
                        <span class="ngx-shell-badge">{{ item.badge }}</span>
                      }
                      <span class="ngx-shell-caret" aria-hidden="true">{{ isGroupExpanded(item.id) ? '▾' : '▸' }}</span>
                    }
                  </button>
                  @if (!collapsed() && isGroupExpanded(item.id)) {
                    <ul class="ngx-shell-sublist" role="list">
                      @for (child of item.children; track child.id) {
                        <li>
                          @if (child.route) {
                            <a
                              class="ngx-shell-nav-item ngx-shell-subitem"
                              [routerLink]="child.route"
                              [class.active]="activeId() === child.id"
                              (click)="selectItem(child)"
                            >
                              @if (child.icon) {
                                <span class="ngx-shell-icon" aria-hidden="true">{{ child.icon }}</span>
                              }
                              <span class="ngx-shell-label">{{ child.label }}</span>
                              @if (child.badge !== undefined && child.badge !== '') {
                                <span class="ngx-shell-badge">{{ child.badge }}</span>
                              }
                            </a>
                          } @else {
                            <button
                              type="button"
                              class="ngx-shell-nav-item ngx-shell-subitem"
                              [class.active]="activeId() === child.id"
                              [disabled]="child.disabled"
                              (click)="selectItem(child)"
                            >
                              @if (child.icon) {
                                <span class="ngx-shell-icon" aria-hidden="true">{{ child.icon }}</span>
                              }
                              <span class="ngx-shell-label">{{ child.label }}</span>
                              @if (child.badge !== undefined && child.badge !== '') {
                                <span class="ngx-shell-badge">{{ child.badge }}</span>
                              }
                            </button>
                          }
                        </li>
                      }
                    </ul>
                  }
                } @else if (item.route) {
                  <a
                    class="ngx-shell-nav-item"
                    [routerLink]="item.route"
                    [class.active]="activeId() === item.id"
                    [attr.title]="collapsed() ? item.label : null"
                    (click)="selectItem(item)"
                  >
                    @if (item.icon) {
                      <span class="ngx-shell-icon" aria-hidden="true">{{ item.icon }}</span>
                    }
                    @if (!collapsed()) {
                      <span class="ngx-shell-label">{{ item.label }}</span>
                      @if (item.badge !== undefined && item.badge !== '') {
                        <span class="ngx-shell-badge">{{ item.badge }}</span>
                      }
                    }
                  </a>
                } @else {
                  <button
                    type="button"
                    class="ngx-shell-nav-item"
                    [class.active]="activeId() === item.id"
                    [disabled]="item.disabled"
                    [attr.title]="collapsed() ? item.label : null"
                    (click)="selectItem(item)"
                  >
                    @if (item.icon) {
                      <span class="ngx-shell-icon" aria-hidden="true">{{ item.icon }}</span>
                    }
                    @if (!collapsed()) {
                      <span class="ngx-shell-label">{{ item.label }}</span>
                      @if (item.badge !== undefined && item.badge !== '') {
                        <span class="ngx-shell-badge">{{ item.badge }}</span>
                      }
                    }
                  </button>
                }
              </li>
            }
          </ul>
        </nav>

        <div class="ngx-shell-sidebar-footer">
          <ng-content select="[shell-footer]" />
        </div>
      </aside>

      <div class="ngx-shell-workspace">
        <header class="ngx-shell-topbar">
          <div class="ngx-shell-topbar-left">
            <button
              type="button"
              class="ngx-shell-mobile-btn"
              aria-label="Toggle navigation menu"
              [attr.aria-expanded]="mobileOpen()"
              (click)="mobileOpen.set(!mobileOpen())"
            >
              ☰
            </button>
            <ng-content select="[shell-header-left]" />
          </div>
          <div class="ngx-shell-topbar-right">
            <ng-content select="[shell-header-actions]" />
          </div>
        </header>

        <main id="ngx-shell-main" class="ngx-shell-main" tabindex="-1">
          <ng-content />
        </main>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        color: var(--ngx-color-text, #0f172a);
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-app-shell {
        display: flex;
        min-height: 100%;
        background: var(--ngx-color-surface-alt, #f8fafc);
        position: relative;
      }
      .ngx-skip-link {
        position: absolute;
        left: -9999px;
        top: 8px;
        z-index: 1200;
        background: var(--ngx-color-primary, #4f46e5);
        color: #fff;
        padding: 8px 12px;
        border-radius: 6px;
        text-decoration: none;
        font-size: 0.85rem;
      }
      .ngx-skip-link:focus {
        left: 8px;
      }
      .ngx-shell-sidebar {
        width: 248px;
        flex-shrink: 0;
        background: var(--ngx-color-surface, #ffffff);
        border-inline-end: 1px solid var(--ngx-color-border, #e2e8f0);
        display: flex;
        flex-direction: column;
        transition: width 180ms ease;
      }
      .ngx-app-shell.sidebar-collapsed .ngx-shell-sidebar {
        width: 68px;
      }
      .ngx-shell-brand {
        height: 56px;
        padding: 0 14px;
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .ngx-shell-brand-title {
        font-weight: 700;
        font-size: 0.95rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ngx-app-shell.sidebar-collapsed .ngx-shell-brand-title {
        display: none;
      }
      .ngx-shell-collapse-btn,
      .ngx-shell-mobile-btn {
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text-secondary, #64748b);
        border-radius: 6px;
        width: 30px;
        height: 30px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .ngx-shell-mobile-btn {
        display: none;
      }
      .ngx-shell-nav {
        flex: 1;
        overflow-y: auto;
        padding: 10px 8px;
      }
      .ngx-shell-nav-list,
      .ngx-shell-sublist {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .ngx-shell-sublist {
        padding-inline-start: 18px;
        margin-top: 2px;
      }
      .ngx-shell-nav-item {
        width: 100%;
        border: none;
        background: transparent;
        color: var(--ngx-color-text-secondary, #475569);
        text-decoration: none;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border-radius: 8px;
        font-size: 0.875rem;
        font-weight: 500;
        cursor: pointer;
        text-align: start;
        box-sizing: border-box;
      }
      .ngx-shell-nav-item:hover:not(:disabled) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text, #0f172a);
      }
      .ngx-shell-nav-item.active {
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-color-primary, #4f46e5);
        font-weight: 600;
      }
      .ngx-shell-nav-item:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .ngx-shell-label {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ngx-shell-badge {
        font-size: 0.72rem;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--ngx-color-surface-alt, #e2e8f0);
        color: var(--ngx-color-text, #334155);
      }
      .ngx-shell-sidebar-footer {
        padding: 10px 12px;
        border-top: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .ngx-shell-workspace {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
      }
      .ngx-shell-topbar {
        height: 56px;
        padding: 0 18px;
        background: var(--ngx-color-surface, #ffffff);
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .ngx-shell-topbar-left,
      .ngx-shell-topbar-right {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ngx-shell-main {
        flex: 1;
        padding: 20px;
        outline: none;
      }
      .ngx-shell-backdrop {
        display: none;
      }
      @media (max-width: 768px) {
        .ngx-shell-mobile-btn {
          display: inline-flex;
        }
        .ngx-shell-collapse-btn {
          display: none;
        }
        .ngx-shell-sidebar {
          position: fixed;
          top: 0;
          bottom: 0;
          inset-inline-start: 0;
          z-index: 950;
          transform: translateX(-100%);
          transition: transform 180ms ease;
        }
        .ngx-app-shell.mobile-open .ngx-shell-sidebar {
          transform: translateX(0);
        }
        .ngx-shell-backdrop {
          display: block;
          position: fixed;
          inset: 0;
          z-index: 940;
          background: rgba(15, 23, 42, 0.45);
        }
      }
    `,
  ],
})
export class AppShellComponent {
  readonly appTitle = input<string>('Workspace');
  readonly navItems = input<AppShellNavItem[]>([]);
  readonly sidebarAriaLabel = input<string>('Primary navigation');
  readonly skipLinkLabel = input<string>('Skip to content');

  readonly collapsed = model<boolean>(false);
  readonly mobileOpen = model<boolean>(false);
  readonly activeId = model<string>('');
  readonly itemSelect = output<AppShellNavItem>();

  private readonly expandedGroupsSignal = signal<Record<string, boolean>>({});
  readonly expandedGroups = computed(() => this.expandedGroupsSignal());

  toggleCollapsed(): void {
    this.collapsed.set(!this.collapsed());
  }

  isGroupExpanded(id: string): boolean {
    return this.expandedGroups()[id] ?? true;
  }

  toggleGroup(item: AppShellNavItem): void {
    this.expandedGroupsSignal.update(state => ({
      ...state,
      [item.id]: !(state[item.id] ?? true),
    }));
  }

  selectItem(item: AppShellNavItem): void {
    if (item.disabled) return;
    this.activeId.set(item.id);
    this.mobileOpen.set(false);
    this.itemSelect.emit(item);
  }
}
