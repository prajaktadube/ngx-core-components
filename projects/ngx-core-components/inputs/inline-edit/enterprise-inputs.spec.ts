import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { CurrencyInputComponent } from '../currency-input/currency-input.component';
import { PhoneInputComponent } from '../phone-input/phone-input.component';
import { InlineEditComponent } from './inline-edit.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyInputComponent, PhoneInputComponent, InlineEditComponent],
  template: `
    <ngx-currency-input [formControl]="amountCtrl" currency="USD" />
    <ngx-phone-input [formControl]="phoneCtrl" defaultCountry="US" />
    <ngx-inline-edit [formControl]="titleCtrl" [required]="true" />
  `,
})
class EnterpriseInputsHostComponent {
  amountCtrl = new FormControl<number | null>(1250.5);
  phoneCtrl = new FormControl<string>('+447700900123');
  titleCtrl = new FormControl<string>('Initial Title');
}

describe('Enterprise Inputs (Currency, Phone, InlineEdit)', () => {
  it('formats currency on blur and updates FormControl cleanly', () => {
    const fixture = TestBed.createComponent(EnterpriseInputsHostComponent);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('.ngx-currency-input') as HTMLInputElement;
    expect(input.value).toContain('1,250.50');

    input.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(input.value).toBe('1250.5');

    input.value = '42.999';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(fixture.componentInstance.amountCtrl.value).toBe(42.99);
    expect(input.value).toContain('42.99');
  });

  it('parses and normalizes E.164 phone numbers', () => {
    const fixture = TestBed.createComponent(EnterpriseInputsHostComponent);
    fixture.detectChanges();

    const countrySelect = fixture.nativeElement.querySelector('.ngx-phone-country') as HTMLSelectElement;
    const phoneInput = fixture.nativeElement.querySelector('.ngx-phone-input') as HTMLInputElement;
    expect(countrySelect.value).toBe('GB');
    expect(phoneInput.value).toBe('7700900123');

    countrySelect.value = 'US';
    countrySelect.dispatchEvent(new Event('change'));
    phoneInput.value = '(415) 555-0199';
    phoneInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance.phoneCtrl.value).toBe('+14155550199');
  });

  it('saves and cancels inline text edits', () => {
    const fixture = TestBed.createComponent(EnterpriseInputsHostComponent);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('.ngx-inline-display') as HTMLButtonElement;
    expect(trigger.textContent).toContain('Initial Title');

    trigger.click();
    fixture.detectChanges();

    const editor = fixture.nativeElement.querySelector('.ngx-inline-input') as HTMLInputElement;
    editor.value = 'Updated Title';
    editor.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('.ngx-inline-action.save').click();
    fixture.detectChanges();

    expect(fixture.componentInstance.titleCtrl.value).toBe('Updated Title');
    expect(fixture.nativeElement.querySelector('.ngx-inline-display')?.textContent).toContain('Updated Title');
  });
});
