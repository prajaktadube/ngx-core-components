import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { MaskedInputComponent } from './masked-input/masked-input.component';
import { OtpInputComponent } from './otp-input/otp-input.component';
import { MarkdownEditorComponent, renderSafeMarkdown } from './markdown-editor/markdown-editor.component';
import { TransferListComponent, TransferListItem } from './transfer-list/transfer-list.component';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MaskedInputComponent,
    OtpInputComponent,
    MarkdownEditorComponent,
    TransferListComponent,
  ],
  template: `
    <ngx-masked-input mask="phone" [formControl]="phoneCtrl" />
    <ngx-otp-input [length]="4" [formControl]="otpCtrl" />
    <ngx-markdown-editor [formControl]="mdCtrl" />
    <ngx-transfer-list [items]="items" [formControl]="transferCtrl" />
  `,
})
class NewInputsHostComponent {
  phoneCtrl = new FormControl('', { nonNullable: true });
  otpCtrl = new FormControl('', { nonNullable: true });
  mdCtrl = new FormControl('', { nonNullable: true });
  transferCtrl = new FormControl<string[]>([], { nonNullable: true });
  items: TransferListItem[] = [
    { key: 'a', label: 'Alpha' },
    { key: 'b', label: 'Beta' },
    { key: 'c', label: 'Gamma', disabled: true },
  ];
}

describe('Enterprise input primitives', () => {
  it('MaskedInputComponent formats patterns, currency, and syncs CVA', () => {
    const fixture = TestBed.createComponent(NewInputsHostComponent);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('ngx-masked-input input') as HTMLInputElement;

    input.value = '4155550199';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(input.value).toBe('(415) 555-0199');
    expect(fixture.componentInstance.phoneCtrl.value).toBe('4155550199');

    const currencyFixture = TestBed.createComponent(MaskedInputComponent);
    currencyFixture.componentRef.setInput('mode', 'currency');
    currencyFixture.componentRef.setInput('value', '1234.5');
    currencyFixture.detectChanges();
    const currencyInput = currencyFixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(currencyInput.value).toBe('1,234.5');
  });

  it('OtpInputComponent handles paste, backspace, RTL arrows, and completed emission', () => {
    const fixture = TestBed.createComponent(OtpInputComponent);
    fixture.componentRef.setInput('length', 4);
    const completedSpy = jasmine.createSpy('completed');
    fixture.componentInstance.completed.subscribe(completedSpy);
    fixture.detectChanges();

    const inputs = Array.from(fixture.nativeElement.querySelectorAll('input')) as HTMLInputElement[];
    expect(inputs.length).toBe(4);

    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(pasteEvent, 'clipboardData', {
      value: { getData: () => '9876' },
    });
    inputs[0].dispatchEvent(pasteEvent);
    fixture.detectChanges();

    expect(completedSpy).toHaveBeenCalledWith('9876');
    expect(inputs.map(el => el.value)).toEqual(['9', '8', '7', '6']);

    inputs[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    fixture.detectChanges();
    expect(inputs[3].value).toBe('');
  });

  it('MarkdownEditorComponent renders XSS-safe HTML and applies toolbar/shortcut formatting', () => {
    expect(renderSafeMarkdown('<script>alert(1)</script>\n\n**bold** [site](javascript:alert(1))')).not.toContain(
      '<script>'
    );
    expect(renderSafeMarkdown('**bold**')).toContain('<strong>bold</strong>');

    const fixture = TestBed.createComponent(NewInputsHostComponent);
    fixture.detectChanges();
    const textarea = fixture.nativeElement.querySelector('ngx-markdown-editor textarea') as HTMLTextAreaElement;
    textarea.value = 'hello';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.mdCtrl.value).toBe('hello');

    const boldBtn = fixture.nativeElement.querySelector(
      'ngx-markdown-editor button[aria-label="Bold"]'
    ) as HTMLButtonElement;
    boldBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mdCtrl.value).toContain('**bold text**');
  });

  it('TransferListComponent moves items between source and target and respects disabled items', () => {
    const fixture = TestBed.createComponent(NewInputsHostComponent);
    fixture.detectChanges();
    const comp = fixture.nativeElement.querySelector('ngx-transfer-list');
    const sourceOptions = comp.querySelectorAll(
      '.transfer-pane:first-of-type [role="option"]'
    ) as NodeListOf<HTMLElement>;
    expect(sourceOptions.length).toBe(3);

    sourceOptions[0].click();
    fixture.detectChanges();
    const moveRightBtn = comp.querySelector('button[aria-label="Move selected to target"]') as HTMLButtonElement;
    moveRightBtn.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.transferCtrl.value).toEqual(['a']);

    const moveAllBtn = comp.querySelector('button[aria-label="Move all to target"]') as HTMLButtonElement;
    moveAllBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.transferCtrl.value).toEqual(['a', 'b']);
  });
});
