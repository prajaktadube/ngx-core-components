import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  MarkdownEditorComponent,
  MaskedInputComponent,
  OtpInputComponent,
  TransferListComponent,
  TransferListItem,
} from 'ngx-core-components/inputs';
import { PaginatorComponent } from 'ngx-core-components/navigation';
import { TourService } from 'ngx-core-components/feedback';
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
} from 'ngx-core-components/unstyled';
import { NGX_I18N_LOCALES, NgxSupportedLocale } from 'ngx-core-components/i18n/locales';
import { SandboxBarComponent } from '../../core/sandbox-bar.component';

@Component({
  selector: 'app-enterprise-showcase-demo',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SandboxBarComponent,
    MaskedInputComponent,
    OtpInputComponent,
    MarkdownEditorComponent,
    TransferListComponent,
    PaginatorComponent,
    NgxHeadlessSwitchDirective,
    NgxHeadlessDropdownDirective,
    NgxHeadlessDropdownTriggerDirective,
    NgxHeadlessDropdownListboxDirective,
    NgxHeadlessDropdownOptionDirective,
    NgxHeadlessAccordionDirective,
    NgxHeadlessAccordionItemDirective,
    NgxHeadlessAccordionTriggerDirective,
    NgxHeadlessAccordionPanelDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="showcase-page">
      <header class="showcase-header" id="tour-header">
        <div>
          <h1>Enterprise Primitives &amp; Headless UI</h1>
          <p>
            Unstyled ARIA directives, masked/OTP/Markdown/transfer inputs, standalone paginator, and spotlight tour.
          </p>
        </div>
        <button type="button" class="tour-start-btn" (click)="startTour()">Start Feature Tour</button>
      </header>

      <div class="showcase-grid">
        <section class="card" id="tour-unstyled">
          <h2>Headless / Unstyled Directives</h2>
          <div class="row">
            <label>Headless Switch:</label>
            <button
              type="button"
              ngxHeadlessSwitch
              [(checked)]="headlessChecked"
              class="hl-switch"
              [class.active]="headlessChecked()"
            >
              <span>{{ headlessChecked() ? 'ON' : 'OFF' }}</span>
            </button>
          </div>

          <div class="row">
            <label>Headless Dropdown:</label>
            <div
              ngxHeadlessDropdown
              #dd="ngxHeadlessDropdown"
              [items]="dropdownItems"
              [(value)]="selectedRole"
              class="hl-dd"
            >
              <button type="button" ngxHeadlessDropdownTrigger class="hl-dd-trigger">
                {{ dd.selectedLabel() || 'Select role' }}
              </button>
              <ul ngxHeadlessDropdownListbox class="hl-dd-list">
                @for (item of dropdownItems; track item; let i = $index) {
                  <li [ngxHeadlessDropdownOption]="item" [index]="i" class="hl-dd-opt">{{ item }}</li>
                }
              </ul>
            </div>
          </div>

          <div ngxHeadlessAccordion [(expandedIds)]="accordionOpen" class="hl-acc">
            <div ngxHeadlessAccordionItem="a1">
              <button type="button" ngxHeadlessAccordionTrigger class="hl-acc-btn">Zero default styles</button>
              <div ngxHeadlessAccordionPanel class="hl-acc-panel">Bring Tailwind or any custom CSS tokens.</div>
            </div>
            <div ngxHeadlessAccordionItem="a2">
              <button type="button" ngxHeadlessAccordionTrigger class="hl-acc-btn">Full ARIA &amp; Keyboard</button>
              <div ngxHeadlessAccordionPanel class="hl-acc-panel">
                Arrow navigation, CVA, and signal reactivity included.
              </div>
            </div>
          </div>
          <details class="usage-details">
            <summary>How to use ngx-core-components/unstyled</summary>
            <pre class="code-block">{{ unstyledUsage }}</pre>
          </details>
          <app-sandbox-bar [compact]="true" recipeId="unstyled-switch" />
        </section>

        <section class="card" id="tour-inputs">
          <h2>Masked &amp; OTP Inputs</h2>
          <ngx-masked-input label="Phone" mask="phone" [(ngModel)]="phoneValue" />
          <ngx-masked-input label="Budget" mode="currency" currencySymbol="$" [(ngModel)]="currencyValue" />
          <ngx-otp-input label="Verification Code" [length]="6" [(ngModel)]="otpValue" />
          <details class="usage-details">
            <summary>How to use MaskedInput &amp; OtpInput</summary>
            <pre class="code-block">{{ maskedOtpUsage }}</pre>
          </details>
          <app-sandbox-bar [compact]="true" recipeId="masked-input" />
        </section>

        <section class="card full-span">
          <h2>Markdown Editor</h2>
          <ngx-markdown-editor label="Release Notes" mode="split" [(ngModel)]="markdownValue" />
          <details class="usage-details">
            <summary>How to use MarkdownEditorComponent</summary>
            <pre class="code-block">{{ markdownUsage }}</pre>
          </details>
          <app-sandbox-bar [compact]="true" recipeId="markdown-editor" />
        </section>

        <section class="card full-span">
          <h2>Transfer List</h2>
          <ngx-transfer-list
            [items]="transferItems"
            [(targetKeys)]="selectedKeys"
            sourceTitle="Available Permissions"
            targetTitle="Assigned Permissions"
          />
          <details class="usage-details">
            <summary>How to use TransferListComponent</summary>
            <pre class="code-block">{{ transferUsage }}</pre>
          </details>
          <app-sandbox-bar [compact]="true" recipeId="transfer-list" />
        </section>

        <section class="card full-span">
          <h2>Standalone Paginator &amp; Locale Presets</h2>
          <div class="locale-pills">
            @for (loc of locales; track loc) {
              <button
                type="button"
                class="locale-btn"
                [class.active]="activeLocale() === loc"
                (click)="activeLocale.set(loc)"
              >
                {{ loc.toUpperCase() }} ({{ localeMap[loc].dir || 'ltr' }})
              </button>
            }
          </div>
          <div [attr.dir]="localeMap[activeLocale()].dir || 'ltr'">
            <ngx-paginator [total]="180" [(page)]="page" [(pageSize)]="pageSize" />
          </div>
          <details class="usage-details">
            <summary>How to use PaginatorComponent &amp; Locale Presets</summary>
            <pre class="code-block">{{ paginatorI18nUsage }}</pre>
          </details>
          <app-sandbox-bar [compact]="true" recipeId="paginator" />
        </section>

        <section class="card">
          <h2>Typed Component Test Harnesses</h2>
          <p class="muted-copy">
            Import strongly-typed Jasmine/Karma harnesses from <code>ngx-core-components/testing</code> for
            <code>DataGrid</code>, <code>Dropdown</code>, <code>DatePicker</code>, <code>Dialog</code>, and
            <code>FormBuilder</code>.
          </p>
          <pre class="code-block">{{ harnessesUsage }}</pre>
        </section>

        <section class="card">
          <h2>CLI &amp; Generator Schematics</h2>
          <p class="muted-copy">
            Scaffold CRUD data grids, dynamic schemas, and design token overrides directly via Angular CLI schematics:
          </p>
          <pre class="code-block">{{ schematicsUsage }}</pre>
        </section>
      </div>
    </div>
  `,
  styles: [
    `
      .showcase-page {
        padding: 24px;
        max-width: 1120px;
        margin: 0 auto;
      }
      .showcase-header {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 20px;
      }
      .tour-start-btn {
        padding: 10px 16px;
        border: 0;
        border-radius: 8px;
        background: #4f46e5;
        color: #fff;
        font-weight: 600;
        cursor: pointer;
      }
      .showcase-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
        gap: 16px;
      }
      .card {
        background: var(--ngx-card-bg, #ffffff);
        border: 1px solid var(--ngx-border, #e2e8f0);
        border-radius: 12px;
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .full-span {
        grid-column: 1 / -1;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .hl-switch {
        padding: 6px 14px;
        border-radius: 999px;
        border: 1px solid #cbd5e1;
        background: #f1f5f9;
        cursor: pointer;
      }
      .hl-switch.active {
        background: #4f46e5;
        color: #fff;
        border-color: #4f46e5;
      }
      .hl-dd {
        position: relative;
      }
      .hl-dd-trigger,
      .hl-acc-btn,
      .locale-btn {
        padding: 6px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #fff;
        cursor: pointer;
      }
      .hl-dd-list {
        position: absolute;
        top: 100%;
        left: 0;
        margin: 4px 0 0;
        padding: 4px;
        list-style: none;
        background: #fff;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        z-index: 20;
        min-width: 150px;
      }
      .hl-dd-opt {
        padding: 6px 10px;
        border-radius: 6px;
        cursor: pointer;
      }
      .hl-dd-opt[data-active] {
        background: #eef2ff;
      }
      .hl-acc-panel {
        padding: 8px 12px;
        font-size: 13px;
        color: #475569;
      }
      .locale-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .locale-btn.active {
        background: #4f46e5;
        color: #fff;
        border-color: #4f46e5;
      }
      .usage-details {
        margin-top: 4px;
      }
      .usage-details summary {
        cursor: pointer;
        font-size: 12px;
        font-weight: 700;
        color: #4f46e5;
      }
      .code-block {
        margin: 8px 0 0;
        padding: 12px;
        border-radius: 8px;
        background: #0f172a;
        color: #e2e8f0;
        font-size: 12px;
        line-height: 1.5;
        overflow-x: auto;
      }
      .muted-copy {
        margin: 0;
        font-size: 13px;
        color: #475569;
        line-height: 1.5;
      }
    `,
  ],
})
export class EnterpriseShowcaseDemoComponent {
  private readonly tour = inject(TourService);

  readonly headlessChecked = signal(true);
  readonly dropdownItems = ['Architect', 'Developer', 'Designer', 'Reviewer'];
  readonly selectedRole = signal<string | null>('Architect');
  readonly accordionOpen = signal<string[]>(['a1']);

  phoneValue = '4155550199';
  currencyValue = '2450.00';
  otpValue = '482910';
  markdownValue = '## Highlights\n- **Zero runtime dependencies**\n- Signals & OnPush ready';

  readonly transferItems: TransferListItem[] = [
    { key: 'read', label: 'Read Datasets' },
    { key: 'write', label: 'Edit Records' },
    { key: 'export', label: 'Export XLSX/PDF' },
    { key: 'admin', label: 'Manage Roles' },
  ];
  readonly selectedKeys = signal<string[]>(['read', 'export']);

  readonly locales: NgxSupportedLocale[] = ['en', 'es', 'fr', 'de', 'ja', 'ar'];
  readonly localeMap = NGX_I18N_LOCALES;
  readonly activeLocale = signal<NgxSupportedLocale>('en');
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly unstyledUsage = `import { NgxHeadlessSwitchDirective } from 'ngx-core-components/unstyled';

<button type="button" ngxHeadlessSwitch [(checked)]="enabled" class="my-pill">
  {{ enabled() ? 'Enabled' : 'Disabled' }}
</button>`;

  readonly maskedOtpUsage = `import { MaskedInputComponent, OtpInputComponent } from 'ngx-core-components/inputs';

<ngx-masked-input label="Phone" mask="phone" [(ngModel)]="phone" />
<ngx-masked-input label="Price" mode="currency" currencySymbol="$" [(ngModel)]="price" />
<ngx-otp-input label="Code" [length]="6" (completed)="verify($event)" />`;

  readonly markdownUsage = `import { MarkdownEditorComponent } from 'ngx-core-components/inputs';

<ngx-markdown-editor label="Notes" mode="split" [(ngModel)]="markdown" [showToolbar]="true" />`;

  readonly transferUsage = `import { TransferListComponent } from 'ngx-core-components/inputs';

<ngx-transfer-list [items]="allRoles" [(targetKeys)]="assignedKeys" [searchable]="true" />`;

  readonly paginatorI18nUsage = `import { PaginatorComponent } from 'ngx-core-components/navigation';
import { provideNgxLocale } from 'ngx-core-components/i18n/locales';

// Provide Arabic locale with automatic RTL direction metadata:
providers: [provideNgxLocale('ar')]

<ngx-paginator [total]="180" [(page)]="page" [(pageSize)]="pageSize" [showFirstLast]="true" />`;

  readonly harnessesUsage = `import { NgxDataGridHarness, NgxDropdownHarness } from 'ngx-core-components/testing';

const grid = new NgxDataGridHarness(fixture);
grid.setGlobalSearch('Alice');
expect(grid.getRowCount()).toBe(1);`;

  readonly schematicsUsage = `ng add ngx-core-components
ng generate ngx-core-components:crud-grid users
ng generate ngx-core-components:form profile
ng generate ngx-core-components:theme brand`;

  startTour(): void {
    void this.tour.start([
      {
        id: 'intro',
        target: '#tour-header',
        title: 'Enterprise Features Tour',
        content: 'Explore unstyled directives, new inputs, standalone pagination, and locale presets.',
      },
      {
        id: 'unstyled',
        target: '#tour-unstyled',
        title: 'Headless Primitives',
        content: 'Use ARIA and keyboard-accessible behavior directives with any CSS framework.',
      },
      {
        id: 'inputs',
        target: '#tour-inputs',
        title: 'Masked & OTP Inputs',
        content: 'Built-in pattern/currency masking and paste-ready verification code cells.',
      },
    ]);
  }
}
