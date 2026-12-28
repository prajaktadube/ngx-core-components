import { DependencyType, GanttCalendarConfig, GanttDependency, GanttTask } from '../models';
import { addDays, startOfDay } from './date-utils';

const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5];

export interface GanttResourceDayLoad {
  dateKey: string;
  date: Date;
  allocation: number;
  overAllocated: boolean;
}

export interface GanttResourceSummary {
  id: string;
  name: string;
  color: string;
  days: GanttResourceDayLoad[];
  peakAllocation: number;
  overAllocatedDays: number;
}

export function formatIsoDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isWorkingDay(date: Date, calendar?: GanttCalendarConfig): boolean {
  const workingDays = calendar?.workingDays?.length ? calendar.workingDays : DEFAULT_WORKING_DAYS;
  if (!workingDays.includes(date.getDay())) return false;
  if (calendar?.holidays?.length) {
    return !calendar.holidays.includes(formatIsoDateKey(date));
  }
  return true;
}

export function snapToWorkingDay(date: Date, direction: 1 | -1, calendar?: GanttCalendarConfig): Date {
  let cursor = startOfDay(date);
  for (let guard = 0; guard < 366; guard++) {
    if (isWorkingDay(cursor, calendar)) return cursor;
    cursor = addDays(cursor, direction);
  }
  return cursor;
}

export function addWorkingDays(date: Date, workingDaysDelta: number, calendar?: GanttCalendarConfig): Date {
  let cursor = startOfDay(date);
  if (workingDaysDelta === 0) return cursor;
  const step: 1 | -1 = workingDaysDelta > 0 ? 1 : -1;
  let remaining = Math.abs(workingDaysDelta);
  let guard = 0;
  while (remaining > 0 && guard < 3660) {
    cursor = addDays(cursor, step);
    guard++;
    if (isWorkingDay(cursor, calendar)) {
      remaining--;
    }
  }
  return cursor;
}

export function diffWorkingDays(start: Date, end: Date, calendar?: GanttCalendarConfig): number {
  const s = startOfDay(start);
  const e = startOfDay(end);
  if (s.getTime() === e.getTime()) return 0;
  const forward = e > s;
  let cursor = forward ? s : e;
  const target = forward ? e : s;
  let count = 0;
  let guard = 0;
  while (cursor < target && guard < 3660) {
    cursor = addDays(cursor, 1);
    guard++;
    if (isWorkingDay(cursor, calendar)) count++;
  }
  return forward ? count : -count;
}

/** Checks whether adding `fromId -> toId` would introduce a dependency cycle. */
export function wouldCreateDependencyCycle(dependencies: GanttDependency[], fromId: string, toId: string): boolean {
  if (fromId === toId) return true;
  const adj = new Map<string, string[]>();
  for (const dep of dependencies) {
    const list = adj.get(dep.fromId) ?? [];
    list.push(dep.toId);
    adj.set(dep.fromId, list);
  }
  // Cycle exists iff `fromId` is reachable from `toId`.
  const visited = new Set<string>();
  const stack = [toId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === fromId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const next of adj.get(curr) ?? []) {
      stack.push(next);
    }
  }
  return false;
}

/** Compute Work Breakdown Structure codes ("1", "1.1", "1.2", "2", ...). */
export function computeWbsMap(tasks: GanttTask[]): Map<string, string> {
  const childrenByParent = new Map<string | null, GanttTask[]>();
  const ids = new Set(tasks.map(t => t.id));
  for (const task of tasks) {
    const parentKey = task.parentId && ids.has(task.parentId) ? task.parentId : null;
    const list = childrenByParent.get(parentKey) ?? [];
    list.push(task);
    childrenByParent.set(parentKey, list);
  }

  const wbs = new Map<string, string>();
  const visit = (parentId: string | null, prefix: string): void => {
    const kids = childrenByParent.get(parentId) ?? [];
    kids.forEach((child, idx) => {
      const code = prefix ? `${prefix}.${idx + 1}` : `${idx + 1}`;
      wbs.set(child.id, code);
      visit(child.id, code);
    });
  };
  visit(null, '');
  return wbs;
}

/**
 * Computes summary parent start, end, and duration-weighted progress bottom-up
 * from their descendant tasks. Returns cloned task objects with updated values.
 */
