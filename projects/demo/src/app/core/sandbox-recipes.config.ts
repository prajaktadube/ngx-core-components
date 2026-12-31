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
  providersCode?: string;
}

const SVG_BEFORE_IMAGE =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360' viewBox='0 0 640 360'%3E%3Cdefs%3E%3ClinearGradient id='g1' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%231e293b'/%3E%3Cstop offset='100%25' stop-color='%23334155'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='640' height='360' fill='url(%23g1)'/%3E%3Crect x='48' y='52' width='220' height='28' rx='6' fill='%23475569'/%3E%3Crect x='48' y='100' width='544' height='190' rx='12' fill='%230f172a' stroke='%23475569' stroke-width='2'/%3E%3Ccircle cx='140' cy='195' r='52' fill='%2364748b'/%3E%3Crect x='224' y='158' width='260' height='18' rx='4' fill='%2364748b'/%3E%3Crect x='224' y='190' width='190' height='14' rx='4' fill='%23475569'/%3E%3C/svg%3E";

const SVG_AFTER_IMAGE =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360' viewBox='0 0 640 360'%3E%3Cdefs%3E%3ClinearGradient id='g2' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%234f46e5'/%3E%3Cstop offset='100%25' stop-color='%2306b6d4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='640' height='360' fill='url(%23g2)'/%3E%3Crect x='48' y='52' width='220' height='28' rx='6' fill='rgba(255,255,255,0.28)'/%3E%3Crect x='48' y='100' width='544' height='190' rx='12' fill='rgba(255,255,255,0.94)'/%3E%3Ccircle cx='140' cy='195' r='52' fill='%234f46e5'/%3E%3Crect x='224' y='158' width='260' height='18' rx='4' fill='%230f172a'/%3E%3Crect x='224' y='190' width='190' height='14' rx='4' fill='%2364748b'/%3E%3C/svg%3E";

const SVG_SLIDE_ONE =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='340' viewBox='0 0 800 340'%3E%3Cdefs%3E%3ClinearGradient id='s1' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%234f46e5'/%3E%3Cstop offset='100%25' stop-color='%237c3aed'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='800' height='340' fill='url(%23s1)'/%3E%3Ccircle cx='660' cy='90' r='110' fill='rgba(255,255,255,0.12)'/%3E%3Ccircle cx='140' cy='270' r='90' fill='rgba(255,255,255,0.08)'/%3E%3C/svg%3E";

const SVG_SLIDE_TWO =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='340' viewBox='0 0 800 340'%3E%3Cdefs%3E%3ClinearGradient id='s2' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230284c7'/%3E%3Cstop offset='100%25' stop-color='%230d9488'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='800' height='340' fill='url(%23s2)'/%3E%3Ccircle cx='650' cy='240' r='120' fill='rgba(255,255,255,0.12)'/%3E%3C/svg%3E";

const SVG_SLIDE_THREE =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='340' viewBox='0 0 800 340'%3E%3Cdefs%3E%3ClinearGradient id='s3' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230f172a'/%3E%3Cstop offset='100%25' stop-color='%23312e81'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='800' height='340' fill='url(%23s3)'/%3E%3Ccircle cx='200' cy='100' r='100' fill='rgba(99,102,241,0.22)'/%3E%3C/svg%3E";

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
  <ngx-masked-input label="Phone Number" mask="phone" [ngModel]="phone()" (ngModelChange)="phone.set($event)" hint="US/Intl phone pattern" />
  <ngx-masked-input label="Budget" mode="currency" currencySymbol="$" [decimals]="2" [ngModel]="budget()" (ngModelChange)="budget.set($event)" />
  <p class="demo-status">Phone: <strong>{{ phone() }}</strong> · Budget: <strong>{{ budget() }}</strong></p>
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
    templateCode: `<div class="demo-stack">
  <ngx-otp-input
    label="Two-Factor Verification Code"
    [length]="6"
    inputType="numeric"
    [value]="code()"
    (valueChange)="code.set($event)"
    (completed)="completedCode.set($event)"
  />
  <p class="demo-status">Code: <strong>{{ code() || '—' }}</strong> · Completed: <strong>{{ completedCode() || 'Waiting for 6 digits' }}</strong></p>
</div>`,
    tsCode: `  code = signal('482');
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
    templateCode: `<div class="demo-stack">
  <ngx-markdown-editor
    label="Release Notes"
    [(mode)]="editorMode"
    [rows]="8"
    [ngModel]="markdown()"
    (ngModelChange)="markdown.set($event)"
  />
  <p class="demo-status">Mode: <strong>{{ editorMode() }}</strong> · Characters: {{ markdown().length }}</p>
</div>`,
    tsCode: `  editorMode = signal<'write' | 'preview' | 'split'>('split');
  markdown = signal('## Release Highlights\\n\\n- **Signal-first** API\\n- Zero UI dependencies\\n- \`XSS-safe\` HTML preview');`,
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
    templateCode: `<div class="demo-stack">
  <ngx-transfer-list
    [items]="items"
    [(targetKeys)]="targetKeys"
    sourceTitle="Available Scopes"
    targetTitle="Assigned Scopes"
    [searchable]="true"
  />
  <p class="demo-status">Assigned keys: <strong>{{ targetKeys().join(', ') || 'none' }}</strong></p>
