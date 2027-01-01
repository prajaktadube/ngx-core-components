/*
 * Public API Surface — secondary entry point: ngx-core-components/inputs
 */

// Text input
export { TextBoxComponent } from './textbox/textbox.component';

// Checkbox — with ControlValueAccessor
export { CheckboxComponent } from './checkbox/checkbox.component';

// Radio Group — with ControlValueAccessor
export { RadioGroupComponent } from './radio/radio-group.component';
export type { RadioOption } from './radio/radio-group.component';

// Dropdown / Select
export { DropdownComponent } from './dropdown/dropdown.component';
export type { DropdownOption } from './dropdown/dropdown.component';

// DropDownTree (Hierarchical Select)
export { DropDownTreeComponent } from './dropdown-tree/dropdown-tree.component';
export type { DropDownTreeNode } from './dropdown-tree/dropdown-tree.component';

// Multi-Column ComboBox
export { MultiColumnComboBoxComponent } from './multi-column-combobox/multi-column-combobox.component';
export type { ComboBoxColumn } from './multi-column-combobox/multi-column-combobox.component';

// Multi-select with chips/tags
export { MultiSelectComponent } from './multi-select/multi-select.component';

// Autocomplete — with ControlValueAccessor
export { AutocompleteComponent } from './autocomplete/autocomplete.component';

// Date Picker
export { DatePickerComponent } from './date-picker/date-picker.component';

// DateTime Picker
export { DateTimePickerComponent } from './date-time-picker/date-time-picker.component';

// Slider
export { SliderComponent } from './slider/slider.component';

// Switch / Toggle
export { SwitchComponent } from './switch/switch.component';

// Star Rating
export { RatingComponent } from './rating/rating.component';

// Numeric TextBox
export { NumericTextBoxComponent } from './numeric-textbox/numeric-textbox.component';

// Textarea
export { TextareaComponent } from './textarea/textarea.component';

// Color Picker
export { ColorPickerComponent } from './color-picker/color-picker.component';

// Time Picker
export { TimePickerComponent } from './time-picker/time-picker.component';

// Date Range Picker
export { DateRangePickerComponent } from './date-range-picker/date-range-picker.component';

// File Upload
export { FileUploadComponent } from './file-upload/file-upload.component';
export type { UploadFileItem } from './file-upload/file-upload.component';

// Tag Input
export { TagInputComponent } from './tag-input/tag-input.component';

// File Preview
export { FilePreviewComponent } from './file-preview/file-preview.component';
export type { PreviewFileItem } from './file-preview/file-preview.component';

// Segmented Control Selector
export { SegmentedControlComponent } from './segmented-control/segmented-control.component';
export type { SegmentedOption } from './segmented-control/segmented-control.component';

// Dynamic Form Builder & Designer
export { FormBuilderComponent } from './form-builder/form-builder.component';
export type { FormBuilderField, FormBuilderOption, FormBuilderCondition } from './form-builder/form-builder.component';
export { FormDesignerComponent } from './form-builder/form-designer.component';
export type { FormDesignerSnapshot } from './form-builder/form-designer.component';
export {
  NGX_FORM_FIELD_CONTEXT,
  NGX_FORM_FIELD_REGISTRY,
  provideNgxFormFields,
} from './form-builder/form-field-registry';
export type { NgxFormFieldContext, NgxFormFieldRegistryEntry } from './form-builder/form-field-registry';
export { evaluateFormFormula } from './form-builder/form-formula.util';
export { jsonSchemaToFormFields, formFieldsToJsonSchema } from './form-builder/json-schema.util';

// Signature Pad
export { SignaturePadComponent } from './signature-pad/signature-pad.component';

// Reactive Validation & Form Error Services
export {
  NgxFormErrorService,
  DEFAULT_FORM_ERROR_MESSAGES,
  NGX_FORM_ERROR_MESSAGES,
} from './services/form-error.service';
export type { FormErrorMessages } from './services/form-error.service';
export { NgxFormErrorPipe } from './pipes/form-error.pipe';

// Pattern Masking Directive & Utilities
export { NgxMaskDirective } from './directives/mask.directive';
export { applyMask, getPresetMask, unmaskValue } from './utils/mask.util';
export type { MaskResult } from './utils/mask.util';
export type { DatePreset } from './date-picker/date-picker.component';

// Enterprise Input Primitives
export { MaskedInputComponent } from './masked-input/masked-input.component';
export type { MaskedInputPreset } from './masked-input/masked-input.component';
export { OtpInputComponent } from './otp-input/otp-input.component';
export { MarkdownEditorComponent, renderSafeMarkdown } from './markdown-editor/markdown-editor.component';
export type { MarkdownEditorMode } from './markdown-editor/markdown-editor.component';
export { RichTextEditorComponent } from './rich-text-editor/rich-text-editor.component';
export { sanitizeRichHtml, htmlToMarkdown, htmlToDocJson } from './rich-text-editor/rich-text-editor.util';
export type {
  RichTextMention,
  RichTextDocNode,
  RichTextAiCommand,
  RichTextAiActionEvent,
  RichTextEditorMode,
} from './rich-text-editor/rich-text-editor.util';
export { TransferListComponent } from './transfer-list/transfer-list.component';
export type { TransferListItem } from './transfer-list/transfer-list.component';
export { CurrencyInputComponent } from './currency-input/currency-input.component';
export { PhoneInputComponent, DEFAULT_PHONE_COUNTRIES } from './phone-input/phone-input.component';
export type { PhoneCountryCode } from './phone-input/phone-input.component';
export { InlineEditComponent } from './inline-edit/inline-edit.component';

// Visual Query / Rule Builder — SQL, MongoDB, OData, and JSON-Logic
export { QueryBuilderComponent } from './query-builder/query-builder.component';
export type { QueryExportFormat } from './query-builder/query-builder.component';
export {
  QUERY_AST_VERSION,
  QUERY_OPERATORS_BY_TYPE,
  queryToSql,
  queryToSqlParameterized,
  queryToMongo,
  queryToOData,
  queryToJsonLogic,
  validateQueryAst,
  migrateQueryAst,
  createEmptyRule,
  createEmptyGroup,
} from './query-builder/query-builder.util';
export type {
  QueryFieldType,
  QueryCombinator,
  QueryOperator,
  QueryFieldOption,
  QueryFieldDef,
  QueryRule,
  QueryGroup,
  SqlDialect,
  ParameterizedSqlQuery,
  QueryValidationIssue,
  QueryValidationResult,
} from './query-builder/query-builder.util';
