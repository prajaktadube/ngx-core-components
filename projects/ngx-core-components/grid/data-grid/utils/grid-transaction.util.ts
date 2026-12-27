import type { GridFlashDirection, GridRowTransaction } from '../models';

export interface TransactionResult<T> {
  rows: T[];
  flashes: Map<string, GridFlashDirection>;
  addedCount: number;
  updatedCount: number;
  removedCount: number;
}

function getRowIdentity<T extends object>(row: T, rowIdField: string): string {
  const val = (row as Record<string, unknown>)[rowIdField];
  return val == null ? '' : String(val);
}

/**
 * Apply high-frequency add/update/remove delta transactions without replacing untouched rows.
 * Also computes cell flash directions ('up' | 'down' | 'neutral') for changed fields.
 */
export function applyRowTransaction<T extends object>(
  current: T[],
  transaction: GridRowTransaction<T>,
  rowIdField = 'id'
): TransactionResult<T> {
  const next = [...current];
  const indexById = new Map<string, number>();
  next.forEach((row, idx) => {
    const id = getRowIdentity(row, rowIdField);
    if (id) indexById.set(id, idx);
  });

  const flashes = new Map<string, GridFlashDirection>();
  let removedCount = 0;
  let updatedCount = 0;
  let addedCount = 0;

  if (transaction.remove?.length) {
    const removeIds = new Set(transaction.remove.map(r => getRowIdentity(r, rowIdField)).filter(Boolean));
    for (let i = next.length - 1; i >= 0; i--) {
      const id = getRowIdentity(next[i], rowIdField);
      if ((id && removeIds.has(id)) || transaction.remove.includes(next[i])) {
        next.splice(i, 1);
        removedCount++;
      }
    }
    indexById.clear();
    next.forEach((row, idx) => {
      const id = getRowIdentity(row, rowIdField);
      if (id) indexById.set(id, idx);
    });
  }

  if (transaction.update?.length) {
    for (const incoming of transaction.update) {
      const id = getRowIdentity(incoming, rowIdField);
      const idx = id ? indexById.get(id) : -1;
      if (idx !== undefined && idx >= 0) {
        const prev = next[idx] as Record<string, unknown>;
        const curr = incoming as Record<string, unknown>;
        const merged = { ...prev, ...curr } as T;
        for (const key of Object.keys(curr)) {
          if (prev[key] !== curr[key]) {
            const pNum = Number(prev[key]);
            const cNum = Number(curr[key]);
            const dir: GridFlashDirection =
              Number.isFinite(pNum) && Number.isFinite(cNum) && prev[key] !== '' && curr[key] !== ''
                ? cNum > pNum
                  ? 'up'
                  : 'down'
                : 'neutral';
            flashes.set(`${id}::${key}`, dir);
          }
        }
        next[idx] = merged;
        updatedCount++;
      }
    }
  }

  if (transaction.add?.length) {
    const insertAt =
      transaction.addIndex !== undefined ? Math.max(0, Math.min(next.length, transaction.addIndex)) : next.length;
    next.splice(insertAt, 0, ...transaction.add);
    addedCount = transaction.add.length;
    for (const row of transaction.add) {
      const id = getRowIdentity(row, rowIdField);
      if (id) {
        for (const key of Object.keys(row as Record<string, unknown>)) {
          flashes.set(`${id}::${key}`, 'neutral');
        }
      }
    }
  }

  return { rows: next, flashes, addedCount, updatedCount, removedCount };
}