export function rollupSummaryTasks(tasks: GanttTask[]): GanttTask[] {
  const cloned = tasks.map(t => ({ ...t }));
  const byId = new Map(cloned.map(t => [t.id, t]));
  const childrenMap = new Map<string, GanttTask[]>();

  for (const task of cloned) {
    if (task.parentId && byId.has(task.parentId)) {
      const list = childrenMap.get(task.parentId) ?? [];
      list.push(task);
      childrenMap.set(task.parentId, list);
    }
  }

  const visited = new Set<string>();
  const rollupNode = (task: GanttTask): void => {
    if (visited.has(task.id)) return;
    visited.add(task.id);
    const children = childrenMap.get(task.id);
    if (!children?.length) return;
    for (const child of children) rollupNode(child);

    let minStart = children[0].start.getTime();
    let maxEnd = children[0].end.getTime();
    let totalDuration = 0;
    let weightedProgress = 0;

    for (const child of children) {
      const cs = child.start.getTime();
      const ce = child.end.getTime();
      if (cs < minStart) minStart = cs;
      if (ce > maxEnd) maxEnd = ce;
      const dur = Math.max(1, ce - cs);
      totalDuration += dur;
      weightedProgress += dur * (child.progress || 0);
    }

    task.start = new Date(minStart);
    task.end = new Date(maxEnd);
    task.progress = totalDuration > 0 ? Math.round(weightedProgress / totalDuration) : 0;
  };

  for (const task of cloned) rollupNode(task);
  return cloned;
}

/**
 * Applies constraint dates and forward-cascades dependent successor tasks
 * along `FS`, `SS`, `FF`, and `SF` links respecting `lagDays` and working-day calendars.
 */