</div>`,
    tsCode: `  items: TransferListItem[] = [
    { key: 'read', label: 'Read Analytics', description: 'View charts and dashboards' },
    { key: 'write', label: 'Edit Records', description: 'Create and update entries' },
    { key: 'export', label: 'Export Data', description: 'Download CSV/Excel snapshots' },
    { key: 'admin', label: 'Manage Team', description: 'Invite and assign permissions' },
  ];
  targetKeys = signal<string[]>(['read', 'export']);`,
  },
  {
    id: 'currency-phone-inline',
    route: '/inputs',
    title: 'Currency, International Phone & Inline Edit',
    componentName: 'CurrencyInputComponent / PhoneInputComponent / InlineEditComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'Enterprise financial currency formatting, country dial-code phone input, and click-to-edit inline text fields.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { CurrencyInputComponent, PhoneInputComponent, InlineEditComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-currency-input label="Quarterly Budget" currency="USD" locale="en-US" [value]="budget()" (valueChange)="budget.set($event)" />
  <ngx-phone-input label="Primary Contact" defaultCountry="US" [value]="phone()" (valueChange)="phone.set($event)" />
  <div class="demo-card">
    <strong>Project Title (click to edit):</strong>
    <ngx-inline-edit [value]="projectTitle()" (saved)="projectTitle.set($event)" />
  </div>
  <p class="demo-status">Budget: {{ budget() }} · E.164: {{ phone() }} · Title: {{ projectTitle() }}</p>
</div>`,
    tsCode: `  budget = signal<number | null>(48500.75);
  phone = signal('+14155550199');
  projectTitle = signal('Enterprise Core Platform');`,
  },
  {
    id: 'inputs',
    route: '/inputs',
    title: 'Form Inputs & Form Builder',
    componentName: 'TextBoxComponent / DropdownComponent / DatePickerComponent',
    packageImport: 'ngx-core-components/inputs',
    description: 'Signal-based enterprise form controls following unidirectional data flow and CVA compatibility.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { TextBoxComponent, DropdownComponent, DatePickerComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-textbox [value]="name()" label="Full Name" placeholder="Enter your name" (valueChange)="name.set($event)" />
  <ngx-dropdown [options]="roles" [value]="role()" label="Role" [filterable]="true" (valueChange)="role.set($any($event))" />
  <ngx-date-picker [value]="startDate()" label="Target Start Date" (valueChange)="startDate.set($event)" />
  <p class="demo-status">User: <strong>{{ name() }}</strong> · Role: <strong>{{ role() }}</strong></p>
</div>`,
    tsCode: `  name = signal('Ada Lovelace');
  role = signal('eng');
  startDate = signal<Date | null>(new Date());
  roles = [
    { label: 'Principal Engineer', value: 'eng' },
    { label: 'Product Designer', value: 'des' },
    { label: 'Product Manager', value: 'pm' },
  ];`,
  },
  {
    id: 'enterprise-showcase',
    route: '/enterprise-showcase',
    title: 'Enterprise Primitives & Unstyled UI',
    componentName: 'Enterprise Primitives Suite',
    packageImport: 'ngx-core-components/unstyled',
    description: 'Combine headless ARIA directives with masked/OTP inputs and standalone pagination.',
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
  <ngx-masked-input label="Phone" mask="phone" [ngModel]="phone()" (ngModelChange)="phone.set($event)" />
  <ngx-otp-input label="OTP" [length]="4" [ngModel]="otp()" (ngModelChange)="otp.set($event)" />
  <ngx-paginator [total]="120" [(page)]="page" [(pageSize)]="pageSize" />
</div>`,
    tsCode: `  enabled = signal(true);
  phone = signal('5551234567');
  otp = signal('12');
  page = signal(1);
  pageSize = signal(10);`,
    stylesCode: `.custom-pill { align-self: flex-start; padding: 8px 16px; border-radius: 999px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer; }
.custom-pill[aria-checked="true"] { background: #4f46e5; color: #fff; border-color: #4f46e5; }`,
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
    templateCode: `<div class="demo-stack">
  <button type="button" ngxHeadlessSwitch [(checked)]="active" class="switch-pill">
    Feature Flag: {{ active() ? 'Enabled' : 'Disabled' }}
  </button>
  <p class="demo-status">Accessible <code>role="switch"</code> + <code>aria-checked="{{ active() }}"</code></p>
</div>`,
    tsCode: `  active = signal(true);`,
    stylesCode: `.switch-pill { align-self: flex-start; padding: 9px 16px; border-radius: 999px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer; }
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
    templateCode: `<div class="hd-wrap" ngxHeadlessDropdown #dd="ngxHeadlessDropdown" [items]="items" [(value)]="selected">
  <button type="button" ngxHeadlessDropdownTrigger class="hd-trigger">{{ dd.selectedLabel() || 'Select environment' }} ▾</button>
  <ul ngxHeadlessDropdownListbox class="hd-list">
    @for (item of items; track item; let i = $index) {
      <li [ngxHeadlessDropdownOption]="item" [index]="i" class="hd-opt">{{ item }}</li>
    }
  </ul>
</div>`,
    tsCode: `  items = ['Production', 'Staging', 'Sandbox'];
  selected = signal<string | null>('Production');`,
    stylesCode: `.hd-wrap { position: relative; max-width: 260px; }
.hd-trigger { width: 100%; text-align: left; padding: 8px 12px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer; }
.hd-list { list-style: none; margin: 6px 0 0; padding: 4px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; box-shadow: 0 10px 20px -10px rgba(0,0,0,0.18); }
.hd-list[hidden] { display: none; }
.hd-opt { padding: 7px 10px; border-radius: 6px; cursor: pointer; }
.hd-opt[aria-selected="true"] { background: #eef2ff; color: #4f46e5; font-weight: 600; }`,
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
    templateCode: `<div class="ha-root" ngxHeadlessAccordion [(expandedIds)]="expanded">
  <div class="ha-item" ngxHeadlessAccordionItem="s1">
    <button type="button" ngxHeadlessAccordionTrigger class="ha-trigger">1. Zero Default CSS</button>
    <div ngxHeadlessAccordionPanel class="ha-panel">Style directly with utility classes, CSS modules, or design tokens.</div>
  </div>
  <div class="ha-item" ngxHeadlessAccordionItem="s2">
    <button type="button" ngxHeadlessAccordionTrigger class="ha-trigger">2. Keyboard Accessible</button>
    <div ngxHeadlessAccordionPanel class="ha-panel">Full ArrowUp, ArrowDown, Home, and End navigation included.</div>
  </div>
</div>`,
    tsCode: `  expanded = signal<string[]>(['s1']);`,
    stylesCode: `.ha-root { display: flex; flex-direction: column; gap: 8px; }
.ha-item { border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
.ha-trigger { width: 100%; text-align: left; padding: 10px 14px; border: 0; background: #f8fafc; font-weight: 600; cursor: pointer; }
.ha-panel { padding: 12px 14px; font-size: 14px; color: #334155; }
.ha-panel[hidden] { display: none; }`,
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
    templateCode: `<div class="demo-stack">
  <ngx-paginator
    [total]="240"
    [(page)]="page"
    [(pageSize)]="pageSize"
    [showFirstLast]="true"
    [showPageSize]="true"
  />
  <p class="demo-status">Viewing page <strong>{{ page() }}</strong> ({{ pageSize() }} rows/page)</p>
</div>`,
    tsCode: `  page = signal(1);
  pageSize = signal(10);`,
  },
  {
    id: 'app-shell',
    route: '/navigation',
    title: 'Enterprise App Shell',
    componentName: 'AppShellComponent',
    packageImport: 'ngx-core-components/navigation',
    description: 'Responsive application layout with collapsible sidebar, mobile drawer, header slots, and nav items.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { AppShellComponent, AppShellNavItem } from 'ngx-core-components/navigation';",
    ],
    templateCode: `<div style="height: 360px; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden;">
  <ngx-app-shell appTitle="Acme Ops" [navItems]="navItems" [(activeId)]="activeId">
    <div shell-header-actions><span style="font-size: 12px; font-weight: 600;">Active: {{ activeId() }}</span></div>
    <div class="demo-card" style="margin: 8px;">Selected workspace view: <strong>{{ activeId() }}</strong></div>
  </ngx-app-shell>
</div>`,
    tsCode: `  activeId = signal('overview');
  navItems: AppShellNavItem[] = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'deployments', label: 'Deployments', icon: '🚀', badge: 3 },
    { id: 'security', label: 'Security & Audit', icon: '🛡️' },
  ];`,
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
      "import { BreadcrumbComponent, MenuComponent, PaginatorComponent, MenuItem } from 'ngx-core-components/navigation';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-breadcrumb [items]="crumbs" separator="›" />
  <ngx-menu [items]="menu" [activeItem]="activeMenu()" (itemClick)="activeMenu.set($event.label ?? 'Docs')" />
  <ngx-paginator [total]="95" [(page)]="page" [(pageSize)]="pageSize" />
  <p class="demo-status">Active menu item: <strong>{{ activeMenu() }}</strong> · Page: {{ page() }}</p>
</div>`,
    tsCode: `  page = signal(1);
  pageSize = signal(10);
  activeMenu = signal('Docs');
  crumbs = [{ label: 'Home' }, { label: 'Components' }, { label: 'Navigation' }];
  menu: MenuItem[] = [
    { label: 'Docs' },
    { label: 'Examples', children: [{ label: 'Menu' }, { label: 'Paginator' }] },
    { label: 'API Reference' },
  ];`,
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
  <div class="demo-row">
    <button id="welcome-target" type="button" class="demo-btn" (click)="launchTour()">Launch Guided Tour</button>
    <div id="metrics-target" class="demo-card">Analytics Summary Card ($42.8k MRR)</div>
  </div>
</div>`,
    tsCode: `  private readonly tour = inject(TourService);

  launchTour(): void {
    void this.tour.start([
      { id: 'step-1', target: '#welcome-target', title: 'Step 1: Replay Onboarding', content: 'Click here anytime to launch the product walkthrough.' },
      { id: 'step-2', target: '#metrics-target', title: 'Step 2: Live KPIs', content: 'Highlights elements with focus trap and Escape support.' },
    ]);
  }`,
  },
  {
    id: 'copy-loading',
    route: '/feedback',
    title: 'Copy Button & Loading Overlay',
    componentName: 'CopyButtonComponent / LoadingOverlayDirective',
    packageImport: 'ngx-core-components/feedback',
    description: 'One-click clipboard feedback button and non-blocking accessible loading overlay directive.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { CopyButtonComponent, LoadingOverlayDirective } from 'ngx-core-components/feedback';",
    ],
    templateCode: `<div class="demo-stack">
  <div class="demo-row">
    <code>npm install ngx-core-components</code>
    <ngx-copy-button value="npm install ngx-core-components" label="Copy Install" (copiedChange)="lastCopied.set($event)" />
    <button type="button" class="demo-btn" (click)="toggleLoading()">{{ loading() ? 'Stop Loading' : 'Simulate Async Load' }}</button>
  </div>
  <div class="demo-card" [ngxLoading]="loading()" ngxLoadingLabel="Syncing workspace metrics...">
    <strong>Workspace Metrics Panel</strong>
    <p class="demo-status">Clipboard copied: {{ lastCopied() || 'Not copied yet' }}</p>
  </div>
</div>`,
    tsCode: `  loading = signal(false);
  lastCopied = signal('');
  toggleLoading(): void {
    this.loading.update(v => !v);
  }`,
  },
  {
    id: 'feedback',
    route: '/feedback',
    title: 'Feedback & Tour Suite',
    componentName: 'AlertComponent / BadgeComponent / ProgressBarComponent / TourService',
    packageImport: 'ngx-core-components/feedback',
    description: 'Accessible alerts, badges, progress bars, skeletons, and spotlight tours.',
    imports: [
      "import { Component, inject, signal } from '@angular/core';",
      "import { AlertComponent, BadgeComponent, ProgressBarComponent, TourService } from 'ngx-core-components/feedback';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-alert variant="info" title="Heads up" message="Built-in i18n labels and WCAG 2.2 focus support." />
  <div class="demo-row">
    <ngx-badge content="v0.5.0" variant="primary" />
    <button id="tour-anchor" type="button" class="demo-btn" (click)="startTour()">Start Tour</button>
    <button type="button" class="demo-btn" (click)="progress.set((progress() + 15) % 105)">Advance Progress</button>
  </div>
  <ngx-progress-bar [value]="progress()" label="Build Progress" [showValue]="true" />
</div>`,
    tsCode: `  private readonly tour = inject(TourService);
  progress = signal(72);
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
    title: 'Built-In Locale Presets & RTL (Arabic)',
    componentName: 'provideNgxLocale / PaginatorComponent',
    packageImport: 'ngx-core-components/i18n/locales',
    description: 'Ready-to-import translations for en, es, fr, de, ja, and ar (with dir: "rtl" metadata).',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { provideNgxLocale } from 'ngx-core-components/i18n/locales';",
      "import { PaginatorComponent } from 'ngx-core-components/navigation';",
    ],
    providersCode: `provideNgxLocale('ar')`,
    templateCode: `<div class="demo-stack" dir="rtl">
  <p class="demo-status">Arabic RTL locale provided via <code>provideNgxLocale('ar')</code>:</p>
  <ngx-paginator [total]="150" [(page)]="page" [(pageSize)]="pageSize" [showFirstLast]="true" [showPageSize]="true" />
</div>`,
    tsCode: `  page = signal(1);
  pageSize = signal(10);`,
  },
  {
    id: 'charts',
    route: '/charts',
    title: 'SVG Charts & Series Interactive Selection',
    componentName: 'BarChartComponent',
    packageImport: 'ngx-core-components/charts',
    description:
      'Accessible zero-dependency SVG charts with synchronized tooltips, category filtering, and SVG/CSV/JSON export.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { BarChartComponent, ChartSeries } from 'ngx-core-components/charts';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-bar-chart
    [series]="series"
    [categories]="categories"
    [(selectedCategory)]="selectedCategory"
    [showExport]="true"
    [height]="300"
  />
  <p class="demo-status">Selected quarter: <strong>{{ selectedCategory() || 'Click any bar to filter' }}</strong></p>
</div>`,
    tsCode: `  selectedCategory = signal<string | null>(null);
  categories = ['Q1', 'Q2', 'Q3', 'Q4'];
  series: ChartSeries[] = [
    { name: 'Revenue ($M)', data: [42, 58, 65, 81] },
    { name: 'Target ($M)', data: [40, 50, 60, 75] },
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
    { field: 'status', title: 'Status', width: 120, filterable: true },
  ];
  rows = [
    { id: 1, name: 'Alice Johnson', dept: 'Engineering', status: 'Active' },
    { id: 2, name: 'Bob Smith', dept: 'Design', status: 'Active' },
    { id: 3, name: 'Carol Lee', dept: 'Engineering', status: 'Remote' },
    { id: 4, name: 'David Kim', dept: 'Product', status: 'Active' },
  ];`,
  },
  {
    id: 'buttons',
    route: '/buttons',
    title: 'Buttons, Button Group, Split & Chips',
    componentName: 'ButtonComponent / ButtonGroupComponent / ChipComponent',
    packageImport: 'ngx-core-components/buttons',
    description: 'Accessible button variants, loading indicators, groups, and removable chips.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { ButtonComponent, ButtonGroupComponent, ChipComponent } from 'ngx-core-components/buttons';",
    ],
    templateCode: `<div class="demo-stack">
  <div class="demo-row">
    <ngx-button variant="primary" (clicked)="clicks.set(clicks() + 1)">Primary Action ({{ clicks() }})</ngx-button>
    <ngx-button variant="secondary" [loading]="saving()" (clicked)="toggleSave()">Save Draft</ngx-button>
    <ngx-button variant="success">Approve</ngx-button>
    <ngx-button variant="ghost">Cancel</ngx-button>
  </div>
  <ngx-button-group>
    <ngx-button variant="secondary" [selected]="true">Day</ngx-button>
    <ngx-button variant="secondary">Week</ngx-button>
    <ngx-button variant="secondary">Month</ngx-button>
  </ngx-button-group>
  <div class="demo-row">
    @for (tag of chips(); track tag) {
      <ngx-chip [label]="tag" [removable]="true" (removed)="removeChip(tag)" />
    }
  </div>
</div>`,
    tsCode: `  clicks = signal(0);
  saving = signal(false);
  chips = signal(['Angular 19', 'Signals', 'Standalone', 'WCAG 2.2']);
  toggleSave(): void {
    this.saving.set(true);
    setTimeout(() => this.saving.set(false), 900);
  }
  removeChip(tag: string): void {
    this.chips.update(list => list.filter(item => item !== tag));
  }`,
  },
  {
    id: 'layout',
    route: '/layout',
    title: 'Layout Containers (Card, Tabs, Accordion)',
    componentName: 'CardComponent / TabStripComponent / TabComponent',
    packageImport: 'ngx-core-components/layout',
    description: 'Card, TabStrip with projected Tab panels, and enterprise layout primitives.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { CardComponent, TabStripComponent, TabComponent } from 'ngx-core-components/layout';",
    ],
    templateCode: `<ngx-card title="Workspace Overview" subtitle="Standalone layout containers">
  <ngx-tab-strip (tabChange)="activeTab.set($event)">
    <ngx-tab title="Overview" badge="3">
      <p class="demo-status">Signals-first standalone components with zero third-party CSS frameworks.</p>
    </ngx-tab>
    <ngx-tab title="Metrics">
      <p class="demo-status">Active tab index: {{ activeTab() }}</p>
    </ngx-tab>
    <ngx-tab title="Settings">
      <p class="demo-status">Supports top, bottom, left, and right tab strip orientations.</p>
    </ngx-tab>
  </ngx-tab-strip>
</ngx-card>`,
    tsCode: `  activeTab = signal(0);`,
  },
  {
    id: 'ai',
    route: '/ai',
    title: 'AI Chat & Prompt Workspace',
    componentName: 'AIChatComponent',
    packageImport: 'ngx-core-components/ai',
    description: 'Streaming-ready AI conversation thread with slash commands, model switcher, and quick replies.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { AIChatComponent, AIMessage, QuickReply } from 'ngx-core-components/ai';",
    ],
    templateCode: `<ngx-ai-chat
  agentName="Copilot Engineer"
  [messages]="messages()"
  [availableModels]="['claude-sonnet', 'gpt-4o', 'gemini-2.5']"
  [(selectedModel)]="model"
  [quickReplies]="quickReplies"
  [isTyping]="typing()"
  (messageSent)="onSend($event.content)"
  (quickReplyClick)="onSend($event.value)"
/>`,
    tsCode: `  model = signal('gemini-2.5');
  typing = signal(false);
  quickReplies: QuickReply[] = [
    { label: 'Show Signal Table', value: 'Generate a signal-based Data Grid example' },
    { label: 'Explain SSR Safety', value: 'How does ngx-core-components keep SSR safe?' },
  ];
  messages = signal<AIMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hello! Ask me anything about **ngx-core-components** or pick a quick reply below.',
      timestamp: new Date(),
    },
  ]);
  onSend(content: string): void {
    const clean = content.trim();
    if (!clean) return;
    this.messages.update(m => [...m, { id: String(Date.now()), role: 'user', content: clean, timestamp: new Date() }]);
    this.typing.set(true);
    setTimeout(() => {
      this.typing.set(false);
      this.messages.update(m => [
        ...m,
        {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: \`Running on **\${this.model()}**: received "\${clean}".\`,
          timestamp: new Date(),
        },
      ]);
    }, 450);
  }`,
  },
  {
    id: 'gantt-basic',
    route: '/gantt',
    title: 'Gantt Chart — Basic Schedule',
    componentName: 'GanttChartComponent',
    packageImport: 'ngx-core-components/charts',
    description: 'Zero-dependency SVG Gantt schedule with hierarchy, dependencies, milestones, and critical path.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { GanttChartComponent, DependencyType, ZoomLevel, type GanttTask, type GanttDependency, type GanttConfig } from 'ngx-core-components/charts';",
    ],
    templateCode: `<div class="demo-card" style="height: 460px;">
  <ngx-gantt-chart [tasks]="tasks()" [dependencies]="deps()" [config]="config" />
</div>`,
    tsCode: `  tasks = signal<GanttTask[]>([
    { id: 'p1', name: 'Release 1.0', start: new Date(2026, 0, 5), end: new Date(2026, 0, 16), progress: 45, parentId: null, collapsed: false, isMilestone: false },
    { id: 't1', name: 'Design', start: new Date(2026, 0, 5), end: new Date(2026, 0, 9), progress: 100, parentId: 'p1', collapsed: false, isMilestone: false },
    { id: 't2', name: 'Build', start: new Date(2026, 0, 9), end: new Date(2026, 0, 15), progress: 50, parentId: 'p1', collapsed: false, isMilestone: false },
    { id: 'm1', name: 'Launch', start: new Date(2026, 0, 16), end: new Date(2026, 0, 16), progress: 0, parentId: null, collapsed: false, isMilestone: true, color: '#f59e0b' },
  ]);
  deps = signal<GanttDependency[]>([
    { fromId: 't1', toId: 't2', type: DependencyType.FinishToStart },
    { fromId: 't2', toId: 'm1', type: DependencyType.FinishToStart },
  ]);
  config: Partial<GanttConfig> = {
    zoomLevel: ZoomLevel.Day,
    showToolbar: true,
    showFitToProject: true,
    sidebarColumns: [
      { field: 'name', header: 'Task', width: 180 },
      { field: 'progress', header: '%', width: 64 },
    ],
  };`,
  },
  {
    id: 'gantt-enterprise',
    route: '/gantt',
    title: 'Gantt Chart — Enterprise Studio (Auto-Schedule, Editor & Export)',
    componentName: 'GanttChartComponent',
    packageImport: 'ngx-core-components/charts',
    description:
      'Auto-scheduling with lag days, working calendar/holidays, WBS, undo/redo, Task Editor modal, context menu, inline edit, search/filter, and CSV/JSON/XML export.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { GanttChartComponent, DependencyType, ZoomLevel, type GanttTask, type GanttDependency, type GanttConfig } from 'ngx-core-components/charts';",
    ],
    templateCode: `<div class="demo-card" style="height: 520px;">
  <ngx-gantt-chart
    [tasks]="tasks()"
    [dependencies]="deps()"
    [config]="config"
    (tasksChange)="tasks.set($event)"
    (dependenciesChange)="deps.set($event)"
  />
</div>`,
    tsCode: `  tasks = signal<GanttTask[]>([
    { id: 'p1', name: 'Platform Launch', start: new Date(2026, 0, 5), end: new Date(2026, 0, 22), progress: 35, parentId: null, collapsed: false, isMilestone: false },
    { id: 't1', name: 'Architecture', start: new Date(2026, 0, 5), end: new Date(2026, 0, 9), progress: 100, parentId: 'p1', collapsed: false, isMilestone: false, assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 80 }] },
    { id: 't2', name: 'Backend API', start: new Date(2026, 0, 12), end: new Date(2026, 0, 16), progress: 50, parentId: 'p1', collapsed: false, isMilestone: false, deadline: new Date(2026, 0, 18), assignees: [{ id: 'bob', name: 'Bob Patel', allocation: 100 }] },
    { id: 'm1', name: 'Release Gate', start: new Date(2026, 0, 20), end: new Date(2026, 0, 20), progress: 0, parentId: null, collapsed: false, isMilestone: true, color: '#f59e0b' },
  ]);
  deps = signal<GanttDependency[]>([
    { fromId: 't1', toId: 't2', type: DependencyType.FinishToStart, lagDays: 1 },
    { fromId: 't2', toId: 'm1', type: DependencyType.FinishToStart },
  ]);
  config: Partial<GanttConfig> = {
    zoomLevel: ZoomLevel.Day,
    showToolbar: true,
    showWbs: true,
    showSearch: true,
    showExport: true,
    showUndoRedo: true,
    showFitToProject: true,
    showAddTask: true,
    showEnterpriseToggles: true,
    enableTaskEditor: true,
    enableContextMenu: true,
    enableInlineEdit: true,
    enableColumnSort: true,
    autoSchedule: true,
    autoRollupSummary: true,
    linkable: true,
    calendar: { workingDays: [1, 2, 3, 4, 5], holidays: ['2026-01-19'] },
  };`,
  },
  {
    id: 'gantt-resources',
    route: '/gantt',
    title: 'Gantt Chart — Resource Workload & Over-Allocation',
    componentName: 'GanttChartComponent',
    packageImport: 'ngx-core-components/charts',
    description:
      'Assignee avatars on bars with a live bottom utilization histogram highlighting >100% over-allocation.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { GanttChartComponent, ZoomLevel, type GanttTask, type GanttConfig } from 'ngx-core-components/charts';",
    ],
    templateCode: `<div class="demo-card" style="height: 540px;">
  <ngx-gantt-chart [tasks]="tasks()" [config]="config" (tasksChange)="tasks.set($event)" />
</div>`,
    tsCode: `  tasks = signal<GanttTask[]>([
    { id: 't1', name: 'Core API', start: new Date(2026, 0, 5), end: new Date(2026, 0, 12), progress: 60, parentId: null, collapsed: false, isMilestone: false, assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 80, color: '#4f46e5' }] },
    { id: 't2', name: 'Design System', start: new Date(2026, 0, 7), end: new Date(2026, 0, 14), progress: 40, parentId: null, collapsed: false, isMilestone: false, assignees: [{ id: 'alice', name: 'Alice Chen', allocation: 60, color: '#4f46e5' }] },
    { id: 't3', name: 'QA Automation', start: new Date(2026, 0, 9), end: new Date(2026, 0, 16), progress: 20, parentId: null, collapsed: false, isMilestone: false, assignees: [{ id: 'bob', name: 'Bob Patel', allocation: 90, color: '#059669' }] },
  ]);
  config: Partial<GanttConfig> = {
    zoomLevel: ZoomLevel.Day,
    showToolbar: true,
    showResourceHistogram: true,
    showAssignees: true,
    showFitToProject: true,
    enableTaskEditor: true,
  };`,
  },
  {
    id: 'spreadsheet',
    route: '/spreadsheet',
    title: 'Spreadsheet (Formulas & Multi-Sheet)',
    componentName: 'SpreadsheetComponent',
    packageImport: 'ngx-core-components/grid',
    description:
      'Excel-like multi-sheet workbook with a zero-eval formula engine, copy/cut/paste, drag fill handle, and CSV/JSON/Print.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { SpreadsheetComponent, type SpreadsheetSheet } from 'ngx-core-components/grid';",
    ],
    templateCode: `<ngx-spreadsheet [sheets]="sheets" [height]="420" />`,
    tsCode: `  sheets: SpreadsheetSheet[] = [
    {
      id: 'budget',
      name: 'Q4 Budget',
      rows: 14,
      cols: 6,
      cells: {
        A1: { raw: 'Item', style: { bold: true, bg: '#eef2ff' } },
        B1: { raw: 'Q3', style: { bold: true, bg: '#eef2ff', align: 'right' } },
        C1: { raw: 'Q4', style: { bold: true, bg: '#eef2ff', align: 'right' } },
        D1: { raw: 'Variance', style: { bold: true, bg: '#eef2ff', align: 'right' } },
        A2: { raw: 'Cloud' },
        B2: { raw: '12400', style: { format: 'currency' } },
        C2: { raw: '14200', style: { format: 'currency' } },
        D2: { raw: '=C2-B2', style: { format: 'currency' } },
        A3: { raw: 'Security' },
        B3: { raw: '6500', style: { format: 'currency' } },
        C3: { raw: '7200', style: { format: 'currency' } },
        D3: { raw: '=C3-B3', style: { format: 'currency' } },
        A5: { raw: 'Total', style: { bold: true } },
        B5: { raw: '=SUM(B2:B3)', style: { bold: true, format: 'currency' } },
        C5: { raw: '=SUM(C2:C3)', style: { bold: true, format: 'currency' } },
        D5: { raw: '=SUM(D2:D3)', style: { bold: true, format: 'currency' } },
      },
    },
  ];`,
  },
  {
    id: 'pdf-viewer',
    route: '/pdf-viewer',
    title: 'PDF Viewer (Search & Annotations)',
    componentName: 'PdfViewerComponent',
    packageImport: 'ngx-core-components/views',
    description:
      'Zero-dependency PDF & document viewer with native local PDF upload, zoom, rotate, search, annotations, and isolated print.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { PdfViewerComponent, type PdfDocumentPage } from 'ngx-core-components/views';",
    ],
    templateCode: `<ngx-pdf-viewer title="Architecture Review.pdf" [pages]="pages" [height]="500" />`,
    tsCode: `  pages: PdfDocumentPage[] = [
    {
      pageNumber: 1,
      heading: '1. Executive Summary',
      paragraphs: [
        'ngx-core-components ships 200+ standalone, signal-based Angular 19–21 components with zero runtime dependencies beyond tslib.',
        'Click Open PDF to preview any local .pdf file natively, or try Highlight / Note / Draw above.',
      ],
    },
    {
      pageNumber: 2,
      heading: '2. Security & Performance',
      paragraphs: [
        'HTML exports and isolated print previews escape untrusted strings before rendering.',
      ],
    },
  ];`,
  },
  {
    id: 'rich-text-editor',
    route: '/rich-text-editor',
    title: 'Rich Text Editor (WYSIWYG)',
    componentName: 'RichTextEditorComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'WYSIWYG editor with formatting toolbar, slash commands, @mentions, tables, checklists, code blocks, and HTML/Markdown/JSON output.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { RichTextEditorComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-rich-text-editor [value]="html()" (valueChange)="html.set($event)" placeholder="Type / for commands or @ to mention..." />
  <p class="demo-status">Characters: <strong>{{ html().length }}</strong></p>
</div>`,
    tsCode: `  html = signal('<h2>Release Notes v0.5.0</h2><p>Zero runtime dependencies beyond <code>tslib</code>.</p>');`,
  },
  {
    id: 'tree-list-grid',
    route: '/grid',
    title: 'TreeList (Hierarchical TreeGrid)',
    componentName: 'TreeListComponent',
    packageImport: 'ngx-core-components/grid',
    description:
      'Multi-column hierarchical TreeGrid with sibling sorting, ancestor-preserving search, and cascading tri-state checkboxes.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { TreeListComponent, type TreeListColumnDef, type TreeListNode } from 'ngx-core-components/grid';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-tree-list [nodes]="nodes" [columns]="columns" [checkable]="true" [cascadeCheck]="true" (selectionChange)="checked.set($event)" />
  <p class="demo-status">Checked IDs: <strong>{{ checked().join(', ') || 'None' }}</strong></p>
</div>`,
    tsCode: `  checked = signal<string[]>([]);
  columns: TreeListColumnDef<{ name: string; role: string; count: number; status: string }>[] = [
    { field: 'name', title: 'Unit', width: '42%' },
    { field: 'role', title: 'Type', width: '20%' },
    { field: 'count', title: 'Members', align: 'right', width: '16%' },
    { field: 'status', title: 'Status', badge: true, width: '22%' },
  ];
  nodes: TreeListNode<{ name: string; role: string; count: number; status: string }>[] = [
    {
      id: 'eng',
      expanded: true,
      data: { name: 'Engineering', role: 'Department', count: 30, status: 'Active' },
      children: [
        { id: 'ui', data: { name: 'UI Platform', role: 'Team', count: 12, status: 'Active' } },
        { id: 'api', data: { name: 'Core APIs', role: 'Team', count: 18, status: 'In Progress' } },
      ],
    },
  ];`,
  },
  {
    id: 'date-time-picker',
    route: '/inputs',
    title: 'DateTime Picker (Kendo-Style)',
    componentName: 'DateTimePickerComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'Segmented Date | Time tab popover with Day → Month → Year drill-down, min/max bounds, minute steps, and Cancel/Set drafts.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { DateTimePickerComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-datetime-picker label="Schedule Launch" [use12h]="true" [minuteStep]="15" (valueChange)="selected.set($event)" />
  <p class="demo-status">Selected: <strong>{{ selected()?.toLocaleString() || 'None' }}</strong></p>
</div>`,
    tsCode: `  selected = signal<Date | null>(null);`,
  },
  {
    id: 'dropdown-tree',
    route: '/inputs',
    title: 'DropDownTree (Cascading Checkboxes)',
    componentName: 'DropDownTreeComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'Hierarchical single/multi-select tree dropdown with search, selection chips, and cascading tri-state checkboxes.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { DropDownTreeComponent, type DropDownTreeNode } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-dropdown-tree label="Categories" [nodes]="nodes" [multiple]="true" [cascadeCheck]="true" (valueChange)="selected.set($event)" />
  <p class="demo-status">Selected IDs: <strong>{{ selected() }}</strong></p>
</div>`,
    tsCode: `  selected = signal<unknown>([]);
  nodes: DropDownTreeNode[] = [
    { id: 'furniture', label: 'Furniture', children: [{ id: 'tables', label: 'Tables' }, { id: 'chairs', label: 'Chairs' }] },
    { id: 'decor', label: 'Decor', children: [{ id: 'lamps', label: 'Floor Lamps' }, { id: 'rugs', label: 'Woven Rugs' }] },
  ];`,
  },
  {
    id: 'multi-column-combobox',
    route: '/inputs',
    title: 'Multi-Column ComboBox',
    componentName: 'MultiColumnComboBoxComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'Tabular dropdown combobox with cross-column live filtering, keyboard navigation, and ControlValueAccessor support.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { MultiColumnComboBoxComponent, type ComboBoxColumn } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-multi-column-combobox label="Assignee" [data]="users" [columns]="columns" textField="name" valueField="id" (valueChange)="picked.set($event)" />
  <p class="demo-status">Selected ID: <strong>{{ picked() || 'None' }}</strong></p>
</div>`,
    tsCode: `  picked = signal<unknown>(null);
  columns: ComboBoxColumn[] = [
    { field: 'name', title: 'Name', width: '45%' },
    { field: 'role', title: 'Role', width: '35%' },
    { field: 'team', title: 'Team', width: '20%' },
  ];
  users = [
    { id: 'u1', name: 'Alice Chen', role: 'Staff Engineer', team: 'UI' },
    { id: 'u2', name: 'Bob Patel', role: 'Architect', team: 'API' },
    { id: 'u3', name: 'Carol Diaz', role: 'QA Lead', team: 'Platform' },
  ];`,
  },
  {
    id: 'ai-code-editor-diff',
    route: '/ai',
    title: 'AI Code Editor (LCS Hunk Diff)',
    componentName: 'AICodeEditorComponent',
    packageImport: 'ngx-core-components/ai',
    description:
      'AI code editor featuring real line-by-line LCS diffing with per-hunk Accept/Reject, read-only mode, and ghost suggestions.',
    imports: [
      "import { Component, signal } from '@angular/core';",
      "import { AICodeEditorComponent } from 'ngx-core-components/ai';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-ai-code-editor [code]="code()" [proposedCode]="proposed" language="typescript" theme="dark" (codeChange)="code.set($event)" />
  <p class="demo-status">Click <strong>Diff View</strong> above to accept or reject individual LCS hunks.</p>
</div>`,
    tsCode: `  code = signal('export interface User {\\n  id: string;\\n  role: string;\\n}\\n\\nexport function label(u: User) {\\n  return u.id;\\n}');
  proposed = 'export interface User {\\n  id: string;\\n  role: \\'admin\\' | \\'member\\';\\n}\\n\\nexport function label(u: User) {\\n  return u.id + \\' (\\' + u.role + \\')\\';\\n}';`,
  },
  {
    id: 'ai-rag-inspector-budget',
    route: '/ai',
    title: 'AI RAG Inspector (Budget & Citations)',
    componentName: 'AIRagInspectorComponent',
    packageImport: 'ngx-core-components/ai',
    description:
      'Retrieval inspector with external query highlighting, context token budget bar, XSS-safe rendering, and Markdown/APA/JSON citation export.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { AIRagInspectorComponent, type RAGSource } from 'ngx-core-components/ai';",
    ],
    templateCode: `<ngx-ai-rag-inspector [sources]="sources" query="Signals" [maxContextTokens]="120" title="Citations & Token Budget" />`,
    tsCode: `  sources: RAGSource[] = [
    { id: '1', title: 'Angular Signals Guide.pdf', sourceType: 'pdf', score: 0.94, snippet: 'Signals and OnPush keep zoneless Angular apps fast with minimal change-detection overhead.', metadata: { author: 'Core Team', publishDate: '2026', pageNumber: 4 } },
    { id: '2', title: 'Security Policy.docx', sourceType: 'docx', score: 0.86, snippet: 'Always escape untrusted snippets before highlighting search terms.', metadata: { author: 'AppSec', publishDate: '2026', pageNumber: 2 } },
  ];`,
  },
  {
    id: 'ai-prompt-editor-schema',
    route: '/ai',
    title: 'AI Prompt Editor (A/B Diff & Schema)',
    componentName: 'AIPromptEditorComponent',
    packageImport: 'ngx-core-components/ai',
    description:
      'Prompt studio with variable parsing, cost/token metering, snapshot A/B comparison, and live JSON Schema validation.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { AIPromptEditorComponent } from 'ngx-core-components/ai';",
    ],
    templateCode: `<ngx-ai-prompt-editor responseFormat="json" [externalResponse]="sampleOutput" [responseSchema]="schema" />`,
    tsCode: `  sampleOutput = '{"summary":"Checks passed","confidence":0.95}';
  schema = {
    type: 'object',
    required: ['summary', 'confidence'],
    properties: {
      summary: { type: 'string', minLength: 5 },
      confidence: { type: 'number', minimum: 0, maximum: 1 },
    },
  };`,
  },
  {
    id: 'flow-editor',
    route: '/flow-editor',
    title: 'Flow Editor (AI Workflow Canvas)',
    componentName: 'FlowEditorComponent',
    packageImport: 'ngx-core-components/views',
    description:
      'Zero-dependency interactive node-graph editor with typed nodes, port wiring, snap-to-grid, auto-layout, minimap, and undo/redo.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { FlowEditorComponent, type FlowGraph } from 'ngx-core-components/views';",
    ],
    templateCode: `<ngx-flow-editor [graph]="graph" [height]="460" />`,
    tsCode: `  graph: FlowGraph = {
    nodes: [
      { id: 't1', type: 'trigger', label: 'Webhook', x: 40, y: 120 },
      { id: 'a1', type: 'ai-agent', label: 'AI Triage', x: 300, y: 120 },
      { id: 'o1', type: 'output', label: 'Notify Slack', x: 560, y: 120 },
    ],
    edges: [
      { id: 'e1', sourceId: 't1', targetId: 'a1' },
      { id: 'e2', sourceId: 'a1', targetId: 'o1' },
    ],
  };`,
  },
  {
    id: 'diff-viewer',
    route: '/diff-viewer',
    title: 'Diff Viewer (Text / JSON)',
    componentName: 'DiffViewerComponent',
    packageImport: 'ngx-core-components/views',
    description:
      'Zero-dependency side-by-side & unified text/JSON diff viewer with word highlights, deep JSON key sorting, path chips, and .patch export.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { DiffViewerComponent } from 'ngx-core-components/views';",
    ],
    templateCode: `<ngx-diff-viewer [original]="oldJson" [modified]="newJson" mode="json" layout="split" [editable]="true" />`,
    tsCode: `  oldJson = JSON.stringify({ service: 'billing', version: '1.0.0', retries: 2 }, null, 2);
  newJson = JSON.stringify({ retries: 5, service: 'billing', version: '2.0.0' }, null, 2);`,
  },
  {
    id: 'query-builder',
    route: '/query-builder',
    title: 'Query Builder (SQL / Mongo / OData)',
    componentName: 'QueryBuilderComponent',
    packageImport: 'ngx-core-components/inputs',
    description:
      'Visual nested AND/OR/NOT rule builder with live escaped exports to SQL WHERE, MongoDB, OData, and JSON-Logic.',
    imports: [
      "import { Component } from '@angular/core';",
      "import { QueryBuilderComponent, type QueryFieldDef, type QueryGroup } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<ngx-query-builder [fields]="fields" [value]="query" />`,
    tsCode: `  fields: QueryFieldDef[] = [
    { field: 'company', label: 'Company', type: 'text' },
    { field: 'arr', label: 'ARR ($)', type: 'number' },
    { field: 'active', label: 'Active', type: 'boolean' },
  ];
  query: QueryGroup = {
    id: 'root',
    kind: 'group',
    combinator: 'AND',
    items: [
      { id: 'r1', kind: 'rule', field: 'active', operator: 'equals', value: true },
      { id: 'r2', kind: 'rule', field: 'arr', operator: 'gte', value: 25000 },
    ],
  };`,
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
    providersCode?: string;
  }
> = {
  '/home': {
    title: 'ngx-core-components Quick Start',
    componentName: 'ButtonComponent / BadgeComponent / TextBoxComponent',
    packageImport: 'ngx-core-components',
    imports: [
      "import { ButtonComponent } from 'ngx-core-components/buttons';",
      "import { BadgeComponent } from 'ngx-core-components/feedback';",
      "import { TextBoxComponent } from 'ngx-core-components/inputs';",
    ],
    templateCode: `<div class="demo-stack">
  <div class="demo-row">
    <ngx-badge content="v0.5.0 Ready" variant="success" />
    <ngx-badge content="Zero UI Deps" variant="primary" />
  </div>
  <ngx-textbox label="Workspace Name" [value]="workspace()" (valueChange)="workspace.set($event)" />
  <div class="demo-row">
    <ngx-button variant="primary" (clicked)="launched.set(true)">Launch Workspace</ngx-button>
    @if (launched()) { <span class="demo-status">Initialized <strong>{{ workspace() }}</strong>!</span> }
  </div>
</div>`,
    tsCode: `  workspace = signal('acme-portal');
  launched = signal(false);`,
  },
  '/getting-started': {
    title: 'Getting Started Starter',
    componentName: 'TextBoxComponent / ButtonComponent / AlertComponent',
    packageImport: 'ngx-core-components',
    imports: [
      "import { TextBoxComponent } from 'ngx-core-components/inputs';",
      "import { ButtonComponent } from 'ngx-core-components/buttons';",
      "import { AlertComponent } from 'ngx-core-components/feedback';",
    ],
    templateCode: `<div class="demo-stack">
  <ngx-alert variant="info" title="Standalone Setup" message="Import any component directly without NgModules." />
  <ngx-textbox label="Project Name" [value]="project()" (valueChange)="project.set($event)" />
  <ngx-button variant="primary" (clicked)="created.set(true)">Create Project</ngx-button>
  @if (created()) { <p class="demo-status">Created starter project: <strong>{{ project() }}</strong></p> }
</div>`,
    tsCode: `  project = signal('enterprise-app');
  created = signal(false);`,
  },
  '/theming': {
    title: 'CSS Custom Property Theming & Locales',
    componentName: 'ButtonComponent / PaginatorComponent',
    packageImport: 'ngx-core-components/i18n',
    imports: [
      "import { ButtonComponent } from 'ngx-core-components/buttons';",
      "import { PaginatorComponent } from 'ngx-core-components/navigation';",
    ],
    templateCode: `<div class="demo-stack themed-wrap">
  <div class="demo-row">
    <ngx-button variant="primary">Branded Indigo Action</ngx-button>
    <ngx-button variant="secondary">Secondary</ngx-button>
  </div>
  <ngx-paginator [total]="80" [(page)]="page" [(pageSize)]="pageSize" />
</div>`,
    tsCode: `  page = signal(1);
  pageSize = signal(10);`,
  },
  '/segmented-control': {
    title: 'Segmented Control',
    componentName: 'SegmentedControlComponent',
    packageImport: 'ngx-core-components/inputs',
    imports: ["import { SegmentedControlComponent } from 'ngx-core-components/inputs';"],
    templateCode: `<div class="demo-stack">
  <ngx-segmented-control
    [options]="[{ label: 'Day', value: 'day' }, { label: 'Week', value: 'week' }, { label: 'Month', value: 'month' }]"
    [value]="view()"
    (valueChange)="view.set($any($event))"
  />
  <p class="demo-status">Selected interval: <strong>{{ view() }}</strong></p>
</div>`,
    tsCode: `  view = signal('week');`,
  },
  '/tag-input': {
    title: 'Tag Input',
    componentName: 'TagInputComponent',
    packageImport: 'ngx-core-components/inputs',
    imports: ["import { TagInputComponent } from 'ngx-core-components/inputs';"],
    templateCode: `<div class="demo-stack">
  <ngx-tag-input [tags]="tags()" label="Engineering Skills" placeholder="Add a skill and press Enter" (tagsChange)="tags.set($event)" />
  <p class="demo-status">Current tags ({{ tags().length }}): {{ tags().join(', ') }}</p>
</div>`,
    tsCode: `  tags = signal(['Angular', 'Signals', 'TypeScript']);`,
  },
  '/dashboard-layout': {
    title: 'Dashboard Layout',
    componentName: 'DashboardLayoutComponent',
    packageImport: 'ngx-core-components/layout',
    imports: ["import { DashboardLayoutComponent, DashboardItem } from 'ngx-core-components/layout';"],
    templateCode: `<div class="demo-stack">
  <ngx-dashboard-layout [items]="panels()" [columns]="12" rowHeight="76px" (layoutChange)="panels.set($event.items)" />
</div>`,
    tsCode: `  panels = signal<DashboardItem[]>([
    { id: 'rev', title: 'Monthly Revenue', row: 1, col: 1, rowSpan: 2, colSpan: 6, category: 'Finance', description: '$142,800 (+18.4% MoM)' },
    { id: 'users', title: 'Active Seats', row: 1, col: 7, rowSpan: 2, colSpan: 6, category: 'Usage', description: '4,920 enterprise seats' },
    { id: 'slo', title: 'API Uptime SLA', row: 3, col: 1, rowSpan: 2, colSpan: 12, category: 'Reliability', description: '99.98% availability across 4 regions' },
  ]);`,
  },
  '/carousel': {
    title: 'Carousel Slider',
    componentName: 'CarouselComponent',
    packageImport: 'ngx-core-components/layout',
    imports: ["import { CarouselComponent } from 'ngx-core-components/layout';"],
    templateCode: `<div class="demo-stack">
  <ngx-carousel [items]="slides" [showControls]="true" [showIndicators]="true" (slideChange)="activeIndex.set($event.index)" />
  <p class="demo-status">Active slide: <strong>{{ activeIndex() + 1 }} / {{ slides.length }}</strong></p>
</div>`,
    tsCode: `  activeIndex = signal(0);
  slides = [
    { url: "${SVG_SLIDE_ONE}", title: 'Signals-First Architecture', caption: 'Fine-grained reactivity without zone overhead.' },
    { url: "${SVG_SLIDE_TWO}", title: 'Zero UI Framework Dependencies', caption: 'Ships clean standalone Angular components + CSS tokens.' },
    { url: "${SVG_SLIDE_THREE}", title: 'Enterprise Accessibility', caption: 'Keyboard navigation, RTL support, and ARIA landmarks.' },
  ];`,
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
    templateCode: `<div class="demo-stack">
  <button type="button" class="demo-btn" style="align-self: flex-start;" (click)="open.set(true)">Open Inspector Drawer</button>
  <ngx-drawer [(isOpen)]="open" position="right" title="Deployment Details" size="380px" (close)="open.set(false)">
    <div class="demo-card">
      <strong>Release v0.5.0</strong>
      <p class="demo-status">Environment: Production · Region: us-east-1</p>
    </div>
  </ngx-drawer>
</div>`,
    tsCode: `  open = signal(false);`,
  },
  '/tree-list': {
    title: 'Tree View',
    componentName: 'TreeViewComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { TreeViewComponent, TreeNode } from 'ngx-core-components/views';"],
    templateCode: `<div class="demo-stack">
  <ngx-tree-view
    [nodes]="nodes"
    [expandedIds]="['root', 'src']"
    [checkable]="true"
    [showSearch]="true"
    (nodeSelect)="selected.set($event.node.label)"
  />
  <p class="demo-status">Selected node: <strong>{{ selected() || 'Click any tree item' }}</strong></p>
</div>`,
    tsCode: `  selected = signal<string | null>(null);
  nodes: TreeNode[] = [
    {
      id: 'root',
      label: 'ngx-core-components',
      children: [
        {
          id: 'src',
          label: 'src',
          children: [
            { id: 'app', label: 'app.component.ts' },
            { id: 'routes', label: 'app.routes.ts' },
          ],
        },
        { id: 'pkg', label: 'package.json' },
      ],
    },
  ];`,
  },
  '/kanban': {
    title: 'Kanban Board',
    componentName: 'KanbanComponent',
    packageImport: 'ngx-core-components/views',
    imports: [
      "import { KanbanComponent, KanbanColumn, KanbanCard, KanbanCardMoveEvent } from 'ngx-core-components/views';",
    ],
    templateCode: `<ngx-kanban
  [columns]="columns"
  [cards]="cards()"
  [showToolbar]="true"
  (cardMoved)="onMove($event)"
/>`,
    tsCode: `  columns: KanbanColumn[] = [
    { id: 'backlog', title: 'Backlog', color: '#64748b' },
    { id: 'in-progress', title: 'In Progress', color: '#3b82f6', wipLimit: 3 },
    { id: 'review', title: 'PR Review', color: '#8b5cf6' },
    { id: 'done', title: 'Done', color: '#10b981' },
  ];
  cards = signal<KanbanCard[]>([
    { id: 'c1', columnId: 'backlog', title: 'Add OAuth2 PKCE login flow', priority: 'high', assignee: { name: 'Alice', initials: 'AL' }, tags: ['Auth', 'Security'] },
    { id: 'c2', columnId: 'in-progress', title: 'Optimize DataGrid virtual scroll', priority: 'high', assignee: { name: 'Bob', initials: 'BO' }, tags: ['Perf'] },
    { id: 'c3', columnId: 'review', title: 'Upgrade Scheduler timeline header', priority: 'medium', assignee: { name: 'Carol', initials: 'CA' }, tags: ['UI'] },
    { id: 'c4', columnId: 'done', title: 'Publish v0.5.0 npm provenance', priority: 'low', assignee: { name: 'CI Bot', initials: 'CI' }, tags: ['Release'] },
  ]);
  onMove(event: KanbanCardMoveEvent): void {
    this.cards.update(list => list.map(c => (c.id === event.cardId ? { ...c, columnId: event.toColumnId } : c)));
  }`,
  },
  '/timeline': {
    title: 'Timeline View',
    componentName: 'TimelineComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { TimelineComponent, TimelineItem } from 'ngx-core-components/views';"],
    templateCode: `<ngx-timeline [items]="items" [clickable]="true" />`,
    tsCode: `  items: TimelineItem[] = [
    { id: '1', title: 'Architecture Approved', subtitle: 'Platform Team', description: 'Zero-dependency standalone signal design signed off.', timestamp: '2026-12-01', status: 'success' },
    { id: '2', title: 'Security & SSR Audit', subtitle: 'CI Pipeline', description: 'Verified 15 FESM2022 bundles under Node SSR.', timestamp: '2026-12-10', status: 'info' },
    { id: '3', title: 'v0.5.0 Release Published', subtitle: 'npm registry', description: 'Built and signed with Sigstore provenance.', timestamp: '2026-12-16', status: 'success', active: true },
  ];`,
  },
  '/calendar': {
    title: 'Calendar View',
    componentName: 'CalendarComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { CalendarComponent, CalendarEvent } from 'ngx-core-components/views';"],
    templateCode: `<div class="demo-stack">
  <ngx-calendar [(value)]="selectedDate" [events]="events" />
  <p class="demo-status">Selected date: <strong>{{ selectedDate() ? selectedDate()!.toDateString() : 'None' }}</strong></p>
</div>`,
    tsCode: `  selectedDate = signal<Date | null>(new Date());
  private readonly today = new Date();
  events: CalendarEvent[] = [
    { id: 'e1', title: 'Architecture Sync', date: this.today, color: '#4f46e5' },
    { id: 'e2', title: 'Design Review', date: this.today, color: '#0ea5e9' },
    { id: 'e3', title: 'Release Cut', date: new Date(this.today.getFullYear(), this.today.getMonth(), Math.min(28, this.today.getDate() + 3)), color: '#10b981' },
  ];`,
  },
  '/scheduler': {
    title: 'Scheduler',
    componentName: 'SchedulerComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { SchedulerComponent, SchedulerEvent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-scheduler [events]="events" viewMode="week" />`,
    tsCode: `  private readonly now = new Date();
  events: SchedulerEvent[] = [
    {
      id: 's1',
      title: 'Sprint Planning',
      category: 'meeting',
      start: new Date(this.now.getFullYear(), this.now.getMonth(), this.now.getDate(), 10, 0),
      end: new Date(this.now.getFullYear(), this.now.getMonth(), this.now.getDate(), 11, 30),
    },
    {
      id: 's2',
      title: 'API Load Test',
      category: 'task',
      start: new Date(this.now.getFullYear(), this.now.getMonth(), this.now.getDate(), 14, 0),
      end: new Date(this.now.getFullYear(), this.now.getMonth(), this.now.getDate(), 15, 30),
    },
  ];`,
  },
  '/gantt': {
    title: 'Gantt Chart',
    componentName: 'GanttChartComponent',
    packageImport: 'ngx-core-components/charts',
    imports: [
      "import { GanttChartComponent, GanttTask, GanttDependency, DependencyType } from 'ngx-core-components/charts';",
    ],
    templateCode: `<ngx-gantt-chart [tasks]="tasks" [dependencies]="deps" />`,
    tsCode: `  tasks: GanttTask[] = [
    { id: '1', name: 'Discovery & Spec', start: new Date('2026-12-01'), end: new Date('2026-12-05'), progress: 100, parentId: null, collapsed: false, isMilestone: false, color: '#6366f1' },
    { id: '2', name: 'Core Implementation', start: new Date('2026-12-06'), end: new Date('2026-12-14'), progress: 70, parentId: null, collapsed: false, isMilestone: false, color: '#0ea5e9' },
    { id: '3', name: 'Release Milestone', start: new Date('2026-12-15'), end: new Date('2026-12-15'), progress: 0, parentId: null, collapsed: false, isMilestone: true, color: '#10b981' },
  ];
  deps: GanttDependency[] = [
    { fromId: '1', toId: '2', type: DependencyType.FinishToStart },
    { fromId: '2', toId: '3', type: DependencyType.FinishToStart },
  ];`,
  },
  '/tooltip': {
    title: 'Tooltip & Popover',
    componentName: 'TooltipDirective / PopoverComponent',
    packageImport: 'ngx-core-components',
    imports: ["import { TooltipDirective, PopoverComponent } from 'ngx-core-components';"],
    templateCode: `<div class="demo-row">
  <button type="button" class="demo-btn" ngxTooltip="Keyboard accessible tooltip">Hover or Focus Me</button>
  <ngx-popover title="Inspector Popover" position="bottom">
    <button popoverTrigger type="button" class="demo-btn">Toggle Popover</button>
    <div popoverBody>Rich interactive popover content with Escape close.</div>
  </ngx-popover>
</div>`,
    tsCode: '',
  },
  '/dialog': {
    title: 'Modal Dialog Service',
    componentName: 'DialogService',
    packageImport: 'ngx-core-components/dialog',
    imports: ["import { inject } from '@angular/core';", "import { DialogService } from 'ngx-core-components/dialog';"],
    templateCode: `<div class="demo-stack">
  <div class="demo-row">
    <button type="button" class="demo-btn" (click)="openConfirm()">Open Confirm Dialog</button>
    <button type="button" class="demo-btn" (click)="openPrompt()">Open Prompt Dialog</button>
  </div>
  <p class="demo-status">Last result: <strong>{{ result() }}</strong></p>
</div>`,
    tsCode: `  private readonly dialog = inject(DialogService);
  result = signal('Click a button above');

  async openConfirm(): Promise<void> {
    const ok = await this.dialog.confirm({
      title: 'Deploy to Production?',
      message: 'This will promote build v0.5.0 to all edge regions.',
      confirmText: 'Deploy Now',
    });
    this.result.set(ok ? 'Confirmed deployment' : 'Cancelled');
  }

  async openPrompt(): Promise<void> {
    const tag = await this.dialog.prompt({
      title: 'Create Release Tag',
      message: 'Enter semantic version tag:',
      initialValue: 'v0.4.1',
    });
    this.result.set(tag ? \`Entered tag: \${tag}\` : 'Prompt dismissed');
  }`,
  },
  '/barcodes': {
    title: 'Barcode & QR Code',
    componentName: 'BarcodeComponent / QrCodeComponent',
    packageImport: 'ngx-core-components/barcodes',
    imports: ["import { BarcodeComponent, QrCodeComponent } from 'ngx-core-components/barcodes';"],
    templateCode: `<div class="demo-row" style="gap: 24px;">
  <ngx-barcode value="NGX-CORE-2026" label="SKU: NGX-CORE-2026" />
  <ngx-qr-code value="https://github.com/prajaktadube/ngx-core-components" label="Scan Repository" [size]="140" />
</div>`,
    tsCode: '',
  },
  '/avatars': {
    title: 'Avatar & Avatar Group',
    componentName: 'AvatarComponent / AvatarGroupComponent',
    packageImport: 'ngx-core-components/feedback',
    imports: ["import { AvatarComponent, AvatarGroupComponent } from 'ngx-core-components/feedback';"],
    templateCode: `<div class="demo-stack">
  <div class="demo-row">
    <ngx-avatar name="Ada Lovelace" status="online" size="lg" />
    <ngx-avatar name="Alan Turing" status="busy" size="lg" />
    <ngx-avatar name="Grace Hopper" status="away" size="lg" />
  </div>
  <ngx-avatar-group [avatars]="team" [maxShow]="3" />
</div>`,
    tsCode: `  team = [
    { id: '1', name: 'Ada Lovelace', color: '#4f46e5' },
    { id: '2', name: 'Alan Turing', color: '#0284c7' },
    { id: '3', name: 'Grace Hopper', color: '#059669' },
    { id: '4', name: 'Linus Torvalds', color: '#7c3aed' },
  ];`,
  },
  '/virtual-list': {
    title: 'Virtual List (1,000 Rows)',
    componentName: 'VirtualListComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { VirtualListComponent, VirtualListItem } from 'ngx-core-components/views';"],
    templateCode: `<div class="demo-stack">
  <ngx-virtual-list [items]="items" [itemHeight]="44" [containerHeight]="280" [striped]="true" [showCount]="true" (itemClick)="selected.set($event.item)" />
  <p class="demo-status">Clicked row: <strong>{{ selected()?.['label'] ?? 'None' }}</strong></p>
</div>`,
    tsCode: `  selected = signal<VirtualListItem | null>(null);
  items: VirtualListItem[] = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, label: \`Audit Log Entry #\${i + 1}\` }));`,
  },
  '/stat-cards': {
    title: 'KPI Stat Cards',
    componentName: 'StatCardComponent',
    packageImport: 'ngx-core-components/feedback',
    imports: ["import { StatCardComponent } from 'ngx-core-components/feedback';"],
    templateCode: `<div class="demo-row" style="align-items: stretch;">
  <ngx-stat-card label="Active Users" value="24,580" trend="up" trendValue="+14.2%" variant="success" subtitle="vs last 30 days" />
  <ngx-stat-card label="Error Rate" value="0.08%" trend="down" trendValue="-0.12%" variant="info" subtitle="p99 latency 42ms" />
</div>`,
    tsCode: '',
  },
  '/countdown': {
    title: 'Countdown Timer',
    componentName: 'CountdownComponent',
    packageImport: 'ngx-core-components/feedback',
    imports: ["import { CountdownComponent } from 'ngx-core-components/feedback';"],
    templateCode: `<ngx-countdown [duration]="3600" [showRing]="true" [showControls]="true" variant="info" />`,
    tsCode: '',
  },
  '/file-preview': {
    title: 'File Preview Queue',
    componentName: 'FilePreviewComponent',
    packageImport: 'ngx-core-components/inputs',
    imports: ["import { FilePreviewComponent, UploadFileItem } from 'ngx-core-components/inputs';"],
    templateCode: `<ngx-file-preview [files]="files()" [allowDelete]="true" [allowDownload]="true" (delete)="removeFile($event.id)" />`,
    tsCode: `  files = signal<UploadFileItem[]>([
    {
      id: 'f1',
      name: 'architecture-spec.pdf',
      size: 245760,
      type: 'application/pdf',
      progress: 100,
      status: 'success',
      formattedSize: '240 KB',
      fileObject: new File(['spec'], 'architecture-spec.pdf', { type: 'application/pdf' }),
    },
    {
      id: 'f2',
      name: 'bundle-report.csv',
      size: 48120,
      type: 'text/csv',
      progress: 65,
      status: 'uploading',
      formattedSize: '47 KB',
      fileObject: new File(['a,b'], 'bundle-report.csv', { type: 'text/csv' }),
    },
  ]);
  removeFile(id: string): void {
    this.files.update(list => list.filter(item => item.id !== id));
  }`,
  },
  '/image-compare': {
    title: 'Image Compare Slider',
    componentName: 'ImageCompareComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { ImageCompareComponent } from 'ngx-core-components/views';"],
    templateCode: `<ngx-image-compare
  [beforeImage]="beforeImg"
  [afterImage]="afterImg"
  beforeLabel="Legacy UI"
  afterLabel="ngx-core v0.5.0"
  [startOffset]="50"
/>`,
    tsCode: `  beforeImg = "${SVG_BEFORE_IMAGE}";
  afterImg = "${SVG_AFTER_IMAGE}";`,
  },
  '/key-value-list': {
    title: 'Key-Value Metadata List',
    componentName: 'KeyValueListComponent',
    packageImport: 'ngx-core-components/views',
    imports: ["import { KeyValueListComponent, KeyValueItem } from 'ngx-core-components/views';"],
    templateCode: `<ngx-key-value-list [items]="items" [searchable]="true" [striped]="true" />`,
    tsCode: `  items: KeyValueItem[] = [
    { key: 'version', label: 'Package Version', value: '0.5.0', group: 'Package', type: 'badge', badgeVariant: 'success', copyable: true },
    { key: 'license', label: 'License', value: 'MIT', group: 'Package', type: 'text' },
    { key: 'entry', label: 'FESM Bundle', value: 'ngx-core-components/views', group: 'Build', type: 'code', copyable: true },
  ];`,
  },
  '/empty-state': {
    title: 'Empty State Placeholder',
    componentName: 'EmptyStateComponent',
    packageImport: 'ngx-core-components/feedback',
    imports: ["import { EmptyStateComponent } from 'ngx-core-components/feedback';"],
    templateCode: `<div class="demo-stack">
  <ngx-empty-state
    title="No matching pipelines found"
    description="Try clearing active search filters or trigger a new CI workflow."
    illustration="search"
    primaryActionText="Reset Filters"
    secondaryActionText="Learn More"
    (primaryAction)="actionMsg.set('Filters cleared!')"
    (secondaryAction)="actionMsg.set('Opened documentation link')"
  />
  @if (actionMsg()) { <p class="demo-status">{{ actionMsg() }}</p> }
</div>`,
    tsCode: `  actionMsg = signal('');`,
  },
  '/back-to-top': {
    title: 'Back to Top',
    componentName: 'BackToTopComponent',
    packageImport: 'ngx-core-components/navigation',
    imports: ["import { BackToTopComponent } from 'ngx-core-components/navigation';"],
    templateCode: `<div #scrollHost class="demo-card" style="height: 260px; overflow: auto;">
  <p class="demo-status">Scroll down inside this container to trigger the floating Back-to-Top control.</p>
  <div style="height: 700px; display: flex; flex-direction: column; justify-content: space-between; padding: 20px 0;">
    <strong>Top of Container</strong>
    <span>Keep scrolling...</span>
    <strong>Bottom reached — click the Back-to-Top button!</strong>
  </div>
  <ngx-back-to-top [threshold]="80" [target]="scrollHost" [showProgress]="true" />
</div>`,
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
      providersCode: fallback.providersCode,
    },
  ];
}

export function getRecipeById(id: string): SandboxRecipe | undefined {
  return DEMO_SANDBOX_RECIPES.find(r => r.id === id);
}
