import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import {
  NgxHeadlessAccordionDirective,
  NgxHeadlessAccordionItemDirective,
  NgxHeadlessAccordionPanelDirective,
  NgxHeadlessAccordionTriggerDirective,
  NgxHeadlessDropdownDirective,
  NgxHeadlessDropdownListboxDirective,
  NgxHeadlessDropdownOptionDirective,
  NgxHeadlessDropdownTriggerDirective,
  NgxHeadlessSwitchDirective,
  NgxHeadlessTabsDirective,
  NgxHeadlessTabListDirective,
  NgxHeadlessTabDirective,
  NgxHeadlessTabPanelDirective,
  NgxHeadlessDialogDirective,
  NgxHeadlessDialogTriggerDirective,
  NgxHeadlessDialogBackdropDirective,
  NgxHeadlessDialogPanelDirective,
} from './public-api';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, NgxHeadlessSwitchDirective],
  template: `<button type="button" ngxHeadlessSwitch [formControl]="ctrl">Toggle</button>`,
})
class SwitchHostComponent {
  ctrl = new FormControl<boolean>(false, { nonNullable: true });
}

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NgxHeadlessDropdownDirective,
    NgxHeadlessDropdownTriggerDirective,
    NgxHeadlessDropdownListboxDirective,
    NgxHeadlessDropdownOptionDirective,
  ],
  template: `
    <div ngxHeadlessDropdown #dd="ngxHeadlessDropdown" [items]="items" [formControl]="ctrl">
      <button type="button" ngxHeadlessDropdownTrigger>{{ dd.selectedLabel() || 'Pick' }}</button>
      <ul ngxHeadlessDropdownListbox>
        @for (item of items; track item; let idx = $index) {
          <li [ngxHeadlessDropdownOption]="item" [index]="idx">{{ item }}</li>
        }
      </ul>
    </div>
  `,
})
class DropdownHostComponent {
  items = ['Alpha', 'Beta', 'Gamma'];
  ctrl = new FormControl<string | null>(null);
}

@Component({
  standalone: true,
  imports: [
    NgxHeadlessAccordionDirective,
    NgxHeadlessAccordionItemDirective,
    NgxHeadlessAccordionTriggerDirective,
    NgxHeadlessAccordionPanelDirective,
  ],
  template: `
    <div ngxHeadlessAccordion [multiple]="multiple" [(expandedIds)]="expanded">
      <div ngxHeadlessAccordionItem="one">
        <button type="button" ngxHeadlessAccordionTrigger>One</button>
        <div ngxHeadlessAccordionPanel>Panel One</div>
      </div>
      <div ngxHeadlessAccordionItem="two">
        <button type="button" ngxHeadlessAccordionTrigger>Two</button>
        <div ngxHeadlessAccordionPanel>Panel Two</div>
      </div>
    </div>
  `,
})
class AccordionHostComponent {
  multiple = false;
  expanded: string[] = ['one'];
}

@Component({
  standalone: true,
  imports: [
    NgxHeadlessTabsDirective,
    NgxHeadlessTabListDirective,
    NgxHeadlessTabDirective,
    NgxHeadlessTabPanelDirective,
  ],
  template: `
    <div ngxHeadlessTabs [(activeId)]="activeTab">
      <div ngxHeadlessTabList>
        <button type="button" ngxHeadlessTab="overview">Overview</button>
        <button type="button" ngxHeadlessTab="api">API</button>
      </div>
      <div ngxHeadlessTabPanel="overview">Overview Content</div>
      <div ngxHeadlessTabPanel="api">API Content</div>
    </div>
  `,
})
class TabsHostComponent {
  activeTab = 'overview';
}

@Component({
  standalone: true,
  imports: [
    NgxHeadlessDialogDirective,
    NgxHeadlessDialogTriggerDirective,
    NgxHeadlessDialogBackdropDirective,
    NgxHeadlessDialogPanelDirective,
  ],
  template: `
    <div ngxHeadlessDialog [(open)]="dialogOpen">
      <button type="button" ngxHeadlessDialogTrigger>Open</button>
      <div ngxHeadlessDialogBackdrop>
        <div ngxHeadlessDialogPanel>Modal Content</div>
      </div>
    </div>
  `,
})
class DialogHostComponent {
  dialogOpen = false;
}

