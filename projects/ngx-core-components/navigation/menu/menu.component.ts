import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DEFAULT_EN_I18N, NGX_CORE_I18N, isElementRtl } from 'ngx-core-components/i18n';

export interface MenuItem {
  label?: string;
  icon?: string;
  url?: string;
  disabled?: boolean;
  separator?: boolean;
  children?: MenuItem[];
}

@Component({
  selector: 'ngx-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      class="ngx-menu"
      [class.menu-vertical]="orientation() === 'vertical'"
      role="menubar"
      [attr.aria-label]="i18n.navigation?.menu ?? 'Menu'"
    >
      @for (item of items(); track $index; let i = $index) {
        @if (item.separator) {
          <hr class="menu-separator" />
        } @else {
          <div
            class="menu-item"
            [class.has-children]="item.children && item.children.length > 0"
            [class.open]="openIndex() === i"
            [class.disabled]="item.disabled"
            [class.active]="isActiveItem(item)"
            role="menuitem"
            [attr.tabindex]="item.disabled ? -1 : 0"
            [attr.aria-haspopup]="item.children && item.children.length ? 'true' : null"
            [attr.aria-expanded]="item.children && item.children.length ? openIndex() === i : null"
            (click)="handleClick($event, item, i)"
            (keydown)="handleItemKeydown($event, item, i)"
          >
            @if (item.icon) {
              <span class="menu-icon">{{ item.icon }}</span>
            }
            <span class="menu-label">{{ item.label }}</span>
            @if (item.children && item.children.length) {
              <span class="menu-arrow" aria-hidden="true">{{
                orientation() === 'vertical' ? '&#8250;' : '&#9662;'
              }}</span>
            }
            @if (item.children && item.children.length && openIndex() === i) {
              <div class="menu-submenu" role="menu">
                @for (child of item.children; track $index) {
                  @if (child.separator) {
                    <hr class="menu-separator" />
                  } @else {
                    <div
                      class="menu-subitem"
                      [class.disabled]="child.disabled"
                      [class.active]="isActiveItem(child)"
                      role="menuitem"
                      [attr.tabindex]="child.disabled ? -1 : 0"
                      (click)="handleSubClick($event, child)"
                      (keydown)="handleSubKeydown($event, child, i)"
                    >
                      @if (child.icon) {
                        <span class="menu-icon">{{ child.icon }}</span>
                      }
                      <span class="menu-label">{{ child.label }}</span>
                    </div>
                  }
                }
              </div>
            }
          </div>
        }
      }
    </nav>
  `,
  styles: [
    `
      @keyframes submenuSlideIn {
        from {
          opacity: 0;
          transform: translateY(-6px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      :host {
        display: block;
      }
      .ngx-menu {
        display: flex;
        flex-wrap: wrap;
        align-items: stretch;
        background: var(--ngx-menu-bg, #fff);
        border: 1px solid var(--ngx-menu-border, #dee2e6);
        border-radius: var(--ngx-menu-radius, 10px);
        overflow: visible;
      }
      .menu-vertical {
        flex-direction: column;
      }
      .menu-item {
        position: relative;
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 36px;
        padding: 9px 18px;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        color: var(--ngx-menu-color, #212529);
        transition:
          background 0.2s ease,
          color 0.2s ease;
        white-space: nowrap;
        user-select: none;
      }
      .menu-item::after {
        content: '';
        position: absolute;
        bottom: 0;
        inset-inline: 18px;
        height: 2.5px;
        background: linear-gradient(90deg, var(--ngx-menu-active-color, #1a73e8), #4fc3f7);
        border-radius: 2px;
        transform: scaleX(0);
        transform-origin: start;
        transition: transform 0.25s ease;
        pointer-events: none;
      }
      .ngx-menu:not(.menu-vertical) .menu-item:hover:not(.disabled)::after,
      .ngx-menu:not(.menu-vertical) .menu-item.active::after {
        transform: scaleX(1);
      }
      .menu-vertical .menu-item::after {
        display: none;
      }
      .menu-item:hover:not(.disabled),
      .menu-item.open {
        background: var(--ngx-menu-hover-bg, rgba(26, 115, 232, 0.06));
        color: var(--ngx-menu-active-color, #1a73e8);
      }
      .menu-item.disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .menu-item:focus-visible,
      .menu-subitem:focus-visible {
        outline: 2px solid var(--ngx-menu-active-color, #1a73e8);
        outline-offset: -2px;
        border-radius: 4px;
      }
      .menu-icon {
        font-size: 16px;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
      }
      .menu-label {
        flex: 1;
      }
      .menu-arrow {
        margin-inline-start: auto;
        padding-inline-start: 10px;
        font-size: 11px;
        transition: transform 0.2s ease;
      }
      .menu-item.open > .menu-arrow {
        transform: rotate(180deg);
      }
      .menu-vertical .menu-item.open > .menu-arrow {
        transform: rotate(0deg);
      }
      .menu-separator {
        border: none;
        border-top: 1px solid var(--ngx-menu-separator, #dee2e6);
        margin: 4px 0;
      }
      .menu-submenu {
        position: absolute;
        top: 100%;
        inset-inline-start: 0;
        min-width: 210px;
        background: var(--ngx-menu-submenu-bg, rgba(255, 255, 255, 0.92));
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid var(--ngx-menu-border, rgba(222, 226, 230, 0.7));
        border-radius: 10px;
        box-shadow:
          0 4px 12px rgba(0, 0, 0, 0.06),
          0 12px 36px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        padding: 4px 0;
        animation: submenuSlideIn 0.18s ease-out;
      }
      .menu-vertical .menu-submenu {
        top: 0;
        inset-inline-start: 100%;
      }
      .menu-subitem {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 36px;
        padding: 8px 18px;
        font-size: 13px;
        cursor: pointer;
        color: var(--ngx-menu-color, #212529);
        transition:
          background 0.2s ease,
          color 0.2s ease;
        white-space: nowrap;
        border-radius: 6px;
        margin: 0 4px;
      }
      .menu-subitem:hover:not(.disabled) {
        background: var(--ngx-menu-hover-bg, rgba(26, 115, 232, 0.06));
        color: var(--ngx-menu-active-color, #1a73e8);
      }
      .menu-item.active,
      .menu-subitem.active {
        background: linear-gradient(
          135deg,
          var(--ngx-menu-active-bg, rgba(232, 240, 254, 0.85)),
          rgba(79, 195, 247, 0.15)
        );
        color: var(--ngx-menu-active-color, #1a73e8);
        font-weight: 600;
      }
    `,
  ],
})
export class MenuComponent {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;

  readonly items = input<MenuItem[]>([]);
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly activeItem = input<string>('');
  readonly openIndex = signal<number | null>(null);
  readonly itemClick = output<MenuItem>();

  private readonly isVertical = computed(() => this.orientation() === 'vertical');

  isActiveItem(item: MenuItem): boolean {
    const active = this.activeItem();
    if (!active) return false;
    return item.label === active || item.url === active;
  }

  handleClick(event: Event, item: MenuItem, i: number): void {
    if (item.disabled) return;
    event.stopPropagation();
    if (item.children && item.children.length) {
      this.openIndex.set(this.openIndex() === i ? null : i);
    } else {
      this.itemClick.emit(item);
      this.openIndex.set(null);
    }
  }

  handleSubClick(event: Event, child: MenuItem): void {
    if (child.disabled) return;
    event.stopPropagation();
    this.itemClick.emit(child);
    this.openIndex.set(null);
  }

  handleItemKeydown(event: KeyboardEvent, item: MenuItem, index: number): void {
    if (item.disabled) return;
    const isRtl = isElementRtl(this.hostEl.nativeElement, this.i18n);
    const nextBarKey = this.isVertical() ? 'ArrowDown' : isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevBarKey = this.isVertical() ? 'ArrowUp' : isRtl ? 'ArrowRight' : 'ArrowLeft';
    const openSubKey = this.isVertical() ? (isRtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.handleClick(event, item, index);
      if (item.children?.length && this.openIndex() === index) {
        this.focusFirstSubitem(event.currentTarget as HTMLElement);
      }
      return;
    }

    if (event.key === openSubKey && item.children?.length) {
      event.preventDefault();
      this.openIndex.set(index);
      this.focusFirstSubitem(event.currentTarget as HTMLElement);
      return;
    }

    if (event.key === nextBarKey) {
      event.preventDefault();
      this.moveTopFocus(event.currentTarget as HTMLElement, 1);
      return;
    }

    if (event.key === prevBarKey) {
      event.preventDefault();
      this.moveTopFocus(event.currentTarget as HTMLElement, -1);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      this.focusTopEdge('first');
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      this.focusTopEdge('last');
      return;
    }

    if (event.key === 'Escape' && this.openIndex() !== null) {
      event.preventDefault();
      this.openIndex.set(null);
    }
  }

  handleSubKeydown(event: KeyboardEvent, child: MenuItem, parentIndex: number): void {
    if (child.disabled) return;
    event.stopPropagation();
    const current = event.currentTarget as HTMLElement;
    const submenu = current.closest('.menu-submenu');
    const subitems = submenu ? Array.from(submenu.querySelectorAll<HTMLElement>('.menu-subitem:not(.disabled)')) : [];
    const idx = subitems.indexOf(current);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      subitems[(idx + 1) % subitems.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      subitems[(idx - 1 + subitems.length) % subitems.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      subitems[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      subitems[subitems.length - 1]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.handleSubClick(event, child);
      this.focusTopAt(parentIndex);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.openIndex.set(null);
      this.focusTopAt(parentIndex);
    }
  }

  @HostListener('document:click')
  closeAll(): void {
    this.openIndex.set(null);
  }

  private getTopItems(): HTMLElement[] {
    const host: HTMLElement = this.hostEl.nativeElement;
    return Array.from(host.querySelectorAll('.ngx-menu > .menu-item:not(.disabled)')).filter(
      (el): el is HTMLElement => el instanceof HTMLElement
    );
  }

  private moveTopFocus(current: HTMLElement, delta: number): void {
    const items = this.getTopItems();
    const idx = items.indexOf(current);
    if (idx < 0 || items.length === 0) return;
    const next = items[(idx + delta + items.length) % items.length];
    this.openIndex.set(null);
    next?.focus();
  }

  private focusTopEdge(edge: 'first' | 'last'): void {
    const items = this.getTopItems();
    if (items.length === 0) return;
    this.openIndex.set(null);
    (edge === 'first' ? items[0] : items[items.length - 1])?.focus();
  }

  private focusTopAt(index: number): void {
    const host: HTMLElement = this.hostEl.nativeElement;
    const allTop = Array.from(host.querySelectorAll('.ngx-menu > .menu-item')).filter(
      (el): el is HTMLElement => el instanceof HTMLElement
    );
    allTop[index]?.focus();
  }

  private focusFirstSubitem(parentEl: HTMLElement): void {
    queueMicrotask(() => {
      const firstSub = parentEl.querySelector('.menu-subitem:not(.disabled)');
      if (firstSub instanceof HTMLElement) {
        firstSub.focus();
      }
    });
  }
}
