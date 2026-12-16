import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CopyButtonComponent } from './copy-button.component';
import { LoadingOverlayDirective } from '../loading-overlay/loading-overlay.directive';

@Component({
  standalone: true,
  imports: [CopyButtonComponent, LoadingOverlayDirective],
  template: `
    <div [ngxLoading]="busy" ngxLoadingLabel="Saving changes...">
      <ngx-copy-button [value]="'npm install ngx-core-components'" (copiedChange)="copiedText = $event" />
    </div>
  `,
})
class FeedbackUtilitiesHostComponent {
  busy = false;
  copiedText = '';
}

describe('CopyButtonComponent and LoadingOverlayDirective', () => {
  it('toggles accessible loading overlay via [ngxLoading]', () => {
    const fixture = TestBed.createComponent(FeedbackUtilitiesHostComponent);
    fixture.detectChanges();

    const hostDiv = fixture.nativeElement.querySelector('div') as HTMLElement;
    expect(hostDiv.getAttribute('aria-busy')).toBeNull();
    expect(hostDiv.querySelector('.ngx-loading-overlay')).toBeNull();

    fixture.componentInstance.busy = true;
    fixture.detectChanges();
    expect(hostDiv.getAttribute('aria-busy')).toBe('true');
    expect(hostDiv.querySelector('.ngx-loading-label')?.textContent).toContain('Saving changes...');
  });

  it('copies text cleanly when CopyButton is clicked', async () => {
    const writeTextSpy = jasmine.createSpy('writeText').and.resolveTo();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextSpy },
    });

    const fixture = TestBed.createComponent(FeedbackUtilitiesHostComponent);
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('.ngx-copy-btn') as HTMLButtonElement;
    btn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(writeTextSpy).toHaveBeenCalledWith('npm install ngx-core-components');
    expect(fixture.componentInstance.copiedText).toBe('npm install ngx-core-components');
  });
});
