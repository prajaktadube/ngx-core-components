import{q as Z}from"./chunk-F4S7CHSB.js";import{$a as F,Bb as R,Fb as v,Gb as g,Na as b,Q as V,Rb as l,Sb as y,Tb as E,W as $,aa as f,ba as h,d as z,eb as N,jb as G,kb as B,mb as U,na as T,pa as D,qb as A,tb as K,ub as J,vb as s,wb as c,xc as M,yc as Q}from"./chunk-D6DTUAZW.js";var O=class i{buildAppComponentSource(e){let t=this.extractImportedSymbols(e.imports),o=Array.from(new Set(e.imports)).join(`
`),n=e.tsCode?`
${e.tsCode}
`:"",r=e.stylesCode?`  styles: [\`
${e.stylesCode}
  \`],
`:"  styles: [`.demo-stack { display: flex; flex-direction: column; gap: 12px; max-width: 720px; margin: 24px auto; font-family: system-ui, sans-serif; }`],\n";return`${o}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [${t.join(", ")}],
  template: \`
${e.templateCode}
  \`,
${r}})
export class AppComponent {${n}}
`}buildProjectFiles(e){let t={name:`ngx-core-demo-${e.id}`,private:!0,version:"0.0.0",scripts:{start:"ng serve",build:"ng build"},dependencies:{"@angular/common":"^19.2.0","@angular/compiler":"^19.2.0","@angular/core":"^19.2.0","@angular/forms":"^19.2.0","@angular/platform-browser":"^19.2.0","ngx-core-components":"^0.3.34",rxjs:"~7.8.0","zone.js":"~0.15.0"},devDependencies:{"@angular-devkit/build-angular":"^19.2.0","@angular/cli":"^19.2.0","@angular/compiler-cli":"^19.2.0",typescript:"~5.7.0"}},o={$schema:"./node_modules/@angular/cli/lib/config/schema.json",version:1,projects:{demo:{projectType:"application",root:"",sourceRoot:"src",architect:{build:{builder:"@angular-devkit/build-angular:application",options:{outputPath:"dist/demo",index:"src/index.html",browser:"src/main.ts",polyfills:["zone.js"],tsConfig:"tsconfig.app.json",styles:["src/styles.css"]}},serve:{builder:"@angular-devkit/build-angular:dev-server",options:{buildTarget:"demo:build"}}}}}},n={compileOnSave:!1,compilerOptions:{target:"ES2022",module:"ES2022",moduleResolution:"bundler",experimentalDecorators:!0,strict:!0,skipLibCheck:!0}};return{"package.json":JSON.stringify(t,null,2),"angular.json":JSON.stringify(o,null,2),"tsconfig.json":JSON.stringify(n,null,2),"tsconfig.app.json":JSON.stringify({extends:"./tsconfig.json",files:["src/main.ts"]},null,2),"src/index.html":`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${e.title} \u2014 ngx-core-components</title>
    <base href="/" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>`,"src/styles.css":`@import 'ngx-core-components/themes/theme.css';

body {
  margin: 0;
  padding: 20px;
  font-family: var(--ngx-font-family, system-ui, -apple-system, sans-serif);
  background: #f8fafc;
  color: #0f172a;
}`,"src/main.ts":`import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent).catch(err => console.error(err));
`,"src/app/app.component.ts":this.buildAppComponentSource(e),"README.md":`# ${e.title}

${e.description}

Package: \`${e.packageImport}\`
`}}openInSandbox(e,t){if(typeof document>"u")return;if(t==="stackblitz"){this.submitPostForm("https://stackblitz.com/run",this.buildStackBlitzFields(e));return}if(t==="codesandbox"){let n=this.buildProjectFiles(e),r={};for(let[d,k]of Object.entries(n))r[d]={content:k};let p=oe(JSON.stringify({files:r}));this.submitPostForm("https://codesandbox.io/api/v1/sandboxes/define",{parameters:p});return}let o={title:`${e.title} (ngx-core-components)`,description:e.description,html:`<!-- Install: npm install ngx-core-components -->
<!-- Import from: ${e.packageImport} -->

${e.templateCode}`,css:e.stylesCode??`.demo-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 720px;
  margin: 24px auto;
  font-family: system-ui, sans-serif;
}`,js:`/* Complete Angular Standalone Component */

${this.buildAppComponentSource(e)}`};this.submitPostForm("https://codepen.io/pen/define",{data:JSON.stringify(o)})}downloadBundle(e){if(typeof document>"u")return;let t=this.buildProjectFiles(e),o=new Blob([JSON.stringify({title:e.title,files:t},null,2)],{type:"application/json"}),n=URL.createObjectURL(o),r=document.createElement("a");r.href=n,r.download=`ngx-core-${e.id}-sandbox.json`,r.click(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}buildStackBlitzFields(e){let t=this.buildProjectFiles(e),o={"project[title]":`${e.title} \u2014 ngx-core-components`,"project[description]":e.description,"project[template]":"angular-cli"};for(let[n,r]of Object.entries(t))o[`project[files][${n}]`]=r;return o}submitPostForm(e,t){let o=document.createElement("form");o.method="POST",o.action=e,o.target="_blank",o.style.display="none";for(let[n,r]of Object.entries(t)){let p=document.createElement("input");p.type="hidden",p.name=n,p.value=r,o.appendChild(p)}document.body.appendChild(o),o.submit(),document.body.removeChild(o)}extractImportedSymbols(e){let t=[];for(let o of e){let n=o.match(/import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/);if(!(!n||n[2]==="@angular/core"))for(let r of n[1].split(",")){let p=r.trim().split(/\s+as\s+/)[0].trim();p&&/(Component|Directive|Module)$/.test(p)&&t.push(p)}}return t}static \u0275fac=function(t){return new(t||i)};static \u0275prov=V({token:i,factory:i.\u0275fac,providedIn:"root"})},te="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";function oe(i){if(!i)return"";let e=ne(i,6,t=>te.charAt(t));switch(e.length%4){case 1:e+="===";break;case 2:e+="==";break;case 3:e+="=";break}return e.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function ne(i,e,t){let o=new Map,n=new Set,r="",p="",d="",k=2,j=3,S=2,w=[],a=0,m=0,I=(x,u)=>{for(let C=0;C<x;C++)a=a<<1|u&1,m===e-1?(m=0,w.push(t(a)),a=0):m++,u>>=1},_=x=>{let u=x;for(let C=0;C<S;C++)a=a<<1|u&1,m===e-1?(m=0,w.push(t(a)),a=0):m++,u>>=1},P=()=>{k--,k===0&&(k=Math.pow(2,S),S++)};for(let x=0;x<i.length;x++)if(r=i.charAt(x),o.has(r)||(o.set(r,j++),n.add(r)),p=d+r,o.has(p))d=p;else{if(n.has(d)){let u=d.charCodeAt(0);if(u<256)_(0),I(8,u);else{let C=1;for(let H=0;H<S;H++)a=a<<1|C,m===e-1?(m=0,w.push(t(a)),a=0):m++,C=0;I(16,u)}P(),n.delete(d)}else _(o.get(d)??0);P(),o.set(p,j++),d=r}if(d!==""){if(n.has(d)){let x=d.charCodeAt(0);if(x<256)_(0),I(8,x);else{let u=1;for(let C=0;C<S;C++)a=a<<1|u,m===e-1?(m=0,w.push(t(a)),a=0):m++,u=0;I(16,x)}P(),n.delete(d)}else _(o.get(d)??0);P()}for(_(2);;){if(a=a<<1,m===e-1){w.push(t(a));break}m++}return w.join("")}var W=[{id:"masked-input",route:"/inputs",title:"Masked Input (Phone & Currency)",componentName:"MaskedInputComponent",packageImport:"ngx-core-components/inputs",description:"Zero-dependency masked input with phone, credit-card, date, SSN, and currency formatting plus ControlValueAccessor.",imports:["import { Component, signal } from '@angular/core';","import { FormsModule } from '@angular/forms';","import { MaskedInputComponent } from 'ngx-core-components/inputs';"],templateCode:`<div class="demo-stack">
  <ngx-masked-input label="Phone Number" mask="phone" [(ngModel)]="phone" hint="US/Intl phone pattern" />
  <ngx-masked-input label="Budget" mode="currency" currencySymbol="$" [decimals]="2" [(ngModel)]="budget" />
  <p>Phone: {{ phone() }} \xB7 Budget: {{ budget() }}</p>
</div>`,tsCode:`  phone = signal('5551234567');
  budget = signal('12450.50');`},{id:"otp-input",route:"/inputs",title:"OTP / PIN Input",componentName:"OtpInputComponent",packageImport:"ngx-core-components/inputs",description:"Accessible multi-cell verification code input with clipboard paste distribution and RTL arrow-key navigation.",imports:["import { Component, signal } from '@angular/core';","import { OtpInputComponent } from 'ngx-core-components/inputs';"],templateCode:`<ngx-otp-input
  label="Two-Factor Verification Code"
  [length]="6"
  inputType="numeric"
  [value]="code()"
  (valueChange)="code.set($event)"
  (completed)="completedCode.set($event)"
/>
<p>Code: {{ code() }} \xB7 Completed: {{ completedCode() }}</p>`,tsCode:`  code = signal('');
  completedCode = signal('');`},{id:"markdown-editor",route:"/inputs",title:"Markdown Editor",componentName:"MarkdownEditorComponent",packageImport:"ngx-core-components/inputs",description:"Zero-dependency Markdown editor with write/preview/split modes, formatting shortcuts, and XSS-sanitized HTML preview.",imports:["import { Component, signal } from '@angular/core';","import { FormsModule } from '@angular/forms';","import { MarkdownEditorComponent } from 'ngx-core-components/inputs';"],templateCode:`<ngx-markdown-editor
  label="Release Notes"
  mode="split"
  [(ngModel)]="markdown"
  [minHeight]="200"
/>`,tsCode:"  markdown = signal('## Release Highlights\\n\\n- **Signal-first** API\\n- Zero dependencies\\n- `XSS-safe` HTML preview');"},{id:"transfer-list",route:"/inputs",title:"Transfer List",componentName:"TransferListComponent",packageImport:"ngx-core-components/inputs",description:"Accessible dual-listbox item selector with search filtering and keyboard move controls.",imports:["import { Component, signal } from '@angular/core';","import { TransferListComponent, TransferListItem } from 'ngx-core-components/inputs';"],templateCode:`<ngx-transfer-list
  [items]="items"
  [(targetKeys)]="targetKeys"
  sourceTitle="Available Scopes"
  targetTitle="Assigned Scopes"
  [searchable]="true"
/>`,tsCode:`  items: TransferListItem[] = [
    { key: 'read', label: 'Read Analytics', description: 'View charts and dashboards' },
    { key: 'write', label: 'Edit Records', description: 'Create and update entries' },
    { key: 'export', label: 'Export Data', description: 'Download CSV/Excel snapshots' },
    { key: 'admin', label: 'Manage Team', description: 'Invite and assign permissions' },
  ];
  targetKeys = signal<string[]>(['read']);`},{id:"inputs",route:"/inputs",title:"Form Inputs & Form Builder",componentName:"TextBoxComponent / DropdownComponent",packageImport:"ngx-core-components/inputs",description:"Signal-based enterprise form controls following unidirectional data flow and CVA compatibility.",imports:["import { Component, signal } from '@angular/core';","import { TextBoxComponent, DropdownComponent } from 'ngx-core-components/inputs';"],templateCode:`<div class="demo-stack">
  <ngx-textbox [value]="name()" label="Full Name" placeholder="Enter your name" (valueChange)="name.set($event)" />
  <ngx-dropdown [options]="roles" [value]="role()" label="Role" [filterable]="true" (valueChange)="role.set($any($event))" />
</div>`,tsCode:`  name = signal('Ada Lovelace');
  role = signal('eng');
  roles = [
    { label: 'Engineer', value: 'eng' },
    { label: 'Designer', value: 'des' },
    { label: 'Product Manager', value: 'pm' },
  ];`},{id:"enterprise-showcase",route:"/enterprise-showcase",title:"Enterprise Primitives & Unstyled UI",componentName:"Enterprise Primitives Suite",packageImport:"ngx-core-components/unstyled",description:"Combine headless ARIA directives with masked/OTP/Markdown/transfer inputs and standalone pagination.",imports:["import { Component, signal } from '@angular/core';","import { FormsModule } from '@angular/forms';","import { NgxHeadlessSwitchDirective } from 'ngx-core-components/unstyled';","import { MaskedInputComponent, OtpInputComponent } from 'ngx-core-components/inputs';","import { PaginatorComponent } from 'ngx-core-components/navigation';"],templateCode:`<div class="demo-stack">
  <button type="button" ngxHeadlessSwitch [(checked)]="enabled" class="custom-pill">
    Headless Switch: {{ enabled() ? 'ON' : 'OFF' }}
  </button>
  <ngx-masked-input label="Phone" mask="phone" [(ngModel)]="phone" />
  <ngx-otp-input label="OTP" [length]="4" [(ngModel)]="otp" />
  <ngx-paginator [total]="120" [(page)]="page" [(pageSize)]="pageSize" />
</div>`,tsCode:`  enabled = signal(true);
  phone = signal('5551234567');
  otp = signal('');
  page = signal(1);
  pageSize = signal(10);`},{id:"unstyled-switch",route:"/enterprise-showcase",title:"Headless Switch Directive",componentName:"NgxHeadlessSwitchDirective",packageImport:"ngx-core-components/unstyled",description:"Zero-CSS accessible switch directive supporting model signals, Space/Enter toggles, and ControlValueAccessor.",imports:["import { Component, signal } from '@angular/core';","import { NgxHeadlessSwitchDirective } from 'ngx-core-components/unstyled';"],templateCode:`<button type="button" ngxHeadlessSwitch [(checked)]="active" class="switch-pill">
  Dark Theme: {{ active() ? 'Enabled' : 'Disabled' }}
</button>`,tsCode:"  active = signal(false);",stylesCode:`.switch-pill { padding: 8px 14px; border-radius: 999px; border: 1px solid #cbd5e1; cursor: pointer; }
.switch-pill[aria-checked="true"] { background: #4f46e5; color: #fff; border-color: #4f46e5; }`},{id:"unstyled-dropdown",route:"/enterprise-showcase",title:"Headless Dropdown Directive",componentName:"NgxHeadlessDropdownDirective",packageImport:"ngx-core-components/unstyled",description:"Unstyled combobox trigger, listbox, and option directives with full keyboard navigation.",imports:["import { Component, signal } from '@angular/core';","import { NgxHeadlessDropdownDirective, NgxHeadlessDropdownTriggerDirective, NgxHeadlessDropdownListboxDirective, NgxHeadlessDropdownOptionDirective } from 'ngx-core-components/unstyled';"],templateCode:`<div ngxHeadlessDropdown #dd="ngxHeadlessDropdown" [items]="items" [(value)]="selected">
  <button type="button" ngxHeadlessDropdownTrigger>{{ dd.selectedLabel() || 'Select environment' }}</button>
  <ul ngxHeadlessDropdownListbox>
    @for (item of items; track item; let i = $index) {
      <li [ngxHeadlessDropdownOption]="item" [index]="i">{{ item }}</li>
    }
  </ul>
</div>`,tsCode:`  items = ['Production', 'Staging', 'Sandbox'];
  selected = signal<string | null>('Production');`},{id:"unstyled-accordion",route:"/enterprise-showcase",title:"Headless Accordion Directive",componentName:"NgxHeadlessAccordionDirective",packageImport:"ngx-core-components/unstyled",description:"Unstyled accordion state, trigger ARIA attributes, and panel region wiring.",imports:["import { Component, signal } from '@angular/core';","import { NgxHeadlessAccordionDirective, NgxHeadlessAccordionItemDirective, NgxHeadlessAccordionTriggerDirective, NgxHeadlessAccordionPanelDirective } from 'ngx-core-components/unstyled';"],templateCode:`<div ngxHeadlessAccordion [(expandedIds)]="expanded">
  <div ngxHeadlessAccordionItem="s1">
    <button type="button" ngxHeadlessAccordionTrigger>Section 1</button>
    <div ngxHeadlessAccordionPanel>Zero default CSS \u2014 style with Tailwind or tokens.</div>
  </div>
  <div ngxHeadlessAccordionItem="s2">
    <button type="button" ngxHeadlessAccordionTrigger>Section 2</button>
    <div ngxHeadlessAccordionPanel>Full keyboard Arrow/Home/End navigation included.</div>
  </div>
</div>`,tsCode:"  expanded = signal<string[]>(['s1']);"},{id:"paginator",route:"/navigation",title:"Standalone Paginator",componentName:"PaginatorComponent",packageImport:"ngx-core-components/navigation",description:"Reusable pagination component with page-size selector, ellipsis windowing, RTL awareness, and i18n labels.",imports:["import { Component, signal } from '@angular/core';","import { PaginatorComponent } from 'ngx-core-components/navigation';"],templateCode:`<ngx-paginator
  [total]="240"
  [(page)]="page"
  [(pageSize)]="pageSize"
  [showFirstLast]="true"
  [showPageSize]="true"
/>`,tsCode:`  page = signal(1);
  pageSize = signal(10);`},{id:"navigation",route:"/navigation",title:"Navigation Suite (Menu, Breadcrumb, Paginator)",componentName:"BreadcrumbComponent / MenuComponent / PaginatorComponent",packageImport:"ngx-core-components/navigation",description:"Accessible RTL-aware navigation menus, collapsible breadcrumbs, and standalone paginator.",imports:["import { Component, signal } from '@angular/core';","import { BreadcrumbComponent, MenuComponent, PaginatorComponent } from 'ngx-core-components/navigation';"],templateCode:`<div class="demo-stack">
  <ngx-breadcrumb [items]="crumbs" separator="\u203A" />
  <ngx-menu [items]="menu" />
  <ngx-paginator [total]="95" [(page)]="page" [(pageSize)]="pageSize" />
</div>`,tsCode:`  page = signal(1);
  pageSize = signal(10);
  crumbs = [{ label: 'Home' }, { label: 'Components' }, { label: 'Navigation' }];
  menu = [{ label: 'Docs' }, { label: 'Examples', children: [{ label: 'Menu' }, { label: 'Paginator' }] }];`},{id:"tour",route:"/feedback",title:"Guided Feature Tour (TourService)",componentName:"TourService",packageImport:"ngx-core-components/feedback",description:"Step-by-step spotlight overlay tour with keyboard Escape handling and focus restoration.",imports:["import { Component, inject } from '@angular/core';","import { TourService } from 'ngx-core-components/feedback';"],templateCode:`<div class="demo-stack">
  <button id="welcome-target" type="button" (click)="launchTour()">Launch Guided Tour</button>
  <div id="metrics-target" style="padding:12px;border:1px solid #cbd5e1;border-radius:8px;">Analytics Summary Card</div>
</div>`,tsCode:`  private readonly tour = inject(TourService);

  launchTour(): void {
    void this.tour.start([
      { id: 'step-1', target: '#welcome-target', title: 'Step 1', content: 'Click here anytime to replay onboarding.' },
      { id: 'step-2', target: '#metrics-target', title: 'Step 2', content: 'Highlights elements with focus trap + Escape support.' },
    ]);
  }`},{id:"feedback",route:"/feedback",title:"Feedback & Tour Suite",componentName:"AlertComponent / BadgeComponent / ProgressBarComponent / TourService",packageImport:"ngx-core-components/feedback",description:"Accessible alerts, badges, progress bars, skeletons, toast notifications, and spotlight tours.",imports:["import { Component, inject } from '@angular/core';","import { AlertComponent, BadgeComponent, ProgressBarComponent, TourService } from 'ngx-core-components/feedback';"],templateCode:`<div class="demo-stack">
  <ngx-alert variant="info" title="Heads up" message="Built-in i18n labels and WCAG 2.2 focus support." />
  <div style="display:flex;gap:8px;align-items:center;">
    <ngx-badge content="v0.3.34" variant="primary" />
    <button id="tour-anchor" type="button" (click)="startTour()">Start Tour</button>
  </div>
  <ngx-progress-bar [value]="72" label="Build Progress" [showValue]="true" />
</div>`,tsCode:`  private readonly tour = inject(TourService);
  startTour(): void {
    void this.tour.start([{ id: 'intro', target: '#tour-anchor', title: 'Feature Tour', content: 'Spotlight overlay + keyboard navigation.' }]);
  }`},{id:"grid-power",route:"/grid",title:"Data Grid (Virtual Scroll, Range Selection & Undo/Redo)",componentName:"DataGridComponent",packageImport:"ngx-core-components/grid",description:"Enterprise grid with row & column virtualization, Shift+Click/Arrow cell range selection, TSV copy/paste, and inline edit undo/redo.",imports:["import { Component } from '@angular/core';","import { DataGridComponent, GridColumnDef } from 'ngx-core-components/grid';"],templateCode:`<ngx-data-grid
  [data]="rows"
  [columns]="columns"
  [virtualScroll]="true"
  [virtualColumnScroll]="true"
  [cellSelection]="true"
  [editable]="true"
  [showStatusBar]="true"
  [showGlobalSearch]="true"
/>`,tsCode:`  columns: GridColumnDef[] = [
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
  }));`},{id:"i18n-locales",route:"/theming",title:"Built-In Locale Presets & RTL",componentName:"provideNgxLocale / NGX_I18N_LOCALES",packageImport:"ngx-core-components/i18n",description:'Ready-to-import translations for en, es, fr, de, ja, and ar (with dir: "rtl" metadata).',imports:["import { Component } from '@angular/core';","import { provideNgxLocale, LOCALE_AR_I18N } from 'ngx-core-components/i18n';","import { PaginatorComponent } from 'ngx-core-components/navigation';"],templateCode:`<div [attr.dir]="'rtl'">
  <ngx-paginator [total]="150" [page]="1" [pageSize]="10" />
</div>`,tsCode:`// Provide in Component or ApplicationConfig providers:
// providers: [provideNgxLocale('ar')] // or LOCALE_AR_I18N`},{id:"charts",route:"/charts",title:"SVG Charts & Choropleth Maps",componentName:"BarChartComponent / LineChartComponent / MapChoroplethComponent",packageImport:"ngx-core-components/charts",description:"Accessible zero-dependency SVG charts with synchronized tooltips, category filtering, brush zoom, and drill-down maps.",imports:["import { Component, signal } from '@angular/core';","import { BarChartComponent, ChartSeries } from 'ngx-core-components/charts';"],templateCode:`<ngx-bar-chart
  [series]="series"
  [categories]="categories"
  [(selectedCategory)]="selectedCategory"
  [showExport]="true"
/>`,tsCode:`  selectedCategory = signal<string | null>(null);
  categories = ['Q1', 'Q2', 'Q3', 'Q4'];
  series: ChartSeries[] = [
    { name: 'Revenue', data: [42, 58, 65, 81] },
    { name: 'Target', data: [40, 50, 60, 75] },
  ];`},{id:"grid",route:"/grid",title:"Data Grid Enterprise",componentName:"DataGridComponent",packageImport:"ngx-core-components/grid",description:"Sortable, filterable, grouped, inline-editable enterprise Data Grid.",imports:["import { Component } from '@angular/core';","import { DataGridComponent, GridColumnDef } from 'ngx-core-components/grid';"],templateCode:'<ngx-data-grid [data]="rows" [columns]="columns" [selectable]="true" [showGlobalSearch]="true" [showColumnChooser]="true" />',tsCode:`  columns: GridColumnDef[] = [
    { field: 'id', title: 'ID', width: 70, sortable: true },
    { field: 'name', title: 'Name', width: 180, sortable: true, filterable: true },
    { field: 'dept', title: 'Department', width: 140, groupable: true },
  ];
  rows = [
    { id: 1, name: 'Alice Johnson', dept: 'Engineering' },
    { id: 2, name: 'Bob Smith', dept: 'Design' },
    { id: 3, name: 'Carol Lee', dept: 'Engineering' },
  ];`},{id:"buttons",route:"/buttons",title:"Buttons, Button Group, Split & Chips",componentName:"ButtonComponent / ChipComponent",packageImport:"ngx-core-components/buttons",description:"Accessible button variants, loading indicators, chips, and split/dropdown actions.",imports:["import { Component } from '@angular/core';","import { ButtonComponent, ChipComponent } from 'ngx-core-components/buttons';"],templateCode:`<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
  <ngx-button variant="primary">Primary Action</ngx-button>
  <ngx-button variant="outline">Secondary</ngx-button>
  <ngx-chip label="Angular 19" [removable]="true" />
</div>`,tsCode:""},{id:"layout",route:"/layout",title:"Layout Containers (Card, Tabs, Accordion)",componentName:"CardComponent / TabStripComponent / AccordionComponent",packageImport:"ngx-core-components/layout",description:"Card, TabStrip, Accordion, Splitter, and Stepper layout components.",imports:["import { Component } from '@angular/core';","import { CardComponent, TabStripComponent } from 'ngx-core-components/layout';"],templateCode:`<ngx-card title="Workspace Overview" subtitle="Standalone layout container">
  <ngx-tab-strip [tabs]="[{ id: 'overview', label: 'Overview' }, { id: 'settings', label: 'Settings' }]" />
</ngx-card>`,tsCode:""},{id:"ai",route:"/ai",title:"AI Chat & Prompt Editor",componentName:"AIChatComponent / AIPromptEditorComponent",packageImport:"ngx-core-components/ai",description:"Streaming-ready AI chat conversation thread and structured prompt composer.",imports:["import { Component, signal } from '@angular/core';","import { AIChatComponent, AIMessage } from 'ngx-core-components/ai';"],templateCode:'<ngx-ai-chat [messages]="messages()" (messageSent)="onSend($event)" />',tsCode:`  messages = signal<AIMessage[]>([
    { id: '1', role: 'assistant', content: 'Hello! Ask me about ngx-core-components.', timestamp: new Date() },
  ]);
  onSend(text: string): void {
    this.messages.update(m => [...m, { id: String(Date.now()), role: 'user', content: text, timestamp: new Date() }]);
  }`}],X={"/home":{title:"ngx-core-components Overview",componentName:"ButtonComponent / CardComponent / DataGridComponent",packageImport:"ngx-core-components",imports:["import { ButtonComponent } from 'ngx-core-components/buttons';","import { BadgeComponent } from 'ngx-core-components/feedback';"],templateCode:'<div class="demo-stack"><ngx-badge content="Ready" variant="success" /><ngx-button variant="primary">Get Started</ngx-button></div>',tsCode:""},"/getting-started":{title:"Quick Start Starter",componentName:"TextBoxComponent / ButtonComponent",packageImport:"ngx-core-components",imports:["import { TextBoxComponent } from 'ngx-core-components/inputs';","import { ButtonComponent } from 'ngx-core-components/buttons';"],templateCode:'<div class="demo-stack"><ngx-textbox label="Project Name" value="my-app" /><ngx-button variant="primary">Create</ngx-button></div>',tsCode:""},"/theming":{title:"CSS Custom Property Theming & Locales",componentName:"ButtonComponent / PaginatorComponent",packageImport:"ngx-core-components/i18n",imports:["import { ButtonComponent } from 'ngx-core-components/buttons';","import { PaginatorComponent } from 'ngx-core-components/navigation';"],templateCode:'<div class="themed-wrap"><ngx-button variant="primary">Branded Button</ngx-button><ngx-paginator [total]="80" [page]="1" [pageSize]="10" /></div>',tsCode:""},"/segmented-control":{title:"Segmented Control",componentName:"SegmentedControlComponent",packageImport:"ngx-core-components/inputs",imports:["import { SegmentedControlComponent } from 'ngx-core-components/inputs';"],templateCode:`<ngx-segmented-control [options]="[{ label: 'Day', value: 'day' }, { label: 'Week', value: 'week' }, { label: 'Month', value: 'month' }]" [value]="view()" (valueChange)="view.set($any($event))" />`,tsCode:"  view = signal('week');"},"/tag-input":{title:"Tag Input",componentName:"TagInputComponent",packageImport:"ngx-core-components/inputs",imports:["import { TagInputComponent } from 'ngx-core-components/inputs';"],templateCode:'<ngx-tag-input [tags]="tags()" label="Skills" (tagsChange)="tags.set($event)" />',tsCode:"  tags = signal(['Angular', 'Signals', 'TypeScript']);"},"/dashboard-layout":{title:"Dashboard Layout",componentName:"DashboardLayoutComponent",packageImport:"ngx-core-components/layout",imports:["import { DashboardLayoutComponent } from 'ngx-core-components/layout';"],templateCode:'<ngx-dashboard-layout [columns]="12" [rowHeight]="80" />',tsCode:""},"/carousel":{title:"Carousel Slider",componentName:"CarouselComponent",packageImport:"ngx-core-components/layout",imports:["import { CarouselComponent } from 'ngx-core-components/layout';"],templateCode:`<ngx-carousel [items]="[{ title: 'Slide 1', description: 'Zero-dependency carousel' }, { title: 'Slide 2', description: 'Keyboard and touch support' }]" />`,tsCode:""},"/breadcrumb":{title:"Breadcrumb Trail",componentName:"BreadcrumbComponent",packageImport:"ngx-core-components/navigation",imports:["import { BreadcrumbComponent } from 'ngx-core-components/navigation';"],templateCode:`<ngx-breadcrumb [items]="[{ label: 'Workspace' }, { label: 'Projects' }, { label: 'ngx-core-components' }]" separator="\u203A" />`,tsCode:""},"/drawer":{title:"Slide Drawer",componentName:"DrawerComponent",packageImport:"ngx-core-components/layout",imports:["import { DrawerComponent } from 'ngx-core-components/layout';"],templateCode:`<button type="button" (click)="open.set(true)">Open Drawer</button>
<ngx-drawer [open]="open()" position="end" title="Details" (closed)="open.set(false)">Drawer Content</ngx-drawer>`,tsCode:"  open = signal(false);"},"/tree-list":{title:"Tree View",componentName:"TreeViewComponent",packageImport:"ngx-core-components/views",imports:["import { TreeViewComponent } from 'ngx-core-components/views';"],templateCode:`<ngx-tree-view [nodes]="[{ id: '1', label: 'src', expanded: true, children: [{ id: '2', label: 'app.component.ts' }] }]" />`,tsCode:""},"/kanban":{title:"Kanban Board",componentName:"KanbanComponent",packageImport:"ngx-core-components/views",imports:["import { KanbanComponent } from 'ngx-core-components/views';"],templateCode:`<ngx-kanban [columns]="[{ id: 'todo', title: 'To Do' }, { id: 'done', title: 'Done' }]" [cards]="[{ id: '1', columnId: 'todo', title: 'Ship v0.3.34' }]" />`,tsCode:""},"/timeline":{title:"Timeline View",componentName:"TimelineComponent",packageImport:"ngx-core-components/views",imports:["import { TimelineComponent } from 'ngx-core-components/views';"],templateCode:`<ngx-timeline [items]="[{ title: 'Released v0.3.34', date: '2026-12-06', status: 'completed' }]" />`,tsCode:""},"/calendar":{title:"Calendar View",componentName:"CalendarComponent",packageImport:"ngx-core-components/views",imports:["import { CalendarComponent } from 'ngx-core-components/views';"],templateCode:"<ngx-calendar />",tsCode:""},"/scheduler":{title:"Scheduler",componentName:"SchedulerComponent",packageImport:"ngx-core-components/views",imports:["import { SchedulerComponent } from 'ngx-core-components/views';"],templateCode:'<ngx-scheduler [events]="[]" />',tsCode:""},"/gantt":{title:"Gantt Chart",componentName:"GanttChartComponent",packageImport:"ngx-core-components/charts",imports:["import { GanttChartComponent } from 'ngx-core-components/charts';"],templateCode:`<ngx-gantt-chart [tasks]="[{ id: '1', name: 'Release Prep', startDate: '2026-12-01', endDate: '2026-12-10', progress: 80 }]" />`,tsCode:""},"/tooltip":{title:"Tooltip & Popover",componentName:"TooltipDirective / PopoverComponent",packageImport:"ngx-core-components",imports:["import { TooltipDirective } from 'ngx-core-components';"],templateCode:'<button type="button" ngxTooltip="Keyboard accessible tooltip">Hover or Focus Me</button>',tsCode:""},"/dialog":{title:"Modal Dialog Service",componentName:"DialogService",packageImport:"ngx-core-components/dialog",imports:["import { Component, inject } from '@angular/core';","import { DialogService } from 'ngx-core-components/dialog';"],templateCode:"<p>Inject DialogService and call dialog.open(YourContentComponent, {{ '{' }} ariaLabel: 'Settings' {{ '}' }}).</p>",tsCode:"  readonly dialog = inject(DialogService);"},"/barcodes":{title:"Barcode & QR Code",componentName:"BarcodeComponent / QrCodeComponent",packageImport:"ngx-core-components/barcodes",imports:["import { BarcodeComponent, QrCodeComponent } from 'ngx-core-components/barcodes';"],templateCode:'<div style="display:flex;gap:16px;align-items:center;"><ngx-barcode value="NGX-CORE-2026" /><ngx-qr-code value="https://github.com/prajaktadube/ngx-core-components" /></div>',tsCode:""},"/avatars":{title:"Avatar Stack",componentName:"AvatarComponent",packageImport:"ngx-core-components/feedback",imports:["import { AvatarComponent } from 'ngx-core-components/feedback';"],templateCode:'<ngx-avatar name="Ada Lovelace" status="online" size="lg" />',tsCode:""},"/virtual-list":{title:"Virtual List",componentName:"VirtualListComponent",packageImport:"ngx-core-components/views",imports:["import { VirtualListComponent } from 'ngx-core-components/views';"],templateCode:'<ngx-virtual-list [items]="items" [itemHeight]="44" [height]="260" />',tsCode:"  items = Array.from({ length: 1000 }, (_, i) => ({ id: i, label: `Row #${i + 1}` }));"},"/stat-cards":{title:"KPI Stat Card",componentName:"StatCardComponent",packageImport:"ngx-core-components/feedback",imports:["import { StatCardComponent } from 'ngx-core-components/feedback';"],templateCode:'<ngx-stat-card title="Active Users" value="24,580" trend="+14.2%" trendDirection="up" />',tsCode:""},"/countdown":{title:"Countdown Timer",componentName:"CountdownComponent",packageImport:"ngx-core-components/feedback",imports:["import { CountdownComponent } from 'ngx-core-components/feedback';"],templateCode:'<ngx-countdown [targetDate]="target" />',tsCode:"  target = new Date(Date.now() + 86400000).toISOString();"},"/file-preview":{title:"File Preview",componentName:"FilePreviewComponent",packageImport:"ngx-core-components/inputs",imports:["import { FilePreviewComponent } from 'ngx-core-components/inputs';"],templateCode:'<ngx-file-preview [files]="[]" />',tsCode:""},"/image-compare":{title:"Image Compare Slider",componentName:"ImageCompareComponent",packageImport:"ngx-core-components/views",imports:["import { ImageCompareComponent } from 'ngx-core-components/views';"],templateCode:'<ngx-image-compare beforeLabel="Before" afterLabel="After" />',tsCode:""},"/key-value-list":{title:"Key-Value Metadata List",componentName:"KeyValueListComponent",packageImport:"ngx-core-components/views",imports:["import { KeyValueListComponent } from 'ngx-core-components/views';"],templateCode:`<ngx-key-value-list [items]="[{ key: 'Version', value: '0.3.34' }, { key: 'License', value: 'MIT' }]" />`,tsCode:""},"/empty-state":{title:"Empty State Placeholder",componentName:"EmptyStateComponent",packageImport:"ngx-core-components/feedback",imports:["import { EmptyStateComponent } from 'ngx-core-components/feedback';"],templateCode:'<ngx-empty-state title="No results found" description="Try adjusting your filters or search query." />',tsCode:""},"/back-to-top":{title:"Back to Top",componentName:"BackToTopComponent",packageImport:"ngx-core-components/navigation",imports:["import { BackToTopComponent } from 'ngx-core-components/navigation';"],templateCode:'<ngx-back-to-top [threshold]="120" />',tsCode:""}};function L(i){let e=i.split("?")[0]||"/home",t=W.filter(n=>n.route===e);if(t.length>0)return t;let o=X[e]??X["/home"];return[{id:e.replace(/^\//,"")||"home",route:e,title:o.title,componentName:o.componentName,packageImport:o.packageImport,description:`Runnable standalone Angular example for ${o.componentName}.`,imports:["import { Component, signal } from '@angular/core';",...o.imports],templateCode:o.templateCode,tsCode:o.tsCode}]}function q(i){return W.find(e=>e.id===i)}var re=(i,e)=>e.id;function ie(i,e){if(i&1&&(s(0,"option",14),l(1),c()),i&2){let t=e.$implicit;B("value",t.id),b(),y(t.title)}}function ae(i,e){if(i&1){let t=R();s(0,"select",13),v("change",function(n){f(t);let r=g(2);return h(r.selectedRecipeId.set(n.target.value))}),K(1,ie,2,2,"option",14,re),c()}if(i&2){let t=g(),o=g();B("value",t.id),b(),J(o.recipes())}}function se(i,e){if(i&1&&(s(0,"strong",4),l(1),c()),i&2){let t=g();b(),y(t.title)}}function pe(i,e){if(i&1&&(s(0,"section",12)(1,"div",15)(2,"span"),l(3,"Install: "),s(4,"code"),l(5,"npm install ngx-core-components"),c()(),s(6,"span",16),l(7),c()(),s(8,"pre",17),l(9),c()()),i&2){let t=g(),o=g();b(7),y(t.description),b(2),y(o.generatedSource())}}function ce(i,e){if(i&1){let t=R();s(0,"aside",0)(1,"div",1)(2,"span",2),l(3,"Live Sandbox"),c(),N(4,ae,3,1,"select",3)(5,se,2,1,"strong",4),s(6,"code",5),l(7),c()(),s(8,"div",6)(9,"button",7),v("click",function(){let n=f(t),r=g();return h(r.launch(n,"stackblitz"))}),l(10,"\u26A1 StackBlitz"),c(),s(11,"button",8),v("click",function(){let n=f(t),r=g();return h(r.launch(n,"codesandbox"))}),l(12,"\u{1F4E6} CodeSandbox"),c(),s(13,"button",9),v("click",function(){let n=f(t),r=g();return h(r.launch(n,"codepen"))}),l(14,"\u2712\uFE0F CodePen"),c(),s(15,"button",10),v("click",function(){let n=f(t),r=g();return h(r.copyCode(n))}),l(16),c(),s(17,"button",10),v("click",function(){f(t);let n=g();return h(n.toggleUsage())}),l(18),c(),s(19,"button",11),v("click",function(){let n=f(t),r=g();return h(r.sandbox.downloadBundle(n))}),l(20," \u2B07 Export "),c()()(),N(21,pe,10,2,"section",12)}if(i&2){let t=g();U("compact",t.compact()),b(4),A(t.recipes().length>1?4:5),b(3),y(e.packageImport),b(9),E(" ",t.copied()?"Copied \u2713":"\u{1F4CB} Copy Code"," "),b(),G("aria-expanded",t.showUsage()),b(),E(" ",t.showUsage()?"Hide How to Use":"\u{1F4D6} How to Use"," "),b(3),A(t.showUsage()?21:-1)}}var Y=class i{sandbox=$(O);routePath=T("/home");recipeId=T(null);compact=T(!1);selectedRecipeId=D(null);showUsage=D(!1);copied=D(!1);recipes=M(()=>{let e=this.recipeId();if(e){let t=q(e);return t?[t]:L(this.routePath())}return L(this.routePath())});activeRecipe=M(()=>{let e=this.recipes();if(e.length===0)return null;let t=this.selectedRecipeId();return e.find(o=>o.id===t)??e[0]});generatedSource=M(()=>{let e=this.activeRecipe();return e?this.sandbox.buildAppComponentSource(e):""});constructor(){Q(()=>{this.routePath(),this.recipeId(),this.selectedRecipeId.set(null),this.showUsage.set(!1)})}launch(e,t){this.sandbox.openInSandbox(e,t)}toggleUsage(){this.showUsage.update(e=>!e)}copyCode(e){return z(this,null,function*(){let t=this.sandbox.buildAppComponentSource(e);typeof navigator<"u"&&navigator.clipboard?.writeText&&(yield navigator.clipboard.writeText(t)),this.copied.set(!0),setTimeout(()=>this.copied.set(!1),1800)})}static \u0275fac=function(t){return new(t||i)};static \u0275cmp=F({type:i,selectors:[["app-sandbox-bar"]],inputs:{routePath:[1,"routePath"],recipeId:[1,"recipeId"],compact:[1,"compact"]},decls:1,vars:1,consts:[["aria-label","Try component in online sandbox",1,"sandbox-bar"],[1,"sandbox-meta"],[1,"sandbox-badge"],["aria-label","Choose component preset for sandbox",1,"sandbox-select",3,"value"],[1,"sandbox-title"],[1,"sandbox-pkg"],[1,"sandbox-actions"],["type","button",1,"sb-btn","sb-blitz",3,"click"],["type","button",1,"sb-btn","sb-csb",3,"click"],["type","button",1,"sb-btn","sb-pen",3,"click"],["type","button",1,"sb-btn",3,"click"],["type","button","title","Download sandbox files JSON",1,"sb-btn",3,"click"],["aria-label","Standalone usage instructions",1,"sandbox-code-drawer"],["aria-label","Choose component preset for sandbox",1,"sandbox-select",3,"change","value"],[3,"value"],[1,"drawer-head"],[1,"drawer-desc"],[1,"drawer-pre"]],template:function(t,o){if(t&1&&N(0,ce,22,8),t&2){let n;A((n=o.activeRecipe())?0:-1,n)}},dependencies:[Z],styles:[".sandbox-bar[_ngcontent-%COMP%]{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;padding:10px 16px;margin-bottom:16px;border-radius:12px;border:1px solid var(--ngx-border, #e2e8f0);background:var(--ngx-surface, #ffffff)}.sandbox-bar.compact[_ngcontent-%COMP%]{padding:8px 12px;margin:10px 0 0}.sandbox-meta[_ngcontent-%COMP%]{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.sandbox-badge[_ngcontent-%COMP%]{padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#4f46e51f;color:#4f46e5}.sandbox-title[_ngcontent-%COMP%]{font-size:13px;color:inherit}.sandbox-select[_ngcontent-%COMP%]{min-height:34px;padding:4px 10px;border-radius:8px;border:1px solid var(--ngx-border, #cbd5e1);background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:600}.sandbox-pkg[_ngcontent-%COMP%]{font-size:12px;padding:2px 8px;border-radius:6px;background:#64748b1f}.sandbox-actions[_ngcontent-%COMP%]{display:flex;flex-wrap:wrap;gap:6px}.sb-btn[_ngcontent-%COMP%]{min-height:34px;padding:5px 11px;border-radius:8px;border:1px solid var(--ngx-border, #cbd5e1);background:transparent;color:inherit;font:inherit;font-size:12px;font-weight:600;cursor:pointer}.sb-btn[_ngcontent-%COMP%]:hover{border-color:#4f46e5;background:#4f46e514}.sb-blitz[_ngcontent-%COMP%]{background:#1389fd;border-color:#1389fd;color:#fff}.sb-blitz[_ngcontent-%COMP%]:hover{background:#0b74de}.sb-csb[_ngcontent-%COMP%]{background:#111827;border-color:#111827;color:#fff}.sb-csb[_ngcontent-%COMP%]:hover{background:#1f2937}.sb-pen[_ngcontent-%COMP%]{border-color:#334155}.sandbox-code-drawer[_ngcontent-%COMP%]{margin:-8px 0 16px;padding:14px 16px;border-radius:12px;border:1px solid var(--ngx-border, #cbd5e1);background:#0f172a;color:#e2e8f0}.drawer-head[_ngcontent-%COMP%]{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:10px;font-size:12px}.drawer-desc[_ngcontent-%COMP%]{color:#94a3b8}.drawer-pre[_ngcontent-%COMP%]{margin:0;overflow-x:auto;font-size:12px;line-height:1.5}body.dark[_nghost-%COMP%]   .sandbox-bar[_ngcontent-%COMP%], body.dark   [_nghost-%COMP%]   .sandbox-bar[_ngcontent-%COMP%], [data-theme=dark][_nghost-%COMP%]   .sandbox-bar[_ngcontent-%COMP%], [data-theme=dark]   [_nghost-%COMP%]   .sandbox-bar[_ngcontent-%COMP%], .dark[_nghost-%COMP%]   .sandbox-bar[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .sandbox-bar[_ngcontent-%COMP%]{background:#111827;border-color:#374151;color:#f3f4f6}body.dark[_nghost-%COMP%]   .sb-csb[_ngcontent-%COMP%], body.dark   [_nghost-%COMP%]   .sb-csb[_ngcontent-%COMP%], [data-theme=dark][_nghost-%COMP%]   .sb-csb[_ngcontent-%COMP%], [data-theme=dark]   [_nghost-%COMP%]   .sb-csb[_ngcontent-%COMP%], .dark[_nghost-%COMP%]   .sb-csb[_ngcontent-%COMP%], .dark   [_nghost-%COMP%]   .sb-csb[_ngcontent-%COMP%]{background:#4f46e5;border-color:#4f46e5}"],changeDetection:0})};export{Y as a};
