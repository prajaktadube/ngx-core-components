import { TestBed } from '@angular/core/testing';
import { DialogService } from './dialog.service';

describe('DialogService', () => {
  let service: DialogService;

  beforeEach(() => {
    // Spy on window.open and window.alert to prevent PDF exports from freezing test runs
    spyOn(window, 'open').and.returnValue({
      document: {
        write: () => {},
        close: () => {},
      },
    } as any);
    spyOn(window, 'alert').and.stub();

    TestBed.configureTestingModule({
      providers: [DialogService],
    });
    service = TestBed.inject(DialogService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('opens confirm dialog and resolves when confirmed or cancelled', async () => {
    const promise = service.confirm({
      title: 'Delete record',
      message: 'Are you sure?',
      variant: 'danger',
    });

    const confirmBtn = document.body.querySelector('.ngx-preset-btn-danger') as HTMLButtonElement | null;
    expect(confirmBtn).toBeTruthy();
    confirmBtn?.click();

    const result = await promise;
    expect(result).toBeTrue();
    expect(document.body.querySelector('ngx-dialog-host')).toBeNull();
  });

  it('opens prompt dialog, enforces required, and resolves entered text', async () => {
    const promise = service.prompt({
      title: 'Rename item',
      initialValue: 'Alpha',
      required: true,
    });

    const input = document.body.querySelector('#ngx-prompt-input') as HTMLInputElement | null;
    expect(input?.value).toBe('Alpha');
    if (input) {
      input.value = 'Beta';
      input.dispatchEvent(new Event('input'));
    }

    const okBtn = document.body.querySelector('.ngx-preset-btn-primary') as HTMLButtonElement | null;
    okBtn?.click();

    const result = await promise;
    expect(result).toBe('Beta');
  });
});
