export type QueryFieldType = 'text' | 'number' | 'date' | 'boolean' | 'select';
export type QueryCombinator = 'AND' | 'OR';
export type QueryOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'in'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'isEmpty'
  | 'isNotEmpty';

export interface QueryFieldOption {
  label: string;
  value: string | number | boolean;
}

export const QUERY_AST_VERSION = 1;

export type SqlDialect = 'postgres' | 'mysql' | 'sqlite' | 'mssql';

export interface ParameterizedSqlQuery {
  text: string;
  params: unknown[];
  dialect: SqlDialect;
}

export interface QueryValidationIssue {
  path: string;
  id: string;
  code:
    | 'UNSUPPORTED_VERSION'
    | 'INVALID_NODE'
    | 'UNKNOWN_FIELD'
    | 'DISALLOWED_OPERATOR'
    | 'PERMISSION_DENIED'
    | 'NOT_FILTERABLE'
    | 'INVALID_VALUE'
    | 'MAX_DEPTH_EXCEEDED';
  message: string;
}

export interface QueryValidationResult {
  valid: boolean;
  issues: QueryValidationIssue[];
}

export interface QueryFieldDef {
  field: string;
  label: string;
  type: QueryFieldType;
  options?: QueryFieldOption[];
  /** Optional explicit allowlist of operators permitted for this field. */
  allowedOperators?: QueryOperator[];
  /** Whether null values are allowed for this field. */
  nullable?: boolean;
  sortable?: boolean;
  filterable?: boolean;
  /** Optional UI permission hint; server must still enforce authorization independently. */
  permission?: string;
}

export interface QueryRule {
  id: string;
  kind: 'rule';
  field: string;
  operator: QueryOperator;
  value: string | number | boolean | null;
}

export interface QueryGroup {
  id: string;
  kind: 'group';
  combinator: QueryCombinator;
  not?: boolean;
  /** Schema version for persisted query ASTs. Current: `QUERY_AST_VERSION` (1). */
  version?: number;
  items: (QueryRule | QueryGroup)[];
}

export const QUERY_OPERATORS_BY_TYPE: Record<QueryFieldType, { value: QueryOperator; label: string }[]> = {
  text: [
    { value: 'equals', label: 'equals' },
    { value: 'notEquals', label: 'not equals' },
    { value: 'contains', label: 'contains' },
    { value: 'startsWith', label: 'starts with' },
    { value: 'endsWith', label: 'ends with' },
    { value: 'in', label: 'in list' },
    { value: 'isEmpty', label: 'is empty' },
    { value: 'isNotEmpty', label: 'is not empty' },
  ],
  number: [
    { value: 'equals', label: '=' },
    { value: 'notEquals', label: '!=' },
    { value: 'gt', label: '>' },
    { value: 'gte', label: '>=' },
    { value: 'lt', label: '<' },
    { value: 'lte', label: '<=' },
    { value: 'in', label: 'in list' },
  ],
  date: [
    { value: 'equals', label: 'on' },
    { value: 'gt', label: 'after' },
    { value: 'gte', label: 'on or after' },
    { value: 'lt', label: 'before' },
    { value: 'lte', label: 'on or before' },
  ],
  boolean: [
    { value: 'equals', label: 'is' },
    { value: 'notEquals', label: 'is not' },
  ],
  select: [
    { value: 'equals', label: 'is' },
    { value: 'notEquals', label: 'is not' },
    { value: 'in', label: 'in list' },
    { value: 'isEmpty', label: 'is empty' },
    { value: 'isNotEmpty', label: 'is not empty' },
  ],
};

function parseListValue(val: QueryRule['value']): (string | number)[] {
  if (val === null || val === undefined || val === '') return [];
  return String(val)
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => {
      const n = Number(part);
      return part !== '' && Number.isFinite(n) && /^-?\d+(\.\d+)?$/.test(part) ? n : part;
    });
}

function sanitizeIdentifier(field: string): string {
  return field.replace(/[^a-zA-Z0-9_.]/g, '');
}

