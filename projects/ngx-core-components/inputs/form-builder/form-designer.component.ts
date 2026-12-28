import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DEFAULT_EN_I18N, NGX_CORE_I18N, type NgxCoreI18n, type NgxSupportedLocale } from 'ngx-core-components/i18n';
import { getNgxLocalePreset } from 'ngx-core-components/i18n/locales';
import {
  FormBuilderComponent,
  FormBuilderCondition,
  FormBuilderField,
  FormBuilderOption,
} from './form-builder.component';
import { NGX_FORM_FIELD_REGISTRY } from './form-field-registry';
import {
  ENTERPRISE_TEMPLATES,
  type FormDesignerSnapshot,
  OPTION_FIELD_TYPES,
  PATTERN_PRESETS,
  RANGE_BOUNDS_TYPES,
  TEXT_VALIDATION_TYPES,
  TOOLBOX_GROUPS,
  type ToolboxGroup,
} from './form-designer.presets';
import {
  buildAngularCodeString,
  buildJsonSchemaString,
  buildReactiveFormCodeString,
  buildSamplePreviewPayload,
  copyDesignerText,
  getFormFieldIcon,
} from './form-designer.codegen';
import {
  type DesignerDraftPayload,
  applyFieldPropUpdate,
  buildNextRule,
  cloneFields,
  compactStepRemoval,
  computeSchemaWarnings,
  createNextOption,
  createToolboxField,
  duplicateDesignerField,
  parseSchemaImport,
  readStorageDraft,
  writeStorageDraft,
} from './form-designer.state.util';

export type { FormDesignerSnapshot } from './form-designer.presets';

