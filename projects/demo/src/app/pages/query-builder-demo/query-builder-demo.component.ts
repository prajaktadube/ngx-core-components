import { Component, computed, inject, signal } from '@angular/core';
import { QueryBuilderComponent, type QueryFieldDef, type QueryGroup } from 'ngx-core-components/inputs';
import { DemoThemeService } from '../../core/demo-theme.service';
import {
  DemoPlaygroundComponent,
  type PlaygroundChangeEvent,
  type PlaygroundControl,
} from '../../shared/demo-playground.component';

@Component({
  selector: 'app-query-builder-demo',
  standalone: true,
  imports: [QueryBuilderComponent, DemoPlaygroundComponent],
  template: `
    <div class="demo-page">
      <div class="page-header">
        <div class="page-header-text">
          <h1>Query Builder</h1>
          <p>
            Standalone visual rule &amp; filter builder supporting nested <code>AND</code> / <code>OR</code> /
            <code>NOT</code> groups, typed operators, and live escaped exports to <strong>SQL WHERE</strong>,
            <strong>MongoDB</strong>, <strong>OData</strong>, and <strong>JSON-Logic</strong>.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-green">Zero Deps</span>
          <span class="badge badge-blue">SQL / OData</span>
          <span class="badge badge-purple">Mongo / JSON-Logic</span>
        </div>
      </div>

      <div class="tab-nav">
        @for (tab of tabs; track tab) {
          <button type="button" class="tab-btn" [class.active]="activeTab() === tab" (click)="activeTab.set(tab)">
            {{ tab }}
          </button>
        }
      </div>

      @if (activeTab() === 'Demo') {
        <div class="tab-content">
          <app-demo-playground
            title="Query Builder Playground — live snippet updates as you tweak options"
            [controls]="playgroundControls()"
            [code]="usageCode()"
            [dark]="theme() === 'dark'"
            [controlChange]="onPlaygroundChange"
          />
          <ngx-query-builder
            [fields]="fields"
            [value]="initialQuery"
            [theme]="theme()"
            [showPreview]="showPreview()"
            [readonly]="readonly()"
            [maxDepth]="maxDepth()"
          />
        </div>
      }

      @if (activeTab() === 'How to Use') {
        <div class="tab-content">
          <div class="section-label">Live Generated Usage</div>
          <pre class="code-block">{{ usageCode() }}</pre>
        </div>
      }

      @if (activeTab() === 'API Reference') {
        <div class="tab-content">
          <div class="api-table-wrap">
            <table class="api-table">
              <thead>
                <tr>
                  <th>Input / Output</th>
                  <th>Type</th>
                  <th>Default</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (row of apiRows; track row.name) {
                  <tr>
                    <td>
                      <code>{{ row.name }}</code>
                    </td>
                    <td>
                      <code>{{ row.type }}</code>
                    </td>
                    <td>
                      <code>{{ row.default }}</code>
                    </td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .demo-page {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding-bottom: 24px;
      }
      .page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding: 14px 0;
        border-bottom: 1px solid #e9ecef;
      }
      .page-header-text {
        flex: 1;
        min-width: 280px;
      }
      .page-header-text h1 {
        margin: 0 0 6px;
        font-size: 24px;
        font-weight: 800;
        color: #1a1a2e;
      }
      .page-header-text p {
        margin: 0;
        font-size: 13px;
        color: #6c757d;
        line-height: 1.6;
        max-width: 760px;
      }
      .header-badges {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .tab-nav {
        display: flex;
        gap: 4px;
        border-bottom: 2px solid #e9ecef;
      }
      .tab-btn {
        padding: 8px 18px;
        background: none;
        border: none;
        font-size: 13px;
        font-weight: 500;
        color: #6c757d;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        margin-bottom: -2px;
        font-family: inherit;
      }
      .tab-btn.active {
        color: var(--primary-color, #0d9488);
        border-bottom-color: var(--primary-color, #0d9488);
        font-weight: 600;
      }
      .tab-content {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .section-label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.8px;
        color: #6c757d;
        border-bottom: 1px solid #f1f3f5;
        padding-bottom: 6px;
      }
      .code-block {
        background: #1e1e1e;
        color: #d4d4d4;
        padding: 18px 20px;
        border-radius: 8px;
        font-size: 12px;
        overflow-x: auto;
        white-space: pre;
        margin: 0;
      }
      .api-table-wrap {
        overflow-x: auto;
        border: 1px solid #e9ecef;
        border-radius: 8px;
        background: #fff;
      }
      .api-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .api-table th,
      .api-table td {
        padding: 10px 14px;
        border-bottom: 1px solid #f1f3f5;
        text-align: left;
      }
      .api-table td:first-child code {
        color: var(--primary-color, #0d9488);
        font-weight: 600;
      }
      .api-table td:nth-child(2) code {
        color: #7c3aed;
      }
      :host-context(body.dark-theme) {
        .page-header {
          border-bottom-color: #23324a;
        }
        .page-header-text h1 {
          color: #f1f5f9;
        }
        .page-header-text p,
        .tab-btn,
        .section-label {
          color: #94a3b8;
        }
        .tab-nav {
          border-bottom-color: #23324a;
        }
        .tab-btn.active {
          color: #2dd4bf;
          border-bottom-color: #2dd4bf;
        }
        .api-table-wrap,
        .api-table th,
        .api-table td {
          border-color: #23324a;
          color: #e2e8f0;
        }
        .api-table th {
          background: #131f33;
        }
      }
    `,
  ],
})
export class QueryBuilderDemoComponent {
  activeTab = signal('Demo');
  tabs = ['Demo', 'How to Use', 'API Reference'];

