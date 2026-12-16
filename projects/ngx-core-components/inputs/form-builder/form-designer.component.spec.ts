import { TestBed } from '@angular/core/testing';
import { FormDesignerComponent } from './form-designer.component';

describe('FormDesignerComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [FormDesignerComponent],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('adds fields via toolbox click, generates unique keys, and supports undo/redo', () => {
    const fixture = TestBed.createComponent(FormDesignerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const textTemplate = component.toolboxFields.find(f => f.type === 'text')!;
    component.addFieldFromToolbox(textTemplate);
    component.addFieldFromToolbox(textTemplate);

    expect(component.designerFields().length).toBe(2);
    expect(component.designerFields()[0].key).toBe('text_1');
    expect(component.designerFields()[1].key).toBe('text_2');
    expect(component.selectedIndex()).toBe(1);
    expect(component.canUndo()).toBeTrue();

    component.undo();
    expect(component.designerFields().length).toBe(1);
    expect(component.canRedo()).toBeTrue();

    component.redo();
    expect(component.designerFields().length).toBe(2);
  });

  it('loads enterprise templates, manages named steps, and duplicates/reorders fields', () => {
    const fixture = TestBed.createComponent(FormDesignerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.applyTemplate('employee-onboarding');
    expect(component.designerFields().length).toBe(9);
    expect(component.availableSteps()).toEqual([0, 1]);
    expect(component.stepDisplayName(0, 0)).toBe('1. Applicant Info');

    component.addStep();
    expect(component.availableSteps()).toEqual([0, 1, 2]);
    component.renameStep(2, 'Review');
    expect(component.stepDisplayName(2, 2)).toBe('3. Review');
    component.removeStep(2);
    expect(component.availableSteps()).toEqual([0, 1]);

    component.activeStepFilter.set('all');
    component.duplicateField(0);
    expect(component.designerFields().length).toBe(10);
    expect(component.designerFields()[1].key).toBe('sec_1_copy');

    component.moveField(1, 1);
    expect(component.designerFields()[2].key).toBe('sec_1_copy');
  });

  it('updates properties, validation presets, options, conditions, and detects cycles', () => {
    const fixture = TestBed.createComponent(FormDesignerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const selectTemplate = component.toolboxFields.find(f => f.type === 'multi-select')!;
    const textTemplate = component.toolboxFields.find(f => f.type === 'text')!;
    component.addFieldFromToolbox(selectTemplate);
    component.addFieldFromToolbox(textTemplate);

    component.selectFieldAt(1);
    component.updateSelectedProp('colSpan', 6);
    component.updateSelectedStep(2);
    component.applyPatternPreset('^https?:\\/\\/.+');
    expect(component.selectedField()?.colSpan).toBe(6);
    expect(component.selectedField()?.formStep).toBe(1);
    expect(component.selectedField()?.pattern).toBe('^https?:\\/\\/.+');

    component.updateSelectedProp('key', component.designerFields()[0].key);
    expect(component.schemaWarnings().some(w => w.includes('Duplicate form field key'))).toBeTrue();

    component.updateSelectedProp('key', 'website');
    component.addCondition();
    expect(component.selectedField()?.conditions?.length).toBe(1);
    component.updateCondition(0, 'action', 'hide');
    expect(component.selectedField()?.conditions?.[0].action).toBe('hide');
    component.deleteCondition(0);
    expect(component.selectedField()?.conditions?.length).toBe(0);

    component.selectFieldAt(0);
    component.addOption();
    expect(component.selectedField()?.options?.length).toBe(4);
    component.deleteOption(3);
    expect(component.selectedField()?.options?.length).toBe(3);
  });

  it('supports snapshots, draft persistence, inline label edit, and keyboard shortcuts', () => {
    const fixture = TestBed.createComponent(FormDesignerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const textTemplate = component.toolboxFields.find(f => f.type === 'text')!;
    component.addFieldFromToolbox(textTemplate);
    component.snapshotName.set('v1 Draft');
    component.saveSnapshot();
    expect(component.snapshots().length).toBe(1);

    component.startInlineLabelEdit(0, 'Short Text 1');
    component.inlineLabelText.set('Company Name');
    component.commitInlineLabel(0);
    expect(component.designerFields()[0].label).toBe('Company Name');

    // Keyboard duplicate (Ctrl+D)
    component.onDesignerKeydown(new KeyboardEvent('keydown', { key: 'd', ctrlKey: true }));
    expect(component.designerFields().length).toBe(2);

    // Restore snapshot back to 1 field
    component.restoreSnapshot(component.snapshots()[0].id);
    expect(component.designerFields().length).toBe(1);
    expect(component.designerFields()[0].label).toBe('Short Text 1');
  });

  it('exports JSON Schema 2020-12, Reactive FormGroup TS, and runs sample preview + rule debugger', () => {
    const fixture = TestBed.createComponent(FormDesignerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.applyTemplate('support-ticket');
    component.activeTab.set('preview');
    fixture.detectChanges();

    component.fillSamplePreview();
    fixture.detectChanges();
    expect(component.previewLiveValue()['subject']).toBe('Issue Summary');
    expect(component.liveRuleStatuses().length).toBe(1);

    component.previewLocale.set('ar');
    expect(component.previewI18n().dir).toBe('rtl');

    const jsonSchema = JSON.parse(component.jsonSchemaString());
    expect(jsonSchema.$schema).toContain('2020-12');
    expect(jsonSchema.required).toContain('subject');
    expect(component.reactiveFormCodeString()).toContain('new FormGroup');
    expect(component.angularCodeString()).toContain('FormBuilderComponent');

    component.onPreviewSubmit({ subject: 'Outage' });
    expect(component.previewSubmitData()).toEqual({ subject: 'Outage' });

    component.clearAll();
    expect(component.designerFields().length).toBe(0);
    component.undo();
    expect(component.designerFields().length).toBe(5);
  });

  it('preserves localStorage draft until restored or dismissed, coerces numeric defaults, and guards Delete in preview', () => {
    localStorage.setItem(
      'ngx-form-designer-draft',
      JSON.stringify({ fields: [{ key: 'age', label: 'Age', type: 'number', value: 25 }], stepTitles: {} })
    );

    const fixture = TestBed.createComponent(FormDesignerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.pendingDraftAvailable()).toBeTrue();
    expect(localStorage.getItem('ngx-form-designer-draft')).not.toBeNull();

    component.restoreDraft();
    expect(component.designerFields().length).toBe(1);
    component.selectFieldAt(0);
    component.updateSelectedProp('value', '42');
    expect(component.selectedField()?.value).toBe(42);

    // Delete key should be ignored outside properties tab
    component.activeTab.set('preview');
    component.onDesignerKeydown(new KeyboardEvent('keydown', { key: 'Delete' }));
    expect(component.designerFields().length).toBe(1);
  });

  it('imports JSON Schema Draft 2020-12 objects into FormBuilderField arrays', () => {
    const fixture = TestBed.createComponent(FormDesignerComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.importSchemaText = JSON.stringify({
      type: 'object',
      required: ['workEmail'],
      properties: {
        workEmail: { type: 'string', format: 'email', title: 'Work Email' },
        seats: { type: 'integer', minimum: 1, maximum: 500 },
        plan: { type: 'string', enum: ['starter', 'enterprise'] },
        dependents: {
          type: 'array',
          items: { type: 'object', properties: { fullName: { type: 'string', title: 'Full Name' } } },
        },
      },
    });
    component.importSchema();

    const fields = component.designerFields();
    expect(fields.length).toBe(4);
    expect(fields[0].type).toBe('email');
    expect(fields[0].required).toBeTrue();
    expect(fields[1].type).toBe('number');
    expect(fields[2].type).toBe('select');
    expect(fields[3].type).toBe('repeater');
  });
});
