import type { FormBuilderField } from './form-builder.component';

const FIELD_ICON_MAP: Record<string, string> = {
  text: '🔤',
  email: '📧',
  password: '🔑',
  number: '🔢',
  currency: '💵',
  phone: '📞',
  textarea: '📝',
  select: '▼',
  'multi-select': '☷',
  'segmented-control': '🎛️',
  autocomplete: '🔍',
  checkbox: '☑️',
  switch: '🎚️',
  rating: '⭐',
  slider: '━●',
  'tag-input': '🏷️',
  'file-upload': '📎',
  'signature-pad': '✍️',
  date: '📅',
  'date-range': '🗓️',
  time: '⏰',
  'color-picker': '🎨',
  repeater: '🔁',
  section: '➖',
};

export function getFormFieldIcon(type?: string): string {
  return (type && FIELD_ICON_MAP[type]) || '📄';
}

export function buildJsonSchemaString(fields: FormBuilderField[]): string {
  const properties: Record<string, Record<string, unknown>> = {};
  const required: string[] = [];

  for (const field of fields) {
    if (field.type === 'section' || !field.key) continue;
    if (field.required) required.push(field.key);
    const prop: Record<string, unknown> = { title: field.label };
    switch (field.type) {
      case 'number':
      case 'currency':
      case 'slider':
      case 'range':
      case 'rating':
        prop['type'] = 'number';
        if (field.min !== undefined) prop['minimum'] = Number(field.min);
        if (field.max !== undefined) prop['maximum'] = Number(field.max);
        break;
      case 'repeater': {
        prop['type'] = 'array';
        const itemProps: Record<string, Record<string, unknown>> = {};
        for (const sub of field.itemFields ?? []) {
          itemProps[sub.key] = { type: sub.type === 'number' ? 'number' : 'string', title: sub.label };
        }
        prop['items'] = { type: 'object', properties: itemProps };
        if (field.minItems !== undefined) prop['minItems'] = field.minItems;
        if (field.maxItems !== undefined) prop['maxItems'] = field.maxItems;
        break;
      }
      case 'checkbox':
      case 'switch':
        prop['type'] = 'boolean';
        break;
      case 'multi-select':
      case 'tag-input':
      case 'file-upload':
        prop['type'] = 'array';
        prop['items'] = { type: 'string' };
        break;
      case 'date-range':
        prop['type'] = 'object';
        prop['properties'] = { start: { type: 'string', format: 'date' }, end: { type: 'string', format: 'date' } };
        break;
      default:
        prop['type'] = 'string';
        if (field.type === 'email') prop['format'] = 'email';
        if (field.type === 'date') prop['format'] = 'date';
        if (field.type === 'time') prop['format'] = 'time';
        if (field.minLength) prop['minLength'] = field.minLength;
        if (field.maxLength) prop['maxLength'] = field.maxLength;
        if (field.pattern) prop['pattern'] = field.pattern;
        if (field.options?.length) prop['enum'] = field.options.map(o => o.value);
    }
    properties[field.key] = prop;
  }

  return JSON.stringify(
    {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties,
      ...(required.length ? { required } : {}),
    },
    null,
    2
  );
}

export function buildAngularCodeString(schemaJson: string): string {
  const json = schemaJson.replace(/\n/g, '\n  ');
  return `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormBuilderComponent, type FormBuilderField } from 'ngx-core-components/inputs';

@Component({
  standalone: true,
  imports: [FormBuilderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`<ngx-form-builder [fields]="fields" (formSubmit)="onSubmit($event)" />\`,
})
export class GeneratedFormComponent {
  fields: FormBuilderField[] = ${json};

  onSubmit(value: Record<string, unknown>): void {
    console.log(value);
  }
}`;
}

export function buildReactiveFormCodeString(fields: FormBuilderField[]): string {
  const controls = fields
    .filter(f => f.type !== 'section' && f.key)
    .map(f => {
      const validators: string[] = [];
      if (f.required) validators.push('Validators.required');
      if (f.type === 'email') validators.push('Validators.email');
      if (f.minLength) validators.push(`Validators.minLength(${f.minLength})`);
      if (f.maxLength) validators.push(`Validators.maxLength(${f.maxLength})`);
      if (f.pattern) validators.push(`Validators.pattern(${JSON.stringify(f.pattern)})`);
      if (f.min !== undefined) validators.push(`Validators.min(${Number(f.min)})`);
      if (f.max !== undefined) validators.push(`Validators.max(${Number(f.max)})`);
      const init = JSON.stringify(f.value ?? (f.type === 'checkbox' || f.type === 'switch' ? false : ''));
      return validators.length > 0
        ? `    ${JSON.stringify(f.key)}: new FormControl(${init}, [${validators.join(', ')}]),`
        : `    ${JSON.stringify(f.key)}: new FormControl(${init}),`;
    })
    .join('\n');

  return `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`<form [formGroup]="form" (ngSubmit)="onSubmit()">...</form>\`,
})
export class GeneratedReactiveFormComponent {
  readonly form = new FormGroup({\n${controls}\n  });

  onSubmit(): void {
    if (this.form.valid) console.log(this.form.getRawValue());
  }
}`;
}

export function buildSamplePreviewPayload(fields: FormBuilderField[]): Record<string, unknown> {
  const sample: Record<string, unknown> = {};
  for (const field of fields) {
    if (field.type === 'section' || !field.key) continue;
    switch (field.type) {
      case 'email':
        sample[field.key] = 'alex.morgan@company.com';
        break;
      case 'password':
        sample[field.key] = 'Enterprise#2026';
        break;
      case 'number':
      case 'currency':
      case 'slider':
      case 'range':
        sample[field.key] = Number(field.min ?? 10) + 15;
        break;
      case 'phone':
        sample[field.key] = '+14155550199';
        break;
      case 'rating':
        sample[field.key] = 4;
        break;
      case 'checkbox':
      case 'switch':
        sample[field.key] = true;
        break;
      case 'select':
      case 'segmented-control':
      case 'autocomplete':
        sample[field.key] = field.options?.[0]?.value ?? 'opt1';
        break;
      case 'multi-select':
        sample[field.key] = field.options?.slice(0, 2).map(o => o.value) ?? [];
        break;
      case 'tag-input':
        sample[field.key] = ['enterprise', 'angular'];
        break;
      case 'date':
        sample[field.key] = '2026-06-15';
        break;
      case 'time':
        sample[field.key] = '09:30';
        break;
      case 'date-range':
        sample[field.key] = { start: '2026-06-01', end: '2026-06-15' };
        break;
      case 'color-picker':
        sample[field.key] = '#08aaa0';
        break;
      case 'textarea':
        sample[field.key] = 'Automated enterprise preview payload.';
        break;
      default:
        sample[field.key] = field.label || 'Sample Value';
    }
  }
  return sample;
}

export async function copyDesignerText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  if (typeof document === 'undefined') return false;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(field);
  return ok;
}
