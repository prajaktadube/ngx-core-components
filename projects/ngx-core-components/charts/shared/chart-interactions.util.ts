import { isElementRtl, type NgxCoreI18n } from 'ngx-core-components/i18n';

export interface ChartTooltipCoords {
  x: number;
  y: number;
}

/**
 * Computes tooltip coordinates relative to a chart container element
 * when an SVG or HTML mark receives keyboard focus.
 */
export function computeFocusTooltipCoords(
  mark: Element | null | undefined,
  container: Element | null | undefined
): ChartTooltipCoords | null {
  if (!mark || !container) return null;
  const containerRect = container.getBoundingClientRect();
  const markRect = mark.getBoundingClientRect();
  return {
    x: markRect.left + markRect.width / 2 - containerRect.left,
    y: markRect.top + markRect.height / 2 - containerRect.top,
  };
}

/**
 * Computes normalized X position in [0, 1] for mouse/focus chart synchronization,
 * inverting horizontally under RTL so linked crosshairs track visually.
 */
export function computeSyncNormalizedX(
  clientX: number,
  containerEl: Element,
  i18n?: Pick<NgxCoreI18n, 'dir'> | null
): number {
  const rect = containerEl.getBoundingClientRect();
  if (rect.width <= 0) return 0;
  const raw = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  return isElementRtl(containerEl, i18n) ? 1 - raw : raw;
}
