import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MaskedInputComponent } from './masked-input.component';

describe('MaskedInputComponent', () => {
  let fixture: ComponentFixture<MaskedInputComponent>;
  let component: MaskedInputComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaskedInputComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(MaskedInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('applies phone mask formatting and clears value', () => {
    const unmasked: string[] = [];
    component.unmaskedChange.subscribe(v => unmasked.push(v));

    component.writeValue('5551234567');
    fixture.detectChanges();
    const inputEl = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(inputEl.value).toContain('555');

    component.clear();
    fixture.detectChanges();
    expect(inputEl.value).toBe('');
    expect(unmasked[unmasked.length - 1]).toBe('');
  });

  it('handles disabled state and focus/blur callbacks', () => {
    component.setDisabledState(true);
    fixture.detectChanges();
    const inputEl = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(inputEl.disabled).toBeTrue();
    component.onFocus();
    component.onBlur();
  });
});
