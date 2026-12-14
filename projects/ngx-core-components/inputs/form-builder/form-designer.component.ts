import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DEFAULT_EN_I18N,
  NGX_CORE_I18N,
  type NgxCoreI18n,
  type NgxSupportedLocale,
  getNgxLocalePreset,
} from 'ngx-core-components/i18n';
import {
  FormBuilderComponent,
  FormBuilderCondition,
  FormBuilderField,
  FormBuilderOption,
  findSchemaErrors,
} from './form-builder.component';
import { NGX_FORM_FIELD_REGISTRY } from './form-field-registry';
import { jsonSchemaToFormFields } from './json-schema.util';

interface ToolboxGroup {
  title: string;
  items: FormBuilderField[];
}

interface FormTemplate {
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

const OPTION_FIELD_TYPES = new Set(['select', 'multi-select', 'segmented-control', 'autocomplete']);
const TEXT_VALIDATION_TYPES = new Set(['text', 'textarea', 'email', 'password']);
const RANGE_BOUNDS_TYPES = new Set(['number', 'slider', 'range', 'rating']);

const PATTERN_PRESETS: { label: string; pattern: string; message: string }[] = [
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

const TOOLBOX_GROUPS: ToolboxGroup[] = [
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

const ENTERPRISE_TEMPLATES: FormTemplate[] = [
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

@Component({
  selector: 'ngx-form-designer',
  standalone: true,
  imports: [CommonModule, FormsModule, FormBuilderComponent],
  template: `
    <div
      class="ngx-form-designer"
      [class.dark-mode]="theme() === 'dark'"
      tabindex="-1"
      (keydown)="onDesignerKeydown($event)"
    >
      <!-- Enterprise Toolbar -->
      <header class="designer-header">
        <div class="header-left">
          <h3 class="designer-title">Visual Form Designer</h3>
          <span class="field-count-badge">{{ designerFields().length }} fields</span>
          @if (availableSteps().length > 1) {
            <span class="step-count-badge">{{ availableSteps().length }} steps</span>
          }
        </div>

        <div class="designer-header-actions">
          <div class="toolbar-group">
            <button
              type="button"
              class="header-action-btn"
              [disabled]="!canUndo()"
              (click)="undo()"
              title="Undo (Ctrl+Z)"
            >
              ↶ Undo
            </button>
            <button
              type="button"
              class="header-action-btn"
              [disabled]="!canRedo()"
              (click)="redo()"
              title="Redo (Ctrl+Y)"
            >
              ↷ Redo
            </button>
          </div>

          <select
            class="template-select"
            aria-label="Load enterprise form template"
            [ngModel]="selectedTemplateId()"
            (ngModelChange)="applyTemplate($event)"
          >
            <option value="">Templates…</option>
            @for (tpl of templates; track tpl.id) {
              <option [value]="tpl.id">{{ tpl.name }}</option>
            }
          </select>

          <button type="button" class="header-action-btn" (click)="snapshotsOpen.set(!snapshotsOpen())">
            🕒 Snapshots ({{ snapshots().length }})
          </button>
          <button type="button" class="header-action-btn" (click)="openImportModal()">📥 Import</button>
          <button
            type="button"
            class="header-action-btn"
            [disabled]="designerFields().length === 0"
            (click)="downloadSchema()"
          >
            ⬇ Export JSON
          </button>

          @if (confirmingClear()) {
            <button type="button" class="header-action-btn danger" (click)="clearAll()">Confirm Clear</button>
            <button type="button" class="header-action-btn" (click)="confirmingClear.set(false)">Cancel</button>
          } @else {
            <button
              type="button"
              class="header-action-btn"
              [disabled]="designerFields().length === 0"
              (click)="confirmingClear.set(true)"
            >
              🗑️ Clear
            </button>
          }
        </div>
      </header>

      @if (pendingDraftAvailable()) {
        <div class="draft-banner" role="status">
          <span>Saved local draft found ({{ pendingDraftCount() }} fields).</span>
          <div class="toolbar-group">
            <button type="button" class="inline-add-btn" (click)="restoreDraft()">Restore Draft</button>
            <button type="button" class="row-action-btn" (click)="dismissDraft()">Dismiss</button>
          </div>
        </div>
      }

      @if (snapshotsOpen()) {
        <div class="snapshots-bar">
          <div class="toolbar-group">
            <input
              type="text"
              class="snapshot-input"
              placeholder="Snapshot name (e.g. v1 Review)"
              aria-label="Snapshot name"
              [ngModel]="snapshotName()"
              (ngModelChange)="snapshotName.set($event)"
            />
            <button
              type="button"
              class="schema-action-btn"
              [disabled]="designerFields().length === 0"
              (click)="saveSnapshot()"
            >
              Save Snapshot
            </button>
          </div>
          <div class="snapshot-chips">
            @for (snap of snapshots(); track snap.id) {
              <div class="snapshot-chip">
                <button type="button" class="snapshot-load" (click)="restoreSnapshot(snap.id)">
                  {{ snap.name }} ({{ snap.fields.length }})
                </button>
                <button
                  type="button"
                  class="row-action-btn delete"
                  (click)="deleteSnapshot(snap.id)"
                  aria-label="Delete snapshot"
                >
                  ✕
                </button>
              </div>
            }
            @if (snapshots().length === 0) {
              <span class="subsection-note">No snapshots saved yet.</span>
            }
          </div>
        </div>
      }

      <div class="designer-workspace">
        <!-- 1. Categorized & Searchable Toolbox -->
        <aside class="designer-panel toolbox-panel" aria-label="Field toolbox">
          <div class="toolbox-top">
            <h4 class="panel-title">Toolbox</h4>
            <p class="panel-subtitle">Click or drag controls onto canvas</p>
            <input
              type="search"
              class="toolbox-search"
              placeholder="Filter 21 controls..."
              aria-label="Filter toolbox fields"
              [ngModel]="toolboxQuery()"
              (ngModelChange)="toolboxQuery.set($event)"
            />
          </div>

          <div class="toolbox-groups">
            @for (group of filteredToolboxGroups(); track group.title) {
              <div class="toolbox-group">
                <div class="toolbox-group-title">{{ group.title }}</div>
                <div class="toolbox-items">
                  @for (item of group.items; track item.type) {
                    <button
                      type="button"
                      class="toolbox-card"
                      draggable="true"
                      (click)="addFieldFromToolbox(item)"
                      (dragstart)="onToolboxDragStart($event, item)"
                      (dragend)="onDragEnd()"
                    >
                      <span class="toolbox-icon" aria-hidden="true">{{ getIconForType(item.type) }}</span>
                      <span class="toolbox-label">{{ item.label }}</span>
                      <span class="toolbox-plus" aria-hidden="true">+</span>
                    </button>
                  }
                </div>
              </div>
            }
            @if (filteredToolboxGroups().length === 0) {
              <div class="toolbox-empty">No matching controls</div>
            }
          </div>
        </aside>

        <!-- 2. 12-Column Interactive Canvas + Step Manager -->
        <section class="designer-panel canvas-panel" aria-label="Form canvas">
          <div class="panel-header">
            <div class="canvas-title-wrap">
              <h4 class="panel-title">Canvas (12-col grid)</h4>
              <div class="step-pills" role="tablist" aria-label="Filter canvas by form step">
                <button
                  type="button"
                  class="step-pill"
                  [class.active]="activeStepFilter() === 'all'"
                  (click)="activeStepFilter.set('all')"
                >
                  All
                </button>
                @for (step of availableSteps(); track step; let idx = $index) {
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="activeStepFilter() === step"
                    (click)="activeStepFilter.set(step)"
                  >
                    {{ stepDisplayName(step, idx) }}
                  </button>
                }
                <button type="button" class="step-pill add" (click)="addStep()" title="Add form step">+ Step</button>
              </div>
            </div>
            <button type="button" class="mini-preview-btn" (click)="activeTab.set('preview')">▶ Preview</button>
          </div>

          @if (activeStepFilter() !== 'all') {
            <div class="step-editor-bar">
              <label class="step-rename-label">
                <span>Step Title:</span>
                <input
                  type="text"
                  [ngModel]="stepTitles()[$any(activeStepFilter())] || ''"
                  placeholder="Step {{ $any(activeStepFilter()) + 1 }}"
                  (ngModelChange)="renameStep($any(activeStepFilter()), $event)"
                />
              </label>
              @if (availableSteps().length > 1) {
                <button type="button" class="row-action-btn delete" (click)="removeStep($any(activeStepFilter()))">
                  Remove Step
                </button>
              }
            </div>
          }

          @if (schemaWarnings().length > 0) {
            <div class="schema-warning-banner" role="alert">
              <strong>Schema check:</strong> {{ schemaWarnings()[0] }}
            </div>
          }

          <div
            class="canvas-dropzone"
            [class.drag-over]="isDraggingOverCanvas && isDraggingFromToolbox"
            (dragover)="onCanvasDragOver($event)"
            (dragleave)="onCanvasDragLeave()"
            (drop)="onCanvasDrop($event)"
          >
            @if (designerFields().length === 0) {
              <div class="canvas-placeholder">
                <span class="placeholder-icon" aria-hidden="true">🎯</span>
                <p class="placeholder-text">
                  Click or drag fields from the Toolbox, or start from an enterprise template:
                </p>
                <div class="starter-templates">
                  @for (tpl of templates; track tpl.id) {
                    <button type="button" class="starter-chip" (click)="applyTemplate(tpl.id)">+ {{ tpl.name }}</button>
                  }
                </div>
              </div>
            } @else {
              <div class="canvas-grid">
                @for (entry of visibleCanvasEntries(); track entry.index) {
                  <div
                    class="canvas-field-card"
                    tabindex="0"
                    [style.grid-column]="'span ' + (entry.field.colSpan || 12)"
                    [class.selected]="selectedIndex() === entry.index"
                    [class.section-card]="entry.field.type === 'section'"
                    [class.drag-over]="dragOverIndex() === entry.index"
                    [class.dragging]="draggingIndex() === entry.index"
                    draggable="true"
                    (dragstart)="onCanvasFieldDragStart($event, entry.index)"
                    (dragover)="onCanvasFieldDragOver($event, entry.index)"
                    (dragleave)="onCanvasFieldDragLeave()"
                    (drop)="onCanvasFieldDrop($event, entry.index)"
                    (dragend)="onDragEnd()"
                    (click)="selectFieldAt(entry.index)"
                    (keydown.enter)="selectFieldAt(entry.index)"
                    (keydown.space)="$event.preventDefault(); selectFieldAt(entry.index)"
                  >
                    <div class="field-top-bar">
                      <span class="field-drag-handle" aria-hidden="true">&#8942;&#8942;</span>
                      <span class="field-type-badge">{{ entry.field.type || 'text' }}</span>
                      <span class="field-meta-badge">{{ entry.field.colSpan || 12 }}/12</span>
                      @if ((entry.field.formStep ?? 0) > 0 || availableSteps().length > 1) {
                        <span class="field-meta-badge">S{{ (entry.field.formStep ?? 0) + 1 }}</span>
                      }
                      @if (entry.field.conditions?.length) {
                        <span class="field-meta-badge logic" title="Has conditional rules">⚡ Rules</span>
                      }
                      @if (
                        entry.field.pattern || entry.field.matchField || entry.field.minLength || entry.field.maxLength
                      ) {
                        <span class="field-meta-badge valid" title="Has validation rules">✓ Valid</span>
                      }
                      <div class="field-row-actions">
                        <button
                          type="button"
                          class="row-action-btn"
                          [disabled]="entry.index === 0"
                          (click)="moveField(entry.index, -1, $event)"
                          title="Move up"
                          aria-label="Move field up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          class="row-action-btn"
                          [disabled]="entry.index === designerFields().length - 1"
                          (click)="moveField(entry.index, 1, $event)"
                          title="Move down"
                          aria-label="Move field down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          class="row-action-btn"
                          (click)="duplicateField(entry.index, $event)"
                          title="Duplicate (Ctrl+D)"
                          aria-label="Duplicate field"
                        >
                          ⧉
                        </button>
                        <button
                          type="button"
                          class="row-action-btn delete"
                          (click)="deleteFieldAt(entry.index, $event)"
                          title="Delete (Del)"
                          aria-label="Delete field"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <div class="field-body">
                      @if (editingLabelIndex() === entry.index) {
                        <input
                          type="text"
                          class="inline-label-input"
                          [ngModel]="inlineLabelText()"
                          (ngModelChange)="inlineLabelText.set($event)"
                          (click)="$event.stopPropagation()"
                          (keydown.enter)="commitInlineLabel(entry.index)"
                          (keydown.escape)="editingLabelIndex.set(null)"
                          (blur)="commitInlineLabel(entry.index)"
                        />
                      } @else {
                        <div
                          class="field-label-text"
                          (dblclick)="startInlineLabelEdit(entry.index, entry.field.label, $event)"
                        >
                          {{ entry.field.label }}
                          @if (entry.field.required) {
                            <strong class="req-star">*</strong>
                          }
                          <span class="field-key-badge">{{ entry.field.key }}</span>
                        </div>
                      }
                      @if (entry.field.placeholder || entry.field.hint) {
                        <div class="field-subtext">{{ entry.field.placeholder || entry.field.hint }}</div>
                      }
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </section>

        <!-- 3. Inspector / Schema & Code / Live Preview + Debugger -->
        <aside class="designer-panel inspector-panel" aria-label="Field inspector">
          <div class="inspector-tabs" role="tablist">
            <button
              type="button"
              class="tab-btn"
              [class.active]="activeTab() === 'properties'"
              (click)="activeTab.set('properties')"
            >
              Properties
            </button>
            <button
              type="button"
              class="tab-btn"
              [class.active]="activeTab() === 'schema'"
              (click)="activeTab.set('schema')"
            >
              Schema / Code
            </button>
            <button
              type="button"
              class="tab-btn"
              [class.active]="activeTab() === 'preview'"
              (click)="activeTab.set('preview')"
            >
              Live Preview
            </button>
          </div>

          <!-- Properties Tab -->
          @if (activeTab() === 'properties') {
            <div class="tab-content">
              @if (!selectedField()) {
                <div class="inspector-placeholder">
                  <span aria-hidden="true">⚙️</span>
                  <p>Select a field on the canvas to configure layout, validation, options, and conditional rules.</p>
                </div>
              } @else {
                @let field = selectedField()!;
                <div class="properties-form">
                  <div class="properties-row">
                    <label class="inspector-field">
                      <span class="inspector-label">Unique Key</span>
                      <input type="text" [ngModel]="field.key" (ngModelChange)="updateSelectedProp('key', $event)" />
                    </label>
                    <label class="inspector-field">
                      <span class="inspector-label">Form Step</span>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        [ngModel]="(field.formStep ?? 0) + 1"
                        (ngModelChange)="updateSelectedStep($event)"
                      />
                    </label>
                  </div>

                  <label class="inspector-field">
                    <span class="inspector-label">Field Label</span>
                    <input type="text" [ngModel]="field.label" (ngModelChange)="updateSelectedProp('label', $event)" />
                  </label>

                  @if (
                    field.type !== 'checkbox' &&
                    field.type !== 'switch' &&
                    field.type !== 'color-picker' &&
                    field.type !== 'section' &&
                    field.type !== 'signature-pad'
                  ) {
                    <label class="inspector-field">
                      <span class="inspector-label">Placeholder</span>
                      <input
                        type="text"
                        [ngModel]="field.placeholder || ''"
                        (ngModelChange)="updateSelectedProp('placeholder', $event)"
                      />
                    </label>
                  }

                  <label class="inspector-field">
                    <span class="inspector-label">Help / Hint Text</span>
                    <input
                      type="text"
                      [ngModel]="field.hint || ''"
                      (ngModelChange)="updateSelectedProp('hint', $event)"
                    />
                  </label>

                  @if (
                    field.type !== 'checkbox' &&
                    field.type !== 'switch' &&
                    field.type !== 'section' &&
                    field.type !== 'file-upload' &&
                    field.type !== 'signature-pad'
                  ) {
                    <label class="inspector-field">
                      <span class="inspector-label">Default Value</span>
                      <input
                        type="text"
                        [ngModel]="field.value ?? ''"
                        (ngModelChange)="updateSelectedProp('value', $event)"
                      />
                    </label>
                  }

                  <div class="inspector-field">
                    <span class="inspector-label">Column Width (12-col grid)</span>
                    <div class="colspan-pills">
                      @for (span of colSpanPresets; track span.value) {
                        <button
                          type="button"
                          class="colspan-btn"
                          [class.active]="(field.colSpan || 12) === span.value"
                          (click)="updateSelectedProp('colSpan', span.value)"
                        >
                          {{ span.label }}
                        </button>
                      }
                    </div>
                  </div>

                  @if (isRangeBoundsType(field.type)) {
                    <div class="properties-row three-col">
                      <label class="inspector-field">
                        <span class="inspector-label">Min</span>
                        <input
                          type="number"
                          [ngModel]="field.min ?? null"
                          (ngModelChange)="updateSelectedProp('min', $event)"
                        />
                      </label>
                      <label class="inspector-field">
                        <span class="inspector-label">Max</span>
                        <input
                          type="number"
                          [ngModel]="field.max ?? null"
                          (ngModelChange)="updateSelectedProp('max', $event)"
                        />
                      </label>
                      <label class="inspector-field">
                        <span class="inspector-label">Step</span>
                        <input
                          type="number"
                          [ngModel]="field.step ?? null"
                          (ngModelChange)="updateSelectedProp('step', $event)"
                        />
                      </label>
                    </div>
                  }

                  @if (field.type === 'file-upload') {
                    <div class="properties-row">
                      <label class="inspector-field">
                        <span class="inspector-label">Accepted Types</span>
                        <input
                          type="text"
                          placeholder=".pdf,.png"
                          [ngModel]="field.accept || ''"
                          (ngModelChange)="updateSelectedProp('accept', $event)"
                        />
                      </label>
                      <label class="inspector-checkbox" style="align-self: end; padding-bottom: 6px;">
                        <input
                          type="checkbox"
                          [ngModel]="!!field.multiple"
                          (ngModelChange)="updateSelectedProp('multiple', $event)"
                        />
                        <span>Multiple</span>
                      </label>
                    </div>
                  }

                  @if (field.type !== 'section') {
                    <div class="checkbox-row">
                      <label class="inspector-checkbox">
                        <input
                          type="checkbox"
                          [ngModel]="!!field.required"
                          (ngModelChange)="updateSelectedProp('required', $event)"
                        />
                        <span>Required</span>
                      </label>
                      <label class="inspector-checkbox">
                        <input
                          type="checkbox"
                          [ngModel]="!!field.disabled"
                          (ngModelChange)="updateSelectedProp('disabled', $event)"
                        />
                        <span>Disabled</span>
                      </label>
                    </div>

                    <!-- Sync, Pattern & Cross-Field Validation -->
                    <div class="inspector-subsection">
                      <span class="inspector-label">Validation Rules</span>
                      @if (field.required) {
                        <label class="inspector-field">
                          <span class="inspector-label">Required Message</span>
                          <input
                            type="text"
                            placeholder="This field is required."
                            [ngModel]="field.requiredMessage || ''"
                            (ngModelChange)="updateSelectedProp('requiredMessage', $event)"
                          />
                        </label>
                      }
                      @if (isTextValidationType(field.type)) {
                        <div class="properties-row two-col">
                          <label class="inspector-field">
                            <span class="inspector-label">Min Length</span>
                            <input
                              type="number"
                              min="0"
                              [ngModel]="field.minLength ?? null"
                              (ngModelChange)="updateSelectedProp('minLength', $event)"
                            />
                          </label>
                          <label class="inspector-field">
                            <span class="inspector-label">Max Length</span>
                            <input
                              type="number"
                              min="0"
                              [ngModel]="field.maxLength ?? null"
                              (ngModelChange)="updateSelectedProp('maxLength', $event)"
                            />
                          </label>
                        </div>
                        <label class="inspector-field">
                          <span class="inspector-label">Pattern Preset</span>
                          <select [ngModel]="''" (ngModelChange)="applyPatternPreset($event)">
                            @for (preset of patternPresets; track preset.label) {
                              <option [value]="preset.pattern">{{ preset.label }}</option>
                            }
                          </select>
                        </label>
                        <label class="inspector-field">
                          <span class="inspector-label">Regex Pattern</span>
                          <input
                            type="text"
                            placeholder="^[A-Za-z0-9]+$"
                            [ngModel]="field.pattern || ''"
                            (ngModelChange)="updateSelectedProp('pattern', $event)"
                          />
                        </label>
                        @if (field.pattern) {
                          <label class="inspector-field">
                            <span class="inspector-label">Pattern Error Message</span>
                            <input
                              type="text"
                              placeholder="Invalid format."
                              [ngModel]="field.patternMessage || ''"
                              (ngModelChange)="updateSelectedProp('patternMessage', $event)"
                            />
                          </label>
                        }
                      }
                      @if (otherFieldsForSelected().length > 0) {
                        <label class="inspector-field">
                          <span class="inspector-label">Must Match Field (Cross-field)</span>
                          <select
                            [ngModel]="field.matchField || ''"
                            (ngModelChange)="updateSelectedProp('matchField', $event)"
                          >
                            <option value="">None</option>
                            @for (target of otherFieldsForSelected(); track target.key) {
                              <option [value]="target.key">{{ target.label }} ({{ target.key }})</option>
                            }
                          </select>
                        </label>
                        @if (field.matchField) {
                          <label class="inspector-field">
                            <span class="inspector-label">Mismatch Error Message</span>
                            <input
                              type="text"
                              placeholder="Values do not match."
                              [ngModel]="field.matchFieldMessage || ''"
                              (ngModelChange)="updateSelectedProp('matchFieldMessage', $event)"
                            />
                          </label>
                        }
                      }
                      <label class="inspector-field">
                        <span class="inspector-label">Computed Formula (Optional)</span>
                        <input
                          type="text"
                          placeholder="e.g. qty * price"
                          [ngModel]="field.formula || ''"
                          (ngModelChange)="updateSelectedProp('formula', $event)"
                        />
                      </label>
                    </div>
                  }

                  @if (field.type === 'currency') {
                    <div class="inspector-subsection">
                      <label class="inspector-field">
                        <span class="inspector-label">Currency Code</span>
                        <input
                          type="text"
                          placeholder="USD"
                          [ngModel]="field.currency || 'USD'"
                          (ngModelChange)="updateSelectedProp('currency', $event)"
                        />
                      </label>
                    </div>
                  }

                  @if (field.type === 'repeater') {
                    <div class="inspector-subsection">
                      <span class="inspector-label">Repeater Bounds</span>
                      <div class="two-col-grid">
                        <label class="inspector-field">
                          <span class="inspector-label">Min Items</span>
                          <input
                            type="number"
                            [ngModel]="field.minItems ?? ''"
                            (ngModelChange)="updateSelectedProp('minItems', $event === '' ? undefined : +$event)"
                          />
                        </label>
                        <label class="inspector-field">
                          <span class="inspector-label">Max Items</span>
                          <input
                            type="number"
                            [ngModel]="field.maxItems ?? ''"
                            (ngModelChange)="updateSelectedProp('maxItems', $event === '' ? undefined : +$event)"
                          />
                        </label>
                      </div>
                    </div>
                  }

                  @if (isOptionFieldType(field.type)) {
                    <div class="inspector-subsection">
                      <div class="subsection-header">
                        <span class="inspector-label">Options</span>
                        <button type="button" class="inline-add-btn" (click)="addOption()">+ Add Option</button>
                      </div>
                      <div class="options-list">
                        @for (opt of field.options || []; track $index; let oidx = $index) {
                          <div class="option-edit-row">
                            <input
                              type="text"
                              placeholder="Label"
                              [ngModel]="opt.label"
                              (ngModelChange)="updateOption(oidx, 'label', $event)"
                            />
                            <input
                              type="text"
                              placeholder="Value"
                              [ngModel]="opt.value"
                              (ngModelChange)="updateOption(oidx, 'value', $event)"
                            />
                            <button
                              type="button"
                              class="delete-opt-btn"
                              (click)="deleteOption(oidx)"
                              aria-label="Delete option"
                            >
                              ✕
                            </button>
                          </div>
                        }
                      </div>
                    </div>
                  }

                  <!-- Conditional Logic Rules -->
                  <div class="inspector-subsection">
                    <div class="subsection-header">
                      <span class="inspector-label">Conditional Logic</span>
                      <button
                        type="button"
                        class="inline-add-btn"
                        [disabled]="otherFieldsForSelected().length === 0"
                        (click)="addCondition()"
                      >
                        + Add Rule
                      </button>
                    </div>
                    @if (otherFieldsForSelected().length === 0) {
                      <p class="subsection-note">Add another field to create visibility or enable rules.</p>
                    } @else if ((field.conditions?.length ?? 0) === 0) {
                      <p class="subsection-note">No rules. Field is always visible and enabled.</p>
                    } @else {
                      <div class="conditions-list">
                        @for (cond of field.conditions || []; track $index; let cidx = $index) {
                          <div class="condition-card">
                            <div class="condition-grid">
                              <select
                                aria-label="Rule action"
                                [ngModel]="cond.action"
                                (ngModelChange)="updateCondition(cidx, 'action', $event)"
                              >
                                <option value="show">Show</option>
                                <option value="hide">Hide</option>
                                <option value="enable">Enable</option>
                                <option value="disable">Disable</option>
                              </select>
                              <select
                                aria-label="Condition target field"
                                [ngModel]="cond.field"
                                (ngModelChange)="updateCondition(cidx, 'field', $event)"
                              >
                                @for (target of otherFieldsForSelected(); track target.key) {
                                  <option [value]="target.key">{{ target.label }}</option>
                                }
                              </select>
                              <select
                                aria-label="Condition operator"
                                [ngModel]="cond.operator"
                                (ngModelChange)="updateCondition(cidx, 'operator', $event)"
                              >
                                <option value="eq">equals</option>
                                <option value="neq">not equal</option>
                                <option value="contains">contains</option>
                                <option value="gt">&gt;</option>
                                <option value="lt">&lt;</option>
                                <option value="isTrue">is true</option>
                                <option value="isFalse">is false</option>
                              </select>
                              @if (cond.operator !== 'isTrue' && cond.operator !== 'isFalse') {
                                <input
                                  type="text"
                                  placeholder="Value"
                                  aria-label="Condition value"
                                  [ngModel]="cond.value ?? ''"
                                  (ngModelChange)="updateCondition(cidx, 'value', $event)"
                                />
                              }
                            </div>
                            <button
                              type="button"
                              class="delete-opt-btn"
                              (click)="deleteCondition(cidx)"
                              aria-label="Delete rule"
                            >
                              ✕
                            </button>
                          </div>
                        }
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
          }

          <!-- Schema & Code Tab -->
          @if (activeTab() === 'schema') {
            <div class="tab-content schema-content">
              <div class="schema-actions">
                <div class="code-mode-pills">
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="schemaViewMode() === 'json'"
                    (click)="schemaViewMode.set('json')"
                  >
                    Fields JSON
                  </button>
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="schemaViewMode() === 'json-schema'"
                    (click)="schemaViewMode.set('json-schema')"
                  >
                    JSON Schema
                  </button>
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="schemaViewMode() === 'ts'"
                    (click)="schemaViewMode.set('ts')"
                  >
                    FormBuilder TS
                  </button>
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="schemaViewMode() === 'reactive-ts'"
                    (click)="schemaViewMode.set('reactive-ts')"
                  >
                    Reactive TS
                  </button>
                </div>
                <div class="schema-btn-group">
                  <button type="button" class="schema-action-btn" (click)="copySchema()">
                    {{ schemaCopied() ? 'Copied ✓' : '📋 Copy' }}
                  </button>
                  <button type="button" class="schema-action-btn secondary" (click)="downloadSchema()">⬇ .json</button>
                </div>
              </div>
              <pre class="schema-code-block"><code>{{ exportedCodeText() }}</code></pre>
            </div>
          }

          <!-- Live Preview & Debugger Tab -->
          @if (activeTab() === 'preview') {
            <div class="tab-content preview-content">
              <div class="preview-toolbar">
                <div class="code-mode-pills">
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="previewViewport() === 'desktop'"
                    (click)="previewViewport.set('desktop')"
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="previewViewport() === 'tablet'"
                    (click)="previewViewport.set('tablet')"
                  >
                    Tablet
                  </button>
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="previewViewport() === 'mobile'"
                    (click)="previewViewport.set('mobile')"
                  >
                    Mobile
                  </button>
                </div>

                <div class="code-mode-pills">
                  <select
                    class="mini-select"
                    aria-label="Preview locale"
                    [ngModel]="previewLocale()"
                    (ngModelChange)="previewLocale.set($event)"
                  >
                    <option value="en">EN (LTR)</option>
                    <option value="es">ES</option>
                    <option value="fr">FR</option>
                    <option value="de">DE</option>
                    <option value="ja">JA</option>
                    <option value="ar">AR (RTL)</option>
                  </select>
                  <button
                    type="button"
                    class="step-pill"
                    [class.active]="previewReadOnly()"
                    (click)="previewReadOnly.set(!previewReadOnly())"
                  >
                    {{ previewReadOnly() ? 'Read-Only' : 'Editable' }}
                  </button>
                  <button type="button" class="step-pill" (click)="fillSamplePreview()">Fill Sample</button>
                  <button type="button" class="step-pill" (click)="resetPreview()">Reset</button>
                </div>
              </div>

              <div class="preview-card" [class]="'viewport-' + previewViewport()">
                <ngx-form-builder
                  #previewForm
                  [fields]="designerFields()"
                  [stepTitles]="stepTitles()"
                  [readOnly]="previewReadOnly()"
                  [i18nOverride]="previewI18n()"
                  [showSubmit]="true"
                  submitLabel="Test Submit"
                  (formSubmit)="onPreviewSubmit($event)"
                ></ngx-form-builder>
              </div>

              <details class="debugger-panel">
                <summary>Live Debugger (Values, Errors &amp; Rule Evaluation)</summary>
                <div class="debugger-body">
                  <div>
                    <strong>Validation Errors ({{ previewErrorEntries().length }})</strong>
                    @if (previewErrorEntries().length === 0) {
                      <p class="subsection-note">No active validation errors.</p>
                    } @else {
                      <ul class="rule-debug-list">
                        @for (err of previewErrorEntries(); track err.key) {
                          <li>
                            <span
                              ><code>{{ err.key }}</code
                              >: {{ err.message }}</span
                            >
                            <span class="rule-badge error">ERROR</span>
                          </li>
                        }
                      </ul>
                    }
                  </div>
                  <div>
                    <strong>Condition Rules ({{ liveRuleStatuses().length }})</strong>
                    @if (liveRuleStatuses().length === 0) {
                      <p class="subsection-note">No conditional rules configured.</p>
                    } @else {
                      <ul class="rule-debug-list">
                        @for (rule of liveRuleStatuses(); track $index) {
                          <li>
                            <span
                              >{{ rule.targetLabel }}: <code>{{ rule.summary }}</code></span
                            >
                            <span class="rule-badge" [class.matched]="rule.matched">
                              {{ rule.matched ? 'MATCHED' : 'UNMATCHED' }}
                            </span>
                          </li>
                        }
                      </ul>
                    }
                  </div>
                  <div>
                    <strong>Current Form State</strong>
                    <pre class="schema-code-block">{{ previewLiveValue() | json }}</pre>
                  </div>
                </div>
              </details>

              <div class="copilot-container">
                <ng-content select="[copilot]"></ng-content>
              </div>
              @if (previewSubmitData()) {
                <div class="preview-submit-banner">
                  <span class="banner-title">Submitted Payload:</span>
                  <pre><code>{{ previewSubmitData() | json }}</code></pre>
                </div>
              }
            </div>
          }
        </aside>
      </div>

      <!-- Import Schema Modal -->
      @if (importSchemaPopupOpen()) {
        <div class="designer-modal-overlay">
          <div class="designer-modal-card" role="dialog" aria-modal="true" aria-label="Import JSON Schema">
            <h4 class="modal-title">Import Schema</h4>
            <p class="modal-subtitle">
              Paste a FormBuilderField[] JSON array or a JSON Schema (Draft 2020-12) object:
            </p>
            <textarea
              class="modal-textarea"
              placeholder='{ "type": "object", "properties": { "name": { "type": "string" } } }'
              [(ngModel)]="importSchemaText"
            ></textarea>
            @if (importError()) {
              <div class="modal-error-banner" role="alert">{{ importError() }}</div>
            }
            <div class="modal-actions">
              <button type="button" class="modal-action-btn cancel" (click)="importSchemaPopupOpen.set(false)">
                Cancel
              </button>
              <button type="button" class="modal-action-btn primary" (click)="importSchema()">Import</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
        --fd-bg: #f8fafc;
        --fd-panel: #ffffff;
        --fd-canvas: #f1f5f9;
        --fd-text: #0f172a;
        --fd-muted: #64748b;
        --fd-border: #e2e8f0;
        --fd-accent: var(--primary-color, #4f46e5);
        --fd-accent-soft: rgba(79, 70, 229, 0.08);
      }
      .ngx-form-designer.dark-mode,
      :host-context(body.dark-theme) .ngx-form-designer {
        --fd-bg: #0b1220;
        --fd-panel: #111b2e;
        --fd-canvas: #0f172a;
        --fd-text: #f1f5f9;
        --fd-muted: #94a3b8;
        --fd-border: #25334a;
        --fd-accent: #6366f1;
        --fd-accent-soft: rgba(99, 102, 241, 0.16);
      }
      .ngx-form-designer {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 580px;
        background: var(--fd-bg);
        color: var(--fd-text);
        font-family: var(--ngx-font-family, sans-serif);
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid var(--fd-border);
        outline: none;
      }
      .designer-header,
      .snapshots-bar,
      .draft-banner {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        border-bottom: 1px solid var(--fd-border);
        background: var(--fd-panel);
      }
      .draft-banner {
        background: rgba(8, 170, 160, 0.1);
        font-size: 12px;
      }
      .snapshots-bar {
        background: var(--fd-bg);
        font-size: 12px;
      }
      .header-left,
      .designer-header-actions,
      .toolbar-group,
      .schema-btn-group,
      .code-mode-pills,
      .snapshot-chips {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .designer-title {
        margin: 0;
        font-size: 15px;
        font-weight: 750;
      }
      .field-count-badge,
      .step-count-badge {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--fd-accent-soft);
        color: var(--fd-accent);
      }
      .step-count-badge {
        background: rgba(16, 185, 129, 0.14);
        color: #10b981;
      }
      .header-action-btn,
      .template-select,
      .mini-select {
        border: 1px solid var(--fd-border);
        background: var(--fd-panel);
        padding: 5px 10px;
        border-radius: 7px;
        font: inherit;
        font-size: 11.5px;
        font-weight: 600;
        color: var(--fd-text);
        cursor: pointer;
      }
      .header-action-btn:hover:not(:disabled) {
        border-color: var(--fd-accent);
        background: var(--fd-accent-soft);
      }
      .header-action-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .header-action-btn.danger {
        background: #dc2626;
        border-color: #dc2626;
        color: #fff;
      }
      .snapshot-chip {
        display: inline-flex;
        align-items: center;
        border: 1px solid var(--fd-border);
        border-radius: 999px;
        padding: 2px 6px;
        background: var(--fd-panel);
      }
      .snapshot-load {
        border: 0;
        background: transparent;
        color: var(--fd-text);
        font: inherit;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .designer-workspace {
        display: grid;
        grid-template-columns: 225px minmax(0, 1fr) 365px;
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }
      @media (max-width: 1020px) {
        .ngx-form-designer {
          overflow-y: auto;
        }
        .designer-workspace {
          grid-template-columns: 195px minmax(0, 1fr);
          overflow-y: auto;
        }
        .inspector-panel {
          grid-column: 1 / span 2;
          border-top: 1px solid var(--fd-border);
          min-height: 360px;
        }
      }
      .designer-panel {
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow: hidden;
        background: var(--fd-panel);
      }
      .toolbox-panel {
        border-right: 1px solid var(--fd-border);
        padding: 12px;
        gap: 10px;
      }
      .panel-title {
        margin: 0;
        font-size: 13px;
        font-weight: 700;
      }
      .panel-subtitle {
        margin: 2px 0 8px;
        font-size: 11px;
        color: var(--fd-muted);
      }
      .toolbox-search,
      .snapshot-input,
      .step-rename-label input,
      .inline-label-input {
        padding: 6px 9px;
        border: 1px solid var(--fd-border);
        border-radius: 7px;
        background: var(--fd-bg);
        color: var(--fd-text);
        font: inherit;
        font-size: 12px;
        outline: none;
      }
      .toolbox-search {
        width: 100%;
      }
      .toolbox-groups {
        display: flex;
        flex-direction: column;
        gap: 10px;
        overflow-y: auto;
        padding-right: 2px;
      }
      .toolbox-group-title {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--fd-muted);
        margin-bottom: 5px;
      }
      .toolbox-items {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .toolbox-card {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 7px 9px;
        border: 1px solid var(--fd-border);
        border-radius: 7px;
        background: var(--fd-bg);
        color: var(--fd-text);
        cursor: pointer;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        text-align: left;
      }
      .toolbox-card:hover {
        border-color: var(--fd-accent);
        background: var(--fd-accent-soft);
      }
      .toolbox-label {
        flex: 1;
      }
      .toolbox-plus,
      .toolbox-empty {
        color: var(--fd-muted);
        font-size: 12px;
      }
      .canvas-panel {
        border-right: 1px solid var(--fd-border);
        background: var(--fd-canvas);
        padding: 12px 14px;
        gap: 8px;
      }
      .panel-header,
      .canvas-title-wrap,
      .preview-toolbar,
      .schema-actions,
      .subsection-header,
      .step-editor-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .step-rename-label {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11.5px;
        font-weight: 600;
      }
      .step-pills {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
      }
      .step-pill,
      .colspan-btn,
      .mini-preview-btn {
        border: 1px solid var(--fd-border);
        background: var(--fd-panel);
        color: var(--fd-muted);
        border-radius: 6px;
        padding: 4px 8px;
        font: inherit;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .step-pill.active,
      .colspan-btn.active {
        border-color: var(--fd-accent);
        background: var(--fd-accent-soft);
        color: var(--fd-accent);
      }
      .schema-warning-banner {
        padding: 7px 10px;
        border-radius: 7px;
        font-size: 11.5px;
        background: rgba(245, 158, 11, 0.14);
        border: 1px solid rgba(245, 158, 11, 0.35);
        color: #b45309;
      }
      .dark-mode .schema-warning-banner {
        color: #fbbf24;
      }
      .canvas-dropzone {
        flex: 1;
        border: 2px dashed var(--fd-border);
        border-radius: 10px;
        background: var(--fd-panel);
        padding: 12px;
        overflow-y: auto;
        min-height: 240px;
      }
      .canvas-dropzone.drag-over {
        border-color: var(--fd-accent);
        background: var(--fd-accent-soft);
      }
      .canvas-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        text-align: center;
        padding: 24px 12px;
        gap: 10px;
      }
      .placeholder-icon {
        font-size: 28px;
      }
      .placeholder-text {
        font-size: 12.5px;
        color: var(--fd-muted);
        max-width: 280px;
        margin: 0;
      }
      .starter-templates {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px;
      }
      .starter-chip {
        border: 1px solid var(--fd-border);
        background: var(--fd-bg);
        color: var(--fd-text);
        border-radius: 999px;
        padding: 5px 11px;
        font: inherit;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .starter-chip:hover {
        border-color: var(--fd-accent);
        color: var(--fd-accent);
      }
      .canvas-grid {
        display: grid;
        grid-template-columns: repeat(12, minmax(0, 1fr));
        gap: 9px;
      }
      .canvas-field-card {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 9px 11px;
        border: 1px solid var(--fd-border);
        border-radius: 8px;
        background: var(--fd-bg);
        cursor: pointer;
      }
      .canvas-field-card.section-card {
        border-style: dashed;
      }
      .canvas-field-card.selected,
      .canvas-field-card:hover {
        border-color: var(--fd-accent);
      }
      .canvas-field-card.selected {
        box-shadow: 0 0 0 2px var(--fd-accent-soft);
      }
      .canvas-field-card.dragging {
        opacity: 0.45;
      }
      .canvas-field-card.drag-over {
        border-top: 2px solid var(--fd-accent);
      }
      .field-top-bar {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
      }
      .field-drag-handle {
        cursor: grab;
        color: var(--fd-muted);
        font-size: 12px;
      }
      .field-type-badge,
      .field-meta-badge,
      .rule-badge {
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 2px 5px;
        border-radius: 4px;
        background: var(--fd-accent-soft);
        color: var(--fd-accent);
      }
      .field-meta-badge {
        background: rgba(148, 163, 184, 0.16);
        color: var(--fd-muted);
      }
      .field-meta-badge.logic {
        background: rgba(245, 158, 11, 0.16);
        color: #d97706;
      }
      .field-meta-badge.valid,
      .rule-badge.matched {
        background: rgba(16, 185, 129, 0.16);
        color: #059669;
      }
      .rule-badge.error {
        background: rgba(239, 68, 68, 0.16);
        color: #dc2626;
      }
      .field-row-actions {
        margin-left: auto;
        display: flex;
        gap: 2px;
      }
      .row-action-btn {
        border: 0;
        background: transparent;
        color: var(--fd-muted);
        cursor: pointer;
        font-size: 11.5px;
        padding: 2px 5px;
        border-radius: 4px;
      }
      .row-action-btn:hover:not(:disabled) {
        background: rgba(148, 163, 184, 0.18);
        color: var(--fd-text);
      }
      .row-action-btn:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }
      .row-action-btn.delete:hover {
        color: #ef4444;
      }
      .field-label-text {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        font-size: 12.5px;
        font-weight: 650;
      }
      .field-key-badge {
        font-size: 10px;
        font-family: monospace;
        color: var(--fd-muted);
        font-weight: 500;
      }
      .req-star {
        color: #ef4444;
      }
      .field-subtext {
        font-size: 11px;
        color: var(--fd-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .inspector-tabs {
        display: flex;
        border-bottom: 1px solid var(--fd-border);
      }
      .tab-btn {
        flex: 1;
        border: 0;
        background: transparent;
        padding: 10px 6px;
        font: inherit;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--fd-muted);
        cursor: pointer;
        border-bottom: 2px solid transparent;
      }
      .tab-btn.active {
        color: var(--fd-accent);
        border-bottom-color: var(--fd-accent);
      }
      .tab-content {
        flex: 1;
        overflow-y: auto;
        padding: 12px 14px;
      }
      .inspector-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        text-align: center;
        color: var(--fd-muted);
        padding: 32px 12px;
        gap: 8px;
      }
      .inspector-placeholder span {
        font-size: 26px;
      }
      .inspector-placeholder p {
        font-size: 12px;
        margin: 0;
        max-width: 220px;
      }
      .properties-form {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .inspector-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .inspector-label {
        font-size: 11px;
        font-weight: 700;
        color: var(--fd-muted);
      }
      .properties-form input[type='text'],
      .properties-form input[type='number'],
      .properties-form select,
      .condition-grid select,
      .condition-grid input {
        width: 100%;
        border: 1px solid var(--fd-border);
        border-radius: 6px;
        background: var(--fd-bg);
        color: var(--fd-text);
        padding: 6px 8px;
        font: inherit;
        font-size: 12px;
        outline: none;
      }
      .properties-row {
        display: grid;
        grid-template-columns: 1fr 86px;
        gap: 8px;
      }
      .properties-row.two-col {
        grid-template-columns: 1fr 1fr;
      }
      .properties-row.three-col {
        grid-template-columns: repeat(3, 1fr);
      }
      .colspan-pills {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 5px;
      }
      .checkbox-row {
        display: flex;
        gap: 14px;
        flex-wrap: wrap;
      }
      .inspector-checkbox {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .inspector-checkbox input {
        accent-color: var(--fd-accent);
      }
      .inspector-subsection {
        border-top: 1px solid var(--fd-border);
        padding-top: 10px;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .inline-add-btn {
        background: transparent;
        border: 0;
        color: var(--fd-accent);
        font: inherit;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .inline-add-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .subsection-note {
        margin: 0;
        font-size: 11px;
        color: var(--fd-muted);
      }
      .options-list,
      .conditions-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .option-edit-row {
        display: grid;
        grid-template-columns: 1fr 1fr 22px;
        gap: 5px;
        align-items: center;
      }
      .condition-card {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 22px;
        gap: 5px;
        padding: 7px;
        border: 1px solid var(--fd-border);
        border-radius: 7px;
        background: var(--fd-bg);
      }
      .condition-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 5px;
      }
      .delete-opt-btn {
        background: transparent;
        border: 0;
        color: #ef4444;
        cursor: pointer;
        font-size: 12px;
        font-weight: 700;
      }
      .schema-actions {
        margin-bottom: 10px;
      }
      .schema-action-btn {
        border: 0;
        background: var(--fd-accent);
        color: #fff;
        border-radius: 6px;
        padding: 5px 10px;
        font: inherit;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .schema-action-btn.secondary {
        background: transparent;
        border: 1px solid var(--fd-border);
        color: var(--fd-text);
      }
      .schema-code-block {
        background: var(--fd-bg);
        border: 1px solid var(--fd-border);
        padding: 10px;
        border-radius: 8px;
        font-family: monospace;
        font-size: 11px;
        overflow-x: auto;
        white-space: pre-wrap;
        margin: 0;
      }
      .preview-toolbar {
        margin-bottom: 10px;
      }
      .preview-card {
        border: 1px solid var(--fd-border);
        border-radius: 9px;
        padding: 12px;
        background: var(--fd-panel);
        margin: 0 auto;
      }
      .preview-card.viewport-tablet {
        max-width: 540px;
      }
      .preview-card.viewport-mobile {
        max-width: 340px;
      }
      .debugger-panel {
        margin-top: 12px;
        border: 1px solid var(--fd-border);
        border-radius: 8px;
        padding: 8px 10px;
        background: var(--fd-bg);
        font-size: 11.5px;
      }
      .debugger-panel summary {
        cursor: pointer;
        font-weight: 700;
      }
      .debugger-body {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 8px;
      }
      .rule-debug-list {
        list-style: none;
        padding: 0;
        margin: 4px 0 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .rule-debug-list li {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
      }
      .copilot-container {
        margin-top: 12px;
      }
      .preview-submit-banner {
        margin-top: 12px;
        padding: 10px;
        background: rgba(16, 185, 129, 0.1);
        border: 1px solid rgba(16, 185, 129, 0.24);
        border-radius: 7px;
      }
      .banner-title {
        font-size: 11.5px;
        font-weight: 700;
        color: #10b981;
      }
      .preview-submit-banner pre {
        margin: 6px 0 0;
        font-family: monospace;
        font-size: 11px;
        overflow-x: auto;
      }
      .designer-modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
      }
      .designer-modal-card {
        background: var(--fd-panel);
        border: 1px solid var(--fd-border);
        border-radius: 12px;
        padding: 18px;
        width: min(92vw, 460px);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .modal-title {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
      }
      .modal-subtitle {
        margin: 0;
        font-size: 12px;
        color: var(--fd-muted);
      }
      .modal-textarea {
        width: 100%;
        height: 150px;
        border: 1px solid var(--fd-border);
        border-radius: 7px;
        background: var(--fd-bg);
        color: var(--fd-text);
        padding: 8px 10px;
        font-family: monospace;
        font-size: 11.5px;
      }
      .modal-error-banner {
        color: #ef4444;
        font-size: 11.5px;
        font-weight: 600;
      }
      .modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .modal-action-btn {
        border: 0;
        border-radius: 6px;
        padding: 6px 13px;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .modal-action-btn.cancel {
        background: transparent;
        border: 1px solid var(--fd-border);
        color: var(--fd-text);
      }
      .modal-action-btn.primary {
        background: var(--fd-accent);
        color: #fff;
      }
    `,
  ],
})
export class FormDesignerComponent {
  private readonly hostI18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly customRegistry = (inject(NGX_FORM_FIELD_REGISTRY, { optional: true }) ?? []).flat();
  theme = input<'light' | 'dark'>('light');
  initialFields = input<FormBuilderField[]>([]);
  storageKey = input<string>('ngx-form-designer-draft');

  schemaChange = output<FormBuilderField[]>();

  designerFields = signal<FormBuilderField[]>([]);
  stepTitles = signal<Record<number, string>>({});
  selectedIndex = signal<number | null>(null);
  selectedField = computed<FormBuilderField | null>(() => {
    const idx = this.selectedIndex();
    const fields = this.designerFields();
    return idx !== null && idx >= 0 && idx < fields.length ? fields[idx] : null;
  });

  activeTab = signal<'properties' | 'schema' | 'preview'>('properties');
  schemaViewMode = signal<'json' | 'json-schema' | 'ts' | 'reactive-ts'>('json');
  previewViewport = signal<'desktop' | 'tablet' | 'mobile'>('desktop');
  previewLocale = signal<NgxSupportedLocale>('en');
  previewReadOnly = signal(false);
  toolboxQuery = signal('');
  activeStepFilter = signal<'all' | number>('all');
  selectedTemplateId = signal('');
  confirmingClear = signal(false);
  schemaCopied = signal(false);
  editingLabelIndex = signal<number | null>(null);
  inlineLabelText = signal('');
  snapshotsOpen = signal(false);
  snapshotName = signal('');
  snapshots = signal<FormDesignerSnapshot[]>([]);
  pendingDraftAvailable = signal(false);
  pendingDraftCount = signal(0);
  private pendingDraftPayload: { fields: FormBuilderField[]; stepTitles?: Record<number, string> } | null = null;

  previewForm = viewChild<FormBuilderComponent>('previewForm');

  private undoStack = signal<{ fields: FormBuilderField[]; stepTitles: Record<number, string> }[]>([]);
  private redoStack = signal<{ fields: FormBuilderField[]; stepTitles: Record<number, string> }[]>([]);
  private seededInitial = false;

  readonly canUndo = computed(() => this.undoStack().length > 0);
  readonly canRedo = computed(() => this.redoStack().length > 0);

  isDraggingFromToolbox = false;
  draggingToolboxField: FormBuilderField | null = null;
  isDraggingOverCanvas = false;
  draggingIndex = signal<number | null>(null);
  dragOverIndex = signal<number | null>(null);

  importSchemaPopupOpen = signal<boolean>(false);
  importSchemaText = '';
  importError = signal<string | null>(null);
  previewSubmitData = signal<Record<string, unknown> | null>(null);

  readonly templates = ENTERPRISE_TEMPLATES;
  readonly patternPresets = PATTERN_PRESETS;
  readonly colSpanPresets = [
    { label: '100%', value: 12 },
    { label: '50%', value: 6 },
    { label: '33%', value: 4 },
    { label: '25%', value: 3 },
  ];

  private readonly customToolboxGroup: ToolboxGroup | null =
    this.customRegistry.length > 0
      ? {
          title: 'Custom Components',
          items: this.customRegistry.map(entry => ({
            type: entry.type,
            label: entry.defaultLabel || entry.label,
            key: entry.type,
            colSpan: entry.defaultColSpan ?? 12,
          })),
        }
      : null;

  readonly allToolboxGroups: ToolboxGroup[] = this.customToolboxGroup
    ? [...TOOLBOX_GROUPS, this.customToolboxGroup]
    : TOOLBOX_GROUPS;

  toolboxFields: FormBuilderField[] = this.allToolboxGroups.flatMap(group => group.items);

  readonly filteredToolboxGroups = computed(() => {
    const query = this.toolboxQuery().trim().toLowerCase();
    if (!query) return this.allToolboxGroups;
    return this.allToolboxGroups
      .map(group => ({
        ...group,
        items: group.items.filter(
          item => item.label.toLowerCase().includes(query) || (item.type ?? '').toLowerCase().includes(query)
        ),
      }))
      .filter(group => group.items.length > 0);
  });

  readonly availableSteps = computed(() => {
    const fieldSteps = this.designerFields().map(field => field.formStep ?? 0);
    const titleSteps = Object.keys(this.stepTitles()).map(Number);
    const merged = new Set([...fieldSteps, ...titleSteps, 0]);
    return [...merged].sort((a, b) => a - b);
  });

  readonly visibleCanvasEntries = computed(() => {
    const filter = this.activeStepFilter();
    return this.designerFields()
      .map((field, index) => ({ field, index }))
      .filter(entry => filter === 'all' || (entry.field.formStep ?? 0) === filter);
  });

  readonly otherFieldsForSelected = computed(() => {
    const idx = this.selectedIndex();
    return this.designerFields().filter((f, i) => i !== idx && f.type !== 'section');
  });

  readonly schemaWarnings = computed(() => {
    const fields = this.designerFields();
    const warnings: string[] = [];
    for (const field of fields) {
      if (!field.key.trim()) {
        warnings.push(`Field "${field.label}" is missing a key.`);
      }
      if (field.pattern) {
        try {
          new RegExp(field.pattern);
        } catch {
          warnings.push(`Field "${field.label}" has an invalid regular expression.`);
        }
      }
    }
    return [...warnings, ...findSchemaErrors(fields, this.hostI18n.formBuilder)];
  });

  readonly previewI18n = computed<NgxCoreI18n>(() => getNgxLocalePreset(this.previewLocale()));

  readonly previewLiveValue = computed<Record<string, unknown>>(() => this.previewForm()?.currentValue() ?? {});

  readonly previewErrorEntries = computed(() =>
    Object.entries(this.previewForm()?.validationErrors() ?? {}).map(([key, message]) => ({ key, message }))
  );

  readonly liveRuleStatuses = computed(() => {
    const form = this.previewForm();
    const state = this.previewLiveValue();
    const statuses: { targetLabel: string; summary: string; matched: boolean }[] = [];
    for (const field of this.designerFields()) {
      for (const cond of field.conditions ?? []) {
        const matched = form ? form.evaluateCondition(state[cond.field], cond) : false;
        const valText = cond.operator === 'isTrue' || cond.operator === 'isFalse' ? '' : ` "${cond.value ?? ''}"`;
        statuses.push({
          targetLabel: field.label,
          summary: `${cond.action} if ${cond.field} ${cond.operator}${valText}`,
          matched,
        });
      }
    }
    return statuses;
  });

  schemaJsonString = computed(() => JSON.stringify(this.designerFields(), null, 2));

  jsonSchemaString = computed(() => {
    const properties: Record<string, Record<string, unknown>> = {};
    const required: string[] = [];

    for (const field of this.designerFields()) {
      if (field.type === 'section' || !field.key) continue;
      if (field.required) required.push(field.key);
      const prop: Record<string, unknown> = { title: field.label };
      switch (field.type) {
        case 'number':
        case 'currency':
        case 'slider':
        case 'range':
        case 'rating':
          prop['type'] = 'number';
          if (field.min !== undefined) prop['minimum'] = Number(field.min);
          if (field.max !== undefined) prop['maximum'] = Number(field.max);
          break;
        case 'repeater': {
          prop['type'] = 'array';
          const itemProps: Record<string, Record<string, unknown>> = {};
          for (const sub of field.itemFields ?? []) {
            itemProps[sub.key] = { type: sub.type === 'number' ? 'number' : 'string', title: sub.label };
          }
          prop['items'] = { type: 'object', properties: itemProps };
          if (field.minItems !== undefined) prop['minItems'] = field.minItems;
          if (field.maxItems !== undefined) prop['maxItems'] = field.maxItems;
          break;
        }
        case 'checkbox':
        case 'switch':
          prop['type'] = 'boolean';
          break;
        case 'multi-select':
        case 'tag-input':
        case 'file-upload':
          prop['type'] = 'array';
          prop['items'] = { type: 'string' };
          break;
        case 'date-range':
          prop['type'] = 'object';
          prop['properties'] = { start: { type: 'string', format: 'date' }, end: { type: 'string', format: 'date' } };
          break;
        default:
          prop['type'] = 'string';
          if (field.type === 'email') prop['format'] = 'email';
          if (field.type === 'date') prop['format'] = 'date';
          if (field.type === 'time') prop['format'] = 'time';
          if (field.minLength) prop['minLength'] = field.minLength;
          if (field.maxLength) prop['maxLength'] = field.maxLength;
          if (field.pattern) prop['pattern'] = field.pattern;
          if (field.options?.length) prop['enum'] = field.options.map(o => o.value);
      }
      properties[field.key] = prop;
    }

    return JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        type: 'object',
        properties,
        ...(required.length ? { required } : {}),
      },
      null,
      2
    );
  });

  angularCodeString = computed(() => {
    const json = this.schemaJsonString().replace(/\n/g, '\n  ');
    return `import { Component } from '@angular/core';
import { FormBuilderComponent, type FormBuilderField } from 'ngx-core-components/inputs';

@Component({
  standalone: true,
  imports: [FormBuilderComponent],
  template: \`<ngx-form-builder [fields]="fields" (formSubmit)="onSubmit($event)" />\`,
})
export class GeneratedFormComponent {
  fields: FormBuilderField[] = ${json};

  onSubmit(value: Record<string, unknown>): void {
    console.log(value);
  }
}`;
  });

  reactiveFormCodeString = computed(() => {
    const controls = this.designerFields()
      .filter(f => f.type !== 'section' && f.key)
      .map(f => {
        const validators: string[] = [];
        if (f.required) validators.push('Validators.required');
        if (f.type === 'email') validators.push('Validators.email');
        if (f.minLength) validators.push(`Validators.minLength(${f.minLength})`);
        if (f.maxLength) validators.push(`Validators.maxLength(${f.maxLength})`);
        if (f.pattern) validators.push(`Validators.pattern(${JSON.stringify(f.pattern)})`);
        if (f.min !== undefined) validators.push(`Validators.min(${Number(f.min)})`);
        if (f.max !== undefined) validators.push(`Validators.max(${Number(f.max)})`);
        const init = JSON.stringify(f.value ?? (f.type === 'checkbox' || f.type === 'switch' ? false : ''));
        return validators.length > 0
          ? `    ${JSON.stringify(f.key)}: new FormControl(${init}, [${validators.join(', ')}]),`
          : `    ${JSON.stringify(f.key)}: new FormControl(${init}),`;
      })
      .join('\n');

    return `import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: \`<form [formGroup]="form" (ngSubmit)="onSubmit()">...</form>\`,
})
export class GeneratedReactiveFormComponent {
  readonly form = new FormGroup({\n${controls}\n  });

  onSubmit(): void {
    if (this.form.valid) console.log(this.form.getRawValue());
  }
}`;
  });

  exportedCodeText = computed(() => {
    switch (this.schemaViewMode()) {
      case 'json-schema':
        return this.jsonSchemaString();
      case 'ts':
        return this.angularCodeString();
      case 'reactive-ts':
        return this.reactiveFormCodeString();
      default:
        return this.schemaJsonString();
    }
  });

  constructor() {
    this.checkSavedDraft();

    effect(
      () => {
        const seed = this.initialFields();
        if (!this.seededInitial && seed.length > 0 && this.designerFields().length === 0) {
          this.seededInitial = true;
          this.pendingDraftAvailable.set(false);
          this.designerFields.set(this.cloneFields(seed));
        }
      },
      { allowSignalWrites: true }
    );

    effect(() => {
      const fields = this.designerFields();
      const titles = this.stepTitles();
      this.schemaChange.emit(fields);
      this.persistDraft(fields, titles);
    });
  }

  isOptionFieldType(type?: string): boolean {
    return !!type && OPTION_FIELD_TYPES.has(type);
  }

  isTextValidationType(type?: string): boolean {
    return !type || TEXT_VALIDATION_TYPES.has(type);
  }

  isRangeBoundsType(type?: string): boolean {
    return !!type && RANGE_BOUNDS_TYPES.has(type);
  }

  stepDisplayName(step: number, index: number): string {
    const title = this.stepTitles()[step]?.trim();
    return title ? `${index + 1}. ${title}` : `Step ${index + 1}`;
  }

  getIconForType(type?: string): string {
    switch (type) {
      case 'text':
        return '🔤';
      case 'email':
        return '📧';
      case 'password':
        return '🔑';
      case 'number':
        return '🔢';
      case 'textarea':
        return '📝';
      case 'select':
        return '▼';
      case 'multi-select':
        return '☷';
      case 'segmented-control':
        return '🎛️';
      case 'autocomplete':
        return '🔍';
      case 'checkbox':
        return '☑️';
      case 'switch':
        return '🎚️';
      case 'rating':
        return '⭐';
      case 'slider':
        return '━●';
      case 'tag-input':
        return '🏷️';
      case 'file-upload':
        return '📎';
      case 'signature-pad':
        return '✍️';
      case 'date':
        return '📅';
      case 'date-range':
        return '🗓️';
      case 'time':
        return '⏰';
      case 'color-picker':
        return '🎨';
      case 'section':
        return '➖';
      default:
        return '📄';
    }
  }

  onDesignerKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

    const mod = event.ctrlKey || event.metaKey;
    if (mod && event.key.toLowerCase() === 'z' && !event.shiftKey) {
      event.preventDefault();
      this.undo();
    } else if ((mod && event.key.toLowerCase() === 'y') || (mod && event.shiftKey && event.key.toLowerCase() === 'z')) {
      event.preventDefault();
      this.redo();
    } else if (mod && event.key.toLowerCase() === 'd') {
      const idx = this.selectedIndex();
      if (idx !== null) {
        event.preventDefault();
        this.duplicateField(idx);
      }
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      if (this.activeTab() !== 'properties' || this.importSchemaPopupOpen()) return;
      const idx = this.selectedIndex();
      if (idx !== null) {
        event.preventDefault();
        this.deleteFieldAt(idx);
      }
    }
  }

