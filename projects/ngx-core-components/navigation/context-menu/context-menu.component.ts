import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DEFAULT_EN_I18N, NGX_CORE_I18N, isElementRtl } from 'ngx-core-components/i18n';

export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: string;
  disabled?: boolean;
  danger?: boolean;
  separator?: boolean;
  shortcut?: string;
  children?: ContextMenuItem[];
}

@Component({
  selector: 'ngx-context-menu',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="ngx-context-menu-backdrop"
        role="presentation"
        (click)="close()"
        (contextmenu)="$event.preventDefault(); close()"
      ></div>
      <div
        #menuPanel
        class="ngx-context-menu"
        [class.rtl]="isRtl()"
        role="menu"
        tabindex="-1"
        [attr.aria-label]="i18n.navigation?.menu ?? 'Menu'"
        [style.left.px]="clampedPosition().x"
        [style.top.px]="clampedPosition().y"
        [style.min-width.px]="width()"
        (click)="$event.stopPropagation()"
        (keydown.escape)="close()"
      >
        <ng-container *ngTemplateOutlet="menuList; context: { items: items(), isSubmenu: false }"></ng-container>
      </div>
    }

    <ng-template #menuList let-items="items" let-isSubmenu="isSubmenu">
      @for (item of items; track item.id) {
        @if (item.separator) {
          <div class="menu-separator" role="separator"></div>
        } @else {
          <div class="menu-entry">
            <button
              class="menu-item"
              type="button"
              role="menuitem"
              [class.danger]="item.danger"
              [class.has-children]="item.children?.length"
              [class.focused]="!isSubmenu && focusedIndex() === flatIndexOf(item)"
              [attr.aria-haspopup]="item.children?.length ? 'menu' : null"
              [disabled]="item.disabled"
              (click)="selectItem(item, $event)"
            >
              @if (item.icon) {
                <span class="menu-icon">{{ item.icon }}</span>
              }
              <span class="menu-label">{{ item.label }}</span>
              @if (item.shortcut) {
                <span class="menu-shortcut">{{ item.shortcut }}</span>
              }
              @if (item.children?.length) {
                <span class="menu-arrow" aria-hidden="true">{{ isRtl() ? '‹' : '›' }}</span>
              }
            </button>
            @if (item.children?.length) {
              <div class="submenu" role="menu">
                <ng-container
                  *ngTemplateOutlet="menuList; context: { items: item.children, isSubmenu: true }"
                ></ng-container>
              </div>
            }
          </div>
        }
      }
    </ng-template>
  `,
  styles: [
    `
      @keyframes contextMenuFadeIn {
        from {
          opacity: 0;
          transform: scale(0.95);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      .ngx-context-menu-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9998;
        background: transparent;
      }
      .ngx-context-menu {
        position: fixed;
        z-index: 9999;
        padding: 6px;
        border: 1px solid var(--border-color, rgba(217, 222, 232, 0.6));
        border-radius: 10px;
        background: var(--bg-secondary, rgba(255, 255, 255, 0.92));
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        box-shadow:
          0 4px 6px -1px rgba(15, 23, 42, 0.06),
          0 10px 15px -3px rgba(15, 23, 42, 0.08),
          0 20px 40px -4px rgba(15, 23, 42, 0.12);
        color: var(--text-primary, #111827);
        font-family: var(--ngx-font-family, inherit);
        animation: contextMenuFadeIn 0.18s cubic-bezier(0.4, 0, 0.2, 1);
        outline: none;
      }
      .menu-entry {
        position: relative;
      }
      .menu-item {
        position: relative;
        display: grid;
        grid-template-columns: auto 1fr auto auto;
        align-items: center;
        gap: 9px;
        width: 100%;
        min-height: 36px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: inherit;
        cursor: pointer;
        font: inherit;
        font-size: 13px;
        line-height: 1.2;
        padding: 8px 10px;
        text-align: start;
        white-space: nowrap;
        transition:
          background-color 0.15s ease,
          color 0.15s ease;
      }
      .menu-item:hover:not(:disabled),
      .menu-item.focused:not(:disabled) {
        background: var(--border-light, #f3f6fb);
        outline: none;
      }
      .menu-item:focus-visible {
        background: var(--border-light, #f3f6fb);
        outline: 2px solid var(--primary-color, #4f46e5);
        outline-offset: -2px;
        border-radius: 6px;
      }
      .menu-item:disabled {
        color: var(--text-secondary, #94a3b8);
        cursor: not-allowed;
      }
      .menu-item.danger {
        color: var(--ngx-danger, #dc2626);
      }
      .menu-item.danger:hover:not(:disabled),
      .menu-item.danger.focused:not(:disabled) {
        background: rgba(220, 38, 38, 0.08);
      }
      .menu-icon {
        width: 16px;
        text-align: center;
        color: var(--text-secondary, #64748b);
      }
      .menu-label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .menu-shortcut {
        font-size: 10px;
        font-weight: 600;
        color: var(--text-secondary, #64748b);
        background: var(--border-light, #f1f5f9);
        border: 1px solid var(--border-color, #e2e8f0);
        padding: 2px 6px;
        border-radius: 4px;
        font-family: monospace;
        margin-inline-start: auto;
      }
      .menu-arrow {
        color: var(--text-secondary, #64748b);
      }
      .menu-separator {
        height: 1px;
        margin: 5px 4px;
        background: var(--border-color, #e5e7eb);
      }
      .submenu {
        display: none;
        position: absolute;
        inset-inline-start: calc(100% - 4px);
        top: -6px;
        min-width: 190px;
        padding: 6px;
        border: 1px solid var(--border-color, rgba(217, 222, 232, 0.6));
        border-radius: 10px;
        background: var(--bg-secondary, rgba(255, 255, 255, 0.92));
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        box-shadow:
          0 4px 6px -1px rgba(15, 23, 42, 0.06),
          0 10px 15px -3px rgba(15, 23, 42, 0.08),
          0 20px 40px -4px rgba(15, 23, 42, 0.12);
        animation: contextMenuFadeIn 0.18s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .menu-entry:hover > .submenu,
      .menu-entry:focus-within > .submenu {
        display: block;
      }
    `,
  ],
})
export class ContextMenuComponent {
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  readonly items = input<ContextMenuItem[]>([]);
  readonly open = input(false);
  readonly x = input(0);
  readonly y = input(0);
  readonly width = input(200);

  readonly itemSelected = output<ContextMenuItem>();
  readonly openChange = output<boolean>();

  readonly menuPanel = viewChild<ElementRef<HTMLElement>>('menuPanel');

  /** Tracks the focused item index for keyboard navigation (-1 = none). */
  readonly focusedIndex = signal<number>(-1);
  private previouslyFocused: HTMLElement | null = null;

  readonly clampedPosition = computed(() => {
    const rawX = this.x();
    const rawY = this.y();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    return {
      x: Math.min(Math.max(8, rawX), Math.max(8, vw - this.width() - 16)),
      y: Math.min(Math.max(8, rawY), Math.max(8, vh - 240)),
    };
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      this.focusedIndex.set(-1);
      if (isOpen) {
        this.previouslyFocused =
          typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        queueMicrotask(() => {
          this.menuPanel()?.nativeElement.focus();
        });
      }
    });
  }

  isRtl(): boolean {
    return isElementRtl(this.hostEl.nativeElement, this.i18n);
  }

  /** Returns the flat index of an item across all top-level items (excluding separators). */
  flatIndexOf(item: ContextMenuItem): number {
    return this.navigableItems().indexOf(item);
  }

  /** Flat list of navigable (non-separator) top-level items. */
  private navigableItems(): ContextMenuItem[] {
    return this.items().filter(i => !i.separator);
  }

  /** Navigable and non-disabled items indices used for arrow-key movement. */
  private navigableIndices(): number[] {
    return this.navigableItems()
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter(idx => idx !== -1);
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (!this.open()) return;

    const indices = this.navigableIndices();
    if (indices.length === 0) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.close();
      }
      return;
    }

    const current = this.focusedIndex();
    const isRtl = this.isRtl();
    const enterSubKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const exitSubKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = indices.find(i => i > current) ?? indices[0];
      this.focusedIndex.set(nextIdx);
      this.focusTopButton(nextIdx);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const reversed = [...indices].reverse();
      const prevIdx = reversed.find(i => i < current) ?? reversed[0];
      this.focusedIndex.set(prevIdx);
      this.focusTopButton(prevIdx);
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.focusedIndex.set(indices[0]);
      this.focusTopButton(indices[0]);
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = indices[indices.length - 1];
      this.focusedIndex.set(last);
      this.focusTopButton(last);
    } else if (event.key === enterSubKey) {
      const items = this.navigableItems();
      const active = current >= 0 ? items[current] : undefined;
      if (active?.children?.length) {
        event.preventDefault();
        const panel: HTMLElement | undefined = this.menuPanel()?.nativeElement;
        const entry = panel?.querySelectorAll('.menu-entry')[current];
        const firstSubBtn = entry?.querySelector('.submenu .menu-item:not(:disabled)');
        if (firstSubBtn instanceof HTMLButtonElement) {
          firstSubBtn.focus();
        }
      }
    } else if (event.key === exitSubKey) {
      const activeEl = document.activeElement as HTMLElement | null;
      const submenu = activeEl?.closest('.submenu');
      if (submenu) {
        event.preventDefault();
        const parentBtn = submenu.parentElement?.querySelector(':scope > .menu-item');
        if (parentBtn instanceof HTMLElement) {
          parentBtn.focus();
        }
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const items = this.navigableItems();
      if (current >= 0 && current < items.length) {
        const item = items[current];
        if (!item.disabled && !item.children?.length) {
          this.itemSelected.emit(item);
          this.close();
        }
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    }
  }

  selectItem(item: ContextMenuItem, event: MouseEvent): void {
    event.stopPropagation();
    if (item.disabled || item.children?.length) return;
    this.itemSelected.emit(item);
    this.close();
  }

  close(): void {
    this.openChange.emit(false);
    this.previouslyFocused?.focus();
    this.previouslyFocused = null;
  }

  private focusTopButton(index: number): void {
    const panel: HTMLElement | undefined = this.menuPanel()?.nativeElement;
    const buttons = panel?.querySelectorAll(':scope > .menu-entry > .menu-item');
    const target = buttons?.[index];
    if (target instanceof HTMLButtonElement) {
      target.focus();
    }
  }
}
