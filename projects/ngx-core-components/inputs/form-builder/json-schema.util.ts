import type { FormBuilderField, FormBuilderOption } from './form-builder.component';

interface JsonSchemaProperty {
  type?: string | string[];
  title?: string;
  description?: string;
  format?: string;
  enum?: (string | number | boolean)[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  multipleOf?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
  readOnly?: boolean;
  items?: JsonSchemaProperty;
  properties?: Record<string, JsonSchemaProperty>;
  required?: string[];
}

function primaryType(prop: JsonSchemaProperty): string {
  if (Array.isArray(prop.type)) {
    return prop.type.find(t => t !== 'null') ?? prop.type[0] ?? 'string';
  }
  return prop.type ?? (prop.properties ? 'object' : 'string');
}

function toHumanLabel(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

function toOptions(values: (string | number | boolean)[]): FormBuilderOption[] {
  return values.map(v => ({ label: String(v), value: v }));
}

/**
 * Convert a JSON Schema (Draft 7 / 2020-12) object definition into `FormBuilderField[]`.
 */
export function jsonSchemaToFormFields(input: unknown): { fields: FormBuilderField[]; warnings: string[] } {
  const warnings: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { fields: [], warnings: ['JSON Schema root must be an object with "properties".'] };
  }

  const root = input as JsonSchemaProperty;
  if (!root.properties || typeof root.properties !== 'object') {
    return { fields: [], warnings: ['JSON Schema must contain a top-level "properties" map.'] };
  }

  const requiredSet = new Set(Array.isArray(root.required) ? root.required : []);
  const fields: FormBuilderField[] = [];

  for (const [key, prop] of Object.entries(root.properties)) {
    if (!prop || typeof prop !== 'object') continue;
    const pType = primaryType(prop);
    const base: FormBuilderField = {
      key,
      label: prop.title || toHumanLabel(key),
      required: requiredSet.has(key),
      hint: prop.description,
      disabled: prop.readOnly,
      colSpan: 12,
    };
    if (prop.default !== undefined) base.value = prop.default;

    if (Array.isArray(prop.enum) && prop.enum.length > 0) {
      base.type = 'select';
      base.options = toOptions(prop.enum);
    } else if (pType === 'boolean') {
      base.type = 'checkbox';
    } else if (pType === 'number' || pType === 'integer') {
      base.type = 'number';
      if (prop.minimum !== undefined) base.min = prop.minimum;
      if (prop.maximum !== undefined) base.max = prop.maximum;
      if (prop.multipleOf !== undefined) base.step = prop.multipleOf;
    } else if (pType === 'array') {
      if (prop.items?.enum?.length) {
        base.type = 'multi-select';
        base.options = toOptions(prop.items.enum);
      } else if (prop.items?.properties) {
        const nested = jsonSchemaToFormFields(prop.items);
        warnings.push(...nested.warnings);
        base.type = 'repeater';
        base.itemFields = nested.fields;
        if (prop.minItems !== undefined) base.minItems = prop.minItems;
        if (prop.maxItems !== undefined) base.maxItems = prop.maxItems;
      } else {
        base.type = 'tag-input';
      }
    } else if (pType === 'object' && prop.properties) {
      base.type = 'section';
      fields.push(base);
      const nested = jsonSchemaToFormFields(prop);
      warnings.push(...nested.warnings);
      fields.push(...nested.fields);
      continue;
    } else {
      switch (prop.format) {
        case 'email':
          base.type = 'email';
          break;
        case 'password':
          base.type = 'password';
          break;
        case 'date':
          base.type = 'date';
          break;
        case 'time':
          base.type = 'time';
          break;
        case 'color':
          base.type = 'color-picker';
          break;
        default:
          base.type = (prop.maxLength ?? 0) > 200 ? 'textarea' : 'text';
          break;
      }
      if (prop.minLength !== undefined) base.minLength = prop.minLength;
      if (prop.maxLength !== undefined) base.maxLength = prop.maxLength;
      if (prop.pattern) base.pattern = prop.pattern;
    }

    fields.push(base);
  }

  return { fields, warnings };
}
