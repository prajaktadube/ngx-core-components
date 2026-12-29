import { DependencyType, GanttCalendarConfig, GanttDependency, GanttTask } from '../models';
import {
  addWorkingDays,
  applyAutoSchedule,
  computeResourceWorkload,
  computeWbsMap,
  diffWorkingDays,
  ganttToCsv,
  ganttToJson,
  ganttToMsProjectXml,
  isWorkingDay,
  rollupSummaryTasks,
  wouldCreateDependencyCycle,
} from './gantt-schedule.util';

const task = (overrides: Partial<GanttTask> & Pick<GanttTask, 'id' | 'name' | 'start' | 'end'>): GanttTask => ({
  progress: 0,
  parentId: null,
  collapsed: false,
  isMilestone: false,
  ...overrides,
});

describe('gantt-schedule.util', () => {
  const calendar: GanttCalendarConfig = {
    workingDays: [1, 2, 3, 4, 5],
    holidays: ['2026-01-05'], // Monday holiday
  };

  it('respects working weekdays and holidays', () => {
    expect(isWorkingDay(new Date(2026, 0, 2), calendar)).toBeTrue(); // Friday
    expect(isWorkingDay(new Date(2026, 0, 3), calendar)).toBeFalse(); // Saturday
    expect(isWorkingDay(new Date(2026, 0, 5), calendar)).toBeFalse(); // Holiday Monday
    // Friday Jan 2 + 1 working day skips Sat Jan 3, Sun Jan 4, Holiday Mon Jan 5 -> Tue Jan 6
    const next = addWorkingDays(new Date(2026, 0, 2), 1, calendar);
    expect(next.getDate()).toBe(6);
    expect(diffWorkingDays(new Date(2026, 0, 2), new Date(2026, 0, 7), calendar)).toBe(2);
  });

  it('detects dependency cycles accurately', () => {
    const deps: GanttDependency[] = [
      { fromId: 'a', toId: 'b', type: DependencyType.FinishToStart },
      { fromId: 'b', toId: 'c', type: DependencyType.FinishToStart },
    ];
    expect(wouldCreateDependencyCycle(deps, 'c', 'a')).toBeTrue();
    expect(wouldCreateDependencyCycle(deps, 'a', 'a')).toBeTrue();
    expect(wouldCreateDependencyCycle(deps, 'a', 'c')).toBeFalse();
  });

  it('computes WBS hierarchy codes and rolls up summary tasks', () => {
    const tasks: GanttTask[] = [
      task({ id: 'p1', name: 'Phase 1', start: new Date(2026, 0, 1), end: new Date(2026, 0, 2), progress: 0 }),
      task({
        id: 'c1',
        name: 'Task 1',
        parentId: 'p1',
        start: new Date(2026, 0, 5),
        end: new Date(2026, 0, 7),
        progress: 100,
      }),
      task({
        id: 'c2',
        name: 'Task 2',
        parentId: 'p1',
        start: new Date(2026, 0, 7),
        end: new Date(2026, 0, 9),
        progress: 50,
      }),
      task({ id: 'p2', name: 'Phase 2', start: new Date(2026, 0, 12), end: new Date(2026, 0, 14) }),
    ];

    const wbs = computeWbsMap(tasks);
    expect(wbs.get('p1')).toBe('1');
    expect(wbs.get('c1')).toBe('1.1');
    expect(wbs.get('c2')).toBe('1.2');
    expect(wbs.get('p2')).toBe('2');

    const rolled = rollupSummaryTasks(tasks);
    const parent = rolled.find(t => t.id === 'p1')!;
    expect(parent.start.getDate()).toBe(5);
    expect(parent.end.getDate()).toBe(9);
    expect(parent.progress).toBe(75);
  });

  it('auto-schedules FS/SS/FF dependencies with lag days and constraints', () => {
    const tasks: GanttTask[] = [
      task({ id: 'a', name: 'Design', start: new Date(2026, 0, 6), end: new Date(2026, 0, 8) }),
      task({ id: 'b', name: 'Build', start: new Date(2026, 0, 6), end: new Date(2026, 0, 8) }),
      task({
        id: 'c',
        name: 'Launch',
        start: new Date(2026, 0, 6),
        end: new Date(2026, 0, 7),
        constraintType: 'SNET',
        constraintDate: new Date(2026, 0, 20),
      }),
    ];
    const deps: GanttDependency[] = [{ fromId: 'a', toId: 'b', type: DependencyType.FinishToStart, lagDays: 2 }];

    const scheduled = applyAutoSchedule(tasks, deps, calendar);
    const b = scheduled.find(t => t.id === 'b')!;
    const c = scheduled.find(t => t.id === 'c')!;
    // Thu Jan 8 + 2 working days -> Mon Jan 12
    expect(b.start.getDate()).toBe(12);
    expect(c.start.getDate()).toBe(20);
  });

  it('computes daily resource workload and detects over-allocation', () => {
    const tasks: GanttTask[] = [
      task({
        id: 't1',
        name: 'API',
        start: new Date(2026, 0, 6),
        end: new Date(2026, 0, 8),
        assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 70 }],
      }),
      task({
        id: 't2',
        name: 'UI',
        start: new Date(2026, 0, 7),
        end: new Date(2026, 0, 9),
        assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 60 }],
      }),
    ];
    const summary = computeResourceWorkload(tasks, new Date(2026, 0, 6), new Date(2026, 0, 9), calendar);
    expect(summary.length).toBe(1);
    expect(summary[0].peakAllocation).toBe(130);
    expect(summary[0].overAllocatedDays).toBe(2);
  });

  it('exports CSV (formula-safe), JSON, and escaped MS Project XML', () => {
    const tasks: GanttTask[] = [
      task({
        id: 't1',
        name: '=Plan & <Build>',
        start: new Date(2026, 0, 6),
        end: new Date(2026, 0, 9),
        progress: 40,
        notes: 'A & B',
      }),
    ];
    const csv = ganttToCsv(tasks, []);
    expect(csv).toContain(`"'=Plan & <Build>"`);

    const json = JSON.parse(ganttToJson(tasks, []));
    expect(json.tasks[0].start).toBe('2026-01-06');

    const xml = ganttToMsProjectXml(tasks, []);
    expect(xml).toContain('&amp;');
    expect(xml).toContain('&lt;Build&gt;');
  });

  it('shifts split-task segments when auto-schedule cascades a successor', () => {
    const tasks: GanttTask[] = [
      task({ id: 'a', name: 'Design', start: new Date(2026, 0, 6), end: new Date(2026, 0, 9) }),
      task({
        id: 'b',
        name: 'Build',
        start: new Date(2026, 0, 6),
        end: new Date(2026, 0, 10),
        segments: [
          { id: 's1', start: new Date(2026, 0, 6), end: new Date(2026, 0, 7) },
          { id: 's2', start: new Date(2026, 0, 8), end: new Date(2026, 0, 10) },
        ],
      }),
    ];
    const deps: GanttDependency[] = [{ fromId: 'a', toId: 'b', type: DependencyType.FinishToStart }];
    const scheduled = applyAutoSchedule(tasks, deps, calendar);
    const b = scheduled.find(t => t.id === 'b')!;
    const shiftMs = b.start.getTime() - new Date(2026, 0, 6).getTime();
    expect(shiftMs).toBeGreaterThan(0);
    expect(b.segments?.[0].start.getTime()).toBe(new Date(2026, 0, 6).getTime() + shiftMs);
    expect(b.segments?.[1].end.getTime()).toBe(new Date(2026, 0, 10).getTime() + shiftMs);
  });

  it('handles SS, FF, SF dependencies and FNLT, MSO, MFO constraints', () => {
    const tasks: GanttTask[] = [
      task({ id: 'p', name: 'Pred', start: new Date(2026, 0, 8), end: new Date(2026, 0, 12) }),
      task({ id: 'ss', name: 'SS', start: new Date(2026, 0, 6), end: new Date(2026, 0, 8) }),
      task({ id: 'ff', name: 'FF', start: new Date(2026, 0, 6), end: new Date(2026, 0, 7) }),
      task({
        id: 'fnlt',
        name: 'FNLT',
        start: new Date(2026, 0, 15),
        end: new Date(2026, 0, 20),
        constraintType: 'FNLT',
        constraintDate: new Date(2026, 0, 16),
      }),
      task({
        id: 'mso',
        name: 'MSO',
        start: new Date(2026, 0, 6),
        end: new Date(2026, 0, 8),
        constraintType: 'MSO',
        constraintDate: new Date(2026, 0, 14),
      }),
      task({
        id: 'mfo',
        name: 'MFO',
        start: new Date(2026, 0, 6),
        end: new Date(2026, 0, 8),
        constraintType: 'MFO',
        constraintDate: new Date(2026, 0, 22),
      }),
    ];
    const deps: GanttDependency[] = [
      { fromId: 'p', toId: 'ss', type: DependencyType.StartToStart },
      { fromId: 'p', toId: 'ff', type: DependencyType.FinishToFinish },
    ];
    const res = applyAutoSchedule(tasks, deps, calendar, true);
    expect(res.find(t => t.id === 'ss')!.start.getDate()).toBe(8);
    expect(res.find(t => t.id === 'ff')!.end.getDate()).toBe(12);
    expect(res.find(t => t.id === 'fnlt')!.end.getDate()).toBe(16);
    expect(res.find(t => t.id === 'mso')!.start.getDate()).toBe(14);
    expect(res.find(t => t.id === 'mfo')!.end.getDate()).toBe(22);
  });
});