  addFieldFromToolbox(template: FormBuilderField): void {
    const type = template.type ?? 'text';
    const existingKeys = new Set(this.designerFields().map(f => f.key));
    let counter = this.designerFields().filter(f => f.type === type).length + 1;
    let key = `${type.replace('-', '_')}_${counter}`;
    while (existingKeys.has(key)) {
      counter++;
      key = `${type.replace('-', '_')}_${counter}`;
    }

    const activeStep = this.activeStepFilter();
    const newField: FormBuilderField = {
      ...template,
      key,
      label: template.type === 'section' ? `Section ${counter}` : `${template.label} ${counter}`,
      formStep: activeStep === 'all' ? 0 : activeStep,
      options: template.options ? this.cloneValue(template.options) : undefined,
    };

    const next = [...this.designerFields(), newField];
    this.commitState(next, this.stepTitles(), next.length - 1);
  }

  applyTemplate(templateId: string): void {
    const found = this.templates.find(tpl => tpl.id === templateId);
    if (!found) return;
    this.activeStepFilter.set('all');
    this.pendingDraftAvailable.set(false);
    this.commitState(this.cloneFields(found.fields), { ...(found.stepTitles ?? {}) }, 0);
    this.selectedTemplateId.set('');
  }

  addStep(): void {
    const maxStep = Math.max(...this.availableSteps(), 0);
    const nextStep = maxStep + 1;
    const nextTitles = { ...this.stepTitles(), [nextStep]: `Step ${nextStep + 1}` };
    this.commitState(this.cloneFields(this.designerFields()), nextTitles, this.selectedIndex());
    this.activeStepFilter.set(nextStep);
  }

