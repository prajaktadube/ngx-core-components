import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FeedbackWidgetComponent } from './feedback-widget.component';
import { DemoAnalyticsService } from './demo-analytics.service';

describe('FeedbackWidgetComponent', () => {
  let fixture: ComponentFixture<FeedbackWidgetComponent>;
  let analytics: DemoAnalyticsService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [FeedbackWidgetComponent],
    }).compileComponents();
    analytics = TestBed.inject(DemoAnalyticsService);
    fixture = TestBed.createComponent(FeedbackWidgetComponent);
    fixture.componentRef.setInput('routePath', '/spreadsheet');
    fixture.detectChanges();
  });

  it('tracks 1-click helpfulness rating in GA4 without PII and remembers vote per route', () => {
    const trackSpy = spyOn(analytics, 'track').and.returnValue(true);

    fixture.componentInstance.submitVote('up');
    fixture.detectChanges();

    expect(trackSpy).toHaveBeenCalledWith('feedback_rating', {
      route: '/spreadsheet',
      helpful: true,
      rating: 5,
    });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Thanks for rating Spreadsheet!');
  });

  it('builds a pre-filled GitHub Issue URL and tracks only structured intent in GA4', () => {
    const trackSpy = spyOn(analytics, 'track').and.returnValue(true);
    const openSpy = spyOn(window, 'open');

    const comp = fixture.componentInstance;
    comp.openModal('feature');
    comp.title.set('Add conditional formatting');
    comp.details.set('Color negative variances red. Email me at private@example.com');
    fixture.detectChanges();

    const url = comp.buildGitHubIssueUrl();
    expect(url).toContain('https://github.com/prajaktadube/ngx-core-components/issues/new?');
    expect(url).toContain('labels=enhancement');
    expect(url).toContain('%2Fspreadsheet');
    expect(url).toContain('v0.5.2');

    comp.submitToGitHub();
    expect(openSpy).toHaveBeenCalledWith(url, '_blank', 'noopener,noreferrer');
    // Crucial: zero free text or email ever sent to GA4
    expect(trackSpy).toHaveBeenCalledWith('feedback_intent', {
      route: '/spreadsheet',
      kind: 'feature',
    });
    expect(comp.modalOpen()).toBeFalse();
  });

  it('closes the modal when Escape is pressed', () => {
    const comp = fixture.componentInstance;
    comp.openModal('bug');
    expect(comp.modalOpen()).toBeTrue();
    comp.onEscape();
    expect(comp.modalOpen()).toBeFalse();
  });
});
