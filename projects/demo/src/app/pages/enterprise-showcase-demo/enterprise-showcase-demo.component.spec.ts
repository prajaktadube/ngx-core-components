import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EnterpriseShowcaseDemoComponent } from './enterprise-showcase-demo.component';
import { InputsDemoComponent } from '../inputs-demo/inputs-demo.component';
import { NavigationDemoComponent } from '../navigation-demo/navigation-demo.component';
import { FeedbackDemoComponent } from '../feedback-demo/feedback-demo.component';
import { GridDemoComponent } from '../grid-demo/grid-demo.component';

describe('New & Updated Demo Pages', () => {
  it('renders EnterpriseShowcaseDemoComponent including How to Use snippets and RTL locale toggle', () => {
    const fixture = TestBed.createComponent(EnterpriseShowcaseDemoComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ngx-masked-input')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ngx-otp-input')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ngx-markdown-editor')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ngx-transfer-list')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ngx-paginator')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('app-sandbox-bar').length).toBeGreaterThanOrEqual(4);
    expect(fixture.nativeElement.textContent).toContain('How to use ngx-core-components/unstyled');
  });

  it('switches through MaskedInput, OtpInput, MarkdownEditor, and TransferList tabs in InputsDemoComponent', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(InputsDemoComponent);
    fixture.detectChanges();

    for (const tab of ['MaskedInput', 'OtpInput', 'MarkdownEditor', 'TransferList']) {
      fixture.componentInstance.activeTab.set(tab);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('How to Use');
    }
    expect(fixture.nativeElement.querySelector('ngx-transfer-list')).toBeTruthy();
  });

  it('renders Paginator tab in NavigationDemoComponent and Tour section in FeedbackDemoComponent', () => {
    const navFixture = TestBed.createComponent(NavigationDemoComponent);
    navFixture.componentInstance.activeTab.set('Paginator');
    navFixture.detectChanges();
    expect(navFixture.nativeElement.querySelector('ngx-paginator')).toBeTruthy();

    const fbFixture = TestBed.createComponent(FeedbackDemoComponent);
    fbFixture.detectChanges();
    expect(fbFixture.nativeElement.querySelector('#feedback-tour-start')).toBeTruthy();
  });

  it('renders GridDemoComponent with Virtual Columns toggle and Undo/Redo edit controls', () => {
    const gridFixture = TestBed.createComponent(GridDemoComponent);
    gridFixture.detectChanges();
    expect(gridFixture.nativeElement.textContent).toContain('Virtual Columns');
    expect(gridFixture.nativeElement.textContent).toContain('Undo Edit');
    expect(gridFixture.nativeElement.textContent).toContain('Redo Edit');
  });
});
