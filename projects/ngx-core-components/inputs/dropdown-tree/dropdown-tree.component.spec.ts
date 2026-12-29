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

    expect(component.selectedIds()).toEqual(['tables', 'chairs', 'furniture']);
    component.clear(new MouseEvent('click'));
    expect(component.selectedIds()).toEqual([]);
  });

  it('cascades parent checks to descendants and shows indeterminate state on partial selection', () => {
    fixture.componentRef.setInput('multiple', true);
    fixture.componentRef.setInput('cascadeCheck', true);
    fixture.detectChanges();

    // Check only one child of Furniture -> Furniture becomes indeterminate, NOT checked
    component.onSelect(TREE[0].children![0]);
    fixture.detectChanges();
    const furniturePartial = component.flatOptions().find(o => o.node.id === 'furniture')!;
    expect(furniturePartial.indeterminate).toBeTrue();
    expect(furniturePartial.checked).toBeFalse();
    expect(component.selectedIds()).toEqual(['tables']);

    // Check second child -> Furniture becomes checked automatically
    component.onSelect(TREE[0].children![1]);
    fixture.detectChanges();
    const furnitureFull = component.flatOptions().find(o => o.node.id === 'furniture')!;
    expect(furnitureFull.checked).toBeTrue();
    expect(furnitureFull.indeterminate).toBeFalse();

    // Unchecking parent clears entire subtree
    component.onSelect(TREE[0]);
    fixture.detectChanges();
    expect(component.selectedIds()).toEqual([]);

    // Checking parent checks entire subtree
    component.onSelect(TREE[0]);
    fixture.detectChanges();
    expect(component.selectedIds()).toContain('furniture');
    expect(component.selectedIds()).toContain('tables');
    expect(component.selectedIds()).toContain('chairs');
  });
});
