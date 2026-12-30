import { Injectable } from '@angular/core';

export type DemoAnalyticsEventName =
  | 'demo_page_view'
  | 'stackblitz_open'
  | 'copy_code'
  | 'sandbox_export'
  | 'sandbox_configure'
  | 'theme_export'
  | 'outbound_click'
  | 'feedback_rating'
  | 'feedback_intent';

export type DemoAnalyticsParams = Record<string, string | number | boolean | undefined>;

interface AnalyticsWindow extends Window {
  gtag?: (command: 'event', eventName: string, params?: Record<string, string | number | boolean>) => void;
  dataLayer?: unknown[];
}

export const ANALYTICS_OPT_OUT_KEY = 'ngx-core-analytics-opt-out';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '']);

/**
 * Privacy-first, zero-PII GA4 / GTM event helper for the demo app.
 * Automatically skips local/dev/headless sessions and respects Do-Not-Track or explicit opt-out.
 */
@Injectable({ providedIn: 'root' })
export class DemoAnalyticsService {
  isEnabled(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      if (window.location?.protocol === 'file:') return false;
      if (LOCAL_HOSTS.has(window.location?.hostname ?? '')) return false;
      if (typeof navigator !== 'undefined') {
        if (navigator.webdriver) return false;
        const dnt = navigator.doNotTrack || (window as Window & { doNotTrack?: string }).doNotTrack;
        if (dnt === '1' || dnt === 'yes') return false;
      }
      if (typeof localStorage !== 'undefined' && localStorage.getItem(ANALYTICS_OPT_OUT_KEY) === '1') {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  track(eventName: DemoAnalyticsEventName, params: DemoAnalyticsParams = {}): boolean {
    if (!this.isEnabled()) return false;
    const cleanParams: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        cleanParams[key] = value;
      }
    }

    const win = window as AnalyticsWindow;
    try {
      if (typeof win.gtag === 'function') {
        win.gtag('event', eventName, cleanParams);
      } else if (Array.isArray(win.dataLayer)) {
        win.dataLayer.push({ event: eventName, ...cleanParams });
      } else {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  trackOutboundUrl(rawUrl: string): boolean {
    let target = 'other';
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.toLowerCase();
      const matchesHost = (domain: string): boolean => host === domain || host.endsWith(`.${domain}`);

      if (matchesHost('github.com')) target = 'github';
      else if (matchesHost('npmjs.com')) target = 'npm';
      else if (matchesHost('stackblitz.com')) target = 'stackblitz';
      else if (
        parsed.pathname.startsWith('/ngx-core-components/storybook') ||
        parsed.pathname.startsWith('/storybook')
      ) {
        target = 'storybook';
      }
    } catch {
      return false;
    }
    return this.track('outbound_click', { target });
  }

  setOptOut(optOut: boolean): void {
    try {
      if (typeof localStorage === 'undefined') return;
      if (optOut) localStorage.setItem(ANALYTICS_OPT_OUT_KEY, '1');
      else localStorage.removeItem(ANALYTICS_OPT_OUT_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
