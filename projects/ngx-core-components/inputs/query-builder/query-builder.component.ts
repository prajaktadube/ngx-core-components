import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  QUERY_OPERATORS_BY_TYPE,
  createEmptyGroup,
  createEmptyRule,
  defaultValueForField,
  queryToJsonLogic,
  queryToMongo,
  queryToOData,
  queryToSql,
  queryToSqlParameterized,
  validateQueryAst,
  type QueryCombinator,
  type QueryFieldDef,
  type QueryGroup,
  type QueryOperator,
  type QueryRule,
  type SqlDialect,
} from './query-builder.util';

export type QueryExportFormat = 'sql' | 'sql-params' | 'mongo' | 'odata' | 'json-logic';

@Component({
  selector: 'ngx-query-builder',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-qb" [class.dark]="theme() === 'dark'">
      <ng-container *ngTemplateOutlet="groupTpl; context: { $implicit: rootGroup(), isRoot: true, depth: 0 }" />

      @if (showPreview()) {
        <div class="qb-preview">
          <div class="qb-preview-head">
            <div class="qb-format-tabs" role="tablist" aria-label="Query output format">
              @for (fmt of exportFormats; track fmt.value) {
                <button
                  type="button"
                  role="tab"
                  class="qb-fmt-btn"
                  [class.active]="exportFormat() === fmt.value"
                  [attr.aria-selected]="exportFormat() === fmt.value"
                  (click)="exportFormat.set(fmt.value)"
                >
                  {{ fmt.label }}
                </button>
              }
            </div>
            <button type="button" class="qb-btn" (click)="copyExport()">{{ copied() ? '✓ Copied' : 'Copy' }}</button>
          </div>
          @if (!validation().valid) {
            <div class="qb-validation-banner" role="alert">
              {{ validation().issues.length }} validation issue(s): {{ validation().issues[0].message }}
            </div>
          }
          <pre class="qb-output">{{ formattedOutput() }}</pre>
        </div>
      }
    </div>

    <ng-template #groupTpl let-group let-isRoot="isRoot" let-depth="depth">
      <div class="qb-group" [class.qb-root]="isRoot">
        <div class="qb-group-head">
          <div class="qb-combinator">
            <button
              type="button"
              class="qb-seg-btn"
              [class.active]="group.combinator === 'AND'"
              [attr.aria-pressed]="group.combinator === 'AND'"
              [disabled]="readonly()"
              (click)="setGroupCombinator(group.id, 'AND')"
            >
              AND
            </button>
            <button
              type="button"
              class="qb-seg-btn"
              [class.active]="group.combinator === 'OR'"
              [attr.aria-pressed]="group.combinator === 'OR'"
              [disabled]="readonly()"
              (click)="setGroupCombinator(group.id, 'OR')"
            >
              OR
            </button>
            <button
              type="button"
              class="qb-seg-btn not-btn"
              [class.active]="group.not"
              [attr.aria-pressed]="!!group.not"
              [disabled]="readonly()"
              (click)="toggleGroupNot(group.id)"
            >
              NOT
            </button>
          </div>
          @if (!readonly()) {
            <div class="qb-group-actions">
              <button type="button" class="qb-btn" (click)="addRule(group.id)">+ Rule</button>
              @if (depth < maxDepth()) {
                <button type="button" class="qb-btn" (click)="addGroup(group.id)">+ Group</button>
              }
              @if (!isRoot) {
                <button type="button" class="qb-btn danger" (click)="removeItem(group.id)" aria-label="Remove group">
                  ✕
                </button>
              } @else {
                <button type="button" class="qb-btn" (click)="clearAll()">Reset</button>
              }
            </div>
          }
        </div>

        <div class="qb-items">
          @if (group.items.length === 0) {
            <div class="qb-empty">No rules yet — click <strong>+ Rule</strong> or <strong>+ Group</strong>.</div>
          }
          @for (item of group.items; track item.id) {
            @if (item.kind === 'rule') {
              <div class="qb-rule">
                <select
                  class="qb-input"
                  [value]="item.field"
                  [disabled]="readonly()"
                  aria-label="Rule field"
                  (change)="onFieldChange(item.id, $event)"
                >
                  @for (f of fields(); track f.field) {
                    <option [value]="f.field">{{ f.label }}</option>
                  }
                </select>
                <select
                  class="qb-input"
                  [value]="item.operator"
                  [disabled]="readonly()"
                  aria-label="Rule operator"
                  (change)="onOperatorChange(item.id, $event)"
                >
                  @for (op of operatorsFor(item.field); track op.value) {
                    <option [value]="op.value">{{ op.label }}</option>
                  }
                </select>
                @if (!isUnaryOperator(item.operator)) {
                  @if (item.operator === 'in') {
                    <input
                      class="qb-input qb-value"
                      type="text"
                      [value]="item.value ?? ''"
                      [disabled]="readonly()"
                      aria-label="Comma-separated values"
                      placeholder="val1, val2, val3"
                      (input)="onRawValueInput(item.id, $event)"
                    />
                  } @else if (fieldDef(item.field)?.type === 'select') {
                    <select
                      class="qb-input qb-value"
                      [value]="item.value ?? ''"
                      [disabled]="readonly()"
                      aria-label="Rule value"
                      (change)="onRawValueInput(item.id, $event)"
                    >
                      @for (opt of fieldDef(item.field)?.options || []; track opt.value) {
                        <option [value]="opt.value">{{ opt.label }}</option>
                      }
                    </select>
                  } @else if (fieldDef(item.field)?.type === 'boolean') {
                    <select
                      class="qb-input qb-value"
                      [value]="item.value ? 'true' : 'false'"
                      [disabled]="readonly()"
                      aria-label="Boolean value"
                      (change)="onBooleanChange(item.id, $event)"
                    >
                      <option value="true">True</option>
                      <option value="false">False</option>
                    </select>
                  } @else {
                    <input
                      class="qb-input qb-value"
                      [attr.type]="inputTypeFor(item.field)"
                      [value]="item.value ?? ''"
                      [disabled]="readonly()"
                      aria-label="Rule value"
                      placeholder="Value..."
                      (input)="onTypedValueInput(item.id, item.field, $event)"
                    />
                  }
                }
                @if (!readonly()) {
                  <div class="qb-rule-actions">
                    <button
                      type="button"
                      class="qb-btn"
                      (click)="duplicateRule(group.id, item)"
                      title="Duplicate rule"
                      aria-label="Duplicate rule"
                    >
                      ⧉
                    </button>
                    <button type="button" class="qb-btn danger" (click)="removeItem(item.id)" aria-label="Remove rule">
                      ✕
                    </button>
                  </div>
                }
              </div>
            } @else {
              <ng-container
                *ngTemplateOutlet="groupTpl; context: { $implicit: item, isRoot: false, depth: depth + 1 }"
              />
            }
          }
        </div>
      </div>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .ngx-qb {
        display: flex;
        flex-direction: column;
        gap: 14px;
        font-family: inherit;
        color: #0f172a;
      }
      .qb-group {
        padding: 12px;
        border-radius: 10px;
        border: 1px solid #cbd5e1;
        border-left: 3px solid #4f46e5;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .qb-group.qb-root {
        background: #ffffff;
        border-color: #e2e8f0;
        border-left-width: 1px;
      }
      .qb-group-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .qb-combinator,
      .qb-group-actions,
      .qb-format-tabs {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      .qb-seg-btn,
      .qb-btn,
      .qb-fmt-btn {
        min-height: 28px;
        padding: 3px 10px;
        border-radius: 6px;
        border: 1px solid #cbd5e1;
        background: #fff;
        color: #334155;
        font: inherit;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
      }
      .qb-seg-btn.active,
      .qb-fmt-btn.active {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #fff;
      }
      .qb-seg-btn.not-btn.active {
        background: #dc2626;
        border-color: #dc2626;
      }
      .qb-btn.danger {
        color: #dc2626;
        border-color: #fecaca;
      }
      .qb-items {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .qb-rule {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .qb-rule-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .qb-input {
        min-height: 32px;
        padding: 4px 8px;
        border-radius: 6px;
        border: 1px solid #cbd5e1;
        background: #fff;
        color: #0f172a;
        font: inherit;
        font-size: 12px;
      }
      .qb-value {
        flex: 1;
        min-width: 140px;
      }
      .qb-btn:disabled,
      .qb-seg-btn:disabled,
      .qb-input:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      @media (max-width: 640px) {
        .qb-rule {
          display: grid;
          grid-template-columns: 1fr 1fr;
        }
        .qb-value {
          grid-column: 1 / -1;
          min-width: 0;
        }
        .qb-rule-actions {
          grid-column: 1 / -1;
          justify-content: flex-end;
        }
      }
      .qb-empty {
        font-size: 12px;
        color: #64748b;
        padding: 6px 2px;
      }
      .qb-preview {
        border: 1px solid #1e293b;
        border-radius: 10px;
        overflow: hidden;
        background: #0f172a;
        color: #e2e8f0;
      }
      .qb-preview-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-bottom: 1px solid #1e293b;
        background: #1e293b;
      }
      .qb-output {
        margin: 0;
        padding: 12px 14px;
        font-family: 'Cascadia Code', Consolas, monospace;
        font-size: 12px;
        overflow-x: auto;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .qb-validation-banner {
        padding: 6px 12px;
        background: rgba(239, 68, 68, 0.14);
        border-bottom: 1px solid rgba(239, 68, 68, 0.4);
        color: #fca5a5;
        font-size: 11.5px;
        font-weight: 600;
      }
      .ngx-qb.dark .qb-group {
        background: #0f172a;
        border-color: #334155;
        color: #f8fafc;
      }
      .ngx-qb.dark .qb-group.qb-root {
        background: #1e293b;
      }
      .ngx-qb.dark .qb-seg-btn:not(.active),
      .ngx-qb.dark .qb-btn,
      .ngx-qb.dark .qb-input {
        background: #0f172a;
        border-color: #475569;
        color: #f8fafc;
      }
    `,
  ],
})
export class QueryBuilderComponent {
  readonly exportFormats: { value: QueryExportFormat; label: string }[] = [
    { value: 'sql', label: 'SQL WHERE' },
    { value: 'sql-params', label: 'SQL (Params)' },
    { value: 'mongo', label: 'MongoDB' },
    { value: 'odata', label: 'OData' },
    { value: 'json-logic', label: 'JSON-Logic' },
  ];

  readonly fields = input<QueryFieldDef[]>([]);
  readonly value = input<QueryGroup | null>(null);
  readonly theme = input<'light' | 'dark'>('light');
  readonly showPreview = input<boolean>(true);
  readonly readonly = input<boolean>(false);
  readonly maxDepth = input<number>(4);
  readonly sqlDialect = input<SqlDialect>('postgres');

  readonly valueChange = output<QueryGroup>();

  readonly rootGroup = signal<QueryGroup>(createEmptyGroup('AND'));
  readonly exportFormat = signal<QueryExportFormat>('sql');
  readonly copied = signal(false);

  readonly validation = computed(() =>
    validateQueryAst(this.rootGroup(), this.fields(), { maxDepth: this.maxDepth() })
  );

  readonly formattedOutput = computed(() => {
    const g = this.rootGroup();
    switch (this.exportFormat()) {
      case 'sql-params':
        return JSON.stringify(queryToSqlParameterized(g, { dialect: this.sqlDialect() }), null, 2);
      case 'mongo':
        return JSON.stringify(queryToMongo(g), null, 2);
      case 'odata':
        return queryToOData(g) || '(empty filter)';
      case 'json-logic':
        return JSON.stringify(queryToJsonLogic(g), null, 2);
      default:
        return queryToSql(g) || '(empty WHERE clause)';
    }
  });

  constructor() {
    effect(() => {
      const incoming = this.value();
      if (incoming) {
        this.rootGroup.set(structuredClone(incoming));
      }
    });
  }

  fieldDef(fieldName: string): QueryFieldDef | undefined {
    return this.fields().find(f => f.field === fieldName);
  }

  operatorsFor(fieldName: string) {
    const type = this.fieldDef(fieldName)?.type ?? 'text';
    return QUERY_OPERATORS_BY_TYPE[type];
  }

  inputTypeFor(fieldName: string): string {
    const type = this.fieldDef(fieldName)?.type ?? 'text';
    if (type === 'number') return 'number';
    if (type === 'date') return 'date';
    return 'text';
  }

  isUnaryOperator(op: QueryOperator): boolean {
    return op === 'isEmpty' || op === 'isNotEmpty';
  }

  parseValue(fieldName: string, raw: string): string | number | null {
    if (this.fieldDef(fieldName)?.type === 'number') {
      if (raw.trim() === '') return null;
      const num = Number(raw);
      return Number.isFinite(num) ? num : null;
    }
    return raw;
  }

  onFieldChange(ruleId: string, event: Event): void {
    this.updateRuleField(ruleId, (event.target as HTMLSelectElement).value);
  }

  onOperatorChange(ruleId: string, event: Event): void {
    this.updateRuleOperator(ruleId, (event.target as HTMLSelectElement).value as QueryOperator);
  }

  onRawValueInput(ruleId: string, event: Event): void {
    this.updateRuleValue(ruleId, (event.target as HTMLInputElement | HTMLSelectElement).value);
  }

  onBooleanChange(ruleId: string, event: Event): void {
    this.updateRuleValue(ruleId, (event.target as HTMLSelectElement).value === 'true');
  }

  onTypedValueInput(ruleId: string, fieldName: string, event: Event): void {
    this.updateRuleValue(ruleId, this.parseValue(fieldName, (event.target as HTMLInputElement).value));
  }

  addRule(groupId: string): void {
    const rule = createEmptyRule(this.fields());
    this.mutateGroup(groupId, g => ({ ...g, items: [...g.items, rule] }));
  }

  duplicateRule(groupId: string, rule: QueryRule): void {
    const copy: QueryRule = {
      ...rule,
      id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    this.mutateGroup(groupId, g => {
      const idx = g.items.findIndex(i => i.id === rule.id);
      const next = [...g.items];
      next.splice(idx >= 0 ? idx + 1 : next.length, 0, copy);
      return { ...g, items: next };
    });
  }

  addGroup(groupId: string): void {
    const sub = createEmptyGroup('OR');
    sub.items.push(createEmptyRule(this.fields()));
    this.mutateGroup(groupId, g => ({ ...g, items: [...g.items, sub] }));
  }

  setGroupCombinator(groupId: string, combinator: QueryCombinator): void {
    this.mutateGroup(groupId, g => ({ ...g, combinator }));
  }

  toggleGroupNot(groupId: string): void {
    this.mutateGroup(groupId, g => ({ ...g, not: !g.not }));
  }

  updateRuleField(ruleId: string, field: string): void {
    const def = this.fieldDef(field) ?? { field, label: field, type: 'text' as const };
    const nextOp = QUERY_OPERATORS_BY_TYPE[def.type][0].value;
    const nextVal = defaultValueForField(def);
    this.mutateRule(ruleId, r => ({ ...r, field, operator: nextOp, value: nextVal }));
  }

  updateRuleOperator(ruleId: string, operator: QueryOperator): void {
    this.mutateRule(ruleId, r => ({ ...r, operator }));
  }

  updateRuleValue(ruleId: string, value: QueryRule['value']): void {
    this.mutateRule(ruleId, r => ({ ...r, value }));
  }

  removeItem(itemId: string): void {
    const next = this.removeRecursive(this.rootGroup(), itemId);
    this.rootGroup.set(next);
    this.valueChange.emit(next);
  }

  clearAll(): void {
    const fresh = createEmptyGroup('AND');
    this.rootGroup.set(fresh);
    this.valueChange.emit(fresh);
  }

  copyExport(): void {
    navigator.clipboard?.writeText(this.formattedOutput()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }

  private mutateGroup(groupId: string, fn: (g: QueryGroup) => QueryGroup): void {
    const walk = (g: QueryGroup): QueryGroup => {
      if (g.id === groupId) return fn(g);
      return { ...g, items: g.items.map(i => (i.kind === 'group' ? walk(i) : i)) };
    };
    const next = walk(this.rootGroup());
    this.rootGroup.set(next);
    this.valueChange.emit(next);
  }

  private mutateRule(ruleId: string, fn: (r: QueryRule) => QueryRule): void {
    const walk = (g: QueryGroup): QueryGroup => ({
      ...g,
      items: g.items.map(i => (i.kind === 'rule' ? (i.id === ruleId ? fn(i) : i) : walk(i))),
    });
    const next = walk(this.rootGroup());
    this.rootGroup.set(next);
    this.valueChange.emit(next);
  }

  private removeRecursive(g: QueryGroup, itemId: string): QueryGroup {
    return {
      ...g,
      items: g.items.filter(i => i.id !== itemId).map(i => (i.kind === 'group' ? this.removeRecursive(i, itemId) : i)),
    };
  }
}
