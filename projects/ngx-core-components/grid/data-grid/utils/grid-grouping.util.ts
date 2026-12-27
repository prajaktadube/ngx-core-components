import type { GridColumnDef, GridFlatGroupRow, GridMultiGroupNode } from '../models';
import { computeExtendedAggregate, ExtendedAggregateFn } from './grid-formula.util';

/**
 * Recursively group rows across any number of fields (multi-level row grouping).
 */
export function buildMultiLevelGroups<T extends object>(
  rows: T[],
  fields: string[],
  columns: GridColumnDef<T>[],
  getCellValue: (row: T, field: string) => unknown,
  level = 0,
  parentKey = ''
): GridMultiGroupNode<T>[] {
  if (!fields.length || !rows.length) return [];
  const field = fields[0];
  const rest = fields.slice(1);
  const buckets = new Map<string, { value: unknown; items: T[] }>();

  for (const row of rows) {
    const raw = getCellValue(row, field);
    const label = raw === null || raw === undefined || raw === '' ? '(Blank)' : String(raw);
    const existing = buckets.get(label);
    if (existing) existing.items.push(row);
    else buckets.set(label, { value: label, items: [row] });
  }

  const aggCols = columns.filter(c => !!c.aggregation);
  const nodes: GridMultiGroupNode<T>[] = [];
  for (const [label, bucket] of buckets.entries()) {
    const key = parentKey ? `${parentKey}::${field}=${label}` : `${field}=${label}`;
    const aggregates: Record<string, number | string> = {};
    for (const col of aggCols) {
      aggregates[col.field] = computeExtendedAggregate(
        bucket.items,
        col.field,
        col.aggregation as ExtendedAggregateFn,
        { weightField: col.weightField, percentileTarget: col.percentileTarget }
      );
    }
    const subGroups = rest.length
      ? buildMultiLevelGroups(bucket.items, rest, columns, getCellValue, level + 1, key)
      : [];
    nodes.push({
      key,
      field,
      value: label,
      level,
      count: bucket.items.length,
      items: bucket.items,
      subGroups,
      aggregates,
    });
  }
  return nodes;
}

/**
 * Flatten multi-level group tree into renderable table rows respecting expanded state.
 */
export function flattenGroupNodes<T extends object>(
  nodes: GridMultiGroupNode<T>[],
  collapsedKeys: ReadonlySet<string>
): GridFlatGroupRow<T>[] {
  const out: GridFlatGroupRow<T>[] = [];
  let dataIndex = 0;

  const walk = (list: GridMultiGroupNode<T>[]) => {
    for (const node of list) {
      out.push({ kind: 'group', groupKey: node.key, level: node.level, group: node });
      if (collapsedKeys.has(node.key)) continue;
      if (node.subGroups.length > 0) {
        walk(node.subGroups);
      } else {
        for (const item of node.items) {
          out.push({ kind: 'data', groupKey: node.key, level: node.level + 1, row: item, dataIndex: dataIndex++ });
        }
      }
    }
  };
  walk(nodes);
  return out;
}

export function collectAllGroupKeys<T extends object>(nodes: GridMultiGroupNode<T>[]): string[] {
  const keys: string[] = [];
  const walk = (list: GridMultiGroupNode<T>[]) => {
    for (const n of list) {
      keys.push(n.key);
      if (n.subGroups.length) walk(n.subGroups);
    }
  };
  walk(nodes);
  return keys;
}
