type Token =
  | { type: 'number'; value: number }
  | { type: 'string'; value: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let str = '';
      while (i < expr.length && expr[i] !== quote) {
        if (expr[i] === '\\' && i + 1 < expr.length) {
          i++;
        }
        str += expr[i++];
      }
      if (expr[i] === quote) i++;
      tokens.push({ type: 'string', value: str });
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i++];
      }
      const parsed = Number(numStr);
      tokens.push({ type: 'number', value: Number.isFinite(parsed) ? parsed : 0 });
      continue;
    }
    if ('+-*/%'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[A-Za-z0-9_$.]/.test(expr[i])) {
        ident += expr[i++];
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }
    i++;
  }
  return tokens;
}

function resolveIdentifier(name: string, state: Readonly<Record<string, unknown>>): unknown {
  if (name === 'true') return true;
  if (name === 'false') return false;
  if (Object.prototype.hasOwnProperty.call(state, name)) {
    return state[name];
  }
  const parts = name.split('.');
  let current: unknown = state;
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    if (Array.isArray(current) && part === 'length') {
      current = current.length;
      continue;
    }
    if (typeof current === 'object' && Object.prototype.hasOwnProperty.call(current, part)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function flattenNumbers(args: unknown[]): number[] {
  const nums: number[] = [];
  for (const arg of args) {
    if (Array.isArray(arg)) {
      for (const item of arg) {
        if (item !== null && item !== undefined && item !== '') {
          nums.push(toNumber(item));
        }
      }
    } else if (arg !== null && arg !== undefined && arg !== '') {
      nums.push(toNumber(arg));
    }
  }
  return nums;
}

function callFormulaFn(name: string, args: unknown[]): unknown {
  switch (name.toUpperCase()) {
    case 'SUM':
      return flattenNumbers(args).reduce((acc, n) => acc + n, 0);
    case 'AVG': {
      const nums = flattenNumbers(args);
      return nums.length ? nums.reduce((acc, n) => acc + n, 0) / nums.length : 0;
    }
    case 'MIN': {
      const nums = flattenNumbers(args);
      return nums.length ? Math.min(...nums) : 0;
    }
    case 'MAX': {
      const nums = flattenNumbers(args);
      return nums.length ? Math.max(...nums) : 0;
    }
    case 'ROUND': {
      const val = toNumber(args[0]);
      const digits = Math.max(0, Math.min(8, Math.trunc(toNumber(args[1] ?? 0))));
      const factor = Math.pow(10, digits);
      return Math.round(val * factor) / factor;
    }
    case 'COUNT':
      return Array.isArray(args[0])
        ? args[0].length
        : args.filter(a => a !== null && a !== undefined && a !== '').length;
    case 'CONCAT':
      return args.map(a => (a === null || a === undefined ? '' : String(a))).join('');
    default:
      return 0;
  }
}

/**
 * CSP-safe expression evaluator for computed FormBuilder fields (zero `eval` / `Function`).
 */
export function evaluateFormFormula(formula: string, state: Readonly<Record<string, unknown>>): unknown {
  const tokens = tokenize(formula.trim());
  if (tokens.length === 0) return '';
  let cursor = 0;

  const peek = (): Token | undefined => tokens[cursor];
  const consume = (): Token | undefined => tokens[cursor++];
  const peekIsOp = (...ops: string[]): boolean => {
    const tok = peek();
    return tok?.type === 'op' && ops.includes(tok.value);
  };
  const peekIsParen = (p: '(' | ')'): boolean => {
    const tok = peek();
    return tok?.type === 'paren' && tok.value === p;
  };

  const parseExpr = (): unknown => parseAddSub();

  const parseAddSub = (): unknown => {
    let left = parseMulDiv();
    while (peekIsOp('+', '-')) {
      const tok = consume();
      const op = tok?.type === 'op' ? tok.value : '+';
      const right = parseMulDiv();
      if (op === '+' && (typeof left === 'string' || typeof right === 'string')) {
        left = `${left ?? ''}${right ?? ''}`;
      } else {
        left = op === '+' ? toNumber(left) + toNumber(right) : toNumber(left) - toNumber(right);
      }
    }
    return left;
  };

  const parseMulDiv = (): unknown => {
    let left = parseUnary();
    while (peekIsOp('*', '/', '%')) {
      const tok = consume();
      const op = tok?.type === 'op' ? tok.value : '*';
      const right = toNumber(parseUnary());
      if (op === '*') left = toNumber(left) * right;
      else if (op === '/') left = right === 0 ? 0 : toNumber(left) / right;
      else left = right === 0 ? 0 : toNumber(left) % right;
    }
    return left;
  };

  const parseUnary = (): unknown => {
    if (peekIsOp('-')) {
      consume();
      return -toNumber(parseUnary());
    }
    if (peekIsOp('+')) {
      consume();
      return toNumber(parseUnary());
    }
    return parsePrimary();
  };

  const parsePrimary = (): unknown => {
    const t = consume();
    if (!t) return 0;
    if (t.type === 'number' || t.type === 'string') return t.value;
    if (t.type === 'paren' && t.value === '(') {
      const inner = parseExpr();
      if (peekIsParen(')')) consume();
      return inner;
    }
    if (t.type === 'ident') {
      if (peekIsParen('(')) {
        consume();
        const args: unknown[] = [];
        while (peek() && !peekIsParen(')')) {
          args.push(parseExpr());
          if (peek()?.type === 'comma') consume();
        }
        if (peekIsParen(')')) consume();
        return callFormulaFn(t.value, args);
      }
      return resolveIdentifier(t.value, state);
    }
    return 0;
  };

  return parseExpr();
}
