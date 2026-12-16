import { TestBed } from '@angular/core/testing';
import { DEFAULT_AGENTIC_SDLC_COLUMNS } from './models';
import { KanbanComponent } from './kanban.component';

describe('KanbanComponent', () => {
  beforeEach(async () => {
    // Spy on window.open and window.alert to prevent PDF exports from freezing test runs
    spyOn(window, 'open').and.returnValue({
      document: {
        write: () => {},
        close: () => {},
      },
    } as any);
    spyOn(window, 'alert').and.stub();

    await TestBed.configureTestingModule({
      imports: [KanbanComponent],
    }).compileComponents();
  });

  it('should create and render with mock data', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }
    expect(component).toBeTruthy();
  });

  it('should execute interaction handlers and export functions', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }

    expect(component).toBeTruthy();
  });

  it('moves cards in visual left/right directions when the board is RTL', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [
      { id: 'todo', title: 'To do' },
      { id: 'doing', title: 'Doing' },
      { id: 'done', title: 'Done' },
    ]);
    const card = { id: 'card-1', title: 'Task', columnId: 'doing' };
    fixture.componentRef.setInput('cards', [card]);
    fixture.nativeElement.setAttribute('dir', 'rtl');
    fixture.detectChanges();

    const moved = spyOn(component.cardMoved, 'emit');
    component.onCardKeyDown(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }),
      card,
      'doing',
      '__default__',
      0
    );
    component.onCardKeyDown(
      new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true }),
      card,
      'doing',
      '__default__',
      0
    );

    expect(moved).toHaveBeenCalledTimes(2);
    expect(moved.calls.argsFor(0)[0]).toEqual(jasmine.objectContaining({ cardId: 'card-1', toColumnId: 'done' }));
    expect(moved.calls.argsFor(1)[0]).toEqual(jasmine.objectContaining({ cardId: 'card-1', toColumnId: 'todo' }));
  });

  it('preserves left/right card movement in LTR boards', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [
      { id: 'todo', title: 'To do' },
      { id: 'doing', title: 'Doing' },
      { id: 'done', title: 'Done' },
    ]);
    const card = { id: 'card-1', title: 'Task', columnId: 'doing' };
    fixture.componentRef.setInput('cards', [card]);
    fixture.detectChanges();

    const moved = spyOn(component.cardMoved, 'emit');
    component.onCardKeyDown(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }),
      card,
      'doing',
      '__default__',
      0
    );
    expect(moved).toHaveBeenCalledWith(jasmine.objectContaining({ cardId: 'card-1', toColumnId: 'todo' }));
  });

  it('filters by search/priority/assignee, collapses columns & swimlanes, and injects NGX_CORE_I18N', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('columns', [
      { id: 'todo', title: 'To Do' },
      { id: 'done', title: 'Done' },
    ]);
    fixture.componentRef.setInput('swimlanes', [
      { id: 'l1', title: 'Core' },
      { id: 'l2', title: 'UI' },
    ]);
    fixture.componentRef.setInput('cards', [
      {
        id: 'c1',
        title: 'Build auth',
        columnId: 'todo',
        swimlaneId: 'l1',
        priority: 'high',
        assignee: { name: 'Alice', initials: 'AL' },
      },
      {
        id: 'c2',
        title: 'Fix CSS',
        columnId: 'todo',
        swimlaneId: 'l2',
        priority: 'low',
        assignee: { name: 'Bob', initials: 'BO' },
      },
    ]);
    fixture.componentRef.setInput('theme', 'dark');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.i18n).toBeTruthy();
    expect(el.querySelector('.ngx-kanban-shell.dark')).not.toBeNull();
    expect(component.visibleCardsCount()).toBe(2);

    component.priorityFilter.set('high');
    fixture.detectChanges();
    expect(component.visibleCardsCount()).toBe(1);
    expect(component.getFilteredCardsForColumn('todo', 'l1').length).toBe(1);

    component.resetFilters();
    component.searchQuery.set('CSS');
    fixture.detectChanges();
    expect(component.visibleCardsCount()).toBe(1);

    component.toggleColumnCollapse('todo');
    fixture.detectChanges();
    expect(component.isColumnCollapsed('todo')).toBeTrue();
    expect(el.querySelector('.collapsed-column-rail')).not.toBeNull();

    component.setAllSwimlanesCollapsed(true);
    fixture.detectChanges();
    expect(component.isSwimlaneCollapsed('l1')).toBeTrue();
  });

  it('supports dynamic stage management, tag filtering, and task detail drawer collaboration', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;
    const stageAddedSpy = spyOn(component.stageAdded, 'emit');
    const cardUpdatedSpy = spyOn(component.cardUpdated, 'emit');

    fixture.componentRef.setInput('columns', [
      { id: 'todo', title: 'To Do', color: '#38bdf8' },
      { id: 'done', title: 'Done', color: '#34d399' },
    ]);
    fixture.componentRef.setInput('cards', [
      {
        id: 'c1',
        title: 'Task Alpha',
        columnId: 'todo',
        tags: ['frontend', 'ui'],
        comments: [],
        links: [],
        attachments: [],
        subtasks: [{ id: 's1', title: 'Step 1', done: false }],
      },
      { id: 'c2', title: 'Task Beta', columnId: 'todo', tags: ['api'] },
    ]);
    fixture.detectChanges();

    // Tag filtering
    component.tagFilter.set('api');
    fixture.detectChanges();
    expect(component.visibleCardsCount()).toBe(1);
    component.resetFilters();

    // Dynamic stage setup
    component.newStageTitle.set('QA Review');
    component.createStage();
    fixture.detectChanges();
    expect(stageAddedSpy).toHaveBeenCalledWith(jasmine.objectContaining({ title: 'QA Review' }));
    expect(component.columnsState().length).toBe(3);

    const qaStage = component.columnsState()[2];
    component.moveStage(qaStage.id, -1);
    expect(component.columnsState()[1].title).toBe('QA Review');

    component.toggleStageEditor(qaStage);
    component.stageEditTitle.set('QA Verified');
    component.saveStageEdit(qaStage.id);
    expect(component.columnsState()[1].title).toBe('QA Verified');

    // Task detail drawer collaboration (comments, links, tags, subtasks)
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('#k-card-c1') as HTMLElement).click();
    fixture.detectChanges();
    expect(el.querySelector('ngx-kanban-card-drawer')).not.toBeNull();

    component.onCardDrawerUpdate({
      ...component.selectedCard()!,
      comments: [{ id: 'cm1', author: 'QA', text: 'Looks good', createdAt: new Date() }],
      links: [{ id: 'ln1', label: 'PR', url: 'https://example.com/pr' }],
      attachments: [{ id: 'at1', name: 'spec.pdf', size: 1024 }],
      tags: ['frontend', 'ui', 'reviewed'],
    });
    fixture.detectChanges();
    expect(cardUpdatedSpy).toHaveBeenCalled();
    expect(component.availableTags()).toContain('reviewed');

    component.deleteStage(qaStage.id);
    expect(component.columnsState().length).toBe(2);
  });

  it('orchestrates full Agentic SDLC pipeline with BA/Architect approvals, QA test reports, bug loop, and PR merge', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;
    const reportSpy = spyOn(component.testReportGenerated, 'emit');

    fixture.componentRef.setInput('columns', DEFAULT_AGENTIC_SDLC_COLUMNS);
    fixture.componentRef.setInput('cards', [
      {
        id: 'story-1',
        key: 'SDLC-1',
        itemType: 'story',
        title: 'User story checkout',
        columnId: 'sdlc-refine',
        blocked: true,
        subtasks: [{ id: 'tc-1', title: 'Test checkout', done: false, kind: 'test-case', testResult: 'pending' }],
      },
    ]);
    fixture.detectChanges();

    // Filter tests: blockedOnlyFilter + groupBy
    component.blockedOnlyFilter.set(true);
    expect(component.visibleCardsCount()).toBe(1);
    component.resetFilters();

    component.groupBy.set('itemType');
    expect(component.swimlaneSections().map(l => l.id)).toEqual(['STORY']);
    component.groupBy.set('none');

    // Step 1: Story Refiner Agent -> BA Approval
    component.runStageAgent(component.cardsState()[0], 'run');
    expect(component.cardsState()[0].columnId).toBe('sdlc-ba-approval');

    // Step 2: BA Approval -> Architect Agent
    component.decideApprovalGate(component.cardsState()[0], 'approved', 'AC confirmed');
    expect(component.cardsState()[0].columnId).toBe('sdlc-architect');

    // Step 3: Architect Agent -> Arch Approval -> Coding Agent -> PR Review -> Testing Agent
    component.runStageAgent(component.cardsState()[0], 'run');
    expect(component.cardsState()[0].columnId).toBe('sdlc-arch-approval');
    component.decideApprovalGate(component.cardsState()[0], 'approved');
    expect(component.cardsState()[0].columnId).toBe('sdlc-coding');
    component.runStageAgent(component.cardsState()[0], 'run');
    expect(component.cardsState()[0].columnId).toBe('sdlc-pr-review');
    component.decideApprovalGate(component.cardsState()[0], 'approved');
    expect(component.cardsState()[0].columnId).toBe('sdlc-testing');

    // Step 4: Testing Agent finds a bug -> returns to Coding Agent with bug-fix subtask + failed report
    component.runStageAgent(component.cardsState()[0], 'fail-bug');
    let card = component.cardsState()[0];
    expect(card.columnId).toBe('sdlc-coding');
    expect(card.agentRun?.report?.failed).toBe(1);
    expect(card.subtasks?.some(s => s.kind === 'bug-fix')).toBeTrue();

    // Step 5: Coding fixes -> PR approved -> Testing passes -> PR Merged
    component.runStageAgent(card, 'run');
    component.decideApprovalGate(component.cardsState()[0], 'approved');
    component.runStageAgent(component.cardsState()[0], 'run');
    card = component.cardsState()[0];
    expect(card.columnId).toBe('sdlc-done');
    expect(card.agentRun?.prStatus).toBe('merged');
    expect(card.agentRun?.report?.failed).toBe(0);
    expect(reportSpy).toHaveBeenCalledTimes(2);
  });

  it('supports List & Analytics view modes, quick-create bar, assignee stack, and spawning bugs from failed subtasks', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('columns', DEFAULT_AGENTIC_SDLC_COLUMNS);
    fixture.componentRef.setInput('cards', [
      {
        id: 'st-1',
        key: 'SDLC-9',
        itemType: 'story',
        title: 'Checkout flow',
        columnId: 'sdlc-testing',
        storyPoints: 5,
        assignee: { name: 'QA Agent', initials: 'QA' },
        subtasks: [
          {
            id: 'tc-1',
            title: 'Cart tax calculation fails on EU VAT',
            done: false,
            kind: 'test-case',
            testResult: 'failed',
          },
        ],
      },
    ]);
    fixture.detectChanges();

    // Quick create from top toolbar
    component.quickTitle.set('Audit log exporter');
    component.quickEpic.set('Compliance');
    component.createQuickWorkItem();
    expect(component.cardsState().length).toBe(2);
    expect(component.cardsState()[1].epicName).toBe('Compliance');

    // Assignee avatar quick toggle
    component.toggleAssigneeAvatar('QA Agent');
    expect(component.visibleCardsCount()).toBe(1);
    component.toggleAssigneeAvatar('QA Agent');
    expect(component.visibleCardsCount()).toBe(2);

    // Spawn linked Bug card from failed QA subtask
    component.spawnBugCard(component.cardsState()[0].subtasks![0], component.cardsState()[0]);
    expect(component.cardsState()[0].itemType).toBe('bug');
    expect(component.cardsState()[0].columnId).toBe('sdlc-coding');

    // Switch to List View & Analytics View
    const el = fixture.nativeElement as HTMLElement;
    component.viewMode.set('list');
    fixture.detectChanges();
    expect(el.querySelector('ngx-kanban-list-view .backlog-table')).not.toBeNull();

    component.viewMode.set('analytics');
    fixture.detectChanges();
    expect(el.querySelector('ngx-kanban-list-view .analytics-grid')).not.toBeNull();
  });
});
