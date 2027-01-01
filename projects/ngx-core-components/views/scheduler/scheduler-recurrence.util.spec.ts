import { applyRecurringEdit, detectSchedulerConflicts, toWallClockInZone } from './scheduler-recurrence.util';
import type { SchedulerEvent } from './models';

describe('Scheduler recurrence, conflicts, and timezone helpers', () => {
  const baseSeries: SchedulerEvent = {
    id: 'standup',
    title: 'Daily Standup',
    start: new Date(2026, 2, 1, 9, 0),
    end: new Date(2026, 2, 1, 9, 30),
    resourceId: 'alice',
    recurrence: { frequency: 'daily', interval: 1 },
  };

  it('handles single, this-and-future, and series edit scopes cleanly', () => {
    const single = applyRecurringEdit([baseSeries], 'standup', 'single', new Date(2026, 2, 5, 9, 0), {
      title: 'Rescheduled Standup',
    });
    expect(single.length).toBe(2);
    expect(single[0].recurrence?.exdates?.length).toBe(1);
    expect(single[1].recurrence).toBeUndefined();
    expect(single[1].title).toBe('Rescheduled Standup');

    const split = applyRecurringEdit([baseSeries], 'standup', 'this-and-future', new Date(2026, 2, 10, 9, 0), {
      title: 'New Time Standup',
    });
    expect(split.length).toBe(2);
    expect(split[0].recurrence?.until?.getDate()).toBe(9);
    expect(split[1].title).toBe('New Time Standup');

    const all = applyRecurringEdit([baseSeries], 'standup', 'series', new Date(2026, 2, 5, 9, 0), {
      title: 'Team Sync',
    });
    expect(all.length).toBe(1);
    expect(all[0].title).toBe('Team Sync');
  });

  it('detects overlapping resource conflicts and ignores back-to-back events', () => {
    const events: SchedulerEvent[] = [
      { id: 'a', title: 'A', start: new Date(2026, 2, 1, 9, 0), end: new Date(2026, 2, 1, 10, 0), resourceId: 'r1' },
      { id: 'b', title: 'B', start: new Date(2026, 2, 1, 9, 30), end: new Date(2026, 2, 1, 10, 30), resourceId: 'r1' },
      { id: 'c', title: 'C', start: new Date(2026, 2, 1, 10, 30), end: new Date(2026, 2, 1, 11, 0), resourceId: 'r1' },
      { id: 'd', title: 'D', start: new Date(2026, 2, 1, 9, 0), end: new Date(2026, 2, 1, 10, 0), resourceId: 'r2' },
    ];
    const conflicts = detectSchedulerConflicts(events);
    expect(conflicts.length).toBe(1);
    expect(conflicts[0].eventAId).toBe('a');
    expect(conflicts[0].eventBId).toBe('b');
    expect(conflicts[0].resourceId).toBe('r1');
  });

  it('converts UTC instants accurately into IANA wall-clock parts across DST', () => {
    // 2026-03-08 06:30 UTC is 01:30 EST in America/New_York (before spring forward)
    const before = toWallClockInZone(new Date('2026-03-08T06:30:00Z'), 'America/New_York');
    expect(before.hour).toBe(1);
    expect(before.minute).toBe(30);
    // 2026-03-08 07:30 UTC is 03:30 EDT in America/New_York (after spring forward)
    const after = toWallClockInZone(new Date('2026-03-08T07:30:00Z'), 'America/New_York');
    expect(after.hour).toBe(3);
    expect(after.minute).toBe(30);
  });
});
