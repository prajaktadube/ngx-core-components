export type DiffMode = 'text' | 'json';
export type DiffLayout = 'split' | 'unified';
export type DiffLineKind = 'equal' | 'add' | 'remove' | 'modify';

export interface DiffWordSpan {
  text: string;
  changed: boolean;
}

export interface DiffSplitRow {
  index: number;
  kind: DiffLineKind;
  oldLineNo: number | null;
  newLineNo: number | null;
  oldText: string;
  newText: string;
  oldSpans?: DiffWordSpan[];
  newSpans?: DiffWordSpan[];
  collapsedCount?: number;
}

export interface DiffUnifiedRow {
  index: number;
  kind: 'equal' | 'add' | 'remove' | 'fold';
  oldLineNo: number | null;
  newLineNo: number | null;
  text: string;
  spans?: DiffWordSpan[];
  collapsedCount?: number;
}

export interface DiffStats {
  added: number;
  removed: number;
  modified: number;
  unchanged: number;
}

export interface DiffJsonChange {
  path: string;
  kind: 'added' | 'removed' | 'changed';
  oldValue?: unknown;
  newValue?: unknown;
}

export interface DiffOptions {
  mode?: DiffMode;
  ignoreWhitespace?: boolean;
  ignoreCase?: boolean;
  sortJsonKeys?: boolean;
  contextLines?: number;
}

export interface DiffResult {
  splitRows: DiffSplitRow[];
  unifiedRows: DiffUnifiedRow[];
  stats: DiffStats;
  hunkRowIndices: number[];
  jsonChanges: DiffJsonChange[];
  jsonError?: string;
}

/** Recursively sort object keys so reordered JSON properties don't create noisy diffs. */
export function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function canonicalizeJson(
  raw: string,
  sortKeys = true
): { text: string; value: unknown; valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { text: '', value: undefined, valid: true };
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    const normalized = sortKeys ? sortKeysDeep(parsed) : parsed;
    return { text: JSON.stringify(normalized, null, 2), value: normalized, valid: true };
  } catch (err) {
    return {
      text: raw,
      value: undefined,
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    };
  }
}

export function computeJsonChanges(oldVal: unknown, newVal: unknown, basePath = '$'): DiffJsonChange[] {
  if (Object.is(oldVal, newVal)) return [];

  const oldIsArr = Array.isArray(oldVal);
  const newIsArr = Array.isArray(newVal);
  if (oldIsArr && newIsArr) {
    const changes: DiffJsonChange[] = [];
    const maxLen = Math.max(oldVal.length, newVal.length);
    for (let i = 0; i < maxLen; i++) {
      const itemPath = `${basePath}[${i}]`;
      if (i >= oldVal.length) {
        changes.push({ path: itemPath, kind: 'added', newValue: newVal[i] });
      } else if (i >= newVal.length) {
        changes.push({ path: itemPath, kind: 'removed', oldValue: oldVal[i] });
      } else {
        changes.push(...computeJsonChanges(oldVal[i], newVal[i], itemPath));
      }
    }
    return changes;
  }

  const oldIsObj = !!oldVal && typeof oldVal === 'object' && !oldIsArr;
  const newIsObj = !!newVal && typeof newVal === 'object' && !newIsArr;
  if (oldIsObj && newIsObj) {
    const a = oldVal as Record<string, unknown>;
    const b = newVal as Record<string, unknown>;
    const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).sort();
    const changes: DiffJsonChange[] = [];
    for (const k of keys) {
      const childPath = basePath === '$' ? k : `${basePath}.${k}`;
      const inA = Object.prototype.hasOwnProperty.call(a, k);
      const inB = Object.prototype.hasOwnProperty.call(b, k);
      if (!inA && inB) {
        changes.push({ path: childPath, kind: 'added', newValue: b[k] });
      } else if (inA && !inB) {
        changes.push({ path: childPath, kind: 'removed', oldValue: a[k] });
      } else {
        changes.push(...computeJsonChanges(a[k], b[k], childPath));
      }
    }
    return changes;
  }

  return [{ path: basePath, kind: 'changed', oldValue: oldVal, newValue: newVal }];
}

