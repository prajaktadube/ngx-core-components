/**
 * Pure BI aggregation, display-mode transformation, heatmap, and export helpers
 * for `PivotGridComponent`. Zero external dependencies.
 */

export type PivotAggregateFn = 'sum' | 'count' | 'avg' | 'min' | 'max' | 'median' | 'distinct' | 'custom';

export type PivotDisplayMode = 'value' | 'pct-row' | 'pct-col' | 'pct-total' | 'running-total' | 'diff-prev';

export type PivotSortMode = 'none' | 'label-asc' | 'label-desc' | 'total-asc' | 'total-desc';

export interface PivotValueDef {
  field: string;
  label?: string;
  aggregate?: PivotAggregateFn;
  customAggregate?: (items: Record<string, unknown>[]) => number | string;
  formatter?: (value: number | string) => string;
}

export interface PivotDrillDownEvent {
  rowKey: string;
  rowLabel: string;
  columnKey: string;
  columnLabel: string;
  valueDef: PivotValueDef;
  records: Record<string, unknown>[];
}

export function roundPivot(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computePivotAggregate(items: Record<string, unknown>[], value: PivotValueDef): number | string | null {
  if (!items.length) return null;
  const agg = value.aggregate ?? 'sum';
  if (agg === 'custom' && value.customAggregate) {
    return value.customAggregate(items);
  }
  if (agg === 'count') return items.length;
  if (agg === 'distinct') {
    const set = new Set<string>();
    for (const item of items) {
      const raw = item[value.field];
      set.add(raw == null || raw === '' ? '(Blank)' : String(raw));
    }
    return set.size;
  }

  const numbers = items.map(item => Number(item[value.field])).filter(n => Number.isFinite(n));
  if (!numbers.length) return null;

  switch (agg) {
    case 'avg':
      return roundPivot(numbers.reduce((s, n) => s + n, 0) / numbers.length);
    case 'min':
      return Math.min(...numbers);
    case 'max':
      return Math.max(...numbers);
    case 'median': {
      const sorted = [...numbers].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return roundPivot(sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]);
    }
    default:
      return roundPivot(numbers.reduce((s, n) => s + n, 0));
  }
}

export function transformDisplayValue(
  raw: number | null,
  mode: PivotDisplayMode,
  ctx: { rowTotal: number; colTotal: number; grandTotal: number; runningTotal: number; prevValue: number | null }
): number | null {
  if (raw === null) return mode === 'running-total' ? roundPivot(ctx.runningTotal) : null;
  switch (mode) {
    case 'pct-row':
      return ctx.rowTotal ? roundPivot((raw / ctx.rowTotal) * 100) : 0;
    case 'pct-col':
      return ctx.colTotal ? roundPivot((raw / ctx.colTotal) * 100) : 0;
    case 'pct-total':
      return ctx.grandTotal ? roundPivot((raw / ctx.grandTotal) * 100) : 0;
    case 'running-total':
      return roundPivot(ctx.runningTotal);
    case 'diff-prev':
      return ctx.prevValue === null ? 0 : roundPivot(raw - ctx.prevValue);
    default:
      return raw;
  }
}

export function formatPivotCell(
  val: number | string | null,
  mode: PivotDisplayMode,
  valueDef: PivotValueDef,
  emptyValue: string
): string {
  if (val === null || val === undefined || val === '') return emptyValue;
  if (typeof val === 'string') return val;
  if (mode === 'pct-row' || mode === 'pct-col' || mode === 'pct-total') {
    return `${val.toFixed(1)}%`;
  }
  if (mode === 'diff-prev') {
    return `${val > 0 ? '+' : ''}${val.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  }
  if (valueDef.formatter) return valueDef.formatter(val);
  return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function computeHeatmapColor(value: number | null, min: number, max: number, dark = false): string | null {
  if (value === null || !Number.isFinite(value)) return null;
  const span = max - min;
  if (span <= 0) return null;
  const ratio = Math.max(0, Math.min(1, (value - min) / span));
  if (dark) {
    const alpha = (0.08 + ratio * 0.45).toFixed(2);
    return `rgba(99, 102, 241, ${alpha})`;
  }
  const alpha = (0.05 + ratio * 0.36).toFixed(2);
  return `rgba(79, 70, 229, ${alpha})`;
}

export function pivotMatrixToCsv(headers: string[], rows: (string | number)[][]): string {
  const esc = (cell: string | number) => {
    const s = String(cell ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
}
