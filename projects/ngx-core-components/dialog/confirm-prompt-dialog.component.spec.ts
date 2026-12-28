import { TestBed } from '@angular/core/testing';
import { ConfirmDialogComponent, PromptDialogComponent } from './confirm-prompt-dialog.component';
import type { DialogRef } from './dialog.service';

describe('ConfirmDialogComponent & PromptDialogComponent', () => {
  it('closes ConfirmDialogComponent with boolean confirmation result', async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    const refSpy = jasmine.createSpyObj<DialogRef<boolean>>('DialogRef', ['close']);
    fixture.componentInstance.dialogData = {
      title: 'Delete item?',
      message: 'This cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Keep',
      variant: 'danger',
    };
    fixture.componentInstance.dialogRef = refSpy;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Delete item?');
    fixture.componentInstance.close(true);
    expect(refSpy.close).toHaveBeenCalledWith(true);
  });

  it('validates input and submits/cancels PromptDialogComponent', async () => {
    await TestBed.configureTestingModule({
      imports: [PromptDialogComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(PromptDialogComponent);
    const refSpy = jasmine.createSpyObj<DialogRef<string | null>>('DialogRef', ['close']);
    fixture.componentInstance.dialogData = {
      title: 'Rename board',
      required: true,
      placeholder: 'New name',
    };
    fixture.componentInstance.dialogRef = refSpy;
    fixture.detectChanges();

    fixture.componentInstance.submit();
    expect(refSpy.close).not.toHaveBeenCalled();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'Sprint 12';
    fixture.componentInstance.onInput({ target: input } as unknown as Event);
    fixture.componentInstance.submit();
    expect(refSpy.close).toHaveBeenCalledWith('Sprint 12');

    fixture.componentInstance.cancel();
    expect(refSpy.close).toHaveBeenCalledWith(null);
  });
});