function sqlLiteral(val: QueryRule['value']): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function odataLiteral(val: QueryRule['value']): string {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function ruleToSql(rule: QueryRule): string {
  const col = sanitizeIdentifier(rule.field);
  switch (rule.operator) {
    case 'isEmpty':
      return `(${col} IS NULL OR ${col} = '')`;
    case 'isNotEmpty':
      return `(${col} IS NOT NULL AND ${col} <> '')`;
    case 'contains':
      return `${col} LIKE ${sqlLiteral(`%${String(rule.value ?? '')}%`)}`;
    case 'startsWith':
      return `${col} LIKE ${sqlLiteral(`${String(rule.value ?? '')}%`)}`;
    case 'endsWith':
      return `${col} LIKE ${sqlLiteral(`%${String(rule.value ?? '')}`)}`;
    case 'in': {
      const items = parseListValue(rule.value).map(v => sqlLiteral(v));
      return items.length > 0 ? `${col} IN (${items.join(', ')})` : '1 = 0';
    }
    case 'notEquals':
      return `${col} <> ${sqlLiteral(rule.value)}`;
    case 'gt':
      return `${col} > ${sqlLiteral(rule.value)}`;
    case 'gte':
      return `${col} >= ${sqlLiteral(rule.value)}`;
    case 'lt':
      return `${col} < ${sqlLiteral(rule.value)}`;
    case 'lte':
      return `${col} <= ${sqlLiteral(rule.value)}`;
    default:
      return `${col} = ${sqlLiteral(rule.value)}`;
  }
}

export function queryToSql(group: QueryGroup): string {
  const parts = group.items.map(item => (item.kind === 'rule' ? ruleToSql(item) : queryToSql(item))).filter(Boolean);
  if (parts.length === 0) return '';
  const body = parts.length === 1 ? parts[0] : `(${parts.join(` ${group.combinator} `)})`;
  return group.not ? `NOT ${body}` : body;
}

/**
 * Compiles a QueryGroup AST into a parameterized SQL statement so user values
 * never interpolate into the SQL text. Always enforce field allowlists and
 * authorization server-side before executing.
 */
export function queryToSqlParameterized(group: QueryGroup, options?: { dialect?: SqlDialect }): ParameterizedSqlQuery {
  const dialect: SqlDialect = options?.dialect ?? 'postgres';
  const params: unknown[] = [];

  const placeholder = (val: unknown): string => {
    params.push(val);
    if (dialect === 'mysql' || dialect === 'sqlite') return '?';
    if (dialect === 'mssql') return `@p${params.length}`;
    return `$${params.length}`;
  };

  const compileRule = (rule: QueryRule): string => {
    const col = sanitizeIdentifier(rule.field);
    if (!col) return '1 = 0';
    switch (rule.operator) {
      case 'isEmpty':
        return `(${col} IS NULL OR ${col} = '')`;
      case 'isNotEmpty':
        return `(${col} IS NOT NULL AND ${col} <> '')`;
      case 'contains':
        return `${col} LIKE ${placeholder(`%${String(rule.value ?? '')}%`)}`;
      case 'startsWith':
        return `${col} LIKE ${placeholder(`${String(rule.value ?? '')}%`)}`;
      case 'endsWith':
        return `${col} LIKE ${placeholder(`%${String(rule.value ?? '')}`)}`;
      case 'in': {
        const items = parseListValue(rule.value);
        if (items.length === 0) return '1 = 0';
        return `${col} IN (${items.map(v => placeholder(v)).join(', ')})`;
      }
      case 'notEquals':
        return `${col} <> ${placeholder(rule.value)}`;
      case 'gt':
        return `${col} > ${placeholder(rule.value)}`;
      case 'gte':
        return `${col} >= ${placeholder(rule.value)}`;
      case 'lt':
        return `${col} < ${placeholder(rule.value)}`;
      case 'lte':
        return `${col} <= ${placeholder(rule.value)}`;
      default:
        return `${col} = ${placeholder(rule.value)}`;
    }
  };

  const compileGroup = (node: QueryGroup): string => {
    const parts = node.items
      .map(item => (item.kind === 'rule' ? compileRule(item) : compileGroup(item)))
      .filter(Boolean);
    if (parts.length === 0) return '';
    const body = parts.length === 1 ? parts[0] : `(${parts.join(` ${node.combinator} `)})`;
    return node.not ? `NOT ${body}` : body;
  };

  return { text: compileGroup(group), params, dialect };
}

/** Validates a QueryGroup AST against field metadata, operator allowlists, depth, and optional permissions. */
export function validateQueryAst(
  group: QueryGroup,
  fields: QueryFieldDef[],
  options?: { maxDepth?: number; grantedPermissions?: string[] }
): QueryValidationResult {
  const issues: QueryValidationIssue[] = [];
  const fieldMap = new Map(fields.map(f => [f.field, f]));
  const maxDepth = options?.maxDepth ?? 6;
  const granted = options?.grantedPermissions ? new Set(options.grantedPermissions) : null;

  if (group.version !== undefined && group.version !== QUERY_AST_VERSION) {
    issues.push({
      path: '$',
      id: group.id,
      code: 'UNSUPPORTED_VERSION',
      message: `Unsupported query AST version ${group.version}; expected ${QUERY_AST_VERSION}.`,
    });
  }

  const walk = (node: QueryGroup, path: string, depth: number): void => {
    if (depth > maxDepth) {
      issues.push({
        path,
        id: node.id,
        code: 'MAX_DEPTH_EXCEEDED',
        message: `Group nesting depth ${depth} exceeds maxDepth ${maxDepth}.`,
      });
      return;
    }
    node.items.forEach((item, idx) => {
      const itemPath = `${path}.items[${idx}]`;
      if (item.kind === 'group') {
        walk(item, itemPath, depth + 1);
        return;
      }
      if (item.kind !== 'rule') {
        issues.push({ path: itemPath, id: String(idx), code: 'INVALID_NODE', message: 'Unknown AST node kind.' });
        return;
      }
      const def = fieldMap.get(item.field);
      if (!def) {
        issues.push({
          path: itemPath,
          id: item.id,
          code: 'UNKNOWN_FIELD',
          message: `Unknown field "${item.field}".`,
        });
        return;
      }
      if (def.filterable === false) {
        issues.push({
          path: itemPath,
          id: item.id,
          code: 'NOT_FILTERABLE',
          message: `Field "${def.field}" is not filterable.`,
        });
      }
      if (def.permission && granted && !granted.has(def.permission)) {
        issues.push({
          path: itemPath,
          id: item.id,
          code: 'PERMISSION_DENIED',
          message: `Missing permission "${def.permission}" for field "${def.field}".`,
        });
      }
      const allowed = def.allowedOperators ?? QUERY_OPERATORS_BY_TYPE[def.type].map(o => o.value);
      if (!allowed.includes(item.operator)) {
        issues.push({
          path: itemPath,
          id: item.id,
          code: 'DISALLOWED_OPERATOR',
          message: `Operator "${item.operator}" is not allowed for field "${def.field}".`,
        });
      }
      if (
        item.operator !== 'isEmpty' &&
        item.operator !== 'isNotEmpty' &&
        def.nullable === false &&
        item.value === null
      ) {
        issues.push({
          path: itemPath,
          id: item.id,
          code: 'INVALID_VALUE',
          message: `Field "${def.field}" does not allow null values.`,
        });
      }
    });
  };

  walk(group, '$', 0);
  return { valid: issues.length === 0, issues };
}

/**
 * Safely migrates a persisted query AST to `QUERY_AST_VERSION` (v1).
 * Unversioned v0 objects are upgraded cleanly; unsupported future versions return `{ ok: false, error }`.
 */
export function migrateQueryAst(raw: unknown): { ok: true; ast: QueryGroup } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Query AST must be an object.' };
  }
  const candidate = raw as Partial<QueryGroup>;
  if (candidate.kind !== 'group' || !Array.isArray(candidate.items)) {
    return { ok: false, error: 'Query AST root must be a group with an items array.' };
  }
  if (candidate.version !== undefined && candidate.version !== 0 && candidate.version !== QUERY_AST_VERSION) {
    return { ok: false, error: `Unsupported query AST version: ${String(candidate.version)}.` };
  }
  return {
    ok: true,
    ast: {
      id: typeof candidate.id === 'string' && candidate.id ? candidate.id : 'root',
      kind: 'group',
      combinator: candidate.combinator === 'OR' ? 'OR' : 'AND',
      not: Boolean(candidate.not),
      version: QUERY_AST_VERSION,
      items: candidate.items,
    },
  };
}

