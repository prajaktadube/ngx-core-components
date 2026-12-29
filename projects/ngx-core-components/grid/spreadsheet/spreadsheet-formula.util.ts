export interface SpreadsheetCellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  color?: string;
  bg?: string;
  format?: 'general' | 'currency' | 'percent' | 'integer';
}

export interface SpreadsheetCell {
  raw: string;
  style?: SpreadsheetCellStyle;
}

export interface SpreadsheetSheet {
  id: string;
  name: string;
  rows: number;
  cols: number;
  cells: Record<string, SpreadsheetCell>;
  colWidths?: Record<number, number>;
}

export interface SpreadsheetRangeStats {
  count: number;
  numericCount: number;
  sum: number;
  avg: number;
  min: number;
  max: number;
}

export function colIndexToLabel(index: number): string {
  let n = index;
  let label = '';
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export function labelToColIndex(label: string): number {
  let idx = 0;
  const upper = label.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    const code = upper.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    idx = idx * 26 + (code - 64);
  }
  return idx - 1;
}

export function makeCellKey(col: number, row: number): string {
  return `${colIndexToLabel(col)}${row + 1}`;
}

export function parseCellRef(ref: string): { col: number; row: number } | null {
  const m = ref
    .trim()
    .toUpperCase()
    .match(/^\$?([A-Z]+)\$?(\d+)$/);
  if (!m) return null;
  const col = labelToColIndex(m[1]);
  const row = Number(m[2]) - 1;
  if (col < 0 || row < 0 || !Number.isInteger(row)) return null;
  return { col, row };
}

export function expandCellRange(startRef: string, endRef: string): string[] {
  const a = parseCellRef(startRef);
  const b = parseCellRef(endRef);
  if (!a || !b) return [];
  const minC = Math.min(a.col, b.col);
  const maxC = Math.max(a.col, b.col);
  const minR = Math.min(a.row, b.row);
  const maxR = Math.max(a.row, b.row);
  const keys: string[] = [];
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      keys.push(makeCellKey(c, r));
    }
  }
  return keys;
}

export function formatCellValue(value: number | string, format?: SpreadsheetCellStyle['format']): string {
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return '#ERROR!';
  switch (format) {
    case 'currency':
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(
        value
      );
    case 'percent':
      return `${(value * 100).toFixed(1)}%`;
    case 'integer':
      return Math.round(value).toLocaleString('en-US');
    default:
      return Number.isInteger(value) ? String(value) : String(Math.round(value * 10000) / 10000);
  }
}

export function splitTopLevelArgs(argsStr: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let inQuotes = false;
  let start = 0;
  for (let i = 0; i < argsStr.length; i++) {
    const ch = argsStr[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        args.push(argsStr.slice(start, i).trim());
        start = i + 1;
      }
    }
  }
  const tail = argsStr.slice(start).trim();
  if (tail.length > 0 || args.length > 0) args.push(tail);
  return args;
}

