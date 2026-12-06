import type { NgxCoreI18n } from './ngx-core-i18n';

/**
 * Determines whether an element is rendered in RTL mode by checking the nearest
 * explicit `[dir]` ancestor first, then computed CSS `direction`, and finally
 * optional `NgxCoreI18n.dir` metadata.
 */
export function isElementRtl(el: Element | null | undefined, i18n?: Pick<NgxCoreI18n, 'dir'> | null): boolean {
  if (el instanceof Element) {
    const dirHost = el.closest('[dir]');
    const explicitDir = dirHost?.getAttribute('dir')?.toLowerCase();
    if (explicitDir === 'rtl') return true;
    if (explicitDir === 'ltr') return false;
    if (typeof getComputedStyle === 'function') {
      return getComputedStyle(el).direction === 'rtl';
    }
  }
  return i18n?.dir === 'rtl';
}
