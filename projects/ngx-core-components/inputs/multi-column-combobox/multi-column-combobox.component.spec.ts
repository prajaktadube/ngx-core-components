import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComboBoxColumn, MultiColumnComboBoxComponent } from './multi-column-combobox.component';

interface Contact extends Record<string, unknown> {
  id: string;
  name: string;
  role: string;
  city: string;
}

const CONTACTS: Contact[] = [
  { id: 'c1', name: 'Alice Chen', role: 'Architect', city: 'Seattle' },
  { id: 'c2', name: 'Bob Patel', role: 'Lead Engineer', city: 'London' },
  { id: 'c3', name: 'Clara Diaz', role: 'Product Manager', city: 'Madrid' },
];

const COLS: ComboBoxColumn<Contact>[] = [
  { field: 'name', title: 'Name', width: '40%' },
  { field: 'role', title: 'Role', width: '35%' },
  { field: 'city', title: 'City', width: '25%' },
];

describe('MultiColumnComboBoxComponent', () => {
  let fixture: ComponentFixture<MultiColumnComboBoxComponent<Contact>>;
  let component: MultiColumnComboBoxComponent<Contact>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MultiColumnComboBoxComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MultiColumnComboBoxComponent<Contact>);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', CONTACTS);
    fixture.componentRef.setInput('columns', COLS);
    fixture.componentRef.setInput('textField', 'name');
    fixture.componentRef.setInput('valueField', 'id');
    fixture.detectChanges();
  });

  it('filters across all columns and selects via keyboard Enter', () => {
    const emitted: unknown[] = [];
    component.valueChange.subscribe(v => emitted.push(v));

    component.onInput({ target: { value: 'madrid' } } as unknown as Event);
    fixture.detectChanges();

    expect(component.filteredData().length).toBe(1);
    expect(component.filteredData()[0].id).toBe('c3');

    component.onKeydown(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    fixture.detectChanges();

    expect(emitted).toEqual(['c3']);
    expect(component.displayText()).toBe('Clara Diaz');
    expect(component.isOpen()).toBeFalse();
  });

  it('clears the selected value cleanly', () => {
    component.selectRow(CONTACTS[0]);
    expect(component.resolvedValue()).toBe('c1');

    component.clear(new MouseEvent('click'));
    expect(component.resolvedValue()).toBeNull();
    expect(component.displayText()).toBe('');
  });
});
