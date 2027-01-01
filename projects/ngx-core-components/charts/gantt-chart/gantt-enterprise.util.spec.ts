import {
  computeBaselineVariance,
  createOptimisticGanttSaver,
  suggestResourceLeveling,
  type LevelableTask,
} from './gantt-enterprise.util';

describe('Gantt enterprise planning utilities', () => {
  it('detects over-allocation and proposes deterministic shifts under priority policy', () => {
    const tasks: LevelableTask[] = [
      {
        id: 't1',
        name: 'API',
        start: new Date(2026, 4, 1),
        end: new Date(2026, 4, 4),
        assigneeId: 'dev-1',
        allocationPct: 100,
        priority: 10,
      },
      {
        id: 't2',
        name: 'Docs',
        start: new Date(2026, 4, 1),
        end: new Date(2026, 4, 3),
        assigneeId: 'dev-1',
        allocationPct: 100,
        priority: 1,
      },
    ];

    const result = suggestResourceLeveling(tasks, { policy: 'priority', maxAllocationPct: 100 });
    expect(result.unresolvedCount).toBe(0);
    expect(result.shifts.length).toBe(1);
    expect(result.shifts[0].taskId).toBe('t2');
    expect(result.shifts[0].shiftDays).toBe(3);
  });

  it('computes baseline variance and rolls back on rejected optimistic saves', async () => {
    const tasks: LevelableTask[] = [
      {
        id: 'a',
        name: 'A',
        start: new Date(2026, 4, 1),
        end: new Date(2026, 4, 6),
        baselineStart: new Date(2026, 4, 1),
        baselineEnd: new Date(2026, 4, 4),
      },
    ];
    const variance = computeBaselineVariance(tasks);
    expect(variance[0].endVarianceDays).toBe(2);
    expect(variance[0].status).toBe('behind');

    const rejecting = createOptimisticGanttSaver<LevelableTask>({
      saveTask: async () => {
        throw new Error('409 Conflict');
      },
    });
    const failed = await rejecting.commit(tasks, { ...tasks[0], name: 'Updated' });
    expect(failed.ok).toBeFalse();
    expect(failed.tasks[0].name).toBe('A');

    const accepting = createOptimisticGanttSaver<LevelableTask>({
      saveTask: async t => t,
    });
    const ok = await accepting.commit(tasks, { ...tasks[0], name: 'Accepted' });
    expect(ok.ok).toBeTrue();
    expect(ok.tasks[0].name).toBe('Accepted');
  });
});
