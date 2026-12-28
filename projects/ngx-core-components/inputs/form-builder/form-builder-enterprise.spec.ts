import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilderComponent, type FormBuilderField } from './form-builder.component';
import { formFieldsToJsonSchema, jsonSchemaToFormFields } from './json-schema.util';

describe('FormBuilder Enterprise Features', () => {
  const fields: FormBuilderField[] = [
    { key: 'needsTaxId', label: 'Business Account', type: 'checkbox', value: false },
    {
      key: 'taxId',
      label: 'Tax ID',
      type: 'text',
      conditions: [{ field: 'needsTaxId', operator: 'isTrue', action: 'require' }],
    },
    { key: 'notes', label: 'Notes', type: 'rich-text', colSpan: 12 },
    {
      key: 'items',
      label: 'Line Items',
      type: 'repeater',
      itemFields: [
        { key: 'name', label: 'Item', type: 'text', required: true },
        { key: 'price', label: 'Price', type: 'number' },
      ],
    },
    { key: 'email', label: 'Email', type: 'email', required: true },
  ];

  it('round-trips FormBuilderField[] through JSON Schema export and import', () => {
    const schema = formFieldsToJsonSchema(fields, 'Invoice Form');
    expect(schema['type']).toBe('object');
    expect(schema['title']).toBe('Invoice Form');
    expect((schema['required'] as string[]) ?? []).toContain('email');

    const { fields: imported } = jsonSchemaToFormFields(schema);
    expect(imported.some(f => f.key === 'email' && f.type === 'email' && f.required)).toBeTrue();
    expect(imported.some(f => f.key === 'items' && f.type === 'repeater')).toBeTrue();
    expect(imported.some(f => f.key === 'needsTaxId' && f.type === 'checkbox')).toBeTrue();
  });

  it('evaluates conditional require/optional rules and autosaves/resumes drafts', async () => {
    const key = 'fb-enterprise-' + Date.now();
    await TestBed.configureTestingModule({
      imports: [FormBuilderComponent],
    }).compileComponents();

    const fixture: ComponentFixture<FormBuilderComponent> = TestBed.createComponent(FormBuilderComponent);
    fixture.componentRef.setInput('fields', fields);
    fixture.componentRef.setInput('draftKey', key);
    fixture.componentRef.setInput('autosaveDraft', true);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    const taxField = fields[1];

    expect(comp.isFieldRequired(taxField)).toBeFalse();
    comp.updateValue('needsTaxId', true);
    expect(comp.isFieldRequired(taxField)).toBeTrue();

    // Draft saved to localStorage
    expect(localStorage.getItem(`ngx-form-draft:${key}`)).toContain('"needsTaxId":true');

    // Rich-text field renders
    expect(fixture.nativeElement.querySelector('ngx-rich-text-editor')).not.toBeNull();

    // Clear draft removes storage key
    comp.clearDraft();
    expect(localStorage.getItem(`ngx-form-draft:${key}`)).toBeNull();
  });
});
