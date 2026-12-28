import type { FormBuilderField } from './form-builder.component';

export interface ToolboxGroup {
  title: string;
  items: FormBuilderField[];
}

export interface FormTemplate {
  id: string;
  name: string;
  stepTitles?: Record<number, string>;
  fields: FormBuilderField[];
}

export interface FormDesignerSnapshot {
  id: string;
  name: string;
  createdAt: string;
  fields: FormBuilderField[];
  stepTitles: Record<number, string>;
}

export const OPTION_FIELD_TYPES = new Set(['select', 'multi-select', 'segmented-control', 'autocomplete']);
export const TEXT_VALIDATION_TYPES = new Set(['text', 'textarea', 'email', 'password']);
export const RANGE_BOUNDS_TYPES = new Set(['number', 'slider', 'range', 'rating']);

export const PATTERN_PRESETS: { label: string; pattern: string; message: string }[] = [
  { label: 'Custom Regex', pattern: '', message: '' },
  {
    label: 'URL (https://…)',
    pattern: '^https?:\\/\\/.+',
    message: 'Enter a valid URL starting with http:// or https://.',
  },
  {
    label: 'Phone Number',
    pattern: '^\\+?[0-9\\s\\-()]{7,20}$',
    message: 'Enter a valid phone number.',
  },
  {
    label: 'US ZIP / Postal',
    pattern: '^[0-9]{5}(-[0-9]{4})?$',
    message: 'Enter a 5-digit ZIP code (e.g. 94105).',
  },
  {
    label: 'Alphanumeric ID',
    pattern: '^[A-Za-z0-9_-]+$',
    message: 'Only letters, numbers, hyphens, and underscores are allowed.',
  },
];

export const TOOLBOX_GROUPS: ToolboxGroup[] = [
  {
    title: 'Text & Numeric',
    items: [
      { type: 'text', label: 'Short Text', key: 'text', placeholder: 'Enter text...', colSpan: 12 },
      { type: 'textarea', label: 'Long Text', key: 'textarea', placeholder: 'Enter details...', colSpan: 12 },
      { type: 'number', label: 'Number', key: 'number', placeholder: '0', colSpan: 6 },
      { type: 'email', label: 'Email', key: 'email', placeholder: 'name@company.com', colSpan: 6 },
      { type: 'password', label: 'Password', key: 'password', placeholder: 'Enter password...', colSpan: 6 },
      { type: 'currency', label: 'Currency', key: 'amount', currency: 'USD', colSpan: 6 },
      { type: 'phone', label: 'Phone (Intl)', key: 'phone', colSpan: 6 },
    ],
  },
  {
    title: 'Choice & Boolean',
    items: [
      {
        type: 'select',
        label: 'Dropdown',
        key: 'select',
        colSpan: 6,
        options: [
          { label: 'Option 1', value: 'opt1' },
          { label: 'Option 2', value: 'opt2' },
        ],
      },
      {
        type: 'multi-select',
        label: 'Multi-Select',
        key: 'multi_select',
        placeholder: 'Select options...',
        colSpan: 6,
        options: [
          { label: 'Analytics', value: 'analytics' },
          { label: 'Security', value: 'security' },
          { label: 'Automation', value: 'automation' },
        ],
      },
      {
        type: 'segmented-control',
        label: 'Segmented',
        key: 'segmented',
        colSpan: 6,
        options: [
          { label: 'Monthly', value: 'monthly' },
          { label: 'Annual', value: 'annual' },
        ],
      },
      {
        type: 'autocomplete',
        label: 'Autocomplete',
        key: 'autocomplete',
        placeholder: 'Type to search...',
        colSpan: 6,
        options: [
          { label: 'United States', value: 'US' },
          { label: 'Germany', value: 'DE' },
          { label: 'Japan', value: 'JP' },
        ],
      },
      { type: 'checkbox', label: 'Checkbox', key: 'checkbox', colSpan: 6 },
      { type: 'switch', label: 'Toggle Switch', key: 'switch', colSpan: 6 },
    ],
  },
  {
    title: 'Rich & Media',
    items: [
      { type: 'rating', label: 'Star Rating', key: 'rating', max: 5, colSpan: 6 },
      { type: 'slider', label: 'Slider', key: 'slider', min: 0, max: 100, step: 5, colSpan: 6 },
      { type: 'tag-input', label: 'Tag Input', key: 'tags', placeholder: 'Add tag...', colSpan: 12 },
      { type: 'file-upload', label: 'File Upload', key: 'attachment', accept: '.pdf,.png,.jpg', colSpan: 12 },
      { type: 'signature-pad', label: 'E-Signature', key: 'signature', colSpan: 12 },
      { type: 'rich-text', label: 'Rich Text', key: 'body', placeholder: 'Write formatted content...', colSpan: 12 },
    ],
  },
  {
    title: 'Date, Pickers & Layout',
    items: [
      { type: 'date', label: 'Date Picker', key: 'date', colSpan: 6 },
      { type: 'date-range', label: 'Date Range', key: 'date_range', colSpan: 6 },
      { type: 'time', label: 'Time Picker', key: 'time', colSpan: 6 },
      { type: 'color-picker', label: 'Color Picker', key: 'color', value: '#08aaa0', colSpan: 6 },
      {
        type: 'repeater',
        label: 'Repeater Group',
        key: 'items',
        colSpan: 12,
        minItems: 0,
        itemFields: [
          { key: 'name', label: 'Item', type: 'text', required: true },
          { key: 'qty', label: 'Qty', type: 'number', value: 1 },
        ],
      },
      { type: 'section', label: 'Section Header', key: 'section', hint: 'Group related fields', colSpan: 12 },
    ],
  },
];