function ruleToOData(rule: QueryRule): string {
  const col = sanitizeIdentifier(rule.field);
  switch (rule.operator) {
    case 'isEmpty':
      return `${col} eq null`;
    case 'isNotEmpty':
      return `${col} ne null`;
    case 'contains':
      return `contains(${col}, ${odataLiteral(rule.value)})`;
    case 'startsWith':
      return `startswith(${col}, ${odataLiteral(rule.value)})`;
    case 'endsWith':
      return `endswith(${col}, ${odataLiteral(rule.value)})`;
    case 'in': {
      const items = parseListValue(rule.value).map(v => `${col} eq ${odataLiteral(v)}`);
      return items.length > 0 ? `(${items.join(' or ')})` : 'false';
    }
    case 'notEquals':
      return `${col} ne ${odataLiteral(rule.value)}`;
    case 'gt':
      return `${col} gt ${odataLiteral(rule.value)}`;
    case 'gte':
      return `${col} ge ${odataLiteral(rule.value)}`;
    case 'lt':
      return `${col} lt ${odataLiteral(rule.value)}`;
    case 'lte':
      return `${col} le ${odataLiteral(rule.value)}`;
    default:
      return `${col} eq ${odataLiteral(rule.value)}`;
  }
}

export function queryToOData(group: QueryGroup): string {
  const parts = group.items
    .map(item => (item.kind === 'rule' ? ruleToOData(item) : queryToOData(item)))
    .filter(Boolean);
  if (parts.length === 0) return '';
  const joiner = group.combinator === 'OR' ? ' or ' : ' and ';
  const body = parts.length === 1 ? parts[0] : `(${parts.join(joiner)})`;
  return group.not ? `not ${body}` : body;
}

