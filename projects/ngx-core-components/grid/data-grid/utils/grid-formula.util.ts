/**
 * Safe, zero-eval formula & extended statistical aggregation utilities for DataGrid.
 * Supports cell formulas like "=salary * 1.1", "=bonus + salary", "=SUM(salary)",
 * "=AVG(salary)", "=MIN(salary)", "=MAX(salary)", "=COUNT(salary)", "=MEDIAN(salary)",
 * "=DISTINCT(department)", "=PERCENTILE(salary, 90)".
 */

export type ExtendedAggregateFn =
  'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'distinct' | 'weightedAvg' | 'percentile';

function toFiniteNumbers(rows: Record<string, unknown>[], field: string): number[] {
  const out: number[] = [];
  for (const r of rows) {
    const raw = r[field];
    if (typeof raw === 'number' && Number.isFinite(raw)) out.push(raw);
    else if (typeof raw === 'string' && raw.trim() !== '') {
      const n = Number(raw);
      if (Number.isFinite(n)) out.push(n);
    }
  }
  return out;
}

export function computeExtendedAggregate<T extends object>(
  rows: T[],
  field: string,
  fn: ExtendedAggregateFn,
  options?: { weightField?: string; percentileTarget?: number }
): number | string {
  if (!rows.length) return 0;
  const recs = rows as Record<string, unknown>[];

  if (fn === 'count') return rows.length;
  if (fn === 'distinct') {
    const set = new Set<string>();
    for (const r of recs) set.add(r[field] == null || r[field] === '' ? '(Blank)' : String(r[field]));
    return set.size;
  }

  const nums = toFiniteNumbers(recs, field);
  if (!nums.length) return 0;

  switch (fn) {
    case 'sum':
      return nums.reduce((a, b) => a + b, 0);
    case 'avg':
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    case 'min':
      return Math.min(...nums);
    case 'max':
      return Math.max(...nums);
    case 'median': {
      const sorted = [...nums].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    }
    case 'percentile': {
      const p = Math.max(0, Math.min(100, options?.percentileTarget ?? 90));
      const sorted = [...nums].sort((a, b) => a - b);
      const idx = (p / 100) * (sorted.length - 1);
      const lo = Math.floor(idx);
      const hi = Math.ceil(idx);
      return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
    }
    case 'weightedAvg': {
      const wf = options?.weightField;
      if (!wf) return nums.reduce((a, b) => a + b, 0) / nums.length;
      let totalWeighted = 0;
      let totalWeight = 0;
      for (const r of recs) {
        const val = Number(r[field]);
        const w = Number(r[wf]);
        if (Number.isFinite(val) && Number.isFinite(w) && w > 0) {
          totalWeighted += val * w;
          totalWeight += w;
        }
      }
      return totalWeight > 0 ? totalWeighted / totalWeight : 0;
    }
    default:
      return 0;
  }
}

export function isFormulaInput(value: unknown): boolean {
  return typeof value === 'string' && value.trim().startsWith('=') && value.trim().length > 1;
}

/**
 * Recursive-descent arithmetic expression evaluator (supports +, -, *, /, parentheses, numbers).
 * Zero eval() / new Function() usage.
 */
function evalArithmetic(expr: string): number | null {
  let pos = 0;
  const skipWs = () => {
    while (pos < expr.length && /\s/.test(expr[pos])) pos++;
  };
  const parseNumber = (): number | null => {
    skipWs();
    const start = pos;
    if (expr[pos] === '+' || expr[pos] === '-') pos++;
    let hasDigit = false;
    while (pos < expr.length && /[0-9.]/.test(expr[pos])) {
      if (expr[pos] >= '0' && expr[pos] <= '9') hasDigit = true;
      pos++;
    }
    if (!hasDigit) return null;
    const n = Number(expr.slice(start, pos));
    return Number.isFinite(n) ? n : null;
  };
  const parseFactor = (): number | null => {
    skipWs();
    if (expr[pos] === '(') {
      pos++;
      const v = parseExpr();
      skipWs();
      if (expr[pos] !== ')') return null;
      pos++;
      return v;
    }
    return parseNumber();
  };
  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;
    while (true) {
      skipWs();
      const op = expr[pos];
      if (op !== '*' && op !== '/') break;
      pos++;
      const right = parseFactor();
      if (right === null) return null;
      left = op === '*' ? left * right : right === 0 ? 0 : left / right;
    }
    return left;
  };
  const parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (true) {
      skipWs();
      const op = expr[pos];
      if (op !== '+' && op !== '-') break;
      pos++;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const result = parseExpr();
  skipWs();
  return pos === expr.length && result !== null && Number.isFinite(result) ? result : null;
}

/**
 * Evaluate a user-entered spreadsheet formula against the current row and dataset.
 * Returns the original input string if parsing fails.
 */
export function evaluateGridFormula<T extends object>(formula: string, row: T, allRows: T[]): number | string {
  const raw = formula.trim();
  if (!raw.startsWith('=')) return formula;
  let body = raw.slice(1).trim();

  // Replace column aggregate functions: SUM(field), AVG(field), MIN(field), MAX(field), COUNT(field), MEDIAN(field), DISTINCT(field), PERCENTILE(field, p)
  const fnRegex =
    /\b(SUM|AVG|MIN|MAX|COUNT|MEDIAN|DISTINCT|PERCENTILE)\(\s*([a-zA-Z_][\w.]*)(?:\s*,\s*([0-9.]+))?\s*\)/gi;
  body = body.replace(fnRegex, (_m, fnName: string, field: string, extra?: string) => {
    const key = fnName.toLowerCase() as ExtendedAggregateFn;
    const val = computeExtendedAggregate(allRows, field, key, {
      percentileTarget: extra ? Number(extra) : undefined,
    });
    return String(typeof val === 'number' ? val : 0);
  });

  // Replace row field identifiers with numeric values
  const rec = row as Record<string, unknown>;
  body = body.replace(/\b([a-zA-Z_][\w]*)\b/g, token => {
    if (token in rec) {
      const n = Number(rec[token]);
      return Number.isFinite(n) ? String(n) : '0';
    }
    return token;
  });

  const computed = evalArithmetic(body);
  if (computed === null) return formula;
  return Math.round(computed * 100) / 100;
}
