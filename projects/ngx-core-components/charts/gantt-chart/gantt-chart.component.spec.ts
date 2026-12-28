import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GanttChartComponent } from './gantt-chart.component';
import { DependencyType, GanttDependency, GanttTask } from './models';

describe('GanttChartComponent', () => {
  const sampleTasks = (): GanttTask[] => [
    {
      id: 'p1',
      name: 'Release 1.0',
      start: new Date(2026, 0, 5),
      end: new Date(2026, 0, 16),
      progress: 35,
      parentId: null,
      collapsed: false,
      isMilestone: false,
    },
    {
      id: 't1',
      name: 'Architecture',
      start: new Date(2026, 0, 5),
      end: new Date(2026, 0, 9),
      progress: 100,
      parentId: 'p1',
      collapsed: false,
      isMilestone: false,
      assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 80 }],
    },
    {
      id: 't2',
      name: 'Implementation',
      start: new Date(2026, 0, 9),
      end: new Date(2026, 0, 15),
      progress: 50,
      parentId: 'p1',
      collapsed: false,
      isMilestone: false,
      deadline: new Date(2026, 0, 14),
      assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 60 }],
    },
    {
      id: 'm1',
      name: 'Go Live',
      start: new Date(2026, 0, 16),
      end: new Date(2026, 0, 16),
      progress: 0,
      parentId: null,
      collapsed: false,
      isMilestone: true,
    },
  ];

  const sampleDeps: GanttDependency[] = [
    { fromId: 't1', toId: 't2', type: DependencyType.FinishToStart, lagDays: 1 },
    { fromId: 't2', toId: 'm1', type: DependencyType.FinishToStart },
  ];

  let fixture: ComponentFixture<GanttChartComponent>;
  let component: GanttChartComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GanttChartComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(GanttChartComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('tasks', sampleTasks());
    fixture.componentRef.setInput('dependencies', sampleDeps);
    fixture.componentRef.setInput('config', {
      showToolbar: true,
      showWbs: true,
      showSearch: true,
      showExport: true,
      showUndoRedo: true,
      showFitToProject: true,
      showAddTask: true,
      showEnterpriseToggles: true,
      showResourceHistogram: true,
      enableTaskEditor: true,
      enableContextMenu: true,
      enableInlineEdit: true,
      enableColumnSort: true,
      autoSchedule: true,
      autoRollupSummary: true,
    });
    fixture.detectChanges();
  });

  it('renders WBS column, resource histogram, and deadline flags', () => {
    expect(component.wbsMap().get('t1')).toBe('1.1');
    const cols = component.sidebarColumns();
    expect(cols[0].field).toBe('wbs');
    expect(component.isNameColumn(cols[0], 0)).toBeFalse();
    expect(component.isNameColumn(cols[1], 1)).toBeTrue();
    const wbsCells = Array.from(fixture.nativeElement.querySelectorAll('.k-wbs-cell') as NodeListOf<HTMLElement>).map(
      el => el.textContent?.trim()
    );
    expect(wbsCells).toContain('1');
    expect(wbsCells).toContain('1.1');
    expect(fixture.nativeElement.querySelector('ngx-gantt-resource-panel')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.k-deadline-flag')).not.toBeNull();
  });

  it('filters tasks by search query and quick filter modes', () => {
    component.searchText.set('Architecture');
    fixture.detectChanges();
    expect(component.visibleRows().some(r => r.task.id === 't1')).toBeTrue();
    expect(component.visibleRows().some(r => r.task.id === 'm1')).toBeFalse();

    component.searchText.set('');
    component.filterMode.set('milestones');
    fixture.detectChanges();
    expect(component.visibleRows().map(r => r.task.id)).toEqual(['m1']);
  });

  it('supports CRUD actions, task editor, split, milestone toggle, and undo/redo', () => {
    const newTask: GanttTask = {
      id: 't-new',
      name: 'QA Signoff',
      start: new Date(2026, 0, 15),
      end: new Date(2026, 0, 17),
      progress: 0,
      parentId: null,
      collapsed: false,
      isMilestone: false,
    };

    component.openNewTaskEditor(null);
    expect(component.editorTask()).not.toBeNull();
    component.onTaskEditorSave(newTask);
    expect(component.canUndo()).toBeTrue();
    expect(component.wbsMap().has('t-new')).toBeTrue();

    component.undo();
    expect(component.wbsMap().has('t-new')).toBeFalse();
    expect(component.canRedo()).toBeTrue();

    component.redo();
    expect(component.wbsMap().has('t-new')).toBeTrue();

    component.splitTask(newTask);
    component.toggleTaskMilestone(newTask);
    component.deleteTask(newTask);
    expect(component.wbsMap().has('t-new')).toBeFalse();
  });

  it('exports CSV, JSON, MS Project XML and runs zoomToFit', () => {
    expect(component.exportCsv()).toContain('Architecture');
    expect(component.exportJson()).toContain('"dependencies"');
    expect(component.exportMsProjectXml()).toContain('<Project');

    component.zoomToFit();
    expect(component.isZoomed()).toBeTrue();
  });

  it('supports inline rename, header sorting, and context menu', () => {
    const t1 = sampleTasks()[1];
    component.onNameCellDblClick(t1, new MouseEvent('dblclick'));
    component.inlineNameDraft.set('Core Architecture');
    component.commitInlineRename(t1);
    expect(component.canUndo()).toBeTrue();

    component.onHeaderSort({ field: 'name', header: 'Task Name', width: 200 });
    expect(component.sortField()).toBe('name');
    component.onHeaderSort({ field: 'name', header: 'Task Name', width: 200 });
    expect(component.sortDir()).toBe('desc');

    component.onTaskContextMenu(t1, new MouseEvent('contextmenu', { clientX: 50, clientY: 60 }));
    expect(component.contextMenu()?.task.id).toBe('t1');
  });

  it('restores bar inline left/width after drag drop when auto-schedule snaps a task back', () => {
    // Pre-schedule t2 so it starts at its auto-scheduled date (Mon Jan 12 - Fri Jan 16)
    const preScheduled = sampleTasks().map(t =>
      t.id === 't2' ? { ...t, start: new Date(2026, 0, 12), end: new Date(2026, 0, 16) } : t
    );
    fixture.componentRef.setInput('tasks', preScheduled);
    fixture.detectChanges();

    const barEl = fixture.nativeElement.querySelectorAll('.k-task')[1] as HTMLElement;
    expect(barEl).toBeTruthy();
    const origLeft = parseFloat(barEl.style.left);
    const origWidth = parseFloat(barEl.style.width);
    const t2 = component.taskBars().find(b => b.task.id === 't2')!.task;

    const downEvent = new PointerEvent('pointerdown', { clientX: 200 });
    Object.defineProperty(downEvent, 'target', { value: barEl });
    component.onBarPointerDown(downEvent, t2, 'move');

    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 80 }));
    expect(parseFloat(barEl.style.left)).toBe(origLeft - 120);

    document.dispatchEvent(new PointerEvent('pointerup', { clientX: 80 }));
    fixture.detectChanges();

    const t2BarAfter = component.taskBars().find(b => b.task.id === 't2')!;
    expect(t2BarAfter.left).toBeCloseTo(origLeft, 1);
    expect(t2BarAfter.width).toBeCloseTo(origWidth, 1);
    expect(parseFloat(barEl.style.left)).toBeCloseTo(t2BarAfter.left, 1);
    expect(parseFloat(barEl.style.width)).toBeCloseTo(t2BarAfter.width, 1);
    const depPath = component.dependencyPaths().find(d => d.key === 't1-t2');
    expect(depPath).toBeTruthy();
    expect(depPath!.path).toContain(`${t2BarAfter.left}`);
  });
});
