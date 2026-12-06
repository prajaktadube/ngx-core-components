export interface SandboxRecipe {
  id: string;
  route: string;
  title: string;
  componentName: string;
  packageImport: string;
  description: string;
  imports: string[];
  templateCode: string;
  tsCode: string;
  stylesCode?: string;
}

export const DEMO_SANDBOX_RECIPES: SandboxRecipe[] = [
  {
    id: 'masked-input',
    route: '/inputs',
    title: 'Masked Input (Phone & Currency)',
    componentName: 'MaskedInputComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'Zero-dependency masked input with phone, credit-card, date, SSN, and currency formatting plus ControlValueAccessor.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { FormsModule } from '@angular/forms';",
      "import { MaskedInputComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-masked-input label="Phone Number" mask="phone" [(ngModel)]="phone" hint="US/Intl phone pattern" />
  <ngx-masked-input label="Budget" mode="currency" currencySymbol="$" [decimals]="2" [(ngModel)]="budget" />
  <p>Phone: {{ phone() }} · Budget: {{ budget() }}</p>
</div>`,
    tsCode: `  phone = signal('5551234567');
  budget = signal('12450.50');`,
  },
  {
    id: 'otp-input',
    route: '/inputs',
    title: 'OTP / PIN Input',
    componentName: 'OtpInputComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'Accessible multi-cell verification code input with clipboard paste distribution and RTL arrow-key navigation.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { OtpInputComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<ngx-otp-input
  label="Two-Factor Verification Code"
  [length]="6"
  inputType="numeric"
  [value]="code()"
  (valueChange)="code.set($event)"
  (completed)="completedCode.set($event)"
/>
<p>Code: {{ code() }} · Completed: {{ completedCode() }}</p>`,
    tsCode: `  code = signal('');
  completedCode = signal('');`,
  },
  {
    id: 'markdown-editor',
    route: '/inputs',
    title: 'Markdown Editor',
    componentName: 'MarkdownEditorComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'Zero-dependency Markdown editor with write/preview/split modes, formatting shortcuts, and XSS-sanitized HTML preview.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { FormsModule } from '@angular/forms';",
      "import { MarkdownEditorComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<ngx-markdown-editor
  label="Release Notes"
  mode="split"
  [(ngModel)]="markdown"
  [minHeight]="200"
/>`,
    tsCode: `  markdown = signal('## Release Highlights\\n\\n- **Signal-first** API\\n- Zero dependencies\\n- \`XSS-safe\` HTML preview');`,
  },
  {
    id: 'transfer-list',
    route: '/inputs',
    title: 'Transfer List',
    componentName: 'TransferListComponent',
    packageImport: 'ngx-core-components/inputs',
    description: 'Accessible dual-listbox item selector with search filtering and keyboard move controls.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { TransferListComponent, TransferListItem } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<ngx-transfer-list
  [items]="items"
  [(targetKeys)]="targetKeys"
  sourceTitle="Available Scopes"
  targetTitle="Assigned Scopes"
  [searchable]="true"
/>`,
    tsCode: `  items: TransferListItem[] = [
    { key: 'read', label: 'Read Analytics', description: 'View charts and dashboards' },
    { key: 'write', label: 'Edit Records', description: 'Create and update entries' },
    { key: 'export', label: 'Export Data', description: 'Download CSV/Excel snapshots' },
    { key: 'admin', label: 'Manage Team', description: 'Invite and assign permissions' },
  ];
  targetKeys = signal<string[]>(['read']);`,
  },
  {
    id: 'inputs',
    route: '/inputs',
    title: 'Form Inputs & Form Builder',
    componentName: 'TextBoxComponent / DropdownComponent',
    packageImport: 'ngx-core-components/inputs',
    description: 'Signal-based enterprise form controls following unidirectional data flow and CVA compatibility.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { TextBoxComponent, DropdownComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-textbox [value]="name()" label="Full Name" placeholder="Enter your name" (valueChange)="name.set($event)" />
  <ngx-dropdown [options]="roles" [value]="role()" label="Role" [filterable]="true" (valueChange)="role.set($any($event))" />
</div>`,
    tsCode: `  name = signal('Ada Lovelace');
  role = signal('eng');
  roles = [
    { label: 'Engineer', value: 'eng' },
    { label: 'Designer', value: 'des' },
    { label: 'Product Manager', value: 'pm' },
  ];`,
  },
  {
    id: 'enterprise-showcase',
    route: '/enterprise-showcase',
    title: 'Enterprise Primitives & Unstyled UI',
    componentName: 'Enterprise Primitives Suite',
    packageImport: 'ngx-core-components/unstyled',
    description: 'Combine headless ARIA directives with masked/OTP/Markdown/transfer inputs and standalone pagination.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { FormsModule } from '@angular/forms';",
      "import { NgxHeadlessSwitchDirective } from 'ngx-core-components/unstyled';",
      "import { MaskedInputComponent, OtpInputComponent } from 'ngx-core-components/inputs';",
      "import { PaginatorComponent } from 'ngx-core-components/navigation';",
    ],
    templateCode: `<div class="demo-stack">
  <button type="button" ngxHeadlessSwitch [(checked)]="enabled" class="custom-pill">
    Headless Switch: {{ enabled() ? 'ON' : 'OFF' }}
  </button>
  <ngx-masked-input label="Phone" mask="phone" [(ngModel)]="phone" />
  <ngx-otp-input label="OTP" [length]="4" [(ngModel)]="otp" />
  <ngx-paginator [total]="120" [(page)]="page" [(pageSize)]="pageSize" />
</div>`,
    tsCode: `  enabled = signal(true);
  phone = signal('5551234567');
  otp = signal('');
  page = signal(1);
  pageSize = signal(10);`,
  },
  {
    id: 'unstyled-switch',
    route: '/enterprise-showcase',
    title: 'Headless Switch Directive',
    componentName: 'NgxHeadlessSwitchDirective',
    packageImport: 'ngx-core-components/unstyled',
    description:
      'Zero-CSS accessible switch directive supporting model signals, Space/Enter toggles, and ControlValueAccessor.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { NgxHeadlessSwitchDirective } from 'ngx-core-components/unstyled';",
    ],
    templateCode: `<button type="button" ngxHeadlessSwitch [(checked)]="active" class="switch-pill">
  Dark Theme: {{ active() ? 'Enabled' : 'Disabled' }}
</button>`,
    tsCode: `  active = signal(false);`,
    stylesCode: `.switch-pill { padding: 8px 14px; border-radius: 999px; border: 1px solid #cbd5e1; cursor: pointer; }
.switch-pill[aria-checked="true"] { background: #4f46e5; color: #fff; border-color: #4f46e5; }`,
  },
  {
    id: 'unstyled-dropdown',
    route: '/enterprise-showcase',
    title: 'Headless Dropdown Directive',
    componentName: 'NgxHeadlessDropdownDirective',
    packageImport: 'ngx-core-components/unstyled',
    description: 'Unstyled combobox trigger, listbox, and option directives with full keyboard navigation.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { NgxHeadlessDropdownDirective, NgxHeadlessDropdownTriggerDirective, NgxHeadlessDropdownListboxDirective, NgxHeadlessDropdownOptionDirective } from 'ngx-core-components/unstyled';",
    ],
    templateCode: `<div ngxHeadlessDropdown #dd="ngxHeadlessDropdown" [items]="items" [(value)]="selected">
  <button type="button" ngxHeadlessDropdownTrigger>{{ dd.selectedLabel() || 'Select environment' }}</button>
  <ul ngxHeadlessDropdownListbox>
    @for (item of items; track item; let i = $index) {
      <li [ngxHeadlessDropdownOption]="item" [index]="i">{{ item }}</li>
    }
  </ul>
</div>`,
    tsCode: `  items = ['Production', 'Staging', 'Sandbox'];
  selected = signal<string | null>('Production');`,
  },
  {
    id: 'unstyled-accordion',
    route: '/enterprise-showcase',
    title: 'Headless Accordion Directive',
    componentName: 'NgxHeadlessAccordionDirective',
    packageImport: 'ngx-core-components/unstyled',
    description: 'Unstyled accordion state, trigger ARIA attributes, and panel region wiring.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { NgxHeadlessAccordionDirective, NgxHeadlessAccordionItemDirective, NgxHeadlessAccordionTriggerDirective, NgxHeadlessAccordionPanelDirective } from 'ngx-core-components/unstyled';",
    ],
    templateCode: `<div ngxHeadlessAccordion [(expandedIds)]="expanded">
  <div ngxHeadlessAccordionItem="s1">
    <button type="button" ngxHeadlessAccordionTrigger>Section 1</button>
    <div ngxHeadlessAccordionPanel>Zero default CSS — style with Tailwind or tokens.</div>
  </div>
  <div ngxHeadlessAccordionItem="s2">
    <button type="button" ngxHeadlessAccordionTrigger>Section 2</button>
    <div ngxHeadlessAccordionPanel>Full keyboard Arrow/Home/End navigation included.</div>
  </div>
</div>`,
    tsCode: `  expanded = signal<string[]>(['s1']);`,
  },
  {
    id: 'paginator',
    route: '/navigation',
    title: 'Standalone Paginator',
    componentName: 'PaginatorComponent',
    packageImport: 'ngx-core-components/navigation',
    description:
      'Reusable pagination component with page-size selector, ellipsis windowing, RTL awareness, and i18n labels.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { PaginatorComponent } from 'ngx-core-components/navigation';",
    ],
    templateCode: `<ngx-paginator
  [total]="240"
  [(page)]="page"
  [(pageSize)]="pageSize"
  [showFirstLast]="true"
  [showPageSize]="true"
/>`,
    tsCode: `  page = signal(1);
  pageSize = signal(10);`,
  },
  {
    id: 'navigation',
    route: '/navigation',
    title: 'Navigation Suite (Menu, Breadcrumb, Paginator)',
    componentName: 'BreadcrumbComponent / MenuComponent / PaginatorComponent',
    packageImport: 'ngx-core-components/navigation',
    description: 'Accessible RTL-aware navigation menus, collapsible breadcrumbs, and standalone paginator.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { BreadcrumbComponent, MenuComponent, PaginatorComponent } from 'ngx-core-components/navigation';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-breadcrumb [items]="crumbs" separator="›" />
  <ngx-menu [items]="menu" />
  <ngx-paginator [total]="95" [(page)]="page" [(pageSize)]="pageSize" />
</div>`,
    tsCode: `  page = signal(1);
  pageSize = signal(10);
  crumbs = [{ label: 'Home' }, { label: 'Components' }, { label: 'Navigation' }];
  menu = [{ label: 'Docs' }, { label: 'Examples', children: [{ label: 'Menu' }, { label: 'Paginator' }] }];`,
  },
  {
    id: 'tour',
    route: '/feedback',
    title: 'Guided Feature Tour (TourService)',
    componentName: 'TourService',
    packageImport: 'ngx-core-components/feedback',
    description: 'Step-by-step spotlight overlay tour with keyboard Escape handling and focus restoration.',
    imports: [
      "import { Component, inject } from '@angular/core';",
      "import { TourService } from 'ngx-core-components/feedback';",
    ],
    templateCode: `<div class="demo-stack">
  <button id="welcome-target" type="button" (click)="launchTour()">Launch Guided Tour</button>
  <div id="metrics-target" style="padding:12px;border:1px solid #cbd5e1;border-radius:8px;">Analytics Summary Card</div>
</div>`,
    tsCode: `  private readonly tour = inject(TourService);

  launchTour(): void {
    void this.tour.start([
      { id: 'step-1', target: '#welcome-target', title: 'Step 1', content: 'Click here anytime to replay onboarding.' },
      { id: 'step-2', target: '#metrics-target', title: 'Step 2', content: 'Highlights elements with focus trap + Escape support.' },
    ]);
  }`,
  },
  {
    id: 'feedback',
    route: '/feedback',
    title: 'Feedback & Tour Suite',
    componentName: 'AlertComponent / BadgeComponent / ProgressBarComponent / TourService',
    packageImport: 'ngx-core-components/feedback',
    description: 'Accessible alerts, badges, progress bars, skeletons, toast notifications, and spotlight tours.',
    imports: [
      "import { Component, inject } from '@angular/core';",
      "import { AlertComponent, BadgeComponent, ProgressBarComponent, TourService } from 'ngx-core-components/feedback';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-alert variant="info" title="Heads up" message="Built-in i18n labels and WCAG 2.2 focus support." />
  <div style="display:flex;gap:8px;align-items:center;">
    <ngx-badge content="v0.3.34" variant="primary" />
    <button id="tour-anchor" type="button" (click)="startTour()">Start Tour</button>
  </div>
  <ngx-progress-bar [value]="72" label="Build Progress" [showValue]="true" />
</div>`,
    tsCode: `  private readonly tour = inject(TourService);
  startTour(): void {
    void this.tour.start([{ id: 'intro', target: '#tour-anchor', title: 'Feature Tour', content: 'Spotlight overlay + keyboard navigation.' }]);
  }`,
  },
  {
    id: 'grid-power',
    route: '/grid',
    title: 'Data Grid (Virtual Scroll, Range Selection & Undo/Redo)',
    componentName: 'DataGridComponent',
    packageImport: 'ngx-core-components/grid',
    description:
      'Enterprise grid with row & column virtualization, Shift+Click/Arrow cell range selection, TSV copy/paste, and inline edit undo/redo.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { DataGridComponent, GridColumnDef } from 'ngx-core-components/grid';",
    ],
    templateCode: `<ngx-data-grid
  [data]="rows"
  [columns]="columns"
  [virtualScroll]="true"
  [virtualColumnScroll]="true"
  [cellSelection]="true"
  [editable]="true"
  [showStatusBar]="true"
  [showGlobalSearch]="true"
/>`,
    tsCode: `  columns: GridColumnDef[] = [
    { field: 'id', title: 'ID', width: 80, sortable: true },
    { field: 'name', title: 'Name', width: 180, sortable: true, editable: true },
    { field: 'role', title: 'Role', width: 160, editable: true },
    { field: 'score', title: 'Score', width: 120, align: 'right', editable: true },
  ];
  rows = Array.from({ length: 120 }, (_, i) => ({
    id: i + 1,
    name: \`Member #\${i + 1}\`,
    role: i % 2 === 0 ? 'Engineer' : 'Designer',
    score: 70 + (i % 30),
  }));`,
  },
  {
    id: 'i18n-locales',
    route: '/theming',
    title: 'Built-In Locale Presets & RTL',
    componentName: 'provideNgxLocale / NGX_I18N_LOCALES',
    packageImport: 'ngx-core-components/i18n',
    description: 'Ready-to-import translations for en, es, fr, de, ja, and ar (with dir: "rtl" metadata).',
    imports: [
      "import { Component } from '@angular/core';",
      "import { provideNgxLocale, LOCALE_AR_I18N } from 'ngx-core-components/i18n';",
      "import { PaginatorComponent } from 'ngx-core-components/navigation';",
    ],
    templateCode: `<div [attr.dir]="'rtl'">
  <ngx-paginator [total]="150" [page]="1" [pageSize]="10" />
</div>`,
    tsCode: `// Provide in Component or ApplicationConfig providers:
// providers: [provideNgxLocale('ar')] // or LOCALE_AR_I18N`,
  },
  {
    id: 'charts',
    route: '/charts',
    title: 'SVG Charts & Choropleth Maps',
    componentName: 'BarChartComponent / LineChartComponent / MapChoroplethComponent',
    packageImport: 'ngx-core-components/charts',
    description:
      'Accessible zero-dependency SVG charts with synchronized tooltips, category filtering, brush zoom, and drill-down maps.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { BarChartComponent, ChartSeries } from 'ngx-core-components/charts';",
    ],
    templateCode: `<ngx-bar-chart
  [series]="series"
  [categories]="categories"
  [(selectedCategory)]="selectedCategory"
  [showExport]="true"
/>`,
    tsCode: `  selectedCategory = signal<string | null>(null);
  categories = ['Q1', 'Q2', 'Q3', 'Q4'];
  series: ChartSeries[] = [
    { name: 'Revenue', data: [42, 58, 65, 81] },
    { name: 'Target', data: [40, 50, 60, 75] },
  ];`,
  },
  {
    id: 'grid',
    route: '/grid',
    title: 'Data Grid Enterprise',
    componentName: 'DataGridComponent',
    packageImport: 'ngx-core-components/grid',
    description: 'Sortable, filterable, grouped, inline-editable enterprise Data Grid.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { DataGridComponent, GridColumnDef } from 'ngx-core-components/grid';",
    ],
    templateCode: `<ngx-data-grid [data]="rows" [columns]="columns" [selectable]="true" [showGlobalSearch]="true" [showColumnChooser]="true" />`,
    tsCode: `  columns: GridColumnDef[] = [
    { field: 'id', title: 'ID', width: 70, sortable: true },
    { field: 'name', title: 'Name', width: 180, sortable: true, filterable: true },
    { field: 'dept', title: 'Department', width: 140, groupable: true },
  ];
  rows = [
    { id: 1, name: 'Alice Johnson', dept: 'Engineering' },
    { id: 2, name: 'Bob Smith', dept: 'Design' },
    { id: 3, name: 'Carol Lee', dept: 'Engineering' },
  ];`,
  },
  {
    id: 'buttons',
    route: '/buttons',
    title: 'Buttons, Button Group, Split & Chips',
    componentName: 'ButtonComponent / ChipComponent',
    packageImport: 'ngx-core-components/buttons',
    description: 'Accessible button variants, loading indicators, chips, and split/dropdown actions.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { ButtonComponent, ChipComponent } from 'ngx-core-components/buttons';",
    ],
    templateCode: `<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
  <ngx-button variant="primary">Primary Action</ngx-button>
  <ngx-button variant="outline">Secondary</ngx-button>
  <ngx-chip label="Angular 19" [removable]="true" />
</div>`,
    tsCode: '',
  },
  {
    id: 'layout',
    route: '/layout',
    title: 'Layout Containers (Card, Tabs, Accordion)',
    componentName: 'CardComponent / TabStripComponent / AccordionComponent',
    packageImport: 'ngx-core-components/layout',
    description: 'Card, TabStrip, Accordion, Splitter, and Stepper layout components.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { CardComponent, TabStripComponent } from 'ngx-core-components/layout';",
    ],
    templateCode: `<ngx-card title="Workspace Overview" subtitle="Standalone layout container">
  <ngx-tab-strip [tabs]="[{ id: 'overview', label: 'Overview' }, { id: 'settings', label: 'Settings' }]" />
</ngx-card>`,
    tsCode: '',
  },
  {
    id: 'ai',
    route: '/ai',
    title: 'AI Chat & Prompt Editor',
    componentName: 'AIChatComponent / AIPromptEditorComponent',
    packageImport: 'ngx-core-components/ai',
    description: 'Streaming-ready AI chat conversation thread and structured prompt composer.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { AIChatComponent, AIMessage } from 'ngx-core-components/ai';",
    ],
    templateCode: `<ngx-ai-chat [messages]="messages()" (messageSent)="onSend($event)" />`,
    tsCode: `  messages = signal<AIMessage[]>([
    { id: '1', role: 'assistant', content: 'Hello! Ask me about ngx-core-components.', timestamp: new Date() },
  ]);
  onSend(text: string): void {
    this.messages.update(m => [...m, { id: String(Date.now()), role: 'user', content: text, timestamp: new Date() }]);
  }`,
  },
];