function escapeMongoRegex(val: string): string {
  return val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function ruleToMongo(rule: QueryRule): Record<string, unknown> {
  const field = sanitizeIdentifier(rule.field);
  const val = rule.value;
  switch (rule.operator) {
    case 'isEmpty':
      return { [field]: { $in: [null, ''] } };
    case 'isNotEmpty':
      return { [field]: { $nin: [null, ''] } };
    case 'in':
      return { [field]: { $in: parseListValue(val) } };
    case 'notEquals':
      return { [field]: { $ne: val } };
    case 'contains':
      return { [field]: { $regex: escapeMongoRegex(String(val ?? '')), $options: 'i' } };
    case 'startsWith':
      return { [field]: { $regex: `^${escapeMongoRegex(String(val ?? ''))}`, $options: 'i' } };
    case 'endsWith':
      return { [field]: { $regex: `${escapeMongoRegex(String(val ?? ''))}$`, $options: 'i' } };
    case 'gt':
      return { [field]: { $gt: val } };
    case 'gte':
      return { [field]: { $gte: val } };
    case 'lt':
      return { [field]: { $lt: val } };
    case 'lte':
      return { [field]: { $lte: val } };
    default:
      return { [field]: val };
  }
}

export function queryToMongo(group: QueryGroup): Record<string, unknown> {
  const items = group.items.map(item => (item.kind === 'rule' ? ruleToMongo(item) : queryToMongo(item)));
  if (items.length === 0) return {};
  const op = group.combinator === 'OR' ? '$or' : '$and';
  const expr: Record<string, unknown> = items.length === 1 ? items[0] : { [op]: items };
  return group.not ? { $nor: [expr] } : expr;
}

function ruleToJsonLogic(rule: QueryRule): Record<string, unknown> {
  const ref = { var: rule.field };
  switch (rule.operator) {
    case 'isEmpty':
      return { '==': [ref, ''] };
    case 'isNotEmpty':
      return { '!=': [ref, ''] };
    case 'notEquals':
      return { '!=': [ref, rule.value] };
    case 'contains':
      return { in: [String(rule.value ?? ''), ref] };
    case 'startsWith':
      return { '==': [{ substr: [ref, 0, String(rule.value ?? '').length] }, String(rule.value ?? '')] };
    case 'endsWith': {
      const suffix = String(rule.value ?? '');
      return { '==': [{ substr: [ref, -suffix.length] }, suffix] };
    }
    case 'in':
      return { in: [ref, parseListValue(rule.value)] };
    case 'gt':
      return { '>': [ref, rule.value] };
    case 'gte':
      return { '>=': [ref, rule.value] };
    case 'lt':
      return { '<': [ref, rule.value] };
    case 'lte':
      return { '<=': [ref, rule.value] };
    default:
      return { '==': [ref, rule.value] };
  }
}

export function queryToJsonLogic(group: QueryGroup): Record<string, unknown> {
  const items = group.items.map(item => (item.kind === 'rule' ? ruleToJsonLogic(item) : queryToJsonLogic(item)));
  if (items.length === 0) return {};
  const op = group.combinator === 'OR' ? 'or' : 'and';
  const expr: Record<string, unknown> = items.length === 1 ? items[0] : { [op]: items };
  return group.not ? { '!': expr } : expr;
}

export function defaultValueForField(field: QueryFieldDef): QueryRule['value'] {
  if (field.type === 'boolean') return true;
  if (field.type === 'number') return 0;
  if (field.type === 'select') return field.options?.[0]?.value ?? '';
  return '';
}

export function createEmptyRule(fields: QueryFieldDef[]): QueryRule {
  const first = fields[0] ?? { field: 'name', label: 'Name', type: 'text' as const };
  const op = QUERY_OPERATORS_BY_TYPE[first.type][0].value;
  return {
    id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'rule',
    field: first.field,
    operator: op,
    value: defaultValueForField(first),
  };
}

export function createEmptyGroup(combinator: QueryCombinator = 'AND'): QueryGroup {
  return {
    id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'group',
    combinator,
    not: false,
    items: [],
  };
}