export const ENTERPRISE_TEMPLATES: FormTemplate[] = [
  {
    id: 'employee-onboarding',
    name: 'Employee Onboarding',
    stepTitles: { 0: 'Applicant Info', 1: 'IT & Sign-off' },
    fields: [
      {
        key: 'sec_1',
        label: 'Personal & Role Details',
        type: 'section',
        hint: 'Core HR record',
        colSpan: 12,
        formStep: 0,
      },
      {
        key: 'full_name',
        label: 'Full Name',
        type: 'text',
        placeholder: 'Jane Doe',
        required: true,
        minLength: 2,
        colSpan: 6,
        formStep: 0,
      },
      {
        key: 'work_email',
        label: 'Work Email',
        type: 'email',
        placeholder: 'jane@acme.com',
        required: true,
        colSpan: 6,
        formStep: 0,
      },
      {
        key: 'department',
        label: 'Department',
        type: 'select',
        required: true,
        colSpan: 6,
        formStep: 0,
        options: [
          { label: 'Engineering', value: 'engineering' },
          { label: 'Product', value: 'product' },
          { label: 'Operations', value: 'operations' },
        ],
      },
      { key: 'start_date', label: 'Start Date', type: 'date', required: true, colSpan: 6, formStep: 0 },
      { key: 'skills', label: 'Primary Skills', type: 'tag-input', colSpan: 12, formStep: 0 },
      { key: 'needs_laptop', label: 'Request Company Laptop', type: 'switch', colSpan: 12, formStep: 1, value: true },
      {
        key: 'laptop_spec',
        label: 'Laptop Specification',
        type: 'segmented-control',
        colSpan: 12,
        formStep: 1,
        options: [
          { label: '14" Pro', value: 'pro_14' },
          { label: '16" Workstation', value: 'ws_16' },
        ],
        conditions: [{ field: 'needs_laptop', operator: 'isTrue', action: 'show' }],
      },
      { key: 'signature', label: 'Policy Acceptance Signature', type: 'signature-pad', colSpan: 12, formStep: 1 },
    ],
  },
  {
    id: 'support-ticket',
    name: 'IT Support Ticket',
    stepTitles: { 0: 'Incident Details' },
    fields: [
      {
        key: 'subject',
        label: 'Issue Summary',
        type: 'text',
        placeholder: 'Brief description',
        required: true,
        colSpan: 12,
      },
      {
        key: 'priority',
        label: 'Priority',
        type: 'segmented-control',
        required: true,
        colSpan: 6,
        value: 'medium',
        options: [
          { label: 'Low', value: 'low' },
          { label: 'Medium', value: 'medium' },
          { label: 'Critical (P1)', value: 'p1' },
        ],
      },
      { key: 'severity_score', label: 'Impact Rating', type: 'rating', max: 5, colSpan: 6 },
      {
        key: 'impact_notes',
        label: 'Business Impact (P1 Escalation)',
        type: 'textarea',
        placeholder: 'Describe affected teams or customers...',
        colSpan: 12,
        conditions: [{ field: 'priority', operator: 'eq', value: 'p1', action: 'show' }],
      },
      { key: 'logs', label: 'Diagnostic Logs', type: 'file-upload', accept: '.log,.txt,.json', colSpan: 12 },
    ],
  },
  {
    id: 'project-brief',
    name: 'Project Brief',
    stepTitles: { 0: 'Scope & Budget' },
    fields: [
      {
        key: 'project_name',
        label: 'Project Name',
        type: 'text',
        placeholder: 'Q4 Analytics Refresh',
        required: true,
        colSpan: 8,
      },
      { key: 'brand_color', label: 'Accent Color', type: 'color-picker', value: '#08aaa0', colSpan: 4 },
      { key: 'owner_email', label: 'Lead Email', type: 'email', required: true, colSpan: 6 },
      {
        key: 'confirm_email',
        label: 'Confirm Lead Email',
        type: 'email',
        required: true,
        matchField: 'owner_email',
        matchFieldMessage: 'Emails must match.',
        colSpan: 6,
      },
      { key: 'budget_pct', label: 'Confidence (%)', type: 'slider', min: 0, max: 100, step: 5, value: 75, colSpan: 6 },
      { key: 'window', label: 'Delivery Window', type: 'date-range', colSpan: 6 },
    ],
  },
];
