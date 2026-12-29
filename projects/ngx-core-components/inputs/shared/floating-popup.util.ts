import { isPlatformBrowser } from '@angular/common';
import { ElementRef, PLATFORM_ID, Signal, effect, inject, signal } from '@angular/core';
import { NgxOverlayService } from 'ngx-core-components/dialog';
import { isElementRtl } from 'ngx-core-components/i18n';

export interface FloatingPopupPosition {
  placement: 'top' | 'bottom';
  top: string | null;
  bottom: string | null;
  left: string;
  width: string | null;
  maxHeight: string | null;
  zIndex: number;
}

export interface FloatingPopupOptions {
  /** Selector relative to the component host for the trigger/anchor element. */
  anchorSelector: string;
  /** Estimated popup height in pixels before opening, used to decide whether to flip upward. */
  estimatedHeight?: number;
  /** Optional cap on max-height in pixels. */
  maxHeightCap?: number;
  /** Fixed preferred width in pixels when popup width does not mirror the anchor width. */
  preferredWidth?: number;
  /** Gap between anchor and popup in pixels. Defaults to `4`. */
  gap?: number;
  /** Minimum inset from viewport edges in pixels. Defaults to `8`. */
  margin?: number;
  /** Called when the popup should close (e.g. Escape via `NgxOverlayService`). */
  onClose?: () => void;
}

function findFixedContainingBlockRect(
  anchorEl: HTMLElement
): { top: number; left: number; width: number; height: number } | null {
  if (typeof window === 'undefined' || typeof getComputedStyle !== 'function') {
    return null;
  }
  let node = anchorEl.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = getComputedStyle(node);
    const hasTransform = style.transform && style.transform !== 'none';
    const hasPerspective = style.perspective && style.perspective !== 'none';
    const hasFilter = style.filter && style.filter !== 'none';
    const hasBackdrop =
      (style.backdropFilter && style.backdropFilter !== 'none') ||
      (style.getPropertyValue('-webkit-backdrop-filter') &&
        style.getPropertyValue('-webkit-backdrop-filter') !== 'none');
    const contain = style.contain || '';
    const hasContain = /\b(paint|layout|strict|content)\b/.test(contain);
    const willChange = style.willChange || '';
    const hasWillChange = /\b(transform|perspective|filter)\b/.test(willChange);

    if (hasTransform || hasPerspective || hasFilter || hasBackdrop || hasContain || hasWillChange) {
      const r = node.getBoundingClientRect();
      return { top: r.top, left: r.left, width: r.width, height: r.height };
    }
    node = node.parentElement;
  }
  return null;
}

function samePosition(a: FloatingPopupPosition, b: FloatingPopupPosition): boolean {
  return (
    a.placement === b.placement &&
    a.top === b.top &&
    a.bottom === b.bottom &&
    a.left === b.left &&
    a.width === b.width &&
    a.maxHeight === b.maxHeight &&
    a.zIndex === b.zIndex
  );
}

/**
 * Computes viewport-clamped `position: fixed` coordinates for an input popup so it escapes
 * `overflow: hidden` ancestors and automatically flips above the trigger near the bottom edge.
 * Compensates for transformed/filtered containing blocks so the popup stays anchored in modals or cards.
 */
export function computeFloatingPopupPosition(
  anchorEl: HTMLElement,
  options: FloatingPopupOptions,
  zIndex = 1000
): FloatingPopupPosition {
  const gap = options.gap ?? 4;
  const margin = options.margin ?? 8;
  const estHeight = options.estimatedHeight ?? 260;

  const vw = typeof window !== 'undefined' && window.innerWidth > 0 ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : 768;
  const rect = anchorEl.getBoundingClientRect();
  const cb = findFixedContainingBlockRect(anchorEl);
  const offsetTop = cb ? cb.top : 0;
  const offsetLeft = cb ? cb.left : 0;
  const cbHeight = cb ? cb.height : vh;

  const spaceBelow = vh - rect.bottom - margin;
  const spaceAbove = rect.top - margin;
  const openAbove = spaceBelow < estHeight && spaceAbove > spaceBelow;

  const availableWidth = Math.max(120, vw - margin * 2);
  let width: string | null = null;
  let effectiveWidth: number;

  if (options.preferredWidth) {
    effectiveWidth = Math.min(options.preferredWidth, availableWidth);
    width = `${effectiveWidth}px`;
  } else if (rect.width > 0) {
    effectiveWidth = Math.min(rect.width, availableWidth);
    width = `${effectiveWidth}px`;
  } else {
    effectiveWidth = Math.min(220, availableWidth);
  }

  const rtl = isElementRtl(anchorEl);
  const rawLeft = rtl ? rect.right - effectiveWidth : rect.left;
  const clampedLeft = Math.max(margin, Math.min(rawLeft, vw - effectiveWidth - margin));

  const rawAvailableHeight = Math.max(120, Math.floor((openAbove ? spaceAbove : spaceBelow) - gap));
  const clampedHeight = options.maxHeightCap ? Math.min(options.maxHeightCap, rawAvailableHeight) : rawAvailableHeight;

  if (openAbove) {
    return {
      placement: 'top',
      top: null,
      bottom: `${cb ? cbHeight - (rect.top - offsetTop) + gap : Math.max(margin, vh - rect.top + gap)}px`,
      left: `${clampedLeft - offsetLeft}px`,
      width,
      maxHeight: `${clampedHeight}px`,
      zIndex,
    };
  }

  return {
    placement: 'bottom',
    top: `${Math.max(margin, rect.bottom + gap) - offsetTop}px`,
    bottom: null,
    left: `${clampedLeft - offsetLeft}px`,
    width,
    maxHeight: `${clampedHeight}px`,
    zIndex,
  };
}

/**
 * Attaches reactive viewport positioning, scroll/resize listeners, and `NgxOverlayService`
 * stacking while `isOpen()` is true. Must be invoked in an injection context.
 */
export function useFloatingPopup(
  hostEl: ElementRef<HTMLElement>,
  isOpen: Signal<boolean>,
  options: FloatingPopupOptions
): Signal<FloatingPopupPosition> {
  const platformId = inject(PLATFORM_ID);
  const overlay = inject(NgxOverlayService, { optional: true });

  const position = signal<FloatingPopupPosition>({
    placement: 'bottom',
    top: null,
    bottom: null,
    left: '0px',
    width: null,
    maxHeight: null,
    zIndex: 1000,
  });

  effect(onCleanup => {
    if (!isOpen() || !isPlatformBrowser(platformId)) {
      return;
    }

    const entry = overlay?.register({
      close: options.onClose,
      closeOnEscape: Boolean(options.onClose),
    });
    const zIndex = entry?.zIndex ?? 1000;

    const update = () => {
      const anchor = hostEl.nativeElement.querySelector<HTMLElement>(options.anchorSelector) ?? hostEl.nativeElement;
      const next = computeFloatingPopupPosition(anchor, options, zIndex);
      position.update(prev => (samePosition(prev, next) ? prev : next));
    };

    update();
    queueMicrotask(update);

    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);

    onCleanup(() => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
      if (entry) {
        overlay?.unregister(entry.id);
      }
    });
  });

  return position.asReadonly();
}