function evalArithmeticExpr(expr: string): number | string {
  let pos = 0;
  const skipWs = () => {
    while (pos < expr.length && /\s/.test(expr[pos])) pos++;
  };

  const parseNumber = (): number | string | null => {
    skipWs();
    if (expr[pos] === '+' || expr[pos] === '-') {
      const sign = expr[pos] === '-' ? -1 : 1;
      pos++;
      const inner = parsePower();
      if (typeof inner === 'string') return inner;
      return inner === null ? null : sign * inner;
    }
    const start = pos;
    let hasDigit = false;
    while (pos < expr.length && /[0-9.]/.test(expr[pos])) {
      if (expr[pos] >= '0' && expr[pos] <= '9') hasDigit = true;
      pos++;
    }
    if (!hasDigit) return null;
    const n = Number(expr.slice(start, pos));
    return Number.isFinite(n) ? n : '#ERROR!';
  };

  const parsePrimary = (): number | string | null => {
    skipWs();
    if (expr[pos] === '(') {
      pos++;
      const val = parseAddSub();
      skipWs();
      if (expr[pos] !== ')') return '#ERROR!';
      pos++;
      return val;
    }
    return parseNumber();
  };

  const parsePower = (): number | string | null => {
    const base = parsePrimary();
    if (base === null || typeof base === 'string') return base;
    skipWs();
    if (expr[pos] === '^') {
      pos++;
      const exp = parsePower();
      if (exp === null || typeof exp === 'string') return exp ?? '#ERROR!';
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseMulDiv = (): number | string | null => {
    let left = parsePower();
    if (left === null || typeof left === 'string') return left;
    while (true) {
      skipWs();
      const op = expr[pos];
      if (op !== '*' && op !== '/') break;
      pos++;
      const right = parsePower();
      if (right === null || typeof right === 'string') return right ?? '#ERROR!';
      if (op === '/') {
        if (right === 0) return '#DIV/0!';
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  };

  const parseAddSub = (): number | string | null => {
    let left = parseMulDiv();
    if (left === null || typeof left === 'string') return left;
    while (true) {
      skipWs();
      const op = expr[pos];
      if (op !== '+' && op !== '-') break;
      pos++;
      const right = parseMulDiv();
      if (right === null || typeof right === 'string') return right ?? '#ERROR!';
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const res = parseAddSub();
  skipWs();
  if (typeof res === 'string') return res;
  if (res === null || pos !== expr.length || !Number.isFinite(res)) return '#ERROR!';
  return res;
}

function toNumber(v: number | string): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const trimmed = v.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const cleaned = trimmed.replace(/[$,%]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? (trimmed.endsWith('%') ? n / 100 : n) : null;
}

export function evaluateSheetCell(
  key: string,
  cells: Record<string, SpreadsheetCell>,
  visiting = new Set<string>(),
  cache = new Map<string, number | string>()
): number | string {
  const upperKey = key.toUpperCase();
  if (cache.has(upperKey)) return cache.get(upperKey)!;
  if (visiting.has(upperKey)) return '#CYCLE!';

  const cell = cells[upperKey];
  if (!cell || cell.raw === '') return '';

  const raw = cell.raw.trim();
  if (!raw.startsWith('=')) {
    const num = toNumber(raw);
    const val = num !== null && !raw.startsWith('"') && /^[+-]?\$?[\d,.]+%?$/.test(raw) ? num : raw;
    cache.set(upperKey, val);
    return val;
  }

  visiting.add(upperKey);
  const res = evaluateFormulaExpression(raw.slice(1).trim(), cells, visiting, cache);
  visiting.delete(upperKey);
  cache.set(upperKey, res);
  return res;
}

function evaluateFormulaExpression(
  expr: string,
  cells: Record<string, SpreadsheetCell>,
  visiting: Set<string>,
  cache: Map<string, number | string>
): number | string {
  const trimmed = expr.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return trimmed.slice(1, -1);
  }

  // Handle top-level function call directly (supports nested calls & strings)
  const fnMatch = trimmed.match(/^([A-Z_][A-Z0-9_]*)\(([\s\S]*)\)$/i);
  if (fnMatch) {
    const fnName = fnMatch[1].toUpperCase();
    const argsRaw = fnMatch[2];
    if (isBalancedParens(argsRaw)) {
      return evaluateFunctionCall(fnName, splitTopLevelArgs(argsRaw), cells, visiting, cache);
    }
  }

  // Replace nested function calls inside arithmetic expressions
  let resolved = trimmed;
  let guard = 0;
  while (guard++ < 20) {
    const next = replaceInnermostFunction(resolved, cells, visiting, cache);
    if (next === resolved) break;
    if (next.startsWith('#')) return next;
    resolved = next;
  }

  // Replace cell references with evaluated numeric values
  resolved = resolved.replace(/\$?[A-Z]+\$?\d+/gi, ref => {
    const normalized = ref.replace(/\$/g, '').toUpperCase();
    const val = evaluateSheetCell(normalized, cells, visiting, cache);
    if (typeof val === 'string' && val.startsWith('#')) return val;
    const n = toNumber(val);
    return n !== null ? String(n) : '0';
  });

  if (resolved.includes('#CYCLE!')) return '#CYCLE!';
  if (resolved.includes('#DIV/0!')) return '#DIV/0!';
  if (resolved.includes('#REF!')) return '#REF!';
  if (resolved.includes('#ERROR!')) return '#ERROR!';

  return evalArithmeticExpr(resolved);
}

function isBalancedParens(str: string): boolean {
  let depth = 0;
  let inQuotes = false;
  for (const ch of str) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

function replaceInnermostFunction(
  expr: string,
  cells: Record<string, SpreadsheetCell>,
  visiting: Set<string>,
  cache: Map<string, number | string>
): string {
  const regex = /\b([A-Z_][A-Z0-9_]*)\(([^()]*)\)/i;
  const match = expr.match(regex);
  if (!match || match.index === undefined) return expr;
  const res = evaluateFunctionCall(match[1].toUpperCase(), splitTopLevelArgs(match[2]), cells, visiting, cache);
  if (typeof res === 'string' && res.startsWith('#')) return res;
  const replacement = typeof res === 'number' ? String(res) : `"${res}"`;
  return expr.slice(0, match.index) + replacement + expr.slice(match.index + match[0].length);
}

function collectArgValues(
  args: string[],
  cells: Record<string, SpreadsheetCell>,
  visiting: Set<string>,
  cache: Map<string, number | string>
): (number | string)[] {
  const values: (number | string)[] = [];
  for (const rawArg of args) {
    const arg = rawArg.trim();
    if (!arg) continue;
    const rangeMatch = arg.match(/^(\$?[A-Z]+\$?\d+):(\$?[A-Z]+\$?\d+)$/i);
    if (rangeMatch) {
      for (const k of expandCellRange(rangeMatch[1], rangeMatch[2])) {
        values.push(evaluateSheetCell(k, cells, visiting, cache));
      }
    } else if (/^\$?[A-Z]+\$?\d+$/i.test(arg)) {
      values.push(evaluateSheetCell(arg.replace(/\$/g, ''), cells, visiting, cache));
    } else {
      values.push(evaluateFormulaExpression(arg, cells, visiting, cache));
    }
  }
  return values;
}

function evaluateComparison(
  cond: string,
  cells: Record<string, SpreadsheetCell>,
  visiting: Set<string>,
  cache: Map<string, number | string>
): boolean | string {
  const m = cond.match(/^([\s\S]+?)(>=|<=|<>|!=|=|>|<)([\s\S]+)$/);
  if (!m) {
    const val = evaluateFormulaExpression(cond, cells, visiting, cache);
    if (typeof val === 'string' && val.startsWith('#')) return val;
    return Boolean(toNumber(val) ?? (val !== '' && val !== 'false'));
  }
  const lv = evaluateFormulaExpression(m[1], cells, visiting, cache);
  const rv = evaluateFormulaExpression(m[3], cells, visiting, cache);
  if (typeof lv === 'string' && lv.startsWith('#')) return lv;
  if (typeof rv === 'string' && rv.startsWith('#')) return rv;
  const ln = toNumber(lv);
  const rn = toNumber(rv);
  const op = m[2];
  if (ln !== null && rn !== null) {
    switch (op) {
      case '>':
        return ln > rn;
      case '<':
        return ln < rn;
      case '>=':
        return ln >= rn;
      case '<=':
        return ln <= rn;
      case '=':
        return ln === rn;
      case '<>':
      case '!=':
        return ln !== rn;
    }
  }
  const ls = String(lv);
  const rs = String(rv);
  return op === '=' ? ls === rs : op === '<>' || op === '!=' ? ls !== rs : ls.localeCompare(rs) > 0;
}

function evaluateFunctionCall(
  fn: string,
  args: string[],
  cells: Record<string, SpreadsheetCell>,
  visiting: Set<string>,
  cache: Map<string, number | string>
): number | string {
  if (fn === 'IF') {
    if (args.length < 2) return '#ERROR!';
    const cond = evaluateComparison(args[0], cells, visiting, cache);
    if (typeof cond === 'string') return cond;
    const branch = cond ? args[1] : (args[2] ?? '""');
    return evaluateFormulaExpression(branch, cells, visiting, cache);
  }

  const values = collectArgValues(args, cells, visiting, cache);
  for (const v of values) {
    if (typeof v === 'string' && v.startsWith('#')) return v;
  }

  if (fn === 'CONCAT' || fn === 'CONCATENATE') {
    return values.map(v => String(v)).join('');
  }
  if (fn === 'COUNTA') {
    return values.filter(v => v !== '').length;
  }

  const nums = values.map(toNumber).filter((n): n is number => n !== null);
  switch (fn) {
    case 'SUM':
      return nums.reduce((a, b) => a + b, 0);
    case 'AVG':
    case 'AVERAGE':
      return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
    case 'MIN':
      return nums.length ? Math.min(...nums) : 0;
    case 'MAX':
      return nums.length ? Math.max(...nums) : 0;
    case 'COUNT':
      return nums.length;
    case 'MEDIAN': {
      if (!nums.length) return 0;
      const sorted = [...nums].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    }
    case 'ROUND': {
      const target = nums[0] ?? 0;
      const digits = Math.max(0, Math.round(nums[1] ?? 0));
      const factor = Math.pow(10, digits);
      return Math.round(target * factor) / factor;
    }
    case 'ABS':
      return Math.abs(nums[0] ?? 0);
    case 'SQRT':
      return (nums[0] ?? 0) < 0 ? '#ERROR!' : Math.sqrt(nums[0] ?? 0);
    default:
      return '#NAME?';
  }
}

export function computeRangeStats(keys: string[], cells: Record<string, SpreadsheetCell>): SpreadsheetRangeStats {
  const cache = new Map<string, number | string>();
  let count = 0;
  const nums: number[] = [];
  for (const key of keys) {
    const val = evaluateSheetCell(key, cells, new Set(), cache);
    if (val !== '') {
      count++;
      const n = toNumber(val);
      if (n !== null) nums.push(n);
    }
  }
  const sum = nums.reduce((a, b) => a + b, 0);
  return {
    count,
    numericCount: nums.length,
    sum,
    avg: nums.length ? sum / nums.length : 0,
    min: nums.length ? Math.min(...nums) : 0,
    max: nums.length ? Math.max(...nums) : 0,
  };
}

export function sheetToCsv(sheet: SpreadsheetSheet): string {
  const cache = new Map<string, number | string>();
  const lines: string[] = [];
  for (let r = 0; r < sheet.rows; r++) {
    const rowVals: string[] = [];
    for (let c = 0; c < sheet.cols; c++) {
      const val = String(evaluateSheetCell(makeCellKey(c, r), sheet.cells, new Set(), cache));
      rowVals.push(/[",\n]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val);
    }
    lines.push(rowVals.join(','));
  }
  return lines.join('\n');
}

/**
 * Shifts relative cell references inside a formula by (dCol, dRow) while preserving `$` absolute markers.
 * Example: shiftFormulaRefs('=SUM($A1:B2)+C$3', 1, 2) -> '=SUM($A3:C4)+D$3'
 */
export function shiftFormulaRefs(formula: string, dCol: number, dRow: number): string {
  if (!formula.trim().startsWith('=') || (dCol === 0 && dRow === 0)) return formula;
  return formula.replace(
    /(\$?)([A-Z]+)(\$?)(\d+)/gi,
    (match, absCol: string, colStr: string, absRow: string, rowStr: string) => {
      const colIdx = labelToColIndex(colStr);
      const rowIdx = Number(rowStr) - 1;
      if (colIdx < 0 || rowIdx < 0) return match;
      const nextCol = absCol ? colIdx : Math.max(0, colIdx + dCol);
      const nextRow = absRow ? rowIdx : Math.max(0, rowIdx + dRow);
      return `${absCol}${colIndexToLabel(nextCol)}${absRow}${nextRow + 1}`;
    }
  );
}

export function rangeToTsv(
  minCol: number,
  maxCol: number,
  minRow: number,
  maxRow: number,
  sheet: SpreadsheetSheet
): string {
  const cache = new Map<string, number | string>();
  const lines: string[] = [];
  for (let r = minRow; r <= maxRow; r++) {
    const cols: string[] = [];
    for (let c = minCol; c <= maxCol; c++) {
      const val = String(evaluateSheetCell(makeCellKey(c, r), sheet.cells, new Set(), cache));
      cols.push(val.replace(/[\t\r\n]+/g, ' '));
    }
    lines.push(cols.join('\t'));
  }
  return lines.join('\n');
}

export function parseTsv(tsv: string): string[][] {
  return tsv
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n$/, '')
    .split('\n')
    .map(line => line.split('\t'));
}
