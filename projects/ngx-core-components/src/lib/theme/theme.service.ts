import { isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  EnvironmentProviders,
  Injectable,
  InjectionToken,
  PLATFORM_ID,
  computed,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  signal,
} from '@angular/core';

export type NgxThemeMode = 'light' | 'dark' | 'auto';
export type NgxDensityMode = 'compact' | 'comfortable' | 'spacious';

export interface NgxThemeConfig {
  /** Initial color theme mode. Defaults to `'light'`. */
  theme?: NgxThemeMode;
  /** Initial layout density mode. Defaults to `'comfortable'`. */
  density?: NgxDensityMode;
  /** Whether high-contrast border/focus tokens are active. Defaults to `false`. */
  highContrast?: boolean;
  /** Optional CSS custom properties (`--ngx-*`) to apply to `:root`. */
  tokens?: Record<string, string>;
  /** Optional `localStorage` key used to persist user theme preference in the browser. */
  storageKey?: string;
}

export const NGX_THEME_CONFIG = new InjectionToken<NgxThemeConfig>('NGX_THEME_CONFIG');

/**
 * Runtime theme, density, and contrast manager for `ngx-core-components`.
 * Fully SSR-safe: DOM mutations and `matchMedia` listeners run only in browsers.
 */
@Injectable({ providedIn: 'root' })
export class NgxThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly initialConfig = inject(NGX_THEME_CONFIG, { optional: true });
  private storageKey?: string;
  private mediaQuery: MediaQueryList | null = null;
  private mediaHandler: ((event: MediaQueryListEvent) => void) | null = null;
  private readonly systemPrefersDark = signal(false);

  readonly mode = signal<NgxThemeMode>('light');
  readonly density = signal<NgxDensityMode>('comfortable');
  readonly highContrast = signal(false);
  readonly resolvedTheme = computed<'light' | 'dark'>(() => {
    const current = this.mode();
    if (current === 'auto') {
      return this.systemPrefersDark() ? 'dark' : 'light';
    }
    return current;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.mediaQuery && this.mediaHandler && typeof this.mediaQuery.removeEventListener === 'function') {
        this.mediaQuery.removeEventListener('change', this.mediaHandler);
      }
      this.mediaHandler = null;
    });
    if (this.initialConfig) {
      this.configure(this.initialConfig);
    } else if (isPlatformBrowser(this.platformId)) {
      this.attachMediaListener();
      this.syncDomAttributes();
    }
  }

  /** Apply initial or updated theme configuration. */
  configure(config: NgxThemeConfig): void {
    this.storageKey = config.storageKey;

    let initialTheme: NgxThemeMode = config.theme ?? 'light';
    if (isPlatformBrowser(this.platformId) && this.storageKey) {
      try {
        const stored = window.localStorage.getItem(this.storageKey);
        if (stored === 'light' || stored === 'dark' || stored === 'auto') {
          initialTheme = stored;
        }
      } catch {
        // Ignore restricted storage access
      }
    }

    this.mode.set(initialTheme);
    if (config.density) {
      this.density.set(config.density);
    }
    if (typeof config.highContrast === 'boolean') {
      this.highContrast.set(config.highContrast);
    }
    if (config.tokens) {
      this.setTokens(config.tokens);
    }

    if (isPlatformBrowser(this.platformId)) {
      this.attachMediaListener();
      this.syncDomAttributes();
    }
  }

  setTheme(mode: NgxThemeMode): void {
    this.mode.set(mode);
    if (isPlatformBrowser(this.platformId)) {
      if (this.storageKey) {
        try {
          window.localStorage.setItem(this.storageKey, mode);
        } catch {
          // Ignore storage quota / security errors
        }
      }
      this.syncDomAttributes();
    }
  }

  toggleTheme(): NgxThemeMode {
    const next: NgxThemeMode = this.resolvedTheme() === 'dark' ? 'light' : 'dark';
    this.setTheme(next);
    return next;
  }

  setDensity(density: NgxDensityMode): void {
    this.density.set(density);
    if (isPlatformBrowser(this.platformId)) {
      this.syncDomAttributes();
    }
  }

  setHighContrast(enabled: boolean): void {
    this.highContrast.set(enabled);
    if (isPlatformBrowser(this.platformId)) {
      this.syncDomAttributes();
    }
  }

  setTokens(tokens: Record<string, string>): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const root = document.documentElement;
    for (const [name, value] of Object.entries(tokens)) {
      const cssVar = name.startsWith('--') ? name : `--${name}`;
      root.style.setProperty(cssVar, value);
    }
  }

  private attachMediaListener(): void {
    if (this.mediaQuery || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.systemPrefersDark.set(this.mediaQuery.matches);
    this.mediaHandler = (event: MediaQueryListEvent) => {
      this.systemPrefersDark.set(event.matches);
      this.syncDomAttributes();
    };
    if (typeof this.mediaQuery.addEventListener === 'function') {
      this.mediaQuery.addEventListener('change', this.mediaHandler);
    }
  }

  private syncDomAttributes(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const root = document.documentElement;
    const mode = this.mode();
    const resolved = this.resolvedTheme();
    root.setAttribute('data-ngx-theme', mode);
    root.setAttribute('data-theme', resolved);
    root.setAttribute('data-ngx-density', this.density());
    if (this.highContrast()) {
      root.setAttribute('data-ngx-contrast', 'high');
    } else {
      root.removeAttribute('data-ngx-contrast');
    }
    if (document.body) {
      document.body.classList.toggle('dark', resolved === 'dark');
    }
  }
}

/** Provide global `NgxThemeService` configuration in `app.config.ts`. */
export function provideNgxTheme(config: NgxThemeConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: NGX_THEME_CONFIG, useValue: config },
    provideEnvironmentInitializer(() => {
      inject(NgxThemeService);
    }),
  ]);
}