export function applyAutoSchedule(
  tasks: GanttTask[],
  dependencies: GanttDependency[],
  calendar?: GanttCalendarConfig,
  rollupSummary = false
): GanttTask[] {
  const cloned = tasks.map(t => ({ ...t, start: new Date(t.start), end: new Date(t.end) }));
  const byId = new Map(cloned.map(t => [t.id, t]));
  const inDegree = new Map<string, number>();
  const outgoing = new Map<string, GanttDependency[]>();

  for (const t of cloned) {
    inDegree.set(t.id, 0);
    outgoing.set(t.id, []);
  }

  for (const dep of dependencies) {
    if (!byId.has(dep.fromId) || !byId.has(dep.toId) || dep.fromId === dep.toId) continue;
    outgoing.get(dep.fromId)!.push(dep);
    inDegree.set(dep.toId, (inDegree.get(dep.toId) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const applyConstraint = (task: GanttTask): void => {
    if (!task.constraintType || !task.constraintDate || task.constraintType === 'ASAP') return;
    const durationDays = Math.max(0, diffWorkingDays(task.start, task.end, calendar));
    const cDate = startOfDay(task.constraintDate);
    if (task.constraintType === 'SNET' && task.start < cDate) {
      task.start = snapToWorkingDay(cDate, 1, calendar);
      task.end = task.isMilestone ? new Date(task.start) : addWorkingDays(task.start, durationDays, calendar);
    } else if (task.constraintType === 'FNLT' && task.end > cDate) {
      task.end = snapToWorkingDay(cDate, -1, calendar);
      task.start = task.isMilestone ? new Date(task.end) : addWorkingDays(task.end, -durationDays, calendar);
    } else if (task.constraintType === 'MSO') {
      task.start = snapToWorkingDay(cDate, 1, calendar);
      task.end = task.isMilestone ? new Date(task.start) : addWorkingDays(task.start, durationDays, calendar);
    } else if (task.constraintType === 'MFO') {
      task.end = snapToWorkingDay(cDate, -1, calendar);
      task.start = task.isMilestone ? new Date(task.end) : addWorkingDays(task.end, -durationDays, calendar);
    }
  };

  const processed = new Set<string>();
  while (queue.length > 0) {
    const currId = queue.shift()!;
    if (processed.has(currId)) continue;
    processed.add(currId);
    const pred = byId.get(currId);
    if (!pred) continue;
    applyConstraint(pred);

    for (const dep of outgoing.get(currId) ?? []) {
      const succ = byId.get(dep.toId);
      if (!succ) continue;
      const lag = dep.lagDays ?? 0;
      const succDurationDays = Math.max(0, diffWorkingDays(succ.start, succ.end, calendar));

      const shiftSucc = (newStart: Date, newEnd: Date): void => {
        const deltaMs = newStart.getTime() - succ.start.getTime();
        succ.start = newStart;
        succ.end = newEnd;
        if (deltaMs !== 0 && succ.segments?.length) {
          succ.segments = succ.segments.map(seg => ({
            ...seg,
            start: new Date(seg.start.getTime() + deltaMs),
            end: new Date(seg.end.getTime() + deltaMs),
          }));
        }
        if (deltaMs !== 0 && succ.subtasks?.length) {
          succ.subtasks = succ.subtasks.map(sub => ({
            ...sub,
            start: new Date(sub.start.getTime() + deltaMs),
            end: new Date(sub.end.getTime() + deltaMs),
          }));
        }
      };

      if (dep.type === DependencyType.FinishToStart) {
        const minStart = lag === 0 ? snapToWorkingDay(pred.end, 1, calendar) : addWorkingDays(pred.end, lag, calendar);
        if (succ.start < minStart) {
          shiftSucc(
            minStart,
            succ.isMilestone ? new Date(minStart) : addWorkingDays(minStart, succDurationDays, calendar)
          );
        }
      } else if (dep.type === DependencyType.StartToStart) {
        const minStart =
          lag === 0 ? snapToWorkingDay(pred.start, 1, calendar) : addWorkingDays(pred.start, lag, calendar);
        if (succ.start < minStart) {
          shiftSucc(
            minStart,
            succ.isMilestone ? new Date(minStart) : addWorkingDays(minStart, succDurationDays, calendar)
          );
        }
      } else if (dep.type === DependencyType.FinishToFinish) {
        const minEnd = lag === 0 ? snapToWorkingDay(pred.end, 1, calendar) : addWorkingDays(pred.end, lag, calendar);
        if (succ.end < minEnd) {
          shiftSucc(succ.isMilestone ? new Date(minEnd) : addWorkingDays(minEnd, -succDurationDays, calendar), minEnd);
        }
      } else if (dep.type === DependencyType.StartToFinish) {
        const minEnd =
          lag === 0 ? snapToWorkingDay(pred.start, 1, calendar) : addWorkingDays(pred.start, lag, calendar);
        if (succ.end < minEnd) {
          shiftSucc(succ.isMilestone ? new Date(minEnd) : addWorkingDays(minEnd, -succDurationDays, calendar), minEnd);
        }
      }

      const nextDeg = (inDegree.get(dep.toId) ?? 1) - 1;
      inDegree.set(dep.toId, nextDeg);
      if (nextDeg <= 0) queue.push(dep.toId);
    }
  }

  // Apply constraints for any tasks not reached (e.g. inside cycles).
  for (const task of cloned) {
    if (!processed.has(task.id)) applyConstraint(task);
  }

  return rollupSummary ? rollupSummaryTasks(cloned) : cloned;
}

/** Computes per-resource daily utilization percentages across `[rangeStart, rangeEnd]`. */
export function computeResourceWorkload(
  tasks: GanttTask[],
  rangeStart: Date,
  rangeEnd: Date,
  calendar?: GanttCalendarConfig,
  maxDays = 90
): GanttResourceSummary[] {
  const start = startOfDay(rangeStart);
  const end = startOfDay(rangeEnd);
  const days: Date[] = [];
  let cursor = start;
  while (cursor <= end && days.length < maxDays) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }

  const map = new Map<string, { id: string; name: string; color: string; totals: Map<string, number> }>();
  const palette = ['#4f46e5', '#0284c7', '#059669', '#d97706', '#dc2626', '#7c3aed'];
  let colorIdx = 0;

  for (const task of tasks) {
    if (!task.assignees?.length || task.isMilestone) continue;
    const tStart = startOfDay(task.start).getTime();
    const tEnd = startOfDay(task.end).getTime();

    for (const person of task.assignees) {
      let entry = map.get(person.id);
      if (!entry) {
        entry = {
          id: person.id,
          name: person.name,
          color: person.color ?? palette[colorIdx++ % palette.length],
          totals: new Map<string, number>(),
        };
        map.set(person.id, entry);
      }
      const alloc = person.allocation ?? 100;
      for (const day of days) {
        if (!isWorkingDay(day, calendar)) continue;
        const ts = day.getTime();
        if (ts >= tStart && ts <= tEnd) {
          const key = formatIsoDateKey(day);
          entry.totals.set(key, (entry.totals.get(key) ?? 0) + alloc);
        }
      }
    }
  }

  return Array.from(map.values()).map(entry => {
    let peakAllocation = 0;
    let overAllocatedDays = 0;
    const dayLoads: GanttResourceDayLoad[] = days.map(day => {
      const dateKey = formatIsoDateKey(day);
      const allocation = entry.totals.get(dateKey) ?? 0;
      const overAllocated = allocation > 100;
      if (allocation > peakAllocation) peakAllocation = allocation;
      if (overAllocated) overAllocatedDays++;
      return { dateKey, date: day, allocation, overAllocated };
    });
    return {
      id: entry.id,
      name: entry.name,
      color: entry.color,
      days: dayLoads,
      peakAllocation,
      overAllocatedDays,
    };
  });
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function ganttToCsv(
  tasks: GanttTask[],
  dependencies: GanttDependency[] = [],
  wbsMap: Map<string, string> = computeWbsMap(tasks)
): string {
  const predsByTask = new Map<string, string[]>();
  for (const dep of dependencies) {
    const label = dep.lagDays
      ? `${dep.fromId}:${dep.type}${dep.lagDays > 0 ? '+' : ''}${dep.lagDays}d`
      : `${dep.fromId}:${dep.type}`;
    const list = predsByTask.get(dep.toId) ?? [];
    list.push(label);
    predsByTask.set(dep.toId, list);
  }
  const header = [
    'WBS',
    'ID',
    'Name',
    'Start',
    'End',
    'Progress',
    'Milestone',
    'ParentId',
    'Assignees',
    'Constraint',
    'Deadline',
    'Predecessors',
  ];
  const rows = tasks.map(t => [
    wbsMap.get(t.id) ?? '',
    t.id,
    t.name,
    formatIsoDateKey(t.start),
    formatIsoDateKey(t.end),
    t.progress,
    t.isMilestone ? 'Yes' : 'No',
    t.parentId ?? '',
    (t.assignees ?? []).map(a => `${a.name} (${a.allocation ?? 100}%)`).join('; '),
    t.constraintType ?? 'ASAP',
    t.deadline ? formatIsoDateKey(t.deadline) : '',
    (predsByTask.get(t.id) ?? []).join('; '),
  ]);
  return [header, ...rows].map(row => row.map(escapeCsvCell).join(',')).join('\n');
}

export function ganttToJson(tasks: GanttTask[], dependencies: GanttDependency[] = []): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      tasks: tasks.map(t => ({
        ...t,
        start: formatIsoDateKey(t.start),
        end: formatIsoDateKey(t.end),
        constraintDate: t.constraintDate ? formatIsoDateKey(t.constraintDate) : undefined,
        deadline: t.deadline ? formatIsoDateKey(t.deadline) : undefined,
      })),
      dependencies,
    },
    null,
    2
  );
}

