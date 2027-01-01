export interface LevelableTask {
  id: string;
  name: string;
  start: Date;
  end: Date;
  assigneeId?: string;
  allocationPct?: number;
  priority?: number;
  baselineStart?: Date;
  baselineEnd?: Date;
}

export type ResourceLevelingPolicy = 'priority' | 'shortest-first' | 'earliest-start';

export interface ResourceLevelingShift {
  taskId: string;
  assigneeId: string;
  oldStart: Date;
  newStart: Date;
  oldEnd: Date;
  newEnd: Date;
  shiftDays: number;
  reason: string;
}

export interface ResourceLevelingResult {
  shifts: ResourceLevelingShift[];
  unresolvedCount: number;
}

export interface BaselineVarianceRow {
  taskId: string;
  startVarianceDays: number;
  endVarianceDays: number;
  status: 'ahead' | 'on-track' | 'behind';
}

export interface GanttPersistenceAdapter<T extends { id: string }> {
  saveTask(task: T): Promise<T>;
}

export interface OptimisticGanttSaver<T extends { id: string }> {
  commit(tasks: T[], nextTask: T): Promise<{ ok: true; tasks: T[] } | { ok: false; tasks: T[]; error: unknown }>;
}

const DAY_MS = 86_400_000;

function utcDay(d: Date): number {
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

/**
 * Detects per-assignee over-allocation (> `maxAllocationPct`, default 100%)
 * and proposes deterministic forward shifts without mutating input tasks.
 */
export function suggestResourceLeveling(
  tasks: LevelableTask[],
  options?: { policy?: ResourceLevelingPolicy; maxAllocationPct?: number }
): ResourceLevelingResult {
  const policy: ResourceLevelingPolicy = options?.policy ?? 'priority';
  const maxPct = options?.maxAllocationPct ?? 100;
  const byAssignee = new Map<string, LevelableTask[]>();

  for (const t of tasks) {
    if (!t.assigneeId) continue;
    const bucket = byAssignee.get(t.assigneeId) ?? [];
    bucket.push(t);
    byAssignee.set(t.assigneeId, bucket);
  }

  const shifts: ResourceLevelingShift[] = [];
  let unresolvedCount = 0;

  for (const [assigneeId, group] of byAssignee) {
    const ordered = [...group].sort((a, b) => {
      if (policy === 'priority') return (b.priority ?? 0) - (a.priority ?? 0) || a.start.getTime() - b.start.getTime();
      if (policy === 'shortest-first') {
        const da = a.end.getTime() - a.start.getTime();
        const db = b.end.getTime() - b.start.getTime();
        return da - db || a.start.getTime() - b.start.getTime();
      }
      return a.start.getTime() - b.start.getTime();
    });

    const loadByDay = new Map<number, number>();
    for (const task of ordered) {
      const alloc = Math.max(0, task.allocationPct ?? 100);
      const durationDays = Math.max(1, utcDay(task.end) - utcDay(task.start));
      if (alloc > maxPct) {
        unresolvedCount++;
      }

      let candidateStart = utcDay(task.start);
      const originalStart = candidateStart;
      let attempts = 0;

      while (attempts < 365) {
        let overlaps = false;
        for (let d = candidateStart; d < candidateStart + durationDays; d++) {
          if ((loadByDay.get(d) ?? 0) + alloc > maxPct) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) break;
        candidateStart++;
        attempts++;
      }

      if (candidateStart !== originalStart && attempts < 365) {
        const shiftDays = candidateStart - originalStart;
        shifts.push({
          taskId: task.id,
          assigneeId,
          oldStart: task.start,
          oldEnd: task.end,
          newStart: new Date(task.start.getTime() + shiftDays * DAY_MS),
          newEnd: new Date(task.end.getTime() + shiftDays * DAY_MS),
          shiftDays,
          reason: `Over-allocated (>${maxPct}%) for ${assigneeId} under "${policy}" policy`,
        });
      } else if (attempts >= 365) {
        unresolvedCount++;
      }

      for (let d = candidateStart; d < candidateStart + durationDays; d++) {
        loadByDay.set(d, (loadByDay.get(d) ?? 0) + alloc);
      }
    }
  }

  return { shifts, unresolvedCount };
}

/** Computes baseline-vs-current schedule variance in calendar days. */
export function computeBaselineVariance(tasks: LevelableTask[]): BaselineVarianceRow[] {
  return tasks
    .filter(t => t.baselineStart && t.baselineEnd)
    .map(t => {
      const startVarianceDays = utcDay(t.start) - utcDay(t.baselineStart!);
      const endVarianceDays = utcDay(t.end) - utcDay(t.baselineEnd!);
      const status = endVarianceDays > 0 ? 'behind' : endVarianceDays < 0 ? 'ahead' : 'on-track';
      return { taskId: t.id, startVarianceDays, endVarianceDays, status };
    });
}

/**
 * Wraps a host `GanttPersistenceAdapter` with optimistic updates and automatic
 * rollback if the server rejects or throws a conflict error.
 */
export function createOptimisticGanttSaver<T extends { id: string }>(
  adapter: GanttPersistenceAdapter<T>
): OptimisticGanttSaver<T> {
  return {
    async commit(tasks: T[], nextTask: T) {
      const snapshot = tasks.slice();
      try {
        const saved = await adapter.saveTask(nextTask);
        return { ok: true, tasks: snapshot.map(t => (t.id === saved.id ? saved : t)) };
      } catch (error) {
        return { ok: false, tasks: snapshot, error };
      }
    },
  };
}
