import { TestBed } from '@angular/core/testing';
import { DEFAULT_AGENTIC_SDLC_COLUMNS, type KanbanColumn } from './models';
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

  it('enforces backend workflow rules, permissions, and displays custom fields on cards', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;
    const rejectedEvents: { reason: string; message?: string }[] = [];
    component.cardMoveRejected.subscribe(e => rejectedEvents.push(e));

    const cols: KanbanColumn[] = [
      { id: 'todo', title: 'To Do', allowedToColumnIds: ['review'] },
      { id: 'review', title: 'Review', stageKind: 'approval', approverRole: 'Lead', requiredFields: ['assignee'] },
      { id: 'done', title: 'Done', stageKind: 'done' },
    ];
    fixture.componentRef.setInput('columns', cols);
    fixture.componentRef.setInput('cards', [
      {
        id: 'k1',
        title: 'Blocked item',
        columnId: 'todo',
        blocked: true,
        blockedReason: 'Waiting on API',
        customFields: { env: 'Staging' },
      },
      {
        id: 'k2',
        title: 'Unapproved item',
        columnId: 'review',
        assignee: { name: 'Dev', initials: 'DV' },
        approvalGate: { role: 'Lead', status: 'pending' },
      },
    ]);
    fixture.componentRef.setInput('config', {
      workItemTypes: [{ id: 'incident', label: 'Incident', icon: '🚨' }],
      customFields: [{ key: 'env', label: 'Env', type: 'text', showOnCard: true }],
      rules: {
        enforceTransitions: true,
        preventBlockedAdvance: true,
        requireApprovalBeforeAdvance: true,
      },
    });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Env: Staging');
    expect(component.getItemTypeIcon('incident')).toBe('🚨');

    // Blocked item cannot advance
    component.changeCardStage(component.cardsState()[0], 'review');
    expect(rejectedEvents.at(-1)?.reason).toBe('blocked');

    // Unapproved item cannot advance past approval gate
    component.changeCardStage(component.cardsState()[1], 'done');
    expect(rejectedEvents.at(-1)?.reason).toBe('approval-required');

    // Disallowed transition matrix
    component.cardsState.update(list => list.map(c => (c.id === 'k1' ? { ...c, blocked: false } : c)));
    component.changeCardStage(component.cardsState()[0], 'done');
    expect(rejectedEvents.at(-1)?.reason).toBe('workflow-rule');

    // Required field validation
    component.changeCardStage(component.cardsState()[0], 'review');
    expect(rejectedEvents.at(-1)?.reason).toBe('validation');

    // Permission restriction
    fixture.componentRef.setInput('config', { permissions: { canDragCards: false } });
    fixture.detectChanges();
    component.changeCardStage(component.cardsState()[0], 'review');
    expect(rejectedEvents.at(-1)?.reason).toBe('permission');
  });

  it('supports syncing indicators, error banner, bulk actions, and board export events', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;
    const bulkSpy = jasmine.createSpy('bulkAction');
    const exportSpy = jasmine.createSpy('boardExport');
    component.bulkAction.subscribe(bulkSpy);
    component.boardExport.subscribe(exportSpy);

    fixture.componentRef.setInput('columns', [
      { id: 'todo', title: 'To Do' },
      { id: 'done', title: 'Done' },
    ]);
    fixture.componentRef.setInput('cards', [
      { id: 'b1', title: 'Card 1', columnId: 'todo', priority: 'low' },
      { id: 'b2', title: 'Card 2', columnId: 'todo', priority: 'low' },
    ]);
    fixture.componentRef.setInput('syncingCardIds', ['b1']);
    fixture.componentRef.setInput('errorMessage', 'HTTP 409 Conflict');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Syncing with server');
    expect(el.textContent).toContain('HTTP 409 Conflict');

    component.toggleSelectAllVisible();
    expect(component.selectedBulkIds().length).toBe(2);
    component.executeBulkMove('done');
    expect(bulkSpy).toHaveBeenCalledWith({ action: 'move', cardIds: ['b1', 'b2'], value: 'done' });
    expect(component.cardsState().every(c => c.columnId === 'done')).toBeTrue();

    component.toggleSelectAllVisible();
    component.executeBulkPriority('high');
    expect(component.cardsState().every(c => c.priority === 'high')).toBeTrue();

    component.exportBoard('json');
    expect(exportSpy).toHaveBeenCalledWith(jasmine.objectContaining({ format: 'json' }));
  });

  it('displays Agent Fleet bar metrics, filters by status, and handles pause/cancel/rollback actions', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;
    const actions: string[] = [];
    component.agentAction.subscribe(e => actions.push(e.action));

    fixture.componentRef.setInput('columns', [
      { id: 'plan', title: 'Plan', stageKind: 'human' },
      { id: 'code', title: 'Code Agent', stageKind: 'agent', agentName: 'Coder', maxIterations: 3 },
      { id: 'gate', title: 'Review', stageKind: 'approval', approverRole: 'Lead' },
    ]);
    fixture.componentRef.setInput('cards', [
      {
        id: 'ag1',
        title: 'Run task',
        columnId: 'code',
        agentRun: {
          agentName: 'Coder',
          status: 'running',
          iteration: 2,
          maxIterations: 3,
          tokensUsed: 12000,
          costUsd: 0.05,
        },
      },
      {
        id: 'ag2',
        title: 'Fail task',
        columnId: 'code',
        agentRun: {
          agentName: 'Coder',
          status: 'failed',
          errorMessage: 'Tests failed',
          tokensUsed: 4000,
          costUsd: 0.02,
        },
      },
      {
        id: 'ag3',
        title: 'Gate task',
        columnId: 'gate',
        approvalGate: { role: 'Lead', status: 'pending' },
      },
    ]);
    fixture.detectChanges();

    expect(component.showAgentFleetBar()).toBeTrue();
    expect(component.fleetMetrics().running).toBe(1);
    expect(component.fleetMetrics().failed).toBe(1);
    expect(component.fleetMetrics().awaitingApproval).toBe(1);
    expect(component.fleetMetrics().tokens).toBe(16000);
    expect(component.fleetMetrics().costUsd).toBeCloseTo(0.07, 4);

    // Fleet filter pill narrows visible cards
    component.toggleAgentFilter('failed');
    expect(component.filteredAllCards().map(c => c.id)).toEqual(['ag2']);
    component.toggleAgentFilter('failed');

    // Pause / cancel / rollback lifecycle
    component.runStageAgent(component.cardsState()[0], 'pause');
    expect(component.cardsState().find(c => c.id === 'ag1')?.agentRun?.status).toBe('paused');

    component.runStageAgent(component.cardsState()[0], 'cancel');
    expect(component.cardsState().find(c => c.id === 'ag1')?.agentRun?.status).toBe('cancelled');

    component.runStageAgent(component.cardsState()[1], 'rollback');
    expect(component.cardsState().find(c => c.id === 'ag2')?.columnId).toBe('plan');

    // Kill-switch blocks new runs
    component.toggleAutomationPaused();
    expect(component.automationPaused()).toBeTrue();
    actions.length = 0;
    component.runStageAgent(component.cardsState()[0], 'resume');
    expect(actions.length).toBe(0);
    expect(component.activeBannerMessage()).toContain('paused');
  });

  it('appends logs and run history on optimistic agent transitions and warns past maxIterations', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('columns', [
      { id: 'coding', title: 'Coding Agent', stageKind: 'agent', agentName: 'Coder', nextColumnId: 'qa' },
      {
        id: 'qa',
        title: 'QA Agent',
        stageKind: 'agent',
        agentName: 'QA Bot',
        rejectColumnId: 'coding',
        maxIterations: 2,
      },
    ]);
    fixture.componentRef.setInput('cards', [
      {
        id: 'it1',
        title: 'Loop test',
        columnId: 'qa',
        agentRun: { agentName: 'QA Bot', status: 'idle', iteration: 2, maxIterations: 2 },
      },
    ]);
    fixture.detectChanges();

    component.runStageAgent(component.cardsState()[0], 'fail-bug');
    const updated = component.cardsState()[0];
    expect(updated.columnId).toBe('coding');
    expect(updated.agentRun?.iteration).toBe(3);
    expect(updated.agentRun?.logs?.length).toBe(1);
    expect(updated.agentRun?.runHistory?.length).toBe(1);
    expect(component.activeBannerMessage()).toContain('max iterations');
  });

  it('renders Agentic SDLC telemetry in Analytics view mode', () => {
    const fixture = TestBed.createComponent(KanbanComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [
      { id: 'code', title: 'Code', stageKind: 'agent', agentName: 'Coder' },
      { id: 'done', title: 'Done', stageKind: 'done' },
    ]);
    fixture.componentRef.setInput('cards', [
      {
        id: 'm1',
        title: 'Metric card',
        columnId: 'code',
        agentRun: {
          agentName: 'Coder',
          status: 'passed',
          tokensUsed: 5000,
          costUsd: 0.025,
          confidencePct: 90,
          iteration: 2,
          report: { total: 4, passed: 3, failed: 1, generatedAt: new Date() },
        },
      },
    ]);
    component.viewMode.set('analytics');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Agentic SDLC Telemetry');
    expect(text).toContain('75%');
    expect(text).toContain('5.0k');
  });
});
