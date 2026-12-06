import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import {
  NgxHeadlessDropdownDirective,
  NgxHeadlessDropdownListboxDirective,
  NgxHeadlessDropdownOptionDirective,
  NgxHeadlessDropdownTriggerDirective,
} from './headless-dropdown.directive';

const meta: Meta = {
  title: 'Unstyled (Headless)/HeadlessDropdown',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        NgxHeadlessDropdownDirective,
        NgxHeadlessDropdownTriggerDirective,
        NgxHeadlessDropdownListboxDirective,
        NgxHeadlessDropdownOptionDirective,
      ],
    }),
  ],
  argTypes: {
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: args => ({
    props: args,
    template: `
      <div
        ngxHeadlessDropdown
        #dd="ngxHeadlessDropdown"
        [items]="items"
        [value]="value"
        [disabled]="disabled"
        style="position:relative;display:inline-block;font-family:system-ui,sans-serif;"
      >
        <button
          type="button"
          ngxHeadlessDropdownTrigger
          style="min-width:180px;padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;text-align:left;"
        >
          {{ dd.selectedLabel() || 'Select environment' }} ▾
        </button>
        <ul
          ngxHeadlessDropdownListbox
          style="position:absolute;top:100%;left:0;margin:4px 0 0;padding:4px;list-style:none;border:1px solid #cbd5e1;border-radius:8px;background:#fff;min-width:180px;box-shadow:0 8px 20px rgba(0,0,0,0.08);"
        >
          @for (item of items; track item; let i = $index) {
            <li [ngxHeadlessDropdownOption]="item" [index]="i" style="padding:6px 10px;border-radius:6px;cursor:pointer;">
              {{ item }}
            </li>
          }
        </ul>
      </div>
    `,
  }),
  args: {
    items: ['Production', 'Staging', 'Preview', 'Local'],
    value: 'Production',
    disabled: false,
  },
};
