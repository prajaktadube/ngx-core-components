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

/**
 * Computes viewport-clamped `position: fixed` coordinates for an input popup so it escapes
 * `overflow: hidden` ancestors and automatically flips above the trigger near the bottom edge.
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
      bottom: `${Math.max(margin, vh - rect.top + gap)}px`,
      left: `${clampedLeft}px`,
      width,
      maxHeight: `${clampedHeight}px`,
      zIndex,
    };
  }

  return {
    placement: 'bottom',
    top: `${Math.max(margin, rect.bottom + gap)}px`,
    bottom: null,
    left: `${clampedLeft}px`,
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
      position.set(computeFloatingPopupPosition(anchor, options, zIndex));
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
