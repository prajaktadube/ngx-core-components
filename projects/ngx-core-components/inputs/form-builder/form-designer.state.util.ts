import type { NgxCoreI18n } from 'ngx-core-components/i18n';
import {
  type FormBuilderCondition,
  type FormBuilderField,
  type FormBuilderOption,
  findSchemaErrors,
} from './form-builder.component';
import { jsonSchemaToFormFields } from './json-schema.util';
import { RANGE_BOUNDS_TYPES } from './form-designer.presets';

export interface DesignerDraftPayload {
  fields: FormBuilderField[];
  stepTitles?: Record<number, string>;
  savedAt?: number;
}

export function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export function cloneFields(fields: FormBuilderField[]): FormBuilderField[] {
  return fields.map(field => cloneValue(field));
}

export function createToolboxField(
  template: FormBuilderField,
  existing: FormBuilderField[],
  activeStep: 'all' | number
): FormBuilderField {
  const type = template.type ?? 'text';
  const existingKeys = new Set(existing.map(f => f.key));
  let counter = existing.filter(f => f.type === type).length + 1;
  let key = `${type.replace('-', '_')}_${counter}`;
  while (existingKeys.has(key)) {
    counter++;
    key = `${type.replace('-', '_')}_${counter}`;
  }
  return {
    ...template,
    key,
    label: template.type === 'section' ? `Section ${counter}` : `${template.label} ${counter}`,
    formStep: activeStep === 'all' ? 0 : activeStep,
    options: template.options ? cloneValue(template.options) : undefined,
  };
}

export function duplicateDesignerField(source: FormBuilderField, existing: FormBuilderField[]): FormBuilderField {
  const existingKeys = new Set(existing.map(f => f.key));
  let suffix = 2;
  let nextKey = `${source.key}_copy`;
  while (existingKeys.has(nextKey)) {
    nextKey = `${source.key}_copy_${suffix++}`;
  }
  return {
    ...cloneValue(source),
    key: nextKey,
    label: `${source.label} (Copy)`,
  };
}

export function compactStepRemoval(
  fields: FormBuilderField[],
  stepTitles: Record<number, string>,
  step: number
): { fields: FormBuilderField[]; stepTitles: Record<number, string> } {
  const nextFields = fields.map(f => {
    const currentStep = f.formStep ?? 0;
    if (currentStep === step) return { ...f, formStep: 0 };
    if (currentStep > step) return { ...f, formStep: currentStep - 1 };
    return f;
  });
  const nextTitles: Record<number, string> = {};
  for (const [rawKey, title] of Object.entries(stepTitles)) {
    const key = Number(rawKey);
    if (key < step) nextTitles[key] = title;
    else if (key > step) nextTitles[key - 1] = title;
  }
  return { fields: nextFields, stepTitles: nextTitles };
}

export function applyFieldPropUpdate<K extends keyof FormBuilderField>(
  current: FormBuilderField,
  prop: K,
  value: FormBuilderField[K]
): FormBuilderField {
  let resolvedValue: unknown = value;
  if (
    prop === 'value' &&
    current.type &&
    RANGE_BOUNDS_TYPES.has(current.type) &&
    typeof value === 'string' &&
    value.trim() !== '' &&
    !isNaN(Number(value))
  ) {
    resolvedValue = Number(value);
  }

  const updated: FormBuilderField = { ...current, [prop]: resolvedValue as FormBuilderField[K] };
  const clearEmptyString = new Set<keyof FormBuilderField>([
    'placeholder',
    'hint',
    'value',
    'pattern',
    'patternMessage',
    'matchField',
    'matchFieldMessage',
    'requiredMessage',
    'accept',
  ]);
  const clearNullNum = new Set<keyof FormBuilderField>(['minLength', 'maxLength', 'min', 'max', 'step']);
  if (clearEmptyString.has(prop) && resolvedValue === '') {
    delete updated[prop];
  }
  if (clearNullNum.has(prop) && (resolvedValue === null || resolvedValue === '')) {
    delete updated[prop];
  }
  return updated;
}

export function computeSchemaWarnings(fields: FormBuilderField[], fbI18n: NgxCoreI18n['formBuilder']): string[] {
  const warnings: string[] = [];
  for (const field of fields) {
    if (!field.key.trim()) {
      warnings.push(`Field "${field.label}" is missing a key.`);
    }
    if (field.pattern) {
      try {
        new RegExp(field.pattern);
      } catch {
        warnings.push(`Field "${field.label}" has an invalid regular expression.`);
      }
    }
  }
  return [...warnings, ...findSchemaErrors(fields, fbI18n)];
}

export function parseSchemaImport(rawText: string): FormBuilderField[] {
  const parsed = JSON.parse(rawText);
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (!item?.key || !item?.label) {
        throw new Error('Each field in the schema array must have at least "key" and "label" properties.');
      }
    }
    return parsed;
  }
  if (parsed && typeof parsed === 'object' && 'properties' in parsed) {
    const result = jsonSchemaToFormFields(parsed);
    if (result.fields.length === 0) {
      throw new Error(result.warnings[0] || 'Could not extract any fields from JSON Schema.');
    }
    return result.fields;
  }
  throw new Error('Schema must be a FormBuilderField[] array or a JSON Schema object with "properties".');
}

export function readStorageDraft(storageKey: string): DesignerDraftPayload | null {
  if (typeof localStorage === 'undefined' || !storageKey) return null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DesignerDraftPayload;
    return Array.isArray(parsed?.fields) && parsed.fields.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeStorageDraft(
  storageKey: string,
  fields: FormBuilderField[],
  stepTitles: Record<number, string>,
  hasPendingDraft: boolean
): void {
  if (typeof localStorage === 'undefined' || !storageKey) return;
  if (hasPendingDraft && fields.length === 0) return;
  try {
    if (fields.length === 0) {
      localStorage.removeItem(storageKey);
    } else {
      localStorage.setItem(storageKey, JSON.stringify({ fields, stepTitles, savedAt: Date.now() }));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function buildNextRule(targets: FormBuilderField[]): FormBuilderCondition {
  return {
    field: targets[0].key,
    operator: 'eq',
    value: '',
    action: 'show',
  };
}

export function createNextOption(opts: FormBuilderOption[] = []): FormBuilderOption[] {
  const count = opts.length + 1;
  return [...opts, { label: `Option ${count}`, value: `opt${count}` }];
}
