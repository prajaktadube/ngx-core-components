import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CurrencyInputComponent } from './currency-input.component';

describe('CurrencyInputComponent', () => {
  let fixture: ComponentFixture<CurrencyInputComponent>;
  let component: CurrencyInputComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CurrencyInputComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(CurrencyInputComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('currency', 'USD');
    fixture.componentRef.setInput('locale', 'en-US');
    fixture.detectChanges();
  });

  it('formats numeric values and emits parsed changes on input', () => {
    const emitted: (number | null)[] = [];
    component.valueChange.subscribe(v => emitted.push(v));

    component.writeValue(1234.5);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.value).toContain('1,234.50');

    component.onFocus();
    input.value = '98.75';
    component.onInput({ target: input } as unknown as Event);
    component.onBlur();
    expect(emitted).toContain(98.75);
  });

  it('applies disabled state cleanly', () => {
    component.setDisabledState(true);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.disabled).toBeTrue();
  });
});
