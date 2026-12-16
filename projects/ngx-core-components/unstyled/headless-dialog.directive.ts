import { isPlatformBrowser } from '@angular/common';
import { Directive, ElementRef, OnDestroy, PLATFORM_ID, computed, effect, inject, input, model } from '@angular/core';

let nextDialogId = 0;

/**
 * Headless dialog coordinator managing open state, Escape dismissal, and trigger focus restoration.
 */
@Directive({
  selector: '[ngxHeadlessDialog]',
  exportAs: 'ngxHeadlessDialog',
  standalone: true,
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
  },
})
export class NgxHeadlessDialogDirective implements OnDestroy {
  readonly open = model<boolean>(false);
  readonly closeOnEscape = input<boolean>(true);
  readonly closeOnBackdrop = input<boolean>(true);

  private readonly platformId = inject(PLATFORM_ID);
  private readonly uid = ++nextDialogId;
  private previouslyFocused: HTMLElement | null = null;
  private keyListener: ((event: KeyboardEvent) => void) | null = null;

  readonly panelId = computed(() => `ngx-hl-dialog-panel-${this.uid}`);

  constructor() {
    effect(() => {
      const isOpen = this.open();
      if (!isPlatformBrowser(this.platformId)) return;
      if (isOpen) {
        this.previouslyFocused = document.activeElement as HTMLElement | null;
        this.attachEscape();
      } else {
        this.detachEscape();
        if (this.previouslyFocused && typeof this.previouslyFocused.focus === 'function') {
          this.previouslyFocused.focus();
          this.previouslyFocused = null;
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.detachEscape();
  }

  show(): void {
    this.open.set(true);
  }

  close(): void {
    this.open.set(false);
  }

  toggle(): void {
    this.open.set(!this.open());
  }

  private attachEscape(): void {
    if (this.keyListener) return;
    this.keyListener = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.closeOnEscape() && this.open()) {
        event.preventDefault();
        this.close();
      }
    };
    document.addEventListener('keydown', this.keyListener);
  }

  private detachEscape(): void {
    if (!this.keyListener) return;
    document.removeEventListener('keydown', this.keyListener);
    this.keyListener = null;
  }
}

/**
 * Headless trigger button for opening or toggling `NgxHeadlessDialogDirective`.
 */
@Directive({
  selector: '[ngxHeadlessDialogTrigger]',
  exportAs: 'ngxHeadlessDialogTrigger',
  standalone: true,
  host: {
    '[attr.aria-haspopup]': '"dialog"',
    '[attr.aria-expanded]': 'dialog.open() ? "true" : "false"',
    '[attr.aria-controls]': 'dialog.panelId()',
    '(click)': 'dialog.toggle()',
  },
})
export class NgxHeadlessDialogTriggerDirective {
  readonly dialog = inject(NgxHeadlessDialogDirective);
}

/**
 * Headless dialog backdrop directive closing on click when `closeOnBackdrop()` is enabled.
 */
@Directive({
  selector: '[ngxHeadlessDialogBackdrop]',
  exportAs: 'ngxHeadlessDialogBackdrop',
  standalone: true,
  host: {
    '[hidden]': '!dialog.open()',
    '[attr.data-state]': 'dialog.open() ? "open" : "closed"',
    '(click)': 'onBackdropClick()',
  },
})
export class NgxHeadlessDialogBackdropDirective {
  readonly dialog = inject(NgxHeadlessDialogDirective);

  onBackdropClick(): void {
    if (this.dialog.closeOnBackdrop()) {
      this.dialog.close();
    }
  }
}

/**
 * Headless dialog panel directive providing modal ARIA semantics and automatic focus.
 */
@Directive({
  selector: '[ngxHeadlessDialogPanel]',
  exportAs: 'ngxHeadlessDialogPanel',
  standalone: true,
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    tabindex: '-1',
    '[id]': 'dialog.panelId()',
    '[hidden]': '!dialog.open()',
    '[attr.data-state]': 'dialog.open() ? "open" : "closed"',
    '(click)': '$event.stopPropagation()',
  },
})
export class NgxHeadlessDialogPanelDirective {
  readonly dialog = inject(NgxHeadlessDialogDirective);
  private readonly elRef = inject(ElementRef<HTMLElement>);

  constructor() {
    effect(() => {
      if (this.dialog.open()) {
        queueMicrotask(() => this.elRef.nativeElement.focus());
      }
    });
  }
}
