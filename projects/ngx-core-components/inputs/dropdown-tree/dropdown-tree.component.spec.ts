import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DropDownTreeComponent, DropDownTreeNode } from './dropdown-tree.component';

const TREE: DropDownTreeNode[] = [
  {
    id: 'furniture',
    label: 'Furniture',
    expanded: true,
    children: [
      { id: 'tables', label: 'Tables' },
      { id: 'chairs', label: 'Chairs' },
    ],
  },
  {
    id: 'decor',
    label: 'Decor',
    expanded: false,
    children: [{ id: 'lamps', label: 'Lamps' }],
  },
];

describe('DropDownTreeComponent', () => {
  let fixture: ComponentFixture<DropDownTreeComponent>;
  let component: DropDownTreeComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DropDownTreeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DropDownTreeComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('nodes', TREE);
    fixture.detectChanges();
  });

  it('selects a single node and displays its label', () => {
    const emitted: (string | string[] | null)[] = [];
    component.valueChange.subscribe(v => emitted.push(v));

    component.toggleOpen();
    component.onSelect(TREE[0].children![1]);
    fixture.detectChanges();

    expect(emitted).toEqual(['chairs']);
    expect(component.isOpen()).toBeFalse();
    expect(fixture.nativeElement.querySelector('.ddt-single-text').textContent.trim()).toBe('Chairs');
  });

  it('filters tree nodes while expanding matching parent branches', () => {
    component.searchQuery.set('lamps');
    expect(component.flatOptions().map(o => o.node.id)).toEqual(['decor', 'lamps']);
  });

  it('supports multi-select chips and clearing', () => {
    fixture.componentRef.setInput('multiple', true);
    fixture.detectChanges();

    component.onSelect(TREE[0].children![0]);
    component.onSelect(TREE[0].children![1]);
    fixture.detectChanges();

    expect(component.selectedIds()).toEqual(['tables', 'chairs']);
    component.clear(new MouseEvent('click'));
    expect(component.selectedIds()).toEqual([]);
  });
});
