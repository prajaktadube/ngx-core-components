import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import {
  NgxHeadlessAccordionDirective,
  NgxHeadlessAccordionItemDirective,
  NgxHeadlessAccordionPanelDirective,
  NgxHeadlessAccordionTriggerDirective,
} from './headless-accordion.directive';

const meta: Meta = {
  title: 'Unstyled (Headless)/HeadlessAccordion',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        NgxHeadlessAccordionDirective,
        NgxHeadlessAccordionItemDirective,
        NgxHeadlessAccordionTriggerDirective,
        NgxHeadlessAccordionPanelDirective,
      ],
    }),
  ],
  argTypes: {
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

export const SingleAndMultiExpand: Story = {
  render: args => ({
    props: args,
    template: `
      <div ngxHeadlessAccordion [multiple]="multiple" [expandedIds]="expandedIds" [disabled]="disabled" style="max-width:440px;font-family:system-ui,sans-serif;display:flex;flex-direction:column;gap:8px;">
        <div ngxHeadlessAccordionItem="zero-css" style="border:1px solid #e2e8f0;border-radius:8px;">
          <button type="button" ngxHeadlessAccordionTrigger style="width:100%;padding:10px 14px;border:0;background:#f8fafc;text-align:left;font-weight:600;cursor:pointer;">
            1. Zero Default CSS
          </button>
          <div ngxHeadlessAccordionPanel style="padding:10px 14px;font-size:13px;color:#475569;">
            Bring Tailwind, PandaCSS, or custom CSS classes with zero specificity battles.
          </div>
        </div>
        <div ngxHeadlessAccordionItem="aria-kbd" style="border:1px solid #e2e8f0;border-radius:8px;">
          <button type="button" ngxHeadlessAccordionTrigger style="width:100%;padding:10px 14px;border:0;background:#f8fafc;text-align:left;font-weight:600;cursor:pointer;">
            2. ARIA + Keyboard Wiring
          </button>
          <div ngxHeadlessAccordionPanel style="padding:10px 14px;font-size:13px;color:#475569;">
            Automatically manages aria-expanded, aria-controls, region roles, and Home/End/Arrow keys.
          </div>
        </div>
      </div>
    `,
  }),
  args: {
    multiple: false,
    expandedIds: ['zero-css'],
    disabled: false,
  },
};

export const MultipleOpen: Story = {
  ...SingleAndMultiExpand,
  args: {
    multiple: true,
    expandedIds: ['zero-css', 'aria-kbd'],
    disabled: false,
  },
};
