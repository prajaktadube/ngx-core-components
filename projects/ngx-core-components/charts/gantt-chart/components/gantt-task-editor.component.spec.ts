import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GanttTaskEditorComponent } from './gantt-task-editor.component';
import type { GanttTask } from '../models';

describe('GanttTaskEditorComponent', () => {
  const baseTask: GanttTask = {
    id: 't1',
    name: 'Build API',
    start: new Date(2026, 0, 5),
    end: new Date(2026, 0, 9),
    progress: 120,
    parentId: null,
    collapsed: false,
    isMilestone: false,
    constraintType: 'SNET',
    constraintDate: new Date(2026, 0, 5),
    deadline: new Date(2026, 0, 12),
    assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 80, color: '#0ea5e9' }],
    notes: 'Ship v1',
  };

  let fixture: ComponentFixture<GanttTaskEditorComponent>;
  let comp: GanttTaskEditorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GanttTaskEditorComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(GanttTaskEditorComponent);
    comp = fixture.componentInstance;
  });

  it('populates fields from task input and emits saved task with clamped dates/progress', () => {
    fixture.componentRef.setInput('task', baseTask);
    fixture.detectChanges();

    expect(comp.name).toBe('Build API');
    expect(comp.progress).toBe(100);
    expect(comp.assigneeName).toBe('Alice Chen');

    let savedTask: GanttTask | null = null;
    comp.saved.subscribe(t => (savedTask = t));

    comp.name = '  Updated API  ';
    comp.startStr = '2026-01-10';
    comp.endStr = '2026-01-08'; // before start -> clamps to start
    comp.progress = -5;
    comp.submit();

    expect(savedTask).not.toBeNull();
    expect(savedTask!.name).toBe('Updated API');
    expect(savedTask!.end.getDate()).toBe(10);
    expect(savedTask!.progress).toBe(0);
    expect(savedTask!.assignees?.[0].id).toBe('alice');
  });

  it('handles milestone mode, ASAP clearing constraintDate, blank assignee, and Escape cancel', () => {
    fixture.componentRef.setInput('task', { ...baseTask, assignees: undefined, constraintType: undefined });
    fixture.componentRef.setInput('isNew', true);
    fixture.detectChanges();

    let cancelledCount = 0;
    comp.cancelled.subscribe(() => cancelledCount++);
    comp.onEscape();
    expect(cancelledCount).toBe(1);

    let savedTask: GanttTask | null = null;
    comp.saved.subscribe(t => (savedTask = t));
    comp.isMilestone = true;
    comp.constraintType = 'ASAP';
    comp.deadlineStr = '';
    comp.assigneeName = 'Bob Patel';
    comp.assigneeAllocation = 0;
    comp.notes = '   ';
    comp.startStr = 'bad-date';
    comp.submit();

    expect(savedTask!.isMilestone).toBeTrue();
    expect(savedTask!.constraintDate).toBeUndefined();
    expect(savedTask!.deadline).toBeUndefined();
    expect(savedTask!.assignees?.[0].id).toBe('bob-patel');
    expect(savedTask!.assignees?.[0].allocation).toBe(100);
    expect(savedTask!.notes).toBeUndefined();
  });

  it('does not emit when task is null or name is blank', () => {
    let emitted = false;
    comp.saved.subscribe(() => (emitted = true));
    comp.submit();
    comp.onEscape();
    expect(emitted).toBeFalse();

    fixture.componentRef.setInput('task', baseTask);
    fixture.detectChanges();
    comp.name = '   ';
    comp.submit();
    expect(emitted).toBeFalse();
  });
});
