import { TestBed } from '@angular/core/testing';
import { ANALYTICS_OPT_OUT_KEY, DemoAnalyticsService } from './demo-analytics.service';

describe('DemoAnalyticsService', () => {
  let service: DemoAnalyticsService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(DemoAnalyticsService);
  });

  it('skips tracking on localhost or headless webdriver sessions by default', () => {
    expect(service.isEnabled()).toBeFalse();
    expect(service.track('demo_page_view', { route: '/grid' })).toBeFalse();
  });

  it('sends cleaned events through window.gtag when enabled and omits undefined params', () => {
    const gtagSpy = jasmine.createSpy('gtag');
    (window as Window & { gtag?: unknown }).gtag = gtagSpy;
    spyOn(service, 'isEnabled').and.returnValue(true);

    const sent = service.track('stackblitz_open', {
      recipe_id: 'spreadsheet',
      angular_version: 20,
      zoneless: true,
      unused: undefined,
    });

    expect(sent).toBeTrue();
    expect(gtagSpy).toHaveBeenCalledWith('event', 'stackblitz_open', {
      recipe_id: 'spreadsheet',
      angular_version: 20,
      zoneless: true,
    });
    delete (window as Window & { gtag?: unknown }).gtag;
  });

  it('falls back to dataLayer.push when gtag is unavailable', () => {
    const dataLayer: unknown[] = [];
    (window as Window & { gtag?: unknown; dataLayer?: unknown[] }).gtag = undefined;
    (window as Window & { dataLayer?: unknown[] }).dataLayer = dataLayer;
    spyOn(service, 'isEnabled').and.returnValue(true);

    expect(service.track('copy_code', { recipe_id: 'pdf-viewer', route: '/pdf-viewer' })).toBeTrue();
    expect(dataLayer).toEqual([{ event: 'copy_code', recipe_id: 'pdf-viewer', route: '/pdf-viewer' }]);
    delete (window as Window & { dataLayer?: unknown[] }).dataLayer;
  });

  it('classifies outbound URLs without leaking full URLs or query strings', () => {
    const trackSpy = spyOn(service, 'track').and.returnValue(true);
    service.trackOutboundUrl('https://github.com/prajaktadube/ngx-core-components?ref=nav');
    service.trackOutboundUrl('https://www.npmjs.com/package/ngx-core-components');
    service.trackOutboundUrl('https://stackblitz.com/edit/demo');
    service.trackOutboundUrl('https://prajaktadube.github.io/ngx-core-components/storybook/');
    service.trackOutboundUrl('https://evil-github.com/spoof');
    service.trackOutboundUrl('https://github.com.evil.org/spoof');

    expect(trackSpy).toHaveBeenCalledWith('outbound_click', { target: 'github' });
    expect(trackSpy).toHaveBeenCalledWith('outbound_click', { target: 'npm' });
    expect(trackSpy).toHaveBeenCalledWith('outbound_click', { target: 'stackblitz' });
    expect(trackSpy).toHaveBeenCalledWith('outbound_click', { target: 'storybook' });
    expect(trackSpy).toHaveBeenCalledWith('outbound_click', { target: 'other' });
  });

  it('persists explicit opt-out flag in localStorage', () => {
    service.setOptOut(true);
    expect(localStorage.getItem(ANALYTICS_OPT_OUT_KEY)).toBe('1');
    service.setOptOut(false);
    expect(localStorage.getItem(ANALYTICS_OPT_OUT_KEY)).toBeNull();
  });
});