function normalizeLine(line: string, ignoreWhitespace: boolean, ignoreCase: boolean): string {
  let out = line;
  if (ignoreWhitespace) out = out.trim().replace(/\s+/g, ' ');
  if (ignoreCase) out = out.toLowerCase();
  return out;
}

function tokenizeWords(line: string): string[] {
  return line.match(/\w+|\s+|[^\w\s]+/g) ?? [];
}

/** Word-level LCS highlight for a modified line pair (bounded for very long lines). */
export function computeWordDiff(
  oldLine: string,
  newLine: string,
  ignoreCase = false
): { oldSpans: DiffWordSpan[]; newSpans: DiffWordSpan[] } {
  const a = tokenizeWords(oldLine);
  const b = tokenizeWords(newLine);
  if (a.length * b.length > 20000) {
    return {
      oldSpans: oldLine ? [{ text: oldLine, changed: true }] : [],
      newSpans: newLine ? [{ text: newLine, changed: true }] : [],
    };
  }
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    const ai = ignoreCase ? a[i].toLowerCase() : a[i];
    for (let j = n - 1; j >= 0; j--) {
      const bj = ignoreCase ? b[j].toLowerCase() : b[j];
      dp[i][j] = ai === bj ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const oldRaw: DiffWordSpan[] = [];
  const newRaw: DiffWordSpan[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    const ai = ignoreCase ? a[i].toLowerCase() : a[i];
    const bj = ignoreCase ? b[j].toLowerCase() : b[j];
    if (ai === bj) {
      oldRaw.push({ text: a[i], changed: false });
      newRaw.push({ text: b[j], changed: false });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      oldRaw.push({ text: a[i], changed: true });
      i++;
    } else {
      newRaw.push({ text: b[j], changed: true });
      j++;
    }
  }
  while (i < m) oldRaw.push({ text: a[i++], changed: true });
  while (j < n) newRaw.push({ text: b[j++], changed: true });

  const coalesce = (spans: DiffWordSpan[]): DiffWordSpan[] => {
    const out: DiffWordSpan[] = [];
    for (const s of spans) {
      if (!s.text) continue;
      const last = out[out.length - 1];
      if (last && last.changed === s.changed) {
        last.text += s.text;
      } else {
        out.push({ ...s });
      }
    }
    return out;
  };
  return { oldSpans: coalesce(oldRaw), newSpans: coalesce(newRaw) };
}

type RawOp =
  | { kind: 'equal'; oldIdx: number; newIdx: number }
  | { kind: 'remove'; oldIdx: number }
  | { kind: 'add'; newIdx: number };

function computeLineOps(oldNorm: string[], newNorm: string[]): RawOp[] {
  const m = oldNorm.length;
  const n = newNorm.length;
  // Common prefix & suffix trimming keeps large files fast
  let start = 0;
  while (start < m && start < n && oldNorm[start] === newNorm[start]) start++;
  let endM = m;
  let endN = n;
  while (endM > start && endN > start && oldNorm[endM - 1] === newNorm[endN - 1]) {
    endM--;
    endN--;
  }

  const ops: RawOp[] = [];
  for (let k = 0; k < start; k++) ops.push({ kind: 'equal', oldIdx: k, newIdx: k });

  const midM = endM - start;
  const midN = endN - start;
  if (midM * midN > 250000) {
    // Safety fallback for extremely large mismatched documents
    for (let k = start; k < endM; k++) ops.push({ kind: 'remove', oldIdx: k });
    for (let k = start; k < endN; k++) ops.push({ kind: 'add', newIdx: k });
  } else {
    const dp: number[][] = Array.from({ length: midM + 1 }, () => new Array<number>(midN + 1).fill(0));
    for (let i = midM - 1; i >= 0; i--) {
      for (let j = midN - 1; j >= 0; j--) {
        dp[i][j] =
          oldNorm[start + i] === newNorm[start + j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < midM && j < midN) {
      if (oldNorm[start + i] === newNorm[start + j]) {
        ops.push({ kind: 'equal', oldIdx: start + i, newIdx: start + j });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ kind: 'remove', oldIdx: start + i });
        i++;
      } else {
        ops.push({ kind: 'add', newIdx: start + j });
        j++;
      }
    }
    while (i < midM) ops.push({ kind: 'remove', oldIdx: start + i++ });
    while (j < midN) ops.push({ kind: 'add', newIdx: start + j++ });
  }

  for (let k = 0; k < m - endM; k++) {
    ops.push({ kind: 'equal', oldIdx: endM + k, newIdx: endN + k });
  }
  return ops;
}

function foldSplitRows(rows: DiffSplitRow[], contextLines: number): DiffSplitRow[] {
  if (contextLines < 0 || rows.length === 0) return rows;
  const keep = new Array<boolean>(rows.length).fill(false);
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].kind !== 'equal') {
      const lo = Math.max(0, i - contextLines);
      const hi = Math.min(rows.length - 1, i + contextLines);
      for (let k = lo; k <= hi; k++) keep[k] = true;
    }
  }
  if (!keep.some(Boolean)) return rows;

  const out: DiffSplitRow[] = [];
  let i = 0;
  while (i < rows.length) {
    if (keep[i]) {
      out.push({ ...rows[i], index: out.length });
      i++;
      continue;
    }
    let j = i;
    while (j < rows.length && !keep[j]) j++;
    const count = j - i;
    if (count === 1) {
      out.push({ ...rows[i], index: out.length });
    } else {
      out.push({
        index: out.length,
        kind: 'equal',
        oldLineNo: null,
        newLineNo: null,
        oldText: '',
        newText: '',
        collapsedCount: count,
      });
    }
    i = j;
  }
  return out;
}