export function ganttToMsProjectXml(tasks: GanttTask[], dependencies: GanttDependency[] = []): string {
  const uidById = new Map<string, number>();
  tasks.forEach((t, idx) => uidById.set(t.id, idx + 1));
  const wbsMap = computeWbsMap(tasks);

  const predsByTask = new Map<string, GanttDependency[]>();
  for (const dep of dependencies) {
    const list = predsByTask.get(dep.toId) ?? [];
    list.push(dep);
    predsByTask.set(dep.toId, list);
  }

  const typeCode = (t: DependencyType): number => {
    switch (t) {
      case DependencyType.FinishToFinish:
        return 0;
      case DependencyType.FinishToStart:
        return 1;
      case DependencyType.StartToFinish:
        return 2;
      case DependencyType.StartToStart:
        return 3;
      default:
        return 1;
    }
  };

  const taskXml = tasks
    .map(t => {
      const uid = uidById.get(t.id) ?? 0;
      const wbs = wbsMap.get(t.id) ?? '';
      const outlineLevel = wbs ? wbs.split('.').length : 1;
      const linksXml = (predsByTask.get(t.id) ?? [])
        .map(dep => {
          const predUid = uidById.get(dep.fromId);
          if (!predUid) return '';
          return `      <PredecessorLink><PredecessorUID>${predUid}</PredecessorUID><Type>${typeCode(dep.type)}</Type><LinkLag>${(dep.lagDays ?? 0) * 4800}</LinkLag></PredecessorLink>`;
        })
        .filter(Boolean)
        .join('\n');
      return [
        '    <Task>',
        `      <UID>${uid}</UID>`,
        `      <ID>${uid}</ID>`,
        `      <Name>${escapeXml(t.name)}</Name>`,
        `      <WBS>${escapeXml(wbs)}</WBS>`,
        `      <OutlineLevel>${outlineLevel}</OutlineLevel>`,
        `      <Start>${formatIsoDateKey(t.start)}T09:00:00</Start>`,
        `      <Finish>${formatIsoDateKey(t.end)}T17:00:00</Finish>`,
        `      <PercentComplete>${Math.max(0, Math.min(100, Math.round(t.progress)))}</PercentComplete>`,
        `      <Milestone>${t.isMilestone ? 1 : 0}</Milestone>`,
        t.notes ? `      <Notes>${escapeXml(t.notes)}</Notes>` : '',
        linksXml,
        '    </Task>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Project xmlns="http://schemas.microsoft.com/project">',
    '  <Tasks>',
    taskXml,
    '  </Tasks>',
    '</Project>',
  ].join('\n');
}
