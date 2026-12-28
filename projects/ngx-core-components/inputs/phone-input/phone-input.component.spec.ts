import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PhoneInputComponent } from './phone-input.component';

describe('PhoneInputComponent', () => {
  let fixture: ComponentFixture<PhoneInputComponent>;
  let component: PhoneInputComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PhoneInputComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(PhoneInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('emits full phone value on input and country change', () => {
    const values: string[] = [];
    const countries: string[] = [];
    component.valueChange.subscribe(v => values.push(v));
    component.countryChange.subscribe(c => countries.push(c.code));

    component.writeValue('+1 5550109900');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = '5551234567';
    component.onNumberInput({ target: input } as unknown as Event);
    expect(values.some(v => v.includes('5551234567'))).toBeTrue();

    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    if (select && select.options.length > 1) {
      select.value = select.options[1].value;
      component.onCountryChange({ target: select } as unknown as Event);
      expect(countries.length).toBe(1);
    }
  });

  it('handles disabled state and blur', () => {
    component.setDisabledState(true);
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('input') as HTMLInputElement).disabled).toBeTrue();
    component.onBlur();
  });
});