function foldUnifiedRows(rows: DiffUnifiedRow[], contextLines: number): DiffUnifiedRow[] {
  if (contextLines < 0 || rows.length === 0) return rows;
  const keep = new Array<boolean>(rows.length).fill(false);
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].kind !== 'equal') {
      const lo = Math.max(0, i - contextLines);
      const hi = Math.min(rows.length - 1, i + contextLines);
      for (let k = lo; k <= hi; k++) keep[k] = true;
    }
  }
  if (!keep.some(Boolean)) return rows;

  const out: DiffUnifiedRow[] = [];
  let i = 0;
  while (i < rows.length) {
    if (keep[i]) {
      out.push({ ...rows[i], index: out.length });
      i++;
      continue;
    }
    let j = i;
    while (j < rows.length && !keep[j]) j++;
    const count = j - i;
    if (count === 1) {
      out.push({ ...rows[i], index: out.length });
    } else {
      out.push({
        index: out.length,
        kind: 'fold',
        oldLineNo: null,
        newLineNo: null,
        text: '',
        collapsedCount: count,
      });
    }
    i = j;
  }
  return out;
}

export function computeDiff(original: string, modified: string, options: DiffOptions = {}): DiffResult {
  const mode = options.mode ?? 'text';
  const ignoreWhitespace = options.ignoreWhitespace ?? false;
  const ignoreCase = options.ignoreCase ?? false;
  const sortJsonKeys = options.sortJsonKeys ?? true;
  const contextLines = options.contextLines ?? -1;

  let oldText = (original ?? '').replace(/\r\n/g, '\n');
  let newText = (modified ?? '').replace(/\r\n/g, '\n');
  let jsonChanges: DiffJsonChange[] = [];
  let jsonError: string | undefined;

  if (mode === 'json') {
    const a = canonicalizeJson(oldText, sortJsonKeys);
    const b = canonicalizeJson(newText, sortJsonKeys);
    if (!a.valid) {
      jsonError = `Original JSON: ${a.error}`;
    } else if (!b.valid) {
      jsonError = `Modified JSON: ${b.error}`;
    } else {
      oldText = a.text;
      newText = b.text;
      jsonChanges = computeJsonChanges(a.value, b.value);
    }
  }

  const oldLines = oldText.length === 0 ? [] : oldText.split('\n');
  const newLines = newText.length === 0 ? [] : newText.split('\n');
  const oldNorm = oldLines.map(l => normalizeLine(l, ignoreWhitespace, ignoreCase));
  const newNorm = newLines.map(l => normalizeLine(l, ignoreWhitespace, ignoreCase));

  const ops = computeLineOps(oldNorm, newNorm);

  const rawSplit: DiffSplitRow[] = [];
  const rawUnified: DiffUnifiedRow[] = [];
  const stats: DiffStats = { added: 0, removed: 0, modified: 0, unchanged: 0 };

  let i = 0;
  while (i < ops.length) {
    const op = ops[i];
    if (op.kind === 'equal') {
      stats.unchanged++;
      rawSplit.push({
        index: rawSplit.length,
        kind: 'equal',
        oldLineNo: op.oldIdx + 1,
        newLineNo: op.newIdx + 1,
        oldText: oldLines[op.oldIdx],
        newText: newLines[op.newIdx],
      });
      rawUnified.push({
        index: rawUnified.length,
        kind: 'equal',
        oldLineNo: op.oldIdx + 1,
        newLineNo: op.newIdx + 1,
        text: newLines[op.newIdx],
      });
      i++;
      continue;
    }

    // Collect contiguous remove/add block so paired lines become modify rows with word highlights
    const removes: number[] = [];
    const adds: number[] = [];
    while (i < ops.length && ops[i].kind !== 'equal') {
      const curr = ops[i];
      if (curr.kind === 'remove') removes.push(curr.oldIdx);
      else if (curr.kind === 'add') adds.push(curr.newIdx);
      i++;
    }

    const pairs = Math.min(removes.length, adds.length);
    for (let p = 0; p < pairs; p++) {
      const oIdx = removes[p];
      const nIdx = adds[p];
      const { oldSpans, newSpans } = computeWordDiff(oldLines[oIdx], newLines[nIdx], ignoreCase);
      stats.modified++;
      rawSplit.push({
        index: rawSplit.length,
        kind: 'modify',
        oldLineNo: oIdx + 1,
        newLineNo: nIdx + 1,
        oldText: oldLines[oIdx],
        newText: newLines[nIdx],
        oldSpans,
        newSpans,
      });
      rawUnified.push({
        index: rawUnified.length,
        kind: 'remove',
        oldLineNo: oIdx + 1,
        newLineNo: null,
        text: oldLines[oIdx],
        spans: oldSpans,
      });
      rawUnified.push({
        index: rawUnified.length,
        kind: 'add',
        oldLineNo: null,
        newLineNo: nIdx + 1,
        text: newLines[nIdx],
        spans: newSpans,
      });
    }
    for (let r = pairs; r < removes.length; r++) {
      const oIdx = removes[r];
      stats.removed++;
      rawSplit.push({
        index: rawSplit.length,
        kind: 'remove',
        oldLineNo: oIdx + 1,
        newLineNo: null,
        oldText: oldLines[oIdx],
        newText: '',
      });
      rawUnified.push({
        index: rawUnified.length,
        kind: 'remove',
        oldLineNo: oIdx + 1,
        newLineNo: null,
        text: oldLines[oIdx],
      });
    }
    for (let a = pairs; a < adds.length; a++) {
      const nIdx = adds[a];
      stats.added++;
      rawSplit.push({
        index: rawSplit.length,
        kind: 'add',
        oldLineNo: null,
        newLineNo: nIdx + 1,
        oldText: '',
        newText: newLines[nIdx],
      });
      rawUnified.push({
        index: rawUnified.length,
        kind: 'add',
        oldLineNo: null,
        newLineNo: nIdx + 1,
        text: newLines[nIdx],
      });
    }
  }

  const splitRows = foldSplitRows(rawSplit, contextLines);
  const unifiedRows = foldUnifiedRows(rawUnified, contextLines);

  const hunkRowIndices: number[] = [];
  for (let r = 0; r < splitRows.length; r++) {
    const isChanged = splitRows[r].kind !== 'equal';
    const prevChanged = r > 0 && splitRows[r - 1].kind !== 'equal';
    if (isChanged && !prevChanged) hunkRowIndices.push(r);
  }

  return { splitRows, unifiedRows, stats, hunkRowIndices, jsonChanges, jsonError };
}

export function buildUnifiedPatch(result: DiffResult, oldLabel = 'original', newLabel = 'modified'): string {
  const lines: string[] = [`--- ${oldLabel}`, `+++ ${newLabel}`];
  for (const row of result.unifiedRows) {
    if (row.kind === 'fold') {
      lines.push(`@@ ... ${row.collapsedCount ?? 0} unchanged lines ... @@`);
    } else if (row.kind === 'remove') {
      lines.push(`-${row.text}`);
    } else if (row.kind === 'add') {
      lines.push(`+${row.text}`);
    } else {
      lines.push(` ${row.text}`);
    }
  }
  return lines.join('\n');
}
