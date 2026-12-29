export interface JsonSchemaIssue {
  path: string;
  message: string;
}

/**
 * Zero-dependency JSON Schema validator supporting common LLM structured-output constraints.
 */
export function validateJsonSchema(value: unknown, schema: Record<string, unknown>, path = '$'): JsonSchemaIssue[] {
  const issues: JsonSchemaIssue[] = [];
  const expectedType = schema['type'];

  if (typeof expectedType === 'string' && !matchesType(value, expectedType)) {
    issues.push({ path, message: `Expected ${expectedType}, got ${describeType(value)}.` });
    return issues;
  }

  if (Array.isArray(schema['enum']) && !schema['enum'].some(item => Object.is(item, value))) {
    issues.push({ path, message: `Value must be one of: ${schema['enum'].map(v => JSON.stringify(v)).join(', ')}.` });
  }

  if (typeof value === 'string') {
    if (typeof schema['minLength'] === 'number' && value.length < schema['minLength']) {
      issues.push({ path, message: `Length must be >= ${schema['minLength']}.` });
    }
    if (typeof schema['maxLength'] === 'number' && value.length > schema['maxLength']) {
      issues.push({ path, message: `Length must be <= ${schema['maxLength']}.` });
    }
  }

  if (typeof value === 'number') {
    if (typeof schema['minimum'] === 'number' && value < schema['minimum']) {
      issues.push({ path, message: `Must be >= ${schema['minimum']}.` });
    }
    if (typeof schema['maximum'] === 'number' && value > schema['maximum']) {
      issues.push({ path, message: `Must be <= ${schema['maximum']}.` });
    }
  }

  if (Array.isArray(value) && schema['items'] && typeof schema['items'] === 'object') {
    const itemSchema = schema['items'] as Record<string, unknown>;
    value.forEach((entry, idx) => {
      issues.push(...validateJsonSchema(entry, itemSchema, `${path}[${idx}]`));
    });
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const required = Array.isArray(schema['required']) ? (schema['required'] as string[]) : [];
    for (const key of required) {
      if (!(key in obj) || obj[key] === undefined) {
        issues.push({ path: `${path}.${key}`, message: `Missing required property "${key}".` });
      }
    }

    const properties =
      schema['properties'] && typeof schema['properties'] === 'object'
        ? (schema['properties'] as Record<string, Record<string, unknown>>)
        : null;
    if (properties) {
      for (const [key, propSchema] of Object.entries(properties)) {
        if (key in obj) {
          issues.push(...validateJsonSchema(obj[key], propSchema, `${path}.${key}`));
        }
      }
      if (schema['additionalProperties'] === false) {
        for (const key of Object.keys(obj)) {
          if (!(key in properties)) {
            issues.push({ path: `${path}.${key}`, message: `Unexpected property "${key}".` });
          }
        }
      }
    }
  }

  return issues;
}

function describeType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function matchesType(value: unknown, expected: string): boolean {
  switch (expected) {
    case 'null':
      return value === null;
    case 'array':
      return Array.isArray(value);
    case 'object':
      return value !== null && typeof value === 'object' && !Array.isArray(value);
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value);
    default:
      return typeof value === expected;
  }
}
