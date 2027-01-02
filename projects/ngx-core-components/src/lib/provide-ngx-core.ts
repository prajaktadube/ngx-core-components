import { CSP_NONCE, EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { provideNgxI18n, type DeepPartial, type NgxCoreI18n } from 'ngx-core-components/i18n';
import { provideNgxTheme, type NgxThemeConfig } from './theme/theme.service';

export interface NgxCoreAuditEvent {
  component: string;
  action: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface NgxCoreConfig {
  /** Optional theme configuration passed to `provideNgxTheme()`. */
  theme?: NgxThemeConfig;
  /** Optional i18n overrides passed to `provideNgxI18n()`. */
  i18n?: DeepPartial<NgxCoreI18n>;
  /** Optional Content Security Policy nonce provided to Angular's `CSP_NONCE`. */
  cspNonce?: string;
  /** Optional default CSS icon prefix (e.g., `'fa-solid'` or `'bi'`). */
  iconPrefix?: string;
  /** Optional default page size for paginated components like DataGrid. */
  defaultPageSize?: number;
  /** Optional opt-in audit/observability hook (Sentry, Datadog, OTel, SIEM). */
  onAuditEvent?: (event: NgxCoreAuditEvent) => void;
}

export const NGX_CORE_CONFIG = new InjectionToken<NgxCoreConfig>('NGX_CORE_CONFIG');

/**
 * Unified root configuration helper combining theme, i18n, CSP nonce,
 * icon prefix, pagination defaults, and opt-in observability callbacks.
 */
export function provideNgxCore(config: NgxCoreConfig = {}): EnvironmentProviders {
  const providers = [{ provide: NGX_CORE_CONFIG, useValue: config }];
  if (config.cspNonce) {
    providers.push({ provide: CSP_NONCE, useValue: config.cspNonce } as never);
  }
  if (config.theme) {
    providers.push(provideNgxTheme(config.theme) as never);
  }
  if (config.i18n) {
    providers.push(provideNgxI18n(config.i18n) as never);
  }
  return makeEnvironmentProviders(providers);
}