  fields: QueryFieldDef[] = [
    { field: 'company', label: 'Company', type: 'text' },
    { field: 'arr', label: 'ARR ($)', type: 'number' },
    { field: 'active', label: 'Active', type: 'boolean' },
    { field: 'renewalDate', label: 'Renewal Date', type: 'date' },
    {
      field: 'tier',
      label: 'Plan Tier',
      type: 'select',
      options: [
        { label: 'Starter', value: 'starter' },
        { label: 'Growth', value: 'growth' },
        { label: 'Enterprise', value: 'enterprise' },
      ],
    },
  ];

  initialQuery: QueryGroup = {
    id: 'root',
    kind: 'group',
    combinator: 'AND',
    items: [
      { id: 'r1', kind: 'rule', field: 'active', operator: 'equals', value: true },
      {
        id: 'g1',
        kind: 'group',
        combinator: 'OR',
        items: [
          { id: 'r2', kind: 'rule', field: 'arr', operator: 'gte', value: 25000 },
          { id: 'r3', kind: 'rule', field: 'tier', operator: 'equals', value: 'enterprise' },
        ],
      },
    ],
  };

  private readonly demoTheme = inject(DemoThemeService);
  readonly themeOverride = signal<'light' | 'dark' | null>(null);
  readonly theme = computed<'light' | 'dark'>(
    () => this.themeOverride() ?? (this.demoTheme.isDark() ? 'dark' : 'light')
  );
  readonly showPreview = signal(true);
  readonly readonly = signal(false);
  readonly maxDepth = signal(4);

  readonly playgroundControls = computed<PlaygroundControl[]>(() => [
    {
      kind: 'select',
      key: 'theme',
      label: 'Theme',
      value: this.theme(),
      options: [
        { label: 'Light', value: 'light' },
        { label: 'Dark', value: 'dark' },
      ],
    },
    { kind: 'range', key: 'maxDepth', label: 'Max Depth', value: this.maxDepth(), min: 1, max: 6, step: 1 },
    { kind: 'toggle', key: 'showPreview', label: 'Show Export Preview', value: this.showPreview() },
    { kind: 'toggle', key: 'readonly', label: 'Readonly', value: this.readonly() },
  ]);

  readonly onPlaygroundChange = (ev: PlaygroundChangeEvent): void => {
    switch (ev.key) {
      case 'theme':
        this.themeOverride.set(ev.value as 'light' | 'dark');
        break;
      case 'maxDepth':
        this.maxDepth.set(Number(ev.value));
        break;
      case 'showPreview':
        this.showPreview.set(Boolean(ev.value));
        break;
      case 'readonly':
        this.readonly.set(Boolean(ev.value));
        break;
    }
  };

  readonly usageCode = computed(() => {
    const attrs: string[] = [`  [fields]="fields"`, `  [value]="query"`];
    if (this.theme() !== 'light') attrs.push(`  theme="${this.theme()}"`);
    if (!this.showPreview()) attrs.push(`  [showPreview]="false"`);
    if (this.readonly()) attrs.push(`  [readonly]="true"`);
    if (this.maxDepth() !== 4) attrs.push(`  [maxDepth]="${this.maxDepth()}"`);
    attrs.push(`  (valueChange)="onChange($event)"`);
    return `import { QueryBuilderComponent, type QueryFieldDef, type QueryGroup } from 'ngx-core-components/inputs';

@Component({
  standalone: true,
  imports: [QueryBuilderComponent],
  template: \`
<ngx-query-builder
${attrs.join('\n')}
/>
  \`,
})
export class FilterSegmentComponent {
  fields: QueryFieldDef[] = [
    { field: 'company', label: 'Company', type: 'text' },
    { field: 'arr', label: 'ARR ($)', type: 'number' },
  ];
  query: QueryGroup | null = null;
}`;
  });

  apiRows = [
    { name: 'fields', type: 'QueryFieldDef[]', default: '[]', description: 'Field schema & operator metadata.' },
    { name: 'value', type: 'QueryGroup | null', default: 'null', description: 'Initial nested rule tree.' },
    { name: 'theme', type: "'light' | 'dark'", default: "'light'", description: 'Visual color scheme.' },
    { name: 'showPreview', type: 'boolean', default: 'true', description: 'Show live SQL/Mongo/OData/JSON-Logic bar.' },
    { name: 'readonly', type: 'boolean', default: 'false', description: 'Disable rule & group mutations.' },
    { name: 'maxDepth', type: 'number', default: '4', description: 'Maximum allowed nested group depth.' },
    { name: 'valueChange', type: 'output<QueryGroup>', default: '—', description: 'Emitted on rule or group edits.' },
  ];
}
