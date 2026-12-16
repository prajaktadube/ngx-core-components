import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import {
  NgxHeadlessTabDirective,
  NgxHeadlessTabListDirective,
  NgxHeadlessTabPanelDirective,
  NgxHeadlessTabsDirective,
} from './headless-tabs.directive';

const meta: Meta = {
  title: 'Unstyled (Headless)/HeadlessTabs',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        NgxHeadlessTabsDirective,
        NgxHeadlessTabListDirective,
        NgxHeadlessTabDirective,
        NgxHeadlessTabPanelDirective,
      ],
    }),
  ],
  argTypes: {
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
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
        ngxHeadlessTabs
        [(activeId)]="activeId"
        [orientation]="orientation"
        [disabled]="disabled"
        style="max-width:480px;font-family:system-ui,sans-serif;"
      >
        <div ngxHeadlessTabList style="display:flex;gap:8px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;">
          <button
            type="button"
            ngxHeadlessTab="overview"
            #t1="ngxHeadlessTab"
            [style.fontWeight]="t1.selected() ? '700' : '500'"
            style="padding:6px 12px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;"
          >
            Overview
          </button>
          <button
            type="button"
            ngxHeadlessTab="tokens"
            #t2="ngxHeadlessTab"
            [style.fontWeight]="t2.selected() ? '700' : '500'"
            style="padding:6px 12px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;"
          >
            Tokens
          </button>
          <button
            type="button"
            ngxHeadlessTab="a11y"
            #t3="ngxHeadlessTab"
            [style.fontWeight]="t3.selected() ? '700' : '500'"
            style="padding:6px 12px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;"
          >
            Accessibility
          </button>
        </div>

        <div ngxHeadlessTabPanel="overview" style="padding:14px 4px;color:#334155;font-size:14px;">
          Overview panel with roving tabindex and Home/End/Arrow keyboard navigation.
        </div>
        <div ngxHeadlessTabPanel="tokens" style="padding:14px 4px;color:#334155;font-size:14px;">
          Tokens panel styled completely by the host application.
        </div>
        <div ngxHeadlessTabPanel="a11y" style="padding:14px 4px;color:#334155;font-size:14px;">
          Accessibility panel wired with automatic aria-controls and aria-labelledby IDs.
        </div>
      </div>
    `,
  }),
  args: {
    activeId: 'overview',
    orientation: 'horizontal',
    disabled: false,
  },
};
