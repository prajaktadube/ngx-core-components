import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InlineEditComponent } from './inline-edit.component';

describe('InlineEditComponent', () => {
  let fixture: ComponentFixture<InlineEditComponent>;
  let component: InlineEditComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InlineEditComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(InlineEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('transitions through startEdit, save, and cancel', () => {
    const saved: string[] = [];
    let cancelled = 0;
    component.saved.subscribe(v => saved.push(v));
    component.cancelled.subscribe(() => cancelled++);

    component.writeValue('Initial');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Initial');

    component.startEdit();
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input).not.toBeNull();
    input.value = 'Updated';
    input.dispatchEvent(new Event('input'));
    component.save();
    expect(saved).toEqual(['Updated']);

    component.startEdit();
    component.cancel();
    expect(cancelled).toBe(1);
  });

  it('prevents editing when disabled', () => {
    component.setDisabledState(true);
    component.startEdit();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input')).toBeNull();
  });
});
