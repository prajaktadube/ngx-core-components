import { Directive, ElementRef, OnDestroy, OnInit, computed, inject, input, model } from '@angular/core';
import { isElementRtl } from 'ngx-core-components/i18n';

let nextTabsId = 0;

interface RegisteredTab {
  id: string;
  el: HTMLElement;
  isDisabled: () => boolean;
}

/**
 * Headless tabs coordinator managing selection, ARIA associations, and arrow-key navigation.
 */
@Directive({
  selector: '[ngxHeadlessTabs]',
  exportAs: 'ngxHeadlessTabs',
  standalone: true,
  host: {
    '[attr.data-orientation]': 'orientation()',
  },
})
export class NgxHeadlessTabsDirective {
  readonly activeId = model<string>('');
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly disabled = input<boolean>(false);

  private readonly elRef = inject(ElementRef<HTMLElement>);
  private readonly uid = ++nextTabsId;
  private readonly tabs: RegisteredTab[] = [];

  getIdPrefix(): string {
    return `ngx-hl-tabs-${this.uid}`;
  }

  registerTab(entry: RegisteredTab): () => void {
    this.tabs.push(entry);
    if (!this.activeId() && !entry.isDisabled()) {
      this.activeId.set(entry.id);
    }
    return () => {
      const idx = this.tabs.indexOf(entry);
      if (idx >= 0) this.tabs.splice(idx, 1);
    };
  }

  select(id: string): void {
    if (this.disabled()) return;
    const entry = this.tabs.find(t => t.id === id);
    if (entry?.isDisabled()) return;
    this.activeId.set(id);
  }

  isRtl(): boolean {
    return isElementRtl(this.elRef.nativeElement);
  }

  navigateFrom(currentId: string, action: 'next' | 'prev' | 'first' | 'last'): void {
    const enabled = this.tabs.filter(t => !t.isDisabled());
    if (enabled.length === 0) return;
    const currentIndex = enabled.findIndex(t => t.id === currentId);

    let targetIndex = 0;
    if (action === 'next') {
      targetIndex = currentIndex >= 0 ? (currentIndex + 1) % enabled.length : 0;
    } else if (action === 'prev') {
      targetIndex = currentIndex >= 0 ? (currentIndex - 1 + enabled.length) % enabled.length : enabled.length - 1;
    } else if (action === 'last') {
      targetIndex = enabled.length - 1;
    }

    const target = enabled[targetIndex];
    if (!target) return;
    this.activeId.set(target.id);
    target.el.focus();
  }
}

/**
 * Headless tab list container (`role="tablist"`).
 */
@Directive({
  selector: '[ngxHeadlessTabList]',
  exportAs: 'ngxHeadlessTabList',
  standalone: true,
  host: {
    role: 'tablist',
    '[attr.aria-orientation]': 'tabs.orientation()',
  },
})
export class NgxHeadlessTabListDirective {
  readonly tabs = inject(NgxHeadlessTabsDirective);
}

/**
 * Headless tab button directive with `role="tab"` and roving keyboard focus.
 */
@Directive({
  selector: '[ngxHeadlessTab]',
  exportAs: 'ngxHeadlessTab',
  standalone: true,
  host: {
    role: 'tab',
    '[id]': 'tabDomId()',
    '[attr.aria-selected]': 'selected() ? "true" : "false"',
    '[attr.aria-controls]': 'panelDomId()',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.tabindex]': 'selected() && !isDisabled() ? 0 : -1',
    '[attr.data-state]': 'selected() ? "active" : "inactive"',
    '(click)': 'onClick()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class NgxHeadlessTabDirective implements OnInit, OnDestroy {
  readonly tabs = inject(NgxHeadlessTabsDirective);
  private readonly elRef = inject(ElementRef<HTMLElement>);

  readonly tabId = input.required<string>({ alias: 'ngxHeadlessTab' });
  readonly disabled = input<boolean>(false);

  readonly isDisabled = computed(() => this.tabs.disabled() || this.disabled());
  readonly selected = computed(() => this.tabs.activeId() === this.tabId());
  readonly tabDomId = computed(() => `${this.tabs.getIdPrefix()}-tab-${this.tabId()}`);
  readonly panelDomId = computed(() => `${this.tabs.getIdPrefix()}-panel-${this.tabId()}`);

  private unregister: (() => void) | null = null;

  ngOnInit(): void {
    this.unregister = this.tabs.registerTab({
      id: this.tabId(),
      el: this.elRef.nativeElement,
      isDisabled: () => this.isDisabled(),
    });
  }

  ngOnDestroy(): void {
    this.unregister?.();
  }

  onClick(): void {
    if (this.isDisabled()) return;
    this.tabs.select(this.tabId());
  }

  onKeydown(event: KeyboardEvent): void {
    const horizontal = this.tabs.orientation() === 'horizontal';
    const rtl = this.tabs.isRtl();
    let action: 'next' | 'prev' | 'first' | 'last' | null = null;

    if (horizontal && event.key === 'ArrowRight') {
      action = rtl ? 'prev' : 'next';
    } else if (horizontal && event.key === 'ArrowLeft') {
      action = rtl ? 'next' : 'prev';
    } else if (!horizontal && event.key === 'ArrowDown') {
      action = 'next';
    } else if (!horizontal && event.key === 'ArrowUp') {
      action = 'prev';
    } else if (event.key === 'Home') {
      action = 'first';
    } else if (event.key === 'End') {
      action = 'last';
    }

    if (action) {
      event.preventDefault();
      this.tabs.navigateFrom(this.tabId(), action);
    }
  }
}

/**
 * Headless tab panel directive paired to a tab by ID.
 */
@Directive({
  selector: '[ngxHeadlessTabPanel]',
  exportAs: 'ngxHeadlessTabPanel',
  standalone: true,
  host: {
    role: 'tabpanel',
    '[id]': 'panelDomId()',
    '[attr.aria-labelledby]': 'tabDomId()',
    '[attr.tabindex]': 'active() ? 0 : -1',
    '[hidden]': '!active()',
    '[attr.data-state]': 'active() ? "active" : "inactive"',
  },
})
export class NgxHeadlessTabPanelDirective {
  readonly tabs = inject(NgxHeadlessTabsDirective);
  readonly tabId = input.required<string>({ alias: 'ngxHeadlessTabPanel' });

  readonly active = computed(() => this.tabs.activeId() === this.tabId());
  readonly tabDomId = computed(() => `${this.tabs.getIdPrefix()}-tab-${this.tabId()}`);
  readonly panelDomId = computed(() => `${this.tabs.getIdPrefix()}-panel-${this.tabId()}`);
}
