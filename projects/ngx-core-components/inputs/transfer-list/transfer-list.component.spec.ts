import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TransferListComponent, TransferListItem } from './transfer-list.component';

describe('TransferListComponent', () => {
  const sampleItems: TransferListItem[] = [
    { key: 'a', label: 'Alpha' },
    { key: 'b', label: 'Beta' },
    { key: 'c', label: 'Gamma' },
  ];

  let fixture: ComponentFixture<TransferListComponent>;
  let component: TransferListComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferListComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(TransferListComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('items', sampleItems);
    fixture.detectChanges();
  });

  it('moves selected and all items between source and target lists', () => {
    const changes: string[][] = [];
    component.targetKeysChange.subscribe(keys => changes.push(keys));

    component.toggleItem('source', sampleItems[0]);
    expect(component.isChecked('source', 'a')).toBeTrue();

    component.moveSelectedToTarget();
    expect(component.targetKeys()).toEqual(['a']);

    component.moveAllToTarget();
    expect(component.targetKeys().sort()).toEqual(['a', 'b', 'c']);

    component.moveAllToSource();
    expect(component.targetKeys()).toEqual([]);
    expect(changes.length).toBeGreaterThanOrEqual(3);
  });

  it('supports ControlValueAccessor writeValue and setDisabledState', () => {
    component.writeValue(['b']);
    component.setDisabledState(true);
    fixture.detectChanges();
    expect(component.targetKeys()).toEqual(['b']);
  });
});
