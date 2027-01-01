import type { SchedulerEvent } from './models';

export type SchedulerEditScope = 'single' | 'series' | 'this-and-future';

export interface SchedulerConflict {
  resourceId: string | null;
  eventAId: string;
  eventBId: string;
  overlapStart: Date;
  overlapEnd: Date;
}

/**
 * Applies an edit to a recurring or standalone Scheduler event according to scope:
 * - `'single'`: adds `occurrenceDate` to `exdates` and inserts a detached override event.
 * - `'this-and-future'`: truncates the original series via `until` (day before) and appends a new series.
 * - `'series'`: updates the entire event definition in place.
 */
export function applyRecurringEdit(
  events: SchedulerEvent[],
  targetId: string,
  scope: SchedulerEditScope,
  occurrenceStart: Date,
  patch: Partial<SchedulerEvent>
): SchedulerEvent[] {
  const idx = events.findIndex(e => e.id === targetId);
  if (idx === -1) return events;
  const orig = events[idx];

  if (scope === 'series' || !orig.recurrence) {
    return events.map((e, i) => (i === idx ? { ...e, ...patch, id: orig.id } : e));
  }

  if (scope === 'single') {
    const exDay = new Date(occurrenceStart.getFullYear(), occurrenceStart.getMonth(), occurrenceStart.getDate());
    const existingExdates = orig.recurrence.exdates ?? [];
    const updatedSeries: SchedulerEvent = {
      ...orig,
      recurrence: { ...orig.recurrence, exdates: [...existingExdates, exDay] },
    };
    const duration = orig.end.getTime() - orig.start.getTime();
    const detached: SchedulerEvent = {
      ...orig,
      ...patch,
      id: `${orig.id}-ov-${exDay.getFullYear()}${String(exDay.getMonth() + 1).padStart(2, '0')}${String(exDay.getDate()).padStart(2, '0')}`,
      recurrence: undefined,
      start: patch.start ?? new Date(occurrenceStart),
      end: patch.end ?? new Date(occurrenceStart.getTime() + duration),
    };
    return [...events.slice(0, idx), updatedSeries, detached, ...events.slice(idx + 1)];
  }

  // 'this-and-future'
  const cutoff = new Date(
    occurrenceStart.getFullYear(),
    occurrenceStart.getMonth(),
    occurrenceStart.getDate() - 1,
    23,
    59,
    59,
    999
  );
  const truncated: SchedulerEvent = {
    ...orig,
    recurrence: { ...orig.recurrence, until: cutoff },
  };
  const duration = orig.end.getTime() - orig.start.getTime();
  const nextStart = patch.start ?? new Date(occurrenceStart);
  const splitSeries: SchedulerEvent = {
    ...orig,
    ...patch,
    id: `${orig.id}-split-${nextStart.getTime()}`,
    start: nextStart,
    end: patch.end ?? new Date(nextStart.getTime() + duration),
    recurrence: patch.recurrence ?? { ...orig.recurrence },
  };
  return [...events.slice(0, idx), truncated, splitSeries, ...events.slice(idx + 1)];
}

/** Detects overlapping event pairs grouped by `resourceId` (or `null` for unassigned). */
export function detectSchedulerConflicts(events: SchedulerEvent[]): SchedulerConflict[] {
  const byResource = new Map<string, SchedulerEvent[]>();
  for (const ev of events) {
    const key = ev.resourceId ?? '__unassigned__';
    const bucket = byResource.get(key) ?? [];
    bucket.push(ev);
    byResource.set(key, bucket);
  }

  const conflicts: SchedulerConflict[] = [];
  for (const [key, list] of byResource) {
    const sorted = [...list].sort((a, b) => a.start.getTime() - b.start.getTime());
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        if (b.start.getTime() >= a.end.getTime()) break;
        conflicts.push({
          resourceId: key === '__unassigned__' ? null : key,
          eventAId: a.id,
          eventBId: b.id,
          overlapStart: new Date(Math.max(a.start.getTime(), b.start.getTime())),
          overlapEnd: new Date(Math.min(a.end.getTime(), b.end.getTime())),
        });
      }
    }
  }
  return conflicts;
}

/**
 * Formats an instant into wall-clock parts (`year, month, day, hour, minute`)
 * inside the specified IANA timezone using `Intl.DateTimeFormat`.
 */
export function toWallClockInZone(
  instant: Date,
  timeZone: string
): { year: number; month: number; day: number; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const pick = (type: string) => Number(parts.find(p => p.type === type)?.value ?? 0);
  return {
    year: pick('year'),
    month: pick('month'),
    day: pick('day'),
    hour: pick('hour'),
    minute: pick('minute'),
  };
}
