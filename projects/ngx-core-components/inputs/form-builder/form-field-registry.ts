import { EnvironmentProviders, InjectionToken, Type, makeEnvironmentProviders } from '@angular/core';
import type { FormBuilderField } from './form-builder.component';

export interface NgxFormFieldContext {
  field: FormBuilderField;
  value: () => unknown;
  disabled: () => boolean;
  error: () => string;
  setValue: (value: unknown) => void;
}

export interface NgxFormFieldRegistryEntry {
  type: string;
  label: string;
  icon?: string;
  component: Type<unknown>;
  defaultColSpan?: number;
  defaultLabel?: string;
  category?: 'basic' | 'advanced' | 'layout' | 'custom';
}

export const NGX_FORM_FIELD_CONTEXT = new InjectionToken<NgxFormFieldContext>('NGX_FORM_FIELD_CONTEXT');
export const NGX_FORM_FIELD_REGISTRY = new InjectionToken<NgxFormFieldRegistryEntry[]>('NGX_FORM_FIELD_REGISTRY');

/**
 * Register custom domain components for `FormBuilderComponent` and `FormDesignerComponent`.
 */
export function provideNgxFormFields(...entries: NgxFormFieldRegistryEntry[]): EnvironmentProviders {
  return makeEnvironmentProviders(
    entries.map(entry => ({
      provide: NGX_FORM_FIELD_REGISTRY,
      useValue: entry,
      multi: true,
    }))
  );
}
