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
import { NGX_I18N_LOCALES, NgxSupportedLocale } from 'ngx-core-components/i18n';

@Component({
  selector: 'app-enterprise-showcase-demo',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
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
        </section>

        <section class="card" id="tour-inputs">
          <h2>Masked &amp; OTP Inputs</h2>
          <ngx-masked-input label="Phone" mask="phone" [(ngModel)]="phoneValue" />
          <ngx-masked-input label="Budget" mode="currency" currencySymbol="$" [(ngModel)]="currencyValue" />
          <ngx-otp-input label="Verification Code" [length]="6" [(ngModel)]="otpValue" />
        </section>

        <section class="card full-span">
          <h2>Markdown Editor</h2>
          <ngx-markdown-editor label="Release Notes" mode="split" [(ngModel)]="markdownValue" />
        </section>

        <section class="card full-span">
          <h2>Transfer List</h2>
          <ngx-transfer-list
            [items]="transferItems"
            [(targetKeys)]="selectedKeys"
            sourceTitle="Available Permissions"
            targetTitle="Assigned Permissions"
          />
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
          <ngx-paginator [total]="180" [(page)]="page" [(pageSize)]="pageSize" />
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