  renameStep(step: number, title: string): void {
    const nextTitles = { ...this.stepTitles(), [step]: title };
    this.stepTitles.set(nextTitles);
  }

  removeStep(step: number): void {
    const nextFields = this.designerFields().map(f => {
      const currentStep = f.formStep ?? 0;
      if (currentStep === step) return { ...f, formStep: 0 };
      if (currentStep > step) return { ...f, formStep: currentStep - 1 };
      return f;
    });
    const nextTitles: Record<number, string> = {};
    for (const [rawKey, title] of Object.entries(this.stepTitles())) {
      const key = Number(rawKey);
      if (key < step) nextTitles[key] = title;
      else if (key > step) nextTitles[key - 1] = title;
    }
    this.activeStepFilter.set('all');
    this.commitState(nextFields, nextTitles, this.selectedIndex());
  }

  undo(): void {
    const stack = this.undoStack();
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1];
    this.undoStack.set(stack.slice(0, -1));
    this.redoStack.update(r => [
      ...r,
      { fields: this.cloneFields(this.designerFields()), stepTitles: { ...this.stepTitles() } },
    ]);
    this.designerFields.set(prev.fields);
    this.stepTitles.set(prev.stepTitles);
    this.selectedIndex.set(prev.fields.length > 0 ? 0 : null);
  }

  redo(): void {
    const stack = this.redoStack();
    if (stack.length === 0) return;
    const next = stack[stack.length - 1];
    this.redoStack.set(stack.slice(0, -1));
    this.undoStack.update(u => [
      ...u,
      { fields: this.cloneFields(this.designerFields()), stepTitles: { ...this.stepTitles() } },
    ]);
    this.designerFields.set(next.fields);
    this.stepTitles.set(next.stepTitles);
    this.selectedIndex.set(next.fields.length > 0 ? 0 : null);
  }

  saveSnapshot(): void {
    const fields = this.designerFields();
    if (fields.length === 0) return;
    const label = this.snapshotName().trim() || `Snapshot ${this.snapshots().length + 1}`;
    const snap: FormDesignerSnapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: label,
      createdAt: new Date().toISOString(),
      fields: this.cloneFields(fields),
      stepTitles: { ...this.stepTitles() },
    };
    this.snapshots.update(list => [snap, ...list]);
    this.snapshotName.set('');
  }

  restoreSnapshot(id: string): void {
    const snap = this.snapshots().find(s => s.id === id);
    if (!snap) return;
    this.activeStepFilter.set('all');
    this.commitState(this.cloneFields(snap.fields), { ...snap.stepTitles }, snap.fields.length > 0 ? 0 : null);
  }

  deleteSnapshot(id: string): void {
    this.snapshots.update(list => list.filter(s => s.id !== id));
  }

  restoreDraft(): void {
    if (!this.pendingDraftPayload) return;
    this.commitState(
      this.cloneFields(this.pendingDraftPayload.fields),
      { ...(this.pendingDraftPayload.stepTitles ?? {}) },
      this.pendingDraftPayload.fields.length > 0 ? 0 : null
    );
    this.pendingDraftAvailable.set(false);
    this.pendingDraftPayload = null;
  }

  dismissDraft(): void {
    this.pendingDraftAvailable.set(false);
    this.pendingDraftPayload = null;
    if (typeof localStorage !== 'undefined' && this.storageKey()) {
      localStorage.removeItem(this.storageKey());
    }
  }

  onToolboxDragStart(event: DragEvent, field: FormBuilderField): void {
    this.isDraggingFromToolbox = true;
    this.draggingToolboxField = field;
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', 'toolbox');
      event.dataTransfer.effectAllowed = 'copy';
    }
  }

  onCanvasDragOver(event: DragEvent): void {
    event.preventDefault();
    if (this.isDraggingFromToolbox) {
      this.isDraggingOverCanvas = true;
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
    }
  }

  onCanvasDragLeave(): void {
    this.isDraggingOverCanvas = false;
  }

  onCanvasDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingOverCanvas = false;
    if (this.isDraggingFromToolbox && this.draggingToolboxField) {
      this.addFieldFromToolbox(this.draggingToolboxField);
    }
    this.onDragEnd();
  }

  onCanvasFieldDragStart(event: DragEvent, idx: number): void {
    this.isDraggingFromToolbox = false;
    this.draggingIndex.set(idx);
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', String(idx));
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onCanvasFieldDragOver(event: DragEvent, idx: number): void {
    event.preventDefault();
    if (this.draggingIndex() !== null && this.draggingIndex() !== idx) {
      this.dragOverIndex.set(idx);
    }
  }

  onCanvasFieldDragLeave(): void {
    this.dragOverIndex.set(null);
  }

  onCanvasFieldDrop(event: DragEvent, targetIdx: number): void {
    event.preventDefault();
    const sourceIdx = this.draggingIndex();
    this.dragOverIndex.set(null);
    if (sourceIdx !== null && sourceIdx !== targetIdx) {
      const next = [...this.designerFields()];
      const [moved] = next.splice(sourceIdx, 1);
      next.splice(targetIdx, 0, moved);
      this.commitState(next, this.stepTitles(), targetIdx);
    }
    this.onDragEnd();
  }

  onDragEnd(): void {
    this.isDraggingFromToolbox = false;
    this.draggingToolboxField = null;
    this.isDraggingOverCanvas = false;
    this.draggingIndex.set(null);
    this.dragOverIndex.set(null);
  }

  selectField(field: FormBuilderField): void {
    const fields = this.designerFields();
    let idx = fields.indexOf(field);
    if (idx === -1) idx = fields.findIndex(f => f.key === field.key);
    this.selectedIndex.set(idx >= 0 ? idx : null);
  }

  selectFieldAt(idx: number): void {
    this.selectedIndex.set(idx);
  }

  startInlineLabelEdit(idx: number, currentLabel: string, event?: MouseEvent): void {
    event?.stopPropagation();
    this.editingLabelIndex.set(idx);
    this.inlineLabelText.set(currentLabel);
  }

  commitInlineLabel(idx: number): void {
    if (this.editingLabelIndex() !== idx) return;
    const text = this.inlineLabelText().trim();
    this.editingLabelIndex.set(null);
    if (text) {
      this.selectedIndex.set(idx);
      this.updateSelectedProp('label', text);
    }
  }

  moveField(idx: number, delta: -1 | 1, event?: MouseEvent): void {
    event?.stopPropagation();
    const targetIdx = idx + delta;
    const fields = this.designerFields();
    if (targetIdx < 0 || targetIdx >= fields.length) return;
    const next = [...fields];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    this.commitState(next, this.stepTitles(), targetIdx);
  }

  duplicateField(idx: number, event?: MouseEvent): void {
    event?.stopPropagation();
    const fields = this.designerFields();
    const source = fields[idx];
    if (!source) return;
    const existingKeys = new Set(fields.map(f => f.key));
    let suffix = 2;
    let nextKey = `${source.key}_copy`;
    while (existingKeys.has(nextKey)) {
      nextKey = `${source.key}_copy_${suffix++}`;
    }
    const copy: FormBuilderField = {
      ...this.cloneValue(source),
      key: nextKey,
      label: `${source.label} (Copy)`,
    };
    const next = [...fields.slice(0, idx + 1), copy, ...fields.slice(idx + 1)];
    this.commitState(next, this.stepTitles(), idx + 1);
  }

  deleteField(field: FormBuilderField, event?: MouseEvent): void {
    event?.stopPropagation();
    const idx = this.designerFields().findIndex(f => f === field || f.key === field.key);
    if (idx >= 0) this.deleteFieldAt(idx);
  }

  deleteFieldAt(idx: number, event?: MouseEvent): void {
    event?.stopPropagation();
    const fields = this.designerFields();
    if (idx < 0 || idx >= fields.length) return;
    const next = fields.filter((_, i) => i !== idx);
    const currentSel = this.selectedIndex();
    let nextSel: number | null = currentSel;
    if (currentSel === idx) {
      nextSel = next.length > 0 ? Math.min(idx, next.length - 1) : null;
    } else if (currentSel !== null && currentSel > idx) {
      nextSel = currentSel - 1;
    }
    this.commitState(next, this.stepTitles(), nextSel);
  }

  clearAll(): void {
    this.confirmingClear.set(false);
    if (this.designerFields().length === 0) return;
    this.activeStepFilter.set('all');
    this.previewSubmitData.set(null);
    this.commitState([], {}, null);
  }

  updateSelectedProp<K extends keyof FormBuilderField>(prop: K, value: FormBuilderField[K]): void {
    const idx = this.selectedIndex();
    if (idx === null) return;
    const fields = this.designerFields();
    const current = fields[idx];
    if (!current) return;

    let resolvedValue: unknown = value;
    if (
      prop === 'value' &&
      this.isRangeBoundsType(current.type) &&
      typeof value === 'string' &&
      value.trim() !== '' &&
      !isNaN(Number(value))
    ) {
      resolvedValue = Number(value);
    }

    const updated: FormBuilderField = { ...current, [prop]: resolvedValue as FormBuilderField[K] };
    if (
      (prop === 'placeholder' ||
        prop === 'hint' ||
        prop === 'value' ||
        prop === 'pattern' ||
        prop === 'patternMessage' ||
        prop === 'matchField' ||
        prop === 'matchFieldMessage' ||
        prop === 'requiredMessage' ||
        prop === 'accept') &&
      resolvedValue === ''
    ) {
      delete updated[prop];
    }
    if (
      (prop === 'minLength' || prop === 'maxLength' || prop === 'min' || prop === 'max' || prop === 'step') &&
      (resolvedValue === null || resolvedValue === '')
    ) {
      delete updated[prop];
    }

    const next = fields.map((f, i) => (i === idx ? updated : f));
    this.commitState(next, this.stepTitles(), idx);
  }

  updateSelectedStep(stepOneBased: number): void {
    const parsed = Math.max(1, Number(stepOneBased) || 1);
    const nextStep = parsed - 1;
    this.updateSelectedProp('formStep', nextStep);
    if (this.activeStepFilter() !== 'all') {
      this.activeStepFilter.set(nextStep);
    }
  }

  applyPatternPreset(pattern: string): void {
    if (!pattern) return;
    const preset = this.patternPresets.find(p => p.pattern === pattern);
    const idx = this.selectedIndex();
    if (idx === null || !preset) return;
    const next = this.designerFields().map((f, i) =>
      i === idx ? { ...f, pattern: preset.pattern, patternMessage: preset.message } : f
    );
    this.commitState(next, this.stepTitles(), idx);
  }

  onFieldPropertyChange(): void {
    const selected = this.selectedField();
    const idx = this.selectedIndex();
    if (!selected || idx === null) return;
    const next = this.designerFields().map((f, i) => (i === idx ? { ...selected } : f));
    this.commitState(next, this.stepTitles(), idx);
  }

  addOption(): void {
    const selected = this.selectedField();
    if (!selected) return;
    const opts = selected.options || [];
    const count = opts.length + 1;
    this.updateSelectedProp('options', [...opts, { label: `Option ${count}`, value: `opt${count}` }]);
  }

  updateOption(optIdx: number, prop: keyof FormBuilderOption, val: string): void {
    const selected = this.selectedField();
    if (!selected?.options) return;
    const nextOpts = selected.options.map((opt, i) => (i === optIdx ? { ...opt, [prop]: val } : opt));
    this.updateSelectedProp('options', nextOpts);
  }

  deleteOption(optIdx: number): void {
    const selected = this.selectedField();
    if (!selected?.options) return;
    this.updateSelectedProp(
      'options',
      selected.options.filter((_, i) => i !== optIdx)
    );
  }

  addCondition(): void {
    const selected = this.selectedField();
    const targets = this.otherFieldsForSelected();
    if (!selected || targets.length === 0) return;
    const nextRule: FormBuilderCondition = {
      field: targets[0].key,
      operator: 'eq',
      value: '',
      action: 'show',
    };
    this.updateSelectedProp('conditions', [...(selected.conditions ?? []), nextRule]);
  }

  updateCondition<K extends keyof FormBuilderCondition>(
    condIdx: number,
    prop: K,
    value: FormBuilderCondition[K]
  ): void {
    const selected = this.selectedField();
    if (!selected?.conditions) return;
    const nextRules = selected.conditions.map((rule, i) => (i === condIdx ? { ...rule, [prop]: value } : rule));
    this.updateSelectedProp('conditions', nextRules);
  }

  deleteCondition(condIdx: number): void {
    const selected = this.selectedField();
    if (!selected?.conditions) return;
    this.updateSelectedProp(
      'conditions',
      selected.conditions.filter((_, i) => i !== condIdx)
    );
  }

  fillSamplePreview(): void {
    const form = this.previewForm();
    if (!form) return;
    const sample: Record<string, unknown> = {};
    for (const field of this.designerFields()) {
      if (field.type === 'section' || !field.key) continue;
      switch (field.type) {
        case 'email':
          sample[field.key] = 'alex.morgan@company.com';
          break;
        case 'password':
          sample[field.key] = 'Enterprise#2026';
          break;
        case 'number':
        case 'slider':
        case 'range':
          sample[field.key] = Number(field.min ?? 10) + 15;
          break;
        case 'rating':
          sample[field.key] = 4;
          break;
        case 'checkbox':
        case 'switch':
          sample[field.key] = true;
          break;
        case 'select':
        case 'segmented-control':
        case 'autocomplete':
          sample[field.key] = field.options?.[0]?.value ?? 'opt1';
          break;
        case 'multi-select':
          sample[field.key] = field.options?.slice(0, 2).map(o => o.value) ?? [];
          break;
        case 'tag-input':
          sample[field.key] = ['enterprise', 'angular'];
          break;
        case 'date':
          sample[field.key] = '2026-06-15';
          break;
        case 'time':
          sample[field.key] = '09:30';
          break;
        case 'date-range':
          sample[field.key] = { start: '2026-06-01', end: '2026-06-15' };
          break;
        case 'color-picker':
          sample[field.key] = '#08aaa0';
          break;
        case 'textarea':
          sample[field.key] = 'Automated enterprise preview payload.';
          break;
        default:
          sample[field.key] = field.label || 'Sample Value';
      }
    }
    form.resetForm(sample);
  }

  resetPreview(): void {
    this.previewSubmitData.set(null);
    this.previewForm()?.resetForm({});
  }

  async copySchema(): Promise<void> {
    const text = this.exportedCodeText();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        this.copyWithFallback(text);
      }
      this.markCopied();
    } catch {
      try {
        this.copyWithFallback(text);
        this.markCopied();
      } catch {
        this.schemaCopied.set(false);
      }
    }
  }

  downloadSchema(): void {
    if (typeof document === 'undefined') return;
    const content = this.schemaViewMode() === 'json-schema' ? this.jsonSchemaString() : this.schemaJsonString();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = this.schemaViewMode() === 'json-schema' ? 'form-json-schema.json' : 'form-schema.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  openImportModal(): void {
    this.importError.set(null);
    this.importSchemaPopupOpen.set(true);
  }

  importSchema(): void {
    this.importError.set(null);
    try {
      const parsed = JSON.parse(this.importSchemaText);
      let importedFields: FormBuilderField[];

      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (!item?.key || !item?.label) {
            throw new Error('Each field in the schema array must have at least "key" and "label" properties.');
          }
        }
        importedFields = parsed;
      } else if (parsed && typeof parsed === 'object' && 'properties' in parsed) {
        const result = jsonSchemaToFormFields(parsed);
        if (result.fields.length === 0) {
          throw new Error(result.warnings[0] || 'Could not extract any fields from JSON Schema.');
        }
        importedFields = result.fields;
      } else {
        throw new Error('Schema must be a FormBuilderField[] array or a JSON Schema object with "properties".');
      }

      this.activeStepFilter.set('all');
      this.commitState(this.cloneFields(importedFields), {}, importedFields.length > 0 ? 0 : null);
      this.importSchemaPopupOpen.set(false);
      this.importSchemaText = '';
    } catch (err: unknown) {
      this.importError.set(err instanceof Error ? err.message : 'Invalid JSON syntax.');
    }
  }

  onPreviewSubmit(data: Record<string, unknown>): void {
    this.previewSubmitData.set(data);
  }

  private markCopied(): void {
    this.schemaCopied.set(true);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => this.schemaCopied.set(false), 1800);
    }
  }

  private checkSavedDraft(): void {
    if (typeof localStorage === 'undefined' || !this.storageKey()) return;
    try {
      const raw = localStorage.getItem(this.storageKey());
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.fields) && parsed.fields.length > 0) {
        this.pendingDraftPayload = parsed;
        this.pendingDraftCount.set(parsed.fields.length);
        this.pendingDraftAvailable.set(true);
      }
    } catch {
      // Ignore malformed draft
    }
  }

  private persistDraft(fields: FormBuilderField[], stepTitles: Record<number, string>): void {
    if (typeof localStorage === 'undefined' || !this.storageKey()) return;
    if (this.pendingDraftAvailable() && fields.length === 0) return;
    try {
      if (fields.length === 0) {
        localStorage.removeItem(this.storageKey());
      } else {
        localStorage.setItem(this.storageKey(), JSON.stringify({ fields, stepTitles, savedAt: Date.now() }));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  private commitState(
    nextFields: FormBuilderField[],
    nextStepTitles: Record<number, string>,
    nextSelectedIdx: number | null
  ): void {
    this.undoStack.update(stack => [
      ...stack.slice(-29),
      { fields: this.cloneFields(this.designerFields()), stepTitles: { ...this.stepTitles() } },
    ]);
    this.redoStack.set([]);
    this.designerFields.set(nextFields);
    this.stepTitles.set(nextStepTitles);
    this.selectedIndex.set(nextSelectedIdx);
  }

  private cloneFields(fields: FormBuilderField[]): FormBuilderField[] {
    return fields.map(field => this.cloneValue(field));
  }

  private cloneValue<T>(value: T): T {
    return JSON.parse(JSON.stringify(value));
  }

  private copyWithFallback(text: string): void {
    if (typeof document === 'undefined') return;
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(field);
    if (!ok) {
      throw new Error('Clipboard copy failed');
    }
  }
}
