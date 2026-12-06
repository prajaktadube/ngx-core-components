import { TestBed } from '@angular/core/testing';
import { TourService } from './tour.service';

describe('TourService', () => {
  let targetA: HTMLButtonElement;
  let targetB: HTMLButtonElement;

  beforeEach(() => {
    targetA = document.createElement('button');
    targetA.id = 'tour-step-a';
    targetA.textContent = 'Target A';
    document.body.appendChild(targetA);

    targetB = document.createElement('button');
    targetB.id = 'tour-step-b';
    targetB.textContent = 'Target B';
    document.body.appendChild(targetB);
  });

  afterEach(() => {
    TestBed.inject(TourService).stop();
    targetA.remove();
    targetB.remove();
  });

  it('starts a multi-step spotlight tour, advances steps, and restores focus on stop', async () => {
    const service = TestBed.inject(TourService);
    targetA.focus();
    spyOn(targetA, 'focus');

    await service.start([
      { id: 'one', target: '#tour-step-a', title: 'Step 1', content: 'Click here first.' },
      { id: 'two', target: targetB, title: 'Step 2', content: 'Then review this panel.' },
    ]);

    expect(service.isActive()).toBeTrue();
    expect(service.activeStep()?.title).toBe('Step 1');
    expect(document.querySelector('ngx-tour-host .tour-title')?.textContent).toContain('Step 1');

    await service.next();
    expect(service.activeIndex()).toBe(1);
    expect(document.querySelector('ngx-tour-host .tour-title')?.textContent).toContain('Step 2');

    await service.next();
    expect(service.isActive()).toBeFalse();
    expect(document.querySelector('ngx-tour-host')).toBeNull();
    expect(targetA.focus).toHaveBeenCalled();
  });

  it('closes on Escape key', async () => {
    const service = TestBed.inject(TourService);
    await service.start([{ id: 'one', target: targetA, title: 'Welcome', content: 'Intro' }]);

    expect(service.isActive()).toBeTrue();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(service.isActive()).toBeFalse();
  });
});
