import { Directive, ElementRef, OnDestroy, OnInit, computed, inject, input, model } from '@angular/core';

let nextAccordionId = 0;

interface RegisteredTrigger {
  id: string;
  el: HTMLElement;
  isDisabled: () => boolean;
}

/**
 * Headless accordion group directive managing single/multiple expansion state
 * and keyboard navigation across triggers with zero default styling.
 */
@Directive({
  selector: '[ngxHeadlessAccordion]',
  exportAs: 'ngxHeadlessAccordion',
  standalone: true,
  host: {
    '[attr.data-orientation]': '"vertical"',
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
})
export class NgxHeadlessAccordionDirective {
  readonly multiple = input<boolean>(false);
  readonly expandedIds = model<string[]>([]);
  readonly disabled = input<boolean>(false);

  private readonly uid = ++nextAccordionId;
  private readonly triggers: RegisteredTrigger[] = [];

  getIdPrefix(): string {
    return `ngx-hl-acc-${this.uid}`;
  }

  registerTrigger(entry: RegisteredTrigger): () => void {
    this.triggers.push(entry);
    return () => {
      const idx = this.triggers.indexOf(entry);
      if (idx >= 0) this.triggers.splice(idx, 1);
    };
  }

  isExpanded(id: string): boolean {
    return this.expandedIds().includes(id);
  }

  toggle(id: string): void {
    if (this.disabled()) return;
    if (this.isExpanded(id)) {
      this.collapse(id);
    } else {
      this.expand(id);
    }
  }

  expand(id: string): void {
    if (this.disabled() || this.isExpanded(id)) return;
    if (this.multiple()) {
      this.expandedIds.set([...this.expandedIds(), id]);
    } else {
      this.expandedIds.set([id]);
    }
  }

  collapse(id: string): void {
    if (this.disabled() || !this.isExpanded(id)) return;
    this.expandedIds.set(this.expandedIds().filter(item => item !== id));
  }

  focusTrigger(currentId: string, action: 'next' | 'prev' | 'first' | 'last'): void {
    const enabled = this.triggers.filter(t => !t.isDisabled());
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

    enabled[targetIndex]?.el.focus();
  }
}

/**
 * Headless accordion item directive pairing a trigger and panel by item ID.
 */
@Directive({
  selector: '[ngxHeadlessAccordionItem]',
  exportAs: 'ngxHeadlessAccordionItem',
  standalone: true,
  host: {
    '[attr.data-state]': 'expanded() ? "open" : "closed"',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
  },
})
export class NgxHeadlessAccordionItemDirective {
  readonly accordion = inject(NgxHeadlessAccordionDirective);
  readonly itemId = input.required<string>({ alias: 'ngxHeadlessAccordionItem' });
  readonly disabled = input<boolean>(false);

  readonly isDisabled = computed(() => this.accordion.disabled() || this.disabled());
  readonly expanded = computed(() => this.accordion.isExpanded(this.itemId()));
  readonly triggerId = computed(() => `${this.accordion.getIdPrefix()}-trigger-${this.itemId()}`);
  readonly panelId = computed(() => `${this.accordion.getIdPrefix()}-panel-${this.itemId()}`);

  toggle(): void {
    if (this.isDisabled()) return;
    this.accordion.toggle(this.itemId());
  }
}

/**
 * Headless accordion trigger directive providing ARIA button/expanded bindings
 * and ArrowUp/ArrowDown/Home/End navigation.
 */
@Directive({
  selector: '[ngxHeadlessAccordionTrigger]',
  standalone: true,
  host: {
    '[attr.id]': 'item.triggerId()',
    '[attr.aria-expanded]': 'item.expanded()',
    '[attr.aria-controls]': 'item.panelId()',
    '[attr.aria-disabled]': 'item.isDisabled() ? "true" : null',
    '[attr.tabindex]': 'item.isDisabled() ? -1 : 0',
    '[attr.data-state]': 'item.expanded() ? "open" : "closed"',
    '(click)': 'onClick()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class NgxHeadlessAccordionTriggerDirective implements OnInit, OnDestroy {
  readonly accordion = inject(NgxHeadlessAccordionDirective);
  readonly item = inject(NgxHeadlessAccordionItemDirective);
  private readonly el = inject(ElementRef<HTMLElement>);

  private cleanup?: () => void;

  ngOnInit(): void {
    this.cleanup = this.accordion.registerTrigger({
      id: this.item.itemId(),
      el: this.el.nativeElement,
      isDisabled: () => this.item.isDisabled(),
    });
  }

  ngOnDestroy(): void {
    this.cleanup?.();
  }

  onClick(): void {
    this.item.toggle();
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.item.isDisabled()) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.accordion.focusTrigger(this.item.itemId(), 'next');
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.accordion.focusTrigger(this.item.itemId(), 'prev');
        break;
      case 'Home':
        event.preventDefault();
        this.accordion.focusTrigger(this.item.itemId(), 'first');
        break;
      case 'End':
        event.preventDefault();
        this.accordion.focusTrigger(this.item.itemId(), 'last');
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.item.toggle();
        break;
    }
  }
}

/**
 * Headless accordion panel directive providing ARIA region bindings and hidden state.
 */
@Directive({
  selector: '[ngxHeadlessAccordionPanel]',
  standalone: true,
  host: {
    '[attr.id]': 'item.panelId()',
    role: 'region',
    '[attr.aria-labelledby]': 'item.triggerId()',
    '[hidden]': '!item.expanded()',
    '[attr.data-state]': 'item.expanded() ? "open" : "closed"',
  },
})
export class NgxHeadlessAccordionPanelDirective {
  readonly item = inject(NgxHeadlessAccordionItemDirective);
}
