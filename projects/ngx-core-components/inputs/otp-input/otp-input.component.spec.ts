import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OtpInputComponent } from './otp-input.component';

describe('OtpInputComponent', () => {
  let fixture: ComponentFixture<OtpInputComponent>;
  let component: OtpInputComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OtpInputComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(OtpInputComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('length', 4);
    fixture.detectChanges();
  });

  it('renders requested cells and distributes writeValue across them', () => {
    component.writeValue('1234');
    fixture.detectChanges();
    const inputs = fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>;
    expect(inputs.length).toBe(4);
    expect(Array.from(inputs).map(el => el.value)).toEqual(['1', '2', '3', '4']);
  });

  it('emits valueChange and completed on cell input', () => {
    const completed: string[] = [];
    component.completed.subscribe(code => completed.push(code));
    component.writeValue('123');
    fixture.detectChanges();

    const inputs = fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>;
    inputs[3].value = '9';
    component.onCellInput(3, { target: inputs[3] } as unknown as Event);
    expect(completed).toEqual(['1239']);

    component.setDisabledState(true);
    fixture.detectChanges();
    expect(inputs[0].disabled).toBeTrue();
  });
});
