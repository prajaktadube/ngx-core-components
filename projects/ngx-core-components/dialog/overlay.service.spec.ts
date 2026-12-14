import { TestBed } from '@angular/core/testing';
import { NgxOverlayService } from './overlay.service';

describe('NgxOverlayService', () => {
  it('assigns ascending z-index and closes only top-most overlay on Escape', () => {
    TestBed.configureTestingModule({ providers: [NgxOverlayService] });
    const service = TestBed.inject(NgxOverlayService);

    let firstClosed = false;
    let secondClosed = false;

    const first = service.register({ close: () => (firstClosed = true) });
    const second = service.register({ close: () => (secondClosed = true) });

    expect(second.zIndex).toBeGreaterThan(first.zIndex);
    expect(service.isTopMost(second.id)).toBeTrue();
    expect(service.isTopMost(first.id)).toBeFalse();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(secondClosed).toBeTrue();
    expect(firstClosed).toBeFalse();

    service.unregister(second.id);
    expect(service.isTopMost(first.id)).toBeTrue();
    service.unregister(first.id);
    expect(service.activeCount()).toBe(0);
  });
});
