import { Injectable, computed, inject, signal } from '@angular/core';
import { DEFAULT_EN_I18N, DeepPartial, NGX_CORE_I18N, NgxCoreI18n, createNgxI18nLocale } from './ngx-core-i18n';

/**
 * Reactive signals-based locale controller for `ngx-core-components`.
 *
 * Intentionally does NOT import `./locales` so English-only apps pay zero
 * bundle overhead for unused locale presets. Register locales with
 * `registerLocales(NGX_I18N_LOCALES)` or pass a preset directly to
 * `setLocaleBundle(locale, preset, syncDocument)`.
 */
@Injectable({ providedIn: 'root' })
export class NgxCoreI18nService {
  private readonly initialTranslations = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly registry = new Map<string, NgxCoreI18n>([['en', DEFAULT_EN_I18N]]);

  readonly locale = signal<string>(this.initialTranslations.dir === 'rtl' ? 'ar' : 'en');
  readonly translations = signal<NgxCoreI18n>(this.initialTranslations);
  readonly dir = computed<'ltr' | 'rtl'>(() => this.translations().dir ?? 'ltr');

  /** Register one or more locale presets for synchronous runtime switching via `setLocale()`. */
  registerLocales(locales: Record<string, NgxCoreI18n>): void {
    for (const [code, bundle] of Object.entries(locales)) {
      this.registry.set(code.trim().toLowerCase(), bundle);
      if (bundle === this.initialTranslations) {
        this.locale.set(code);
      }
    }
  }

  /** Apply an explicit locale bundle directly (zero registry lookup). */
  setLocaleBundle(locale: string, bundle: NgxCoreI18n, syncDocument = false): void {
    this.locale.set(locale);
    this.translations.set(bundle);
    this.syncDocumentAttrs(locale, bundle.dir ?? 'ltr', syncDocument);
  }

  /** Switch to a registered locale (with optional overrides) or fall back to English defaults. */
  setLocale(locale: string, overrides?: DeepPartial<NgxCoreI18n>, syncDocument = false): void {
    const normalized = locale.trim().toLowerCase();
    const base = this.registry.get(normalized) ?? this.registry.get(normalized.split('-')[0]) ?? DEFAULT_EN_I18N;
    const next = overrides ? createNgxI18nLocale({ ...base, ...overrides } as DeepPartial<NgxCoreI18n>) : base;
    this.locale.set(locale);
    this.translations.set(next);
    this.syncDocumentAttrs(locale, next.dir ?? 'ltr', syncDocument);
  }

  /** Merge partial translation overrides into the active English defaults. */
  setTranslations(overrides: DeepPartial<NgxCoreI18n>, localeName?: string): void {
    const next = createNgxI18nLocale(overrides);
    if (localeName) this.locale.set(localeName);
    this.translations.set(next);
  }

  private syncDocumentAttrs(locale: string, dir: 'ltr' | 'rtl', enabled: boolean): void {
    if (enabled && typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      document.documentElement.dir = dir;
    }
  }
}