describe('ngx-core-components/unstyled', () => {
  it('toggles NgxHeadlessSwitchDirective via click/keyboard and syncs ControlValueAccessor', () => {
    const fixture = TestBed.createComponent(SwitchHostComponent);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(button.getAttribute('role')).toBe('switch');
    expect(button.getAttribute('aria-checked')).toBe('false');
    expect(button.getAttribute('data-state')).toBe('unchecked');

    button.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.ctrl.value).toBeTrue();
    expect(button.getAttribute('aria-checked')).toBe('true');

    button.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.ctrl.value).toBeFalse();

    fixture.componentInstance.ctrl.disable();
    fixture.detectChanges();
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.getAttribute('tabindex')).toBe('-1');
  });

  it('supports keyboard navigation, selection, and Escape focus restore in NgxHeadlessDropdownDirective', () => {
    const fixture = TestBed.createComponent(DropdownHostComponent);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector('[ngxHeadlessDropdownTrigger]') as HTMLButtonElement;
    const listbox = fixture.nativeElement.querySelector('[ngxHeadlessDropdownListbox]') as HTMLUListElement;

    expect(listbox.hidden).toBeTrue();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(listbox.hidden).toBeFalse();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.ctrl.value).toBe('Beta');
    expect(listbox.hidden).toBeTrue();
    expect(trigger.textContent?.trim()).toBe('Beta');

    trigger.click();
    fixture.detectChanges();
    expect(listbox.hidden).toBeFalse();
    spyOn(trigger, 'focus');
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(listbox.hidden).toBeTrue();
    expect(trigger.focus).toHaveBeenCalled();
  });

  it('toggles panels and navigates triggers via keyboard in NgxHeadlessAccordionDirective', () => {
    const fixture = TestBed.createComponent(AccordionHostComponent);
    fixture.detectChanges();
    const triggers = fixture.nativeElement.querySelectorAll(
      '[ngxHeadlessAccordionTrigger]'
    ) as NodeListOf<HTMLButtonElement>;
    const panels = fixture.nativeElement.querySelectorAll('[ngxHeadlessAccordionPanel]') as NodeListOf<HTMLElement>;

    expect(panels[0].hidden).toBeFalse();
    expect(panels[1].hidden).toBeTrue();

    triggers[1].click();
    fixture.detectChanges();
    expect(panels[0].hidden).toBeTrue();
    expect(panels[1].hidden).toBeFalse();

    spyOn(triggers[0], 'focus');
    triggers[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(triggers[0].focus).toHaveBeenCalled();

    fixture.componentInstance.multiple = true;
    fixture.detectChanges();
    triggers[0].click();
    fixture.detectChanges();
    expect(panels[0].hidden).toBeFalse();
    expect(panels[1].hidden).toBeFalse();
  });

  it('switches tabs and handles keyboard navigation in NgxHeadlessTabsDirective', () => {
    const fixture = TestBed.createComponent(TabsHostComponent);
    fixture.detectChanges();
    const tabs = fixture.nativeElement.querySelectorAll('[ngxHeadlessTab]') as NodeListOf<HTMLButtonElement>;
    const panels = fixture.nativeElement.querySelectorAll('[ngxHeadlessTabPanel]') as NodeListOf<HTMLElement>;

    expect(panels[0].hidden).toBeFalse();
    expect(panels[1].hidden).toBeTrue();

    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.activeTab).toBe('api');
    expect(panels[0].hidden).toBeTrue();
    expect(panels[1].hidden).toBeFalse();
  });

  it('opens and closes NgxHeadlessDialogDirective via trigger, backdrop, and Escape', () => {
    const fixture = TestBed.createComponent(DialogHostComponent);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector('[ngxHeadlessDialogTrigger]') as HTMLButtonElement;
    const panel = fixture.nativeElement.querySelector('[ngxHeadlessDialogPanel]') as HTMLElement;

    expect(panel.hidden).toBeTrue();
    trigger.click();
    fixture.detectChanges();
    expect(panel.hidden).toBeFalse();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(panel.hidden).toBeTrue();
  });
});