const FALLBACK_ROUTE_METADATA: Record<
  string,
  {
    title: string;
    componentName: string;
    packageImport: string;
    description?: string;
    imports: string[];
    templateCode: string;
    tsCode: string;
  }
> = {
  '/home': {
    title: 'ngx-core-components Overview',
    componentName: 'ButtonComponent / CardComponent / DataGridComponent',
    packageImport: 'ngx-core-components',
    imports: [
      "import { ButtonComponent } from 'ngx-core-components/buttons';",
      "import { BadgeComponent } from 'ngx-core-components/feedback';",
    ],
    templateCode: `<div class="demo-stack"><ngx-badge content="Ready" variant="success" /><ngx-button variant="primary">Get Started</ngx-button></div>`,
    tsCode: '',
  },
  '/getting-started': {
    title: 'Quick Start Starter',
    componentName: 'TextBoxComponent / ButtonComponent',
    packageImport: 'ngx-core-components',
    imports: [
      "import { TextBoxComponent } from 'ngx-core-components/inputs';",
      "import { ButtonComponent } from 'ngx-core-components/buttons';",
    ],
    templateCode: `<div class="demo-stack"><ngx-textbox label="Project Name" value="my-app" /><ngx-button variant="primary">Create</ngx-button></div>`,
    tsCode: '',
  },
  '/theming': {
    title: 'CSS Custom Property Theming & Locales',
    componentName: 'ButtonComponent / PaginatorComponent',
    packageImport: 'ngx-core-components/i18n',
    imports: [
      "import { ButtonComponent } from 'ngx-core-components/buttons';",
      "import { PaginatorComponent } from 'ngx-core-components/navigation';",
    ],
    templateCode: `<div class="themed-wrap"><ngx-button variant="primary">Branded Button</ngx-button><ngx-paginator [total]="80" [page]="1" [pageSize]="10" /></div>`,
    tsCode: '',
  },
  '/segmented-control': {
    title: 'Segmented Control',
    componentName: 'SegmentedControlComponent',
    packageImport: 'ngx-core-components/inputs',
    imports: ["import { SegmentedControlComponent } from 'ngx-core-components/inputs';"],
    templateCode: `<ngx-segmented-control [options]="[{ label: 'Day', value: 'day' }, { label: 'Week', value: 'week' }, { label: 'Month', value: 'month' }]" [value]="view()" (valueChange)="view.set($any($event))" />`,
    tsCode: `  view = signal('week');`,
  },
  '/tag-input': {
    title: 'Tag Input',
    componentName: 'TagInputComponent',
    packageImport: 'ngx-core-components/inputs',
    imports: ["import { TagInputComponent } from 'ngx-core-components/inputs';"],
    templateCode: `<ngx-tag-input [tags]="tags()" label="Skills" (tagsChange)="tags.set($event)" />`,
    tsCode: `  tags = signal(['Angular', 'Signals', 'TypeScript']);`,
  },
  '/dashboard-layout': {
    title: 'Dashboard Layout',
    componentName: 'DashboardLayoutComponent',
    packageImport: 'ngx-core-components/layout',
    imports: ["import { DashboardLayoutComponent } from 'ngx-core-components/layout';"],
    templateCode: `<ngx-dashboard-layout [columns]="12" [rowHeight]="80" />`,
    tsCode: '',
  },
  '/carousel': {
    title: 'Carousel Slider',
    componentName: 'CarouselComponent',
    packageImport: 'ngx-core-components/layout',
    imports: ["import { CarouselComponent } from 'ngx-core-components/layout';"],
    templateCode: `<ngx-carousel [items]="[{ title: 'Slide 1', description: 'Zero-dependency carousel' }, { title: 'Slide 2', description: 'Keyboard and touch support' }]" />`,
    tsCode: '',
  },
  '/breadcrumb': {
    title: 'Breadcrumb Trail',
    componentName: 'BreadcrumbComponent',
    packageImport: 'ngx-core-components/navigation',
    imports: ["import { BreadcrumbComponent } from 'ngx-core-components/navigation';"],
    templateCode: `<ngx-breadcrumb [items]="[{ label: 'Workspace' }, { label: 'Projects' }, { label: 'ngx-core-components' }]" separator="›" />`,
    tsCode: '',
  },
  '/drawer': {
    title: 'Slide Drawer',
    componentName: 'DrawerComponent',
    packageImport: 'ngx-core-components/layout',
    imports: ["import { DrawerComponent } from 'ngx-core-components/layout';"],
    templateCode: `<button type="button" (click)="open.set(true)">Open Drawer</button>
<ngx-drawer [open]="open()" position="end" title="Details" (closed)="open.set(false)">Drawer Content</ngx-drawer>`,
    tsCode: `  open = signal(false);`,
  },
  '/tree-list': {
    title: 'Tree View',
    componentName: 'TreeViewComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { TreeViewComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-tree-view [nodes]="[{ id: '1', label: 'src', expanded: true, children: [{ id: '2', label: 'app.component.ts' }] }]" />`,
    tsCode: '',
  },
  '/kanban': {
    title: 'Kanban Board',
    componentName: 'KanbanComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { KanbanComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-kanban [columns]="[{ id: 'todo', title: 'To Do' }, { id: 'done', title: 'Done' }]" [cards]="[{ id: '1', columnId: 'todo', title: 'Ship v0.3.34' }]" />`,
    tsCode: '',
  },
  '/timeline': {
    title: 'Timeline View',
    componentName: 'TimelineComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { TimelineComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-timeline [items]="[{ title: 'Released v0.3.34', date: '2026-12-06', status: 'completed' }]" />`,
    tsCode: '',
  },
  '/calendar': {
    title: 'Calendar View',
    componentName: 'CalendarComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { CalendarComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-calendar />`,
    tsCode: '',
  },
  '/scheduler': {
    title: 'Scheduler',
    componentName: 'SchedulerComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { SchedulerComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-scheduler [events]="[]" />`,
    tsCode: '',
  },
  '/gantt': {
    title: 'Gantt Chart',
    componentName: 'GanttChartComponent',
    packageImport: 'ngx-core-components/charts',
    imports: ["import { GanttChartComponent } from 'ngx-core-components/charts';"],
    templateCode: `<ngx-gantt-chart [tasks]="[{ id: '1', name: 'Release Prep', startDate: '2026-12-01', endDate: '2026-12-10', progress: 80 }]" />`,
    tsCode: '',
  },
  '/tooltip': {
    title: 'Tooltip & Popover',
    componentName: 'TooltipDirective / PopoverComponent',
    packageImport: 'ngx-core-components',
    imports: ["import { TooltipDirective } from 'ngx-core-components';"],
    templateCode: `<button type="button" ngxTooltip="Keyboard accessible tooltip">Hover or Focus Me</button>`,
    tsCode: '',
  },
  '/dialog': {
    title: 'Modal Dialog Service',
    componentName: 'DialogService',
    packageImport: 'ngx-core-components/dialog',
    imports: [
      "import { Component, inject } from '@angular/core';",
      "import { DialogService } from 'ngx-core-components/dialog';",
    ],
    templateCode: `<p>Inject DialogService and call dialog.open(YourContentComponent, {{ '{' }} ariaLabel: 'Settings' {{ '}' }}).</p>`,
    tsCode: `  readonly dialog = inject(DialogService);`,
  },
  '/barcodes': {
    title: 'Barcode & QR Code',
    componentName: 'BarcodeComponent / QrCodeComponent',
    packageImport: 'ngx-core-components/barcodes',
    imports: ["import { BarcodeComponent, QrCodeComponent } from 'ngx-core-components/barcodes';"],
    templateCode: `<div style="display:flex;gap:16px;align-items:center;"><ngx-barcode value="NGX-CORE-2026" /><ngx-qr-code value="https://github.com/prajaktadube/ngx-core-components" /></div>`,
    tsCode: '',
  },
  '/avatars': {
    title: 'Avatar Stack',
    componentName: 'AvatarComponent',
    packageImport: 'ngx-core-components/feedback',
    imports: ["import { AvatarComponent } from 'ngx-core-components/feedback';"],
    templateCode: `<ngx-avatar name="Ada Lovelace" status="online" size="lg" />`,
    tsCode: '',
  },
  '/virtual-list': {
    title: 'Virtual List',
    componentName: 'VirtualListComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { VirtualListComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-virtual-list [items]="items" [itemHeight]="44" [height]="260" />`,
    tsCode: `  items = Array.from({ length: 1000 }, (_, i) => ({ id: i, label: \`Row #\${i + 1}\` }));`,
  },
  '/stat-cards': {
    title: 'KPI Stat Card',
    componentName: 'StatCardComponent',
    packageImport: 'ngx-core-components/feedback',
    imports: ["import { StatCardComponent } from 'ngx-core-components/feedback';"],
    templateCode: `<ngx-stat-card title="Active Users" value="24,580" trend="+14.2%" trendDirection="up" />`,
    tsCode: '',
  },
  '/countdown': {
    title: 'Countdown Timer',
    componentName: 'CountdownComponent',
    packageImport: 'ngx-core-components/feedback',
    imports: ["import { CountdownComponent } from 'ngx-core-components/feedback';"],
    templateCode: `<ngx-countdown [targetDate]="target" />`,
    tsCode: `  target = new Date(Date.now() + 86400000).toISOString();`,
  },
  '/file-preview': {
    title: 'File Preview',
    componentName: 'FilePreviewComponent',
    packageImport: 'ngx-core-components/inputs',
    imports: ["import { FilePreviewComponent } from 'ngx-core-components/inputs';"],
    templateCode: `<ngx-file-preview [files]="[]" />`,
    tsCode: '',
  },
  '/image-compare': {
    title: 'Image Compare Slider',
    componentName: 'ImageCompareComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { ImageCompareComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-image-compare beforeLabel="Before" afterLabel="After" />`,
    tsCode: '',
  },
  '/key-value-list': {
    title: 'Key-Value Metadata List',
    componentName: 'KeyValueListComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { KeyValueListComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-key-value-list [items]="[{ key: 'Version', value: '0.3.34' }, { key: 'License', value: 'MIT' }]" />`,
    tsCode: '',
  },
  '/empty-state': {
    title: 'Empty State Placeholder',
    componentName: 'EmptyStateComponent',
    packageImport: 'ngx-core-components/feedback',
    imports: ["import { EmptyStateComponent } from 'ngx-core-components/feedback';"],
    templateCode: `<ngx-empty-state title="No results found" description="Try adjusting your filters or search query." />`,
    tsCode: '',
  },
  '/back-to-top': {
    title: 'Back to Top',
    componentName: 'BackToTopComponent',
    packageImport: 'ngx-core-components/navigation',
    imports: ["import { BackToTopComponent } from 'ngx-core-components/navigation';"],
    templateCode: `<ngx-back-to-top [threshold]="120" />`,
    tsCode: '',
  },
};

export function getRecipesForRoute(routePath: string): SandboxRecipe[] {
  const cleanRoute = routePath.split('?')[0] || '/home';
  const matches = DEMO_SANDBOX_RECIPES.filter(r => r.route === cleanRoute);
  if (matches.length > 0) {
    return matches;
  }
  const fallback = FALLBACK_ROUTE_METADATA[cleanRoute] ?? FALLBACK_ROUTE_METADATA['/home'];
  return [
    {
      id: cleanRoute.replace(/^\//, '') || 'home',
      route: cleanRoute,
      title: fallback.title,
      componentName: fallback.componentName,
      packageImport: fallback.packageImport,
      description: `Runnable standalone Angular example for ${fallback.componentName}.`,
      imports: ["import { Component, signal } from '@angular/core';", ...fallback.imports],
      templateCode: fallback.templateCode,
      tsCode: fallback.tsCode,
    },
  ];
}

export function getRecipeById(id: string): SandboxRecipe | undefined {
  return DEMO_SANDBOX_RECIPES.find(r => r.id === id);
}
