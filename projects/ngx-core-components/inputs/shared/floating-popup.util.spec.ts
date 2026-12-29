import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NgxOverlayService } from 'ngx-core-components/dialog';
import { AutocompleteComponent } from '../autocomplete/autocomplete.component';
import { DatePickerComponent } from '../date-picker/date-picker.component';
import { DropdownComponent, type DropdownOption } from '../dropdown/dropdown.component';
import { computeFloatingPopupPosition } from './floating-popup.util';

@Component({
  standalone: true,
  imports: [DropdownComponent, DatePickerComponent, AutocompleteComponent],
  template: `
    <div style="width: 180px; height: 48px; overflow: hidden;">
      <ngx-dropdown [options]="options" label="Environment" />
      <ngx-date-picker label="Target Date" />
      <ngx-autocomplete [options]="options" label="Search Option" />
    </div>
  `,
})
class OverflowHostComponent {
  readonly options: DropdownOption[] = [
    { label: 'Production', value: 'prod' },
    { label: 'Staging', value: 'staging' },
  ];
}

describe('Floating popup viewport positioning', () => {
  it('opens below anchor when viewport space below is sufficient', () => {
    const fakeEl = {
      closest: () => null,
      getBoundingClientRect: () => ({ top: 40, bottom: 80, left: 24, right: 224, width: 200, height: 40 }),
    } as unknown as HTMLElement;

    const pos = computeFloatingPopupPosition(fakeEl, { anchorSelector: '.trigger', estimatedHeight: 240 }, 1005);
    expect(pos.placement).toBe('bottom');
    expect(pos.top).toBe('84px');
    expect(pos.bottom).toBeNull();
    expect(pos.left).toBe('24px');
    expect(pos.width).toBe('200px');
    expect(pos.zIndex).toBe(1005);
  });

  it('flips upward above the anchor near the bottom of the viewport and clamps horizontally', () => {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const fakeEl = {
      closest: () => null,
      getBoundingClientRect: () => ({
        top: vh - 60,
        bottom: vh - 20,
        left: vw - 100,
        right: vw + 140,
        width: 240,
        height: 40,
      }),
    } as unknown as HTMLElement;

    const pos = computeFloatingPopupPosition(fakeEl, { anchorSelector: '.trigger', estimatedHeight: 280 });
    expect(pos.placement).toBe('top');
    expect(pos.top).toBeNull();
    expect(pos.bottom).toBe('64px');
    expect(parseFloat(pos.left)).toBeLessThanOrEqual(vw - 240 - 8);
  });

  it('uses fixed viewport positioning and overlay stacking for Dropdown, DatePicker, and Autocomplete inside overflow:hidden', () => {
    const fixture = TestBed.createComponent(OverflowHostComponent);
    const overlay = TestBed.inject(NgxOverlayService);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('.ngx-dropdown-trigger') as HTMLElement;
    trigger.click();
    fixture.detectChanges();

    const dropdownPopup = fixture.nativeElement.querySelector('.ngx-dropdown-popup') as HTMLElement;
    expect(dropdownPopup).toBeTruthy();
    expect(getComputedStyle(dropdownPopup).position).toBe('fixed');
    expect(overlay.activeCount()).toBe(1);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.ngx-dropdown-popup')).toBeNull();
    expect(overlay.activeCount()).toBe(0);

    const dateWrap = fixture.nativeElement.querySelector('.ngx-date-wrap') as HTMLElement;
    dateWrap.click();
    fixture.detectChanges();

    const datePopover = fixture.nativeElement.querySelector('.ngx-date-popover') as HTMLElement;
    expect(datePopover).toBeTruthy();
    expect(getComputedStyle(datePopover).position).toBe('fixed');
    expect(overlay.activeCount()).toBe(1);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.ngx-date-popover')).toBeNull();

    const acInput = fixture.nativeElement.querySelector('.ngx-ac-input') as HTMLInputElement;
    acInput.value = 'p';
    acInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const acPanel = fixture.nativeElement.querySelector('.ngx-ac-panel') as HTMLElement;
    expect(acPanel).toBeTruthy();
    expect(getComputedStyle(acPanel).position).toBe('fixed');
  });

  it('compensates coordinates when an ancestor creates a fixed containing block via transform', () => {
    const cb = document.createElement('div');
    cb.style.position = 'fixed';
    cb.style.top = '40px';
    cb.style.left = '200px';
    cb.style.transform = 'translateY(-4px)';
    cb.style.width = '300px';
    cb.style.height = '100px';

    const anchor = document.createElement('div');
    anchor.style.width = '200px';
    anchor.style.height = '40px';
    cb.appendChild(anchor);
    document.body.appendChild(cb);

    try {
      const cbRect = cb.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      const pos = computeFloatingPopupPosition(anchor, { anchorSelector: '.trigger', preferredWidth: 200 }, 1000);
      expect(pos.placement).toBe('bottom');
      expect(parseFloat(pos.top ?? '0')).toBeCloseTo(anchorRect.bottom + 4 - cbRect.top, 0);
      expect(parseFloat(pos.left)).toBeCloseTo(anchorRect.left - cbRect.left, 0);
    } finally {
      cb.remove();
    }
  });
});
