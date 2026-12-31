import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

export interface NgxOverlayEntry {
  id: string;
  zIndex: number;
  close?: () => void;
  closeOnEscape?: boolean;
}

/**
 * Lightweight CDK-free floating overlay z-index and Escape stack manager.
 * Coordinates stacking across dialogs, drawers, dropdowns, and popovers.
 */
@Injectable({ providedIn: 'root' })
export class NgxOverlayService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly stackSignal = signal<NgxOverlayEntry[]>([]);
  private nextId = 1;
  private nextZIndex = 1000;
  private keydownHandler: ((event: KeyboardEvent) => void) | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.detachGlobalKeyListener());
  }

  readonly activeOverlays = this.stackSignal.asReadonly();
  readonly activeCount = computed(() => this.stackSignal().length);

  register(options: { close?: () => void; closeOnEscape?: boolean } = {}): NgxOverlayEntry {
    const entry: NgxOverlayEntry = {
      id: `ngx-overlay-${this.nextId++}`,
      zIndex: this.nextZIndex++,
      close: options.close,
      closeOnEscape: options.closeOnEscape ?? true,
    };

    this.stackSignal.update(stack => [...stack, entry]);
    this.ensureGlobalKeyListener();
    return entry;
  }

  unregister(id: string): void {
    this.stackSignal.update(stack => stack.filter(entry => entry.id !== id));
    if (this.stackSignal().length === 0) {
      this.nextZIndex = 1000;
      this.detachGlobalKeyListener();
    }
  }

  isTopMost(id: string): boolean {
    const stack = this.stackSignal();
    return stack.length > 0 && stack[stack.length - 1].id === id;
  }

  private ensureGlobalKeyListener(): void {
    if (this.keydownHandler || !isPlatformBrowser(this.platformId)) {
      return;
    }
    this.keydownHandler = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const stack = this.stackSignal();
      const top = stack[stack.length - 1];
      if (!top || top.closeOnEscape === false) return;
      if (typeof top.close === 'function') {
        event.preventDefault();
        top.close();
      }
    };
    document.addEventListener('keydown', this.keydownHandler);
  }

  private detachGlobalKeyListener(): void {
    if (!this.keydownHandler || !isPlatformBrowser(this.platformId)) {
      return;
    }
    document.removeEventListener('keydown', this.keydownHandler);
    this.keydownHandler = null;
  }
}
