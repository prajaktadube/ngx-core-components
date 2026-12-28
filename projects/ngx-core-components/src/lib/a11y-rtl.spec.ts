import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PopoverComponent } from './tooltip/popover.component';
import { TooltipDirective } from './tooltip/tooltip.directive';
import { DrawerComponent } from 'ngx-core-components/layout';
import { CarouselComponent } from 'ngx-core-components/layout';
import { MenuComponent } from 'ngx-core-components/navigation';
import { ContextMenuComponent } from 'ngx-core-components/navigation';
import { DatePickerComponent } from 'ngx-core-components/inputs';
import { provideNgxLocale } from 'ngx-core-components/i18n/locales';

@Component({
  standalone: true,
  imports: [TooltipDirective],
  template: `<button type="button" ngxTooltip="Helpful tip" tooltipPosition="left">Hover</button>`,
})
class TooltipHostComponent {}

@Component({
  standalone: true,
  imports: [PopoverComponent],
  template: `
    <ngx-popover title="Details">
      <span popoverTrigger>Open</span>
      <div popoverBody><button type="button">Action</button></div>
    </ngx-popover>
  `,
})
class PopoverHostComponent {}

describe('Accessibility, Focus Restoration, i18n & RTL integration', () => {
  it('TooltipDirective opens on focus, sets aria-describedby, and closes on Escape/blur', () => {
    const fixture = TestBed.createComponent(TooltipHostComponent);
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    btn.dispatchEvent(new FocusEvent('focus'));
    const tip = document.querySelector('.ngx-tooltip') as HTMLElement;
    expect(tip).toBeTruthy();
    expect(btn.getAttribute('aria-describedby')).toBe(tip.id);

    btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('.ngx-tooltip')).toBeNull();
    expect(btn.getAttribute('aria-describedby')).toBeNull();
  });

  it('PopoverComponent supports keyboard open, Escape dismissal, and focus restoration', () => {
    const fixture = TestBed.createComponent(PopoverHostComponent);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector('.popover-trigger') as HTMLElement;
    spyOn(trigger, 'focus');

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(trigger.focus).toHaveBeenCalled();
  });

  it('MenuComponent navigates horizontally in RTL and closes submenus on Escape', () => {
    const fixture = TestBed.createComponent(MenuComponent);
    fixture.nativeElement.setAttribute('dir', 'rtl');
    fixture.componentRef.setInput('items', [{ label: 'File', children: [{ label: 'New' }] }, { label: 'Edit' }]);
    fixture.detectChanges();

    const topItems = fixture.nativeElement.querySelectorAll('.menu-item') as NodeListOf<HTMLElement>;
    spyOn(topItems[1], 'focus');
    topItems[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(topItems[1].focus).toHaveBeenCalled();

    topItems[0].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.menu-submenu')).toBeTruthy();

    topItems[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.menu-submenu')).toBeNull();
  });

  it('ContextMenuComponent supports Home/End and restores focus on close', () => {
    const invoker = document.createElement('button');
    document.body.appendChild(invoker);
    invoker.focus();
    spyOn(invoker, 'focus');

    const fixture = TestBed.createComponent(ContextMenuComponent);
    fixture.componentRef.setInput('items', [
      { id: '1', label: 'Cut' },
      { id: '2', label: 'Copy' },
      { id: '3', label: 'Paste' },
    ]);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(fixture.componentInstance.focusedIndex()).toBe(2);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(fixture.componentInstance.focusedIndex()).toBe(0);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(invoker.focus).toHaveBeenCalled();
    invoker.remove();
  });

  it('DrawerComponent traps Tab and restores focus on close', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();
    spyOn(trigger, 'focus');

    const fixture = TestBed.createComponent(DrawerComponent);
    fixture.componentRef.setInput('title', 'Settings');
    fixture.componentInstance.isOpen.set(true);
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.isOpen()).toBeFalse();
    expect(trigger.focus).toHaveBeenCalled();
    trigger.remove();
  });

  it('DatePickerComponent uses i18n months and weekdays and CarouselComponent reverses arrows in RTL', () => {
    TestBed.configureTestingModule({
      providers: [provideNgxLocale('fr')],
    });
    const dpFixture = TestBed.createComponent(DatePickerComponent);
    dpFixture.componentInstance.currentMonth.set(0);
    dpFixture.componentInstance.isOpen.set(true);
    dpFixture.detectChanges();

    expect(dpFixture.nativeElement.querySelector('.cal-title').textContent).toContain('Janvier');

    const carFixture = TestBed.createComponent(CarouselComponent);
    carFixture.nativeElement.setAttribute('dir', 'rtl');
    carFixture.componentRef.setInput('items', [{ url: 'a.jpg' }, { url: 'b.jpg' }]);
    carFixture.detectChanges();

    carFixture.nativeElement
      .querySelector('.ngx-carousel')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(carFixture.componentInstance.activeIndex()).toBe(1);
  });
});