@Component({
  selector: 'ngx-form-designer',
  standalone: true,
  imports: [CommonModule, FormsModule, FormBuilderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './form-designer.component.html',
  styleUrl: './form-designer.component.scss',
})
export class FormDesignerComponent {
  private static nextSnapshotId = 0;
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
  private pendingDraftPayload: DesignerDraftPayload | null = null;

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
    return [...new Set([...fieldSteps, ...titleSteps, 0])].sort((a, b) => a - b);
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

  readonly schemaWarnings = computed(() => computeSchemaWarnings(this.designerFields(), this.hostI18n.formBuilder));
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
  jsonSchemaString = computed(() => buildJsonSchemaString(this.designerFields()));
  angularCodeString = computed(() => buildAngularCodeString(this.schemaJsonString()));
  reactiveFormCodeString = computed(() => buildReactiveFormCodeString(this.designerFields()));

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
    const saved = readStorageDraft(this.storageKey());
    if (saved) {
      this.pendingDraftPayload = saved;
      this.pendingDraftCount.set(saved.fields.length);
      this.pendingDraftAvailable.set(true);
    }

    effect(() => {
      const seed = this.initialFields();
      if (!this.seededInitial && seed.length > 0 && this.designerFields().length === 0) {
        this.seededInitial = true;
        this.pendingDraftAvailable.set(false);
        this.designerFields.set(cloneFields(seed));
      }
    });

    effect(() => {
      const fields = this.designerFields();
      const titles = this.stepTitles();
      this.schemaChange.emit(fields);
      writeStorageDraft(this.storageKey(), fields, titles, this.pendingDraftAvailable());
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
    return getFormFieldIcon(type);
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
    const newField = createToolboxField(template, this.designerFields(), this.activeStepFilter());
    const next = [...this.designerFields(), newField];
    this.commitState(next, this.stepTitles(), next.length - 1);
  }

  applyTemplate(templateId: string): void {
    const found = this.templates.find(tpl => tpl.id === templateId);
    if (!found) return;
    this.activeStepFilter.set('all');
    this.pendingDraftAvailable.set(false);
    this.commitState(cloneFields(found.fields), { ...(found.stepTitles ?? {}) }, 0);
    this.selectedTemplateId.set('');
  }

  addStep(): void {
    const nextStep = Math.max(...this.availableSteps(), 0) + 1;
    const nextTitles = { ...this.stepTitles(), [nextStep]: `Step ${nextStep + 1}` };
    this.commitState(cloneFields(this.designerFields()), nextTitles, this.selectedIndex());
    this.activeStepFilter.set(nextStep);
  }

  renameStep(step: number, title: string): void {
    this.stepTitles.set({ ...this.stepTitles(), [step]: title });
  }

  removeStep(step: number): void {
    const compacted = compactStepRemoval(this.designerFields(), this.stepTitles(), step);
    this.activeStepFilter.set('all');
    this.commitState(compacted.fields, compacted.stepTitles, this.selectedIndex());
  }

  undo(): void {
    const stack = this.undoStack();
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1];
    this.undoStack.set(stack.slice(0, -1));
    this.redoStack.update(r => [
      ...r,
      { fields: cloneFields(this.designerFields()), stepTitles: { ...this.stepTitles() } },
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
      { fields: cloneFields(this.designerFields()), stepTitles: { ...this.stepTitles() } },
    ]);
    this.designerFields.set(next.fields);
    this.stepTitles.set(next.stepTitles);
    this.selectedIndex.set(next.fields.length > 0 ? 0 : null);
  }

  saveSnapshot(): void {
    const fields = this.designerFields();
    if (fields.length === 0) return;
    const snap: FormDesignerSnapshot = {
      id: `${Date.now()}-${FormDesignerComponent.nextSnapshotId++}`,
      name: this.snapshotName().trim() || `Snapshot ${this.snapshots().length + 1}`,
      createdAt: new Date().toISOString(),
      fields: cloneFields(fields),
      stepTitles: { ...this.stepTitles() },
    };
    this.snapshots.update(list => [snap, ...list]);
    this.snapshotName.set('');
  }

  restoreSnapshot(id: string): void {
    const snap = this.snapshots().find(s => s.id === id);
    if (!snap) return;
    this.activeStepFilter.set('all');
    this.commitState(cloneFields(snap.fields), { ...snap.stepTitles }, snap.fields.length > 0 ? 0 : null);
  }

  deleteSnapshot(id: string): void {
    this.snapshots.update(list => list.filter(s => s.id !== id));
  }

  restoreDraft(): void {
    if (!this.pendingDraftPayload) return;
    this.commitState(
      cloneFields(this.pendingDraftPayload.fields),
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
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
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
    if (this.draggingIndex() !== null && this.draggingIndex() !== idx) this.dragOverIndex.set(idx);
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
    const copy = duplicateDesignerField(source, fields);
    this.commitState([...fields.slice(0, idx + 1), copy, ...fields.slice(idx + 1)], this.stepTitles(), idx + 1);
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
    const nextSel =
      currentSel === idx
        ? next.length > 0
          ? Math.min(idx, next.length - 1)
          : null
        : currentSel !== null && currentSel > idx
          ? currentSel - 1
          : currentSel;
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
    const updated = applyFieldPropUpdate(current, prop, value);
    this.commitState(
      fields.map((f, i) => (i === idx ? updated : f)),
      this.stepTitles(),
      idx
    );
  }

  updateSelectedStep(stepOneBased: number): void {
    const nextStep = Math.max(1, Number(stepOneBased) || 1) - 1;
    this.updateSelectedProp('formStep', nextStep);
    if (this.activeStepFilter() !== 'all') this.activeStepFilter.set(nextStep);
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

  addOption(): void {
    const selected = this.selectedField();
    if (selected) this.updateSelectedProp('options', createNextOption(selected.options));
  }

  updateOption(optIdx: number, prop: keyof FormBuilderOption, val: string): void {
    const selected = this.selectedField();
    if (!selected?.options) return;
    this.updateSelectedProp(
      'options',
      selected.options.map((opt, i) => (i === optIdx ? { ...opt, [prop]: val } : opt))
    );
  }

  deleteOption(optIdx: number): void {
    const selected = this.selectedField();
    if (selected?.options)
      this.updateSelectedProp(
        'options',
        selected.options.filter((_, i) => i !== optIdx)
      );
  }

  addCondition(): void {
    const selected = this.selectedField();
    const targets = this.otherFieldsForSelected();
    if (selected && targets.length > 0) {
      this.updateSelectedProp('conditions', [...(selected.conditions ?? []), buildNextRule(targets)]);
    }
  }

  updateCondition<K extends keyof FormBuilderCondition>(
    condIdx: number,
    prop: K,
    value: FormBuilderCondition[K]
  ): void {
    const selected = this.selectedField();
    if (!selected?.conditions) return;
    this.updateSelectedProp(
      'conditions',
      selected.conditions.map((rule, i) => (i === condIdx ? { ...rule, [prop]: value } : rule))
    );
  }

  deleteCondition(condIdx: number): void {
    const selected = this.selectedField();
    if (selected?.conditions)
      this.updateSelectedProp(
        'conditions',
        selected.conditions.filter((_, i) => i !== condIdx)
      );
  }

  fillSamplePreview(): void {
    this.previewForm()?.resetForm(buildSamplePreviewPayload(this.designerFields()));
  }

  resetPreview(): void {
    this.previewSubmitData.set(null);
    this.previewForm()?.resetForm({});
  }

  async copySchema(): Promise<void> {
    const ok = await copyDesignerText(this.exportedCodeText());
    this.schemaCopied.set(ok);
    if (ok && typeof window !== 'undefined') {
      window.setTimeout(() => this.schemaCopied.set(false), 1800);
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

  downloadJsonSchema(): void {
    if (typeof document === 'undefined') return;
    const blob = new Blob([this.jsonSchemaString()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'form-json-schema.json';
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
      const importedFields = parseSchemaImport(this.importSchemaText);
      this.activeStepFilter.set('all');
      this.commitState(cloneFields(importedFields), {}, importedFields.length > 0 ? 0 : null);
      this.importSchemaPopupOpen.set(false);
      this.importSchemaText = '';
    } catch (err: unknown) {
      this.importError.set(err instanceof Error ? err.message : 'Invalid JSON syntax.');
    }
  }

  onPreviewSubmit(data: Record<string, unknown>): void {
    this.previewSubmitData.set(data);
  }

  private commitState(
    nextFields: FormBuilderField[],
    nextStepTitles: Record<number, string>,
    nextSelectedIdx: number | null
  ): void {
    this.undoStack.update(stack => [
      ...stack.slice(-29),
      { fields: cloneFields(this.designerFields()), stepTitles: { ...this.stepTitles() } },
    ]);
    this.redoStack.set([]);
    this.designerFields.set(nextFields);
    this.stepTitles.set(nextStepTitles);
    this.selectedIndex.set(nextSelectedIdx);
  }
}
