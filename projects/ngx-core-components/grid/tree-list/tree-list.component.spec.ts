import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TreeListColumnDef, TreeListComponent, TreeListNode } from './tree-list.component';

interface OrgRow {
  name: string;
  role: string;
  headcount: number;
  status: string;
}

const SAMPLE_NODES: TreeListNode<OrgRow>[] = [
  {
    id: 'eng',
    expanded: true,
    data: { name: 'Engineering', role: 'Division', headcount: 24, status: 'Active' },
    children: [
      { id: 'fe', data: { name: 'Frontend', role: 'Team', headcount: 10, status: 'Active' } },
      { id: 'be', data: { name: 'Backend', role: 'Team', headcount: 14, status: 'In Progress' } },
    ],
  },
  {
    id: 'design',
    expanded: false,
    data: { name: 'Design', role: 'Division', headcount: 6, status: 'Active' },
    children: [{ id: 'ux', data: { name: 'UX Research', role: 'Team', headcount: 3, status: 'Pending' } }],
  },
];

const SAMPLE_COLS: TreeListColumnDef<OrgRow>[] = [
  { field: 'name', title: 'Name' },
  { field: 'role', title: 'Role' },
  { field: 'headcount', title: 'Headcount', align: 'right' },
  { field: 'status', title: 'Status', badge: true },
];

describe('TreeListComponent', () => {
  let fixture: ComponentFixture<TreeListComponent<OrgRow>>;
  let component: TreeListComponent<OrgRow>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TreeListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TreeListComponent<OrgRow>);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('nodes', SAMPLE_NODES);
    fixture.componentRef.setInput('columns', SAMPLE_COLS);
    fixture.detectChanges();
  });

  it('flattens expanded nodes and supports expand/collapse all', () => {
    expect(component.visibleRows().map(r => r.id)).toEqual(['eng', 'fe', 'be', 'design']);

    component.expandAll();
    expect(component.visibleRows().map(r => r.id)).toEqual(['eng', 'fe', 'be', 'design', 'ux']);

    component.collapseAll();
    expect(component.visibleRows().map(r => r.id)).toEqual(['eng', 'design']);
  });

  it('filters rows while keeping matching ancestor chains expanded', () => {
    component.searchQuery.set('ux');
    expect(component.visibleRows().map(r => r.id)).toEqual(['design', 'ux']);
  });

  it('sorts siblings within each hierarchy level', () => {
    component.toggleSort('headcount'); // asc
    expect(component.visibleRows().map(r => r.id)).toEqual(['design', 'eng', 'fe', 'be']);

    component.toggleSort('headcount'); // desc
    expect(component.visibleRows().map(r => r.id)).toEqual(['eng', 'be', 'fe', 'design']);
  });

  it('supports cascading checkboxes and indeterminate parent states', () => {
    fixture.componentRef.setInput('checkable', true);
    fixture.detectChanges();

    const emitted: string[][] = [];
    component.selectionChange.subscribe(ids => emitted.push(ids));

    component.toggleCheck(SAMPLE_NODES[0].children![0], { target: { checked: true } } as unknown as Event);
    const engRow = component.visibleRows().find(r => r.id === 'eng')!;
    expect(engRow.indeterminate).toBeTrue();
    expect(engRow.checked).toBeFalse();
    expect(emitted[0]).toEqual(['fe']);

    component.toggleCheck(SAMPLE_NODES[0].children![1], { target: { checked: true } } as unknown as Event);
    const engAfter = component.visibleRows().find(r => r.id === 'eng')!;
    expect(engAfter.checked).toBeTrue();
    expect(engAfter.indeterminate).toBeFalse();
  });
});
