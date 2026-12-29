import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CatalogExplorerItem, DemoCatalogExplorerComponent } from '../../shared/demo-catalog-explorer.component';
import {
  TextBoxComponent,
  DropdownComponent,
  DropDownTreeComponent,
  MultiColumnComboBoxComponent,
  DatePickerComponent,
  DateTimePickerComponent,
  MultiSelectComponent,
  CheckboxComponent,
  RadioGroupComponent,
  AutocompleteComponent,
  DropdownOption,
  DropDownTreeNode,
  ComboBoxColumn,
  RadioOption,
} from 'ngx-core-components';
import {
  SliderComponent,
  SwitchComponent,
  RatingComponent,
  NumericTextBoxComponent,
  TextareaComponent,
  ColorPickerComponent,
  TimePickerComponent,
  DateRangePickerComponent,
  FileUploadComponent,
  FormDesignerComponent,
  MaskedInputComponent,
  OtpInputComponent,
  MarkdownEditorComponent,
  RichTextEditorComponent,
  type RichTextAiActionEvent,
  TransferListComponent,
  TransferListItem,
  CurrencyInputComponent,
  PhoneInputComponent,
  InlineEditComponent,
} from 'ngx-core-components/inputs';
import { AIFormCopilotComponent } from 'ngx-core-components/ai';

interface ApiRow {
  name: string;
  type: string;
  default: string;
  description: string;
}

@Component({
  selector: 'app-inputs-demo',
  standalone: true,
  imports: [
    TextBoxComponent,
    DropdownComponent,
    DropDownTreeComponent,
    MultiColumnComboBoxComponent,
    DatePickerComponent,
    DateTimePickerComponent,
    MultiSelectComponent,
    CheckboxComponent,
    RadioGroupComponent,
    AutocompleteComponent,
    SliderComponent,
    SwitchComponent,
    RatingComponent,
    NumericTextBoxComponent,
    TextareaComponent,
    ColorPickerComponent,
    TimePickerComponent,
    DateRangePickerComponent,
    FileUploadComponent,
    FormDesignerComponent,
    MaskedInputComponent,
    OtpInputComponent,
    MarkdownEditorComponent,
    RichTextEditorComponent,
    TransferListComponent,
    CurrencyInputComponent,
    PhoneInputComponent,
    InlineEditComponent,
    AIFormCopilotComponent,
    DemoCatalogExplorerComponent,
  ],
  template: `
    <div class="demo-page">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-header-text">
          <h1>Input Components</h1>
          <p>
            Form input components that follow unidirectional data flow — they emit events, the parent owns state. No
            FormsModule required. All fully styled with CSS custom properties.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-green">Standalone</span>
          <span class="badge badge-blue">Signal-based</span>
          <span class="badge badge-purple">No FormsModule</span>
        </div>
      </div>

      <!-- KENDO-STYLE CATEGORIZED INPUT EXPLORER -->
      <app-demo-catalog-explorer
        title="Input Components"
        placeholder="Search 24+ inputs or selectors..."
        [items]="inputCatalog"
        [activeId]="activeTab()"
        (activeChange)="selectTab($event)"
      />

      <!-- ===== TEXTBOX ===== -->
      @if (activeTab() === 'TextBox') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Default States</div>
              <div class="input-stack">
                <ngx-textbox
                  [value]="textValue()"
                  label="Full Name"
                  placeholder="Enter your name"
                  hint="Your full legal name"
                  (valueChange)="textValue.set($event)"
                />
                <ngx-textbox
                  [value]="emailValue()"
                  label="Email"
                  type="email"
                  placeholder="user@example.com"
                  [error]="emailError()"
                  (valueChange)="onEmailChange($event)"
                />
                <ngx-textbox value="John Smith" label="Read Only" [readonly]="true" />
                <ngx-textbox value="" label="Disabled" [disabled]="true" placeholder="Cannot type here" />
              </div>
              <div class="value-display">text: "{{ textValue() }}" · email: "{{ emailValue() }}"</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Input Types</div>
              <div class="input-stack">
                <ngx-textbox
                  value=""
                  label="Password with Toggle"
                  type="password"
                  placeholder="Enter password"
                  [passwordToggle]="true"
                />
                <ngx-textbox value="" label="Number" type="number" placeholder="0" />
                <ngx-textbox value="" label="Tel" type="tel" placeholder="+1 (555) 000-0000" />
                <ngx-textbox value="" label="URL" type="url" placeholder="https://example.com" />
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ textboxCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of textboxApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="section-label">CSS Custom Properties</div>
          <div class="api-table-wrap">
            <table class="api-table">
              <thead>
                <tr>
                  <th>Variable</th>
                  <th>Default</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (row of inputCssVars; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== DROPDOWN TREE ===== -->
      @if (activeTab() === 'DropDownTree') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Single Select</div>
              <ngx-dropdown-tree
                label="Category"
                placeholder="Select a category..."
                [nodes]="categoryTree"
                [value]="selectedTreeCategory()"
                (valueChange)="selectedTreeCategory.set($event)"
              />
              <div class="value-display">Selected ID: {{ selectedTreeCategory() || '—' }}</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Multi-Select Chips</div>
              <ngx-dropdown-tree
                label="Categories"
                placeholder="Pick categories..."
                [nodes]="categoryTree"
                [multiple]="true"
                [value]="selectedTreeCategories()"
                (valueChange)="onTreeCategoriesChange($event)"
              />
              <div class="value-display">Selected: {{ selectedTreeCategories().join(', ') || '—' }}</div>
            </div>
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ dropDownTreeCode }}</pre>
        </div>
      }

      <!-- ===== MULTI-COLUMN COMBOBOX ===== -->
      @if (activeTab() === 'MultiColumnComboBox') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Tabular Contact Lookup</div>
              <ngx-multi-column-combobox
                label="Account Owner"
                placeholder="Search name, role, or city..."
                [data]="comboContacts"
                [columns]="comboColumns"
                textField="name"
                valueField="id"
                [value]="selectedComboContact()"
                (valueChange)="selectedComboContact.set($event)"
              />
              <div class="value-display">Selected ID: {{ selectedComboContact() || '—' }}</div>
            </div>
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ multiColumnComboCode }}</pre>
        </div>
      }

      <!-- ===== DROPDOWN ===== -->
      @if (activeTab() === 'Dropdown') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Standard Dropdown</div>
              <div class="input-stack">
                <ngx-dropdown
                  [options]="countries"
                  [value]="selectedCountry()"
                  label="Country"
                  placeholder="Select a country..."
                  (valueChange)="selectedCountry.set($event)"
                />
                <ngx-dropdown
                  [options]="countries"
                  [value]="filteredCountry()"
                  label="Filterable"
                  placeholder="Search and select..."
                  [filterable]="true"
                  (valueChange)="filteredCountry.set($event)"
                />
                <ngx-dropdown [options]="countries" value="us" label="Disabled" [disabled]="true" />
              </div>
              <div class="value-display">Selected: "{{ selectedLabel() }}"</div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ dropdownCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of dropdownApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== DATE PICKER ===== -->
      @if (activeTab() === 'DatePicker') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Date Selection</div>
              <div class="input-stack">
                <ngx-date-picker
                  [value]="selectedDate()"
                  label="Event Date"
                  placeholder="Pick a date..."
                  (valueChange)="selectedDate.set($event)"
                />
                <ngx-date-picker
                  [value]="null"
                  label="Disabled DatePicker"
                  [disabled]="true"
                  placeholder="Cannot open"
                />
              </div>
              <div class="value-display">Selected: "{{ selectedDate() ? formatDate(selectedDate()!) : 'none' }}"</div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ datePickerCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of datePickerApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== MULTISELECT ===== -->
      @if (activeTab() === 'MultiSelect') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Multi-item Selection</div>
              <div class="input-stack">
                <ngx-multi-select
                  [options]="skills"
                  [values]="selectedSkills()"
                  label="Skills"
                  placeholder="Select skills..."
                  (valuesChange)="selectedSkills.set($event)"
                />
                <ngx-multi-select
                  [options]="skills"
                  [values]="filteredSkills()"
                  label="Filterable + Max 3 Tags"
                  placeholder="Search skills..."
                  [filterable]="true"
                  [maxTags]="3"
                  (valuesChange)="filteredSkills.set($event)"
                />
              </div>
              <div class="value-display">
                Selected: {{ selectedSkills().length }} item(s) — {{ selectedSkillLabels() }}
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ multiSelectCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of multiSelectApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== CHECKBOX ===== -->
      @if (activeTab() === 'Checkbox') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Basic Checkboxes</div>
              <div class="input-stack">
                <ngx-checkbox
                  label="Accept terms and conditions"
                  [checked]="termsChecked()"
                  (checkedChange)="termsChecked.set($event)"
                />
                <ngx-checkbox
                  label="Subscribe to newsletter"
                  [checked]="newsletterChecked()"
                  (checkedChange)="newsletterChecked.set($event)"
                />
                <ngx-checkbox label="Disabled (checked)" [checked]="true" [disabled]="true" />
                <ngx-checkbox label="Disabled (unchecked)" [checked]="false" [disabled]="true" />
              </div>
              <div class="value-display">Terms: {{ termsChecked() }} · Newsletter: {{ newsletterChecked() }}</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Enterprise Validation States</div>
              <div class="input-stack">
                <ngx-checkbox
                  label="Validated Checkbox"
                  [checked]="true"
                  status="success"
                  hint="User has verified this option"
                />
                <ngx-checkbox
                  label="Check this value again"
                  [checked]="false"
                  status="warning"
                  hint="Requires secondary authorization"
                />
                <ngx-checkbox
                  label="I confirm this action"
                  [checked]="false"
                  status="error"
                  error="You must accept before continuing"
                />
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ checkboxCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of checkboxApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== RADIO ===== -->
      @if (activeTab() === 'Radio') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Plan Selection</div>
              <ngx-radio-group
                label="Choose your plan"
                [options]="planOptions"
                [value]="selectedPlan()"
                (valueChange)="selectedPlan.set($any($event))"
              />
              <div class="value-display">Selected: {{ selectedPlan() }}</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Inline Layout</div>
              <ngx-radio-group
                label="Priority"
                [options]="priorityOptions"
                [value]="selectedPriority()"
                [inline]="true"
                (valueChange)="selectedPriority.set($any($event))"
              />
              <div class="value-display">Priority: {{ selectedPriority() }}</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Enterprise Validation States</div>
              <div class="input-stack">
                <ngx-radio-group
                  label="Server Tier"
                  [options]="planOptions"
                  value="pro"
                  status="success"
                  hint="Perfect choice for production workloads"
                />
                <ngx-radio-group
                  label="Required Approval"
                  [options]="priorityOptions"
                  value=""
                  status="error"
                  error="Priority level must be selected"
                />
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ radioCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of radioApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== AUTOCOMPLETE ===== -->
      @if (activeTab() === 'Autocomplete') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Framework Search</div>
              <ngx-autocomplete
                label="Framework"
                placeholder="Type to search..."
                [options]="frameworkOptions"
                (valueChange)="selectedFramework.set($any($event))"
              />
              <div class="value-display">Selected: {{ selectedFramework() }}</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Min-length = 2</div>
              <ngx-autocomplete
                label="Country"
                placeholder="Type 2+ characters..."
                [options]="countryOptions"
                [minLength]="2"
                (valueChange)="selectedAcCountry.set($any($event))"
              />
              <div class="value-display">Selected: {{ selectedAcCountry() }}</div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ autocompleteCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of autocompleteApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== SLIDER ===== -->
      @if (activeTab() === 'Slider') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Single Value Slider</div>
              <ngx-slider
                label="Volume"
                [min]="0"
                [max]="100"
                [step]="1"
                [initialValue]="40"
                [showTicks]="true"
                (valueChange)="sliderValue.set($event)"
              />
              <div class="value-display">Volume: {{ sliderValue() }}</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Range Slider</div>
              <ngx-slider
                label="Price Range"
                [min]="0"
                [max]="1000"
                [step]="10"
                [range]="true"
                [initialLow]="200"
                [initialHigh]="750"
                [showValue]="true"
                [showTicks]="true"
                (rangeChange)="priceRange.set($event)"
              />
              <div class="value-display">Range: {{ priceRange()[0] }} - {{ priceRange()[1] }}</div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ sliderCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of sliderApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== SWITCH ===== -->
      @if (activeTab() === 'Switch') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Switch Sizes</div>
              <div class="input-stack">
                <ngx-switch onLabel="Enabled" offLabel="Disabled" size="sm" (checkedChange)="switchSmall.set($event)" />
                <ngx-switch onLabel="On" offLabel="Off" size="md" (checkedChange)="switchMedium.set($event)" />
                <ngx-switch onLabel="Active" offLabel="Inactive" size="lg" (checkedChange)="switchLarge.set($event)" />
              </div>
              <div class="value-display">
                sm: {{ switchSmall() }} · md: {{ switchMedium() }} · lg: {{ switchLarge() }}
              </div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Enterprise Validation States</div>
              <div class="input-stack">
                <ngx-switch
                  [checked]="true"
                  onLabel="Opt-in"
                  offLabel="Opt-out"
                  status="success"
                  hint="Auto-sync verified"
                />
                <ngx-switch
                  [checked]="false"
                  onLabel="SSL Only"
                  offLabel="Insecure"
                  status="warning"
                  hint="Using unencrypted connection fallback"
                />
                <ngx-switch
                  [checked]="false"
                  onLabel="API State"
                  offLabel="Disabled"
                  status="error"
                  error="API endpoint unreachable"
                />
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ switchCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of switchApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== RATING ===== -->
      @if (activeTab() === 'Rating') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Interactive Rating</div>
              <ngx-rating
                label="Product Rating"
                [max]="5"
                [showValue]="true"
                (ratingChange)="ratingValue.set($event)"
              />
              <div class="value-display">Selected rating: {{ ratingValue() }}/5</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Enterprise Validation States</div>
              <div class="input-stack">
                <ngx-rating label="Excellent Service" [value]="5" status="success" hint="Minimum required is 4 stars" />
                <ngx-rating label="Security Compliance" [value]="1" status="error" error="Rating is too low!" />
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ ratingCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of ratingApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== NUMERIC TEXTBOX ===== -->
      @if (activeTab() === 'NumericTextBox') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Numeric Inputs</div>
              <div class="input-stack">
                <ngx-numeric-textbox
                  [value]="quantity()"
                  label="Quantity"
                  [min]="0"
                  [max]="100"
                  [step]="1"
                  (valueChange)="quantity.set($event)"
                />
                <ngx-numeric-textbox
                  [value]="price()"
                  label="Price"
                  prefix="$"
                  [min]="0"
                  [max]="10000"
                  [step]="0.5"
                  suffix="USD"
                  (valueChange)="price.set($event)"
                />
              </div>
              <div class="demo-note">
                Use the spinner buttons or press the up and down arrow keys while the input is focused.
              </div>
              <div class="value-display">Quantity: {{ quantity() }} · Price: &#36;{{ price() }}</div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ numericTextBoxCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of numericTextBoxApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== TEXTAREA ===== -->
      @if (activeTab() === 'Textarea') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Multi-line Input</div>
              <ngx-textarea
                label="Description"
                placeholder="Write details..."
                [rows]="5"
                [maxlength]="280"
                hint="Supports markdown text"
                (valueChange)="description.set($event)"
              />
              <div class="value-display">Characters: {{ description().length }}</div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ textareaCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of textareaApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== COLOR PICKER ===== -->
      @if (activeTab() === 'ColorPicker') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Theme Color</div>
              <ngx-color-picker label="Accent Color" (colorChange)="accentColor.set($event)" />
              <div class="value-display">Selected color: {{ accentColor() }}</div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ colorPickerCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of colorPickerApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== DATE TIME PICKER ===== -->
      @if (activeTab() === 'DateTimePicker') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">24h Scheduling</div>
              <div class="input-stack">
                <ngx-datetime-picker
                  label="Meeting Start"
                  [value]="meetingDateTime()"
                  hint="Click Date or Time tabs — changes commit on Set."
                  (valueChange)="meetingDateTime.set($event)"
                />
                <ngx-datetime-picker label="Disabled" [value]="meetingDateTime()" [disabled]="true" />
              </div>
              <div class="value-display">
                Selected: {{ meetingDateTime() ? meetingDateTime()!.toLocaleString() : '—' }}
              </div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">12h Format &amp; 15-Minute Step</div>
              <div class="input-stack">
                <ngx-datetime-picker
                  label="Appointment"
                  [value]="appointmentDateTime()"
                  [use12h]="true"
                  [minuteStep]="15"
                  (valueChange)="appointmentDateTime.set($event)"
                />
                <ngx-datetime-picker
                  label="Validation Error"
                  [value]="null"
                  status="error"
                  error="Date and time are required"
                />
              </div>
              <div class="value-display">
                Appointment: {{ appointmentDateTime() ? appointmentDateTime()!.toLocaleString() : '—' }}
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ dateTimePickerCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of dateTimePickerApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== TIME PICKER ===== -->
      @if (activeTab() === 'TimePicker') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Meeting Time</div>
              <ngx-time-picker [value]="time24()" label="24h Time" (timeChange)="time24.set($event)" />
              <div class="demo-note">Type a value like 14:30 or fine tune it with the hour and minute selectors.</div>
              <div class="value-display">Time: {{ time24() }}</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">12h Format</div>
              <ngx-time-picker [value]="time12()" label="12h Time" [use12h]="true" (timeChange)="time12.set($event)" />
              <div class="demo-note">
                Manual entry also accepts values like 2:45 PM and normalizes the emitted output to HH:mm.
              </div>
              <div class="value-display">Time: {{ time12() }}</div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ timePickerCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of timePickerApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== DATE RANGE PICKER ===== -->
      @if (activeTab() === 'DateRangePicker') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Date Range Selection</div>
              <ngx-date-range-picker label="Travel Dates" (rangeChange)="selectedRange.set($event)" />
              <div class="value-display">
                Start: {{ selectedRange().start || '—' }} · End: {{ selectedRange().end || '—' }}
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ dateRangePickerCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of dateRangePickerApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== FILE UPLOAD ===== -->
      @if (activeTab() === 'FileUpload') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Standard File Uploader</div>
              <div class="input-stack">
                <ngx-file-upload
                  [multiple]="true"
                  [accept]="'image/*, .pdf, .zip'"
                  [maxSize]="10485760"
                  (filesSelected)="onFilesSelected($event)"
                  (fileRemoved)="onFileRemoved($event)"
                  (uploadComplete)="onUploadComplete($event)"
                  (uploadError)="onUploadError($event)"
                />
              </div>
              <div class="value-display">Last event: {{ lastUploadEvent() || 'none' }}</div>
            </div>

            <div class="demo-card">
              <div class="demo-card-title">Single File Mode & Disabled State</div>
              <div class="input-stack">
                <ngx-file-upload [multiple]="false" [accept]="'.png, .jpg'" [maxSize]="2097152" />
                <div style="margin-top: 16px;">
                  <ngx-file-upload [disabled]="true" [multiple]="true" />
                </div>
              </div>
            </div>
          </div>

          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ fileUploadCode }}</pre>

          <div class="section-label">API Reference</div>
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
                @for (row of fileUploadApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== FORM DESIGNER ===== -->
      @if (activeTab() === 'FormDesigner') {
        <div class="tab-content">
          <div class="section-label">Drag & Drop Form Designer with local AI Co-Pilot Form Filler</div>
          <div style="min-height: 660px; height: 700px; margin-bottom: 24px;">
            <ngx-form-designer #designer>
              <ngx-ai-form-copilot
                copilot
                [fields]="designer.designerFields()"
                [formBuilder]="designer.previewForm() || null"
              ></ngx-ai-form-copilot>
            </ngx-form-designer>
          </div>
        </div>
      }

      <!-- ===== MASKED INPUT ===== -->
      @if (activeTab() === 'MaskedInput') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Pattern Masks (Phone, Card, Date, SSN)</div>
              <div class="input-stack">
                <ngx-masked-input
                  label="US Phone"
                  mask="phone"
                  [value]="maskedPhone()"
                  (valueChange)="maskedPhone.set($event)"
                  hint="Unmasked digits emitted by default"
                />
                <ngx-masked-input
                  label="Payment Card"
                  mask="credit-card"
                  [value]="maskedCard()"
                  (valueChange)="maskedCard.set($event)"
                />
                <ngx-masked-input label="Expiry Date" mask="date" />
              </div>
              <div class="value-display">phone: "{{ maskedPhone() }}" · card: "{{ maskedCard() }}"</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Currency Mode</div>
              <div class="input-stack">
                <ngx-masked-input
                  label="Invoice Total"
                  mode="currency"
                  currencySymbol="$"
                  [decimals]="2"
                  [value]="maskedCurrency()"
                  (valueChange)="maskedCurrency.set($event)"
                />
                <ngx-masked-input
                  label="Readonly Budget"
                  mode="currency"
                  currencySymbol="€"
                  value="8900.00"
                  [readonly]="true"
                />
              </div>
              <div class="value-display">amount: "{{ maskedCurrency() }}"</div>
            </div>
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ maskedInputCode }}</pre>
          <div class="section-label">API Reference</div>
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
                @for (row of maskedInputApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== OTP INPUT ===== -->
      @if (activeTab() === 'OtpInput') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">6-Digit Numeric Verification Code</div>
              <div class="input-stack">
                <ngx-otp-input
                  label="Enter OTP (supports Ctrl+V paste)"
                  [length]="6"
                  [value]="otpCode()"
                  (valueChange)="otpCode.set($event)"
                  (completed)="otpCompleted.set($event)"
                />
              </div>
              <div class="value-display">value: "{{ otpCode() }}" · completed: "{{ otpCompleted() }}"</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Masked PIN &amp; Alphanumeric</div>
              <div class="input-stack">
                <ngx-otp-input label="Masked 4-Digit PIN" [length]="4" [masked]="true" />
                <ngx-otp-input label="Alphanumeric Invite Code" [length]="5" inputType="alphanumeric" />
              </div>
            </div>
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ otpInputCode }}</pre>
          <div class="section-label">API Reference</div>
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
                @for (row of otpInputApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== MARKDOWN EDITOR ===== -->
      @if (activeTab() === 'MarkdownEditor') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-card">
            <div class="demo-card-title">Split Mode Markdown Authoring &amp; XSS-Safe Preview</div>
            <ngx-markdown-editor
              label="Document Body"
              mode="split"
              [value]="markdownBody()"
              (valueChange)="markdownBody.set($event)"
              [showToolbar]="true"
            />
          </div>
          <div class="demo-card" style="margin-top: 16px;">
            <div class="demo-card-title">Rich Text Editor (WYSIWYG · Slash Commands · &#64;Mentions · AI Hook)</div>
            <ngx-rich-text-editor
              [value]="richTextBody()"
              [aiHandler]="demoAiHandler"
              (valueChange)="richTextBody.set($event)"
            />
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ markdownEditorCode }}</pre>
          <div class="section-label">API Reference</div>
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
                @for (row of markdownEditorApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== TRANSFER LIST ===== -->
      @if (activeTab() === 'TransferList') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-card">
            <div class="demo-card-title">Dual-Listbox Permission Assignment</div>
            <ngx-transfer-list
              [items]="transferItems"
              [(targetKeys)]="transferTargetKeys"
              sourceTitle="Available Scopes"
              targetTitle="Assigned Scopes"
              [searchable]="true"
            />
            <div class="value-display">assigned: {{ transferTargetKeys().join(', ') || 'none' }}</div>
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ transferListCode }}</pre>
          <div class="section-label">API Reference</div>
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
                @for (row of transferListApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== CURRENCY INPUT ===== -->
      @if (activeTab() === 'CurrencyInput') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">US Dollar (en-US)</div>
              <ngx-currency-input
                label="Annual Contract Value"
                currency="USD"
                locale="en-US"
                [value]="currencyUsd()"
                (valueChange)="currencyUsd.set($event)"
              />
              <div class="value-display">value: {{ currencyUsd() ?? 'null' }}</div>
            </div>
            <div class="demo-card">
              <div class="demo-card-title">Euro (de-DE) &amp; Negative Allowed</div>
              <ngx-currency-input
                label="Net Adjustment"
                currency="EUR"
                locale="de-DE"
                [allowNegative]="true"
                [value]="currencyEur()"
                (valueChange)="currencyEur.set($event)"
              />
              <div class="value-display">value: {{ currencyEur() ?? 'null' }}</div>
            </div>
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ currencyInputCode }}</pre>
          <div class="section-label">API Reference</div>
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
                @for (row of currencyInputApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== PHONE INPUT ===== -->
      @if (activeTab() === 'PhoneInput') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Country Dial Code + National Number</div>
              <ngx-phone-input
                label="Support Contact"
                defaultCountry="US"
                [value]="phoneNumber()"
                (valueChange)="phoneNumber.set($event)"
                (countryChange)="phoneCountry.set($event.code + ' (' + $event.dialCode + ')')"
              />
              <div class="value-display">value: {{ phoneNumber() || '(empty)' }} | country: {{ phoneCountry() }}</div>
            </div>
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ phoneInputCode }}</pre>
          <div class="section-label">API Reference</div>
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
                @for (row of phoneInputApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- ===== INLINE EDIT ===== -->
      @if (activeTab() === 'InlineEdit') {
        <div class="tab-content">
          <div class="section-label">Live Demo</div>
          <div class="demo-cards-grid">
            <div class="demo-card">
              <div class="demo-card-title">Click-to-Edit Title (Enter to Save, Escape to Cancel)</div>
              <ngx-inline-edit
                [value]="inlineTitle()"
                [required]="true"
                placeholder="Project name"
                (saved)="inlineTitle.set($event); inlineStatus.set('Saved: ' + $event)"
                (cancelled)="inlineStatus.set('Cancelled edit')"
              />
              <div class="value-display">
                current: "{{ inlineTitle() }}" | last event: {{ inlineStatus() || 'none' }}
              </div>
            </div>
          </div>
          <div class="section-label">How to Use</div>
          <pre class="code-block">{{ inlineEditCode }}</pre>
          <div class="section-label">API Reference</div>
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
                @for (row of inlineEditApi; track row.name) {
                  <tr>
                    <td class="api-name">{{ row.name }}</td>
                    <td class="api-type">{{ row.type }}</td>
                    <td class="api-default">{{ row.default }}</td>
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
      :host {
        display: flex;
        flex-direction: column;
      }
      .demo-page {
        padding: 32px 40px;
        max-width: 1200px;
        margin: 0 auto;
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 28px;
      }

      .page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 20px;
        padding-bottom: 24px;
        border-bottom: 2px solid var(--border-color);
      }
      .page-header-text h1 {
        margin: 0 0 8px;
        font-size: 28px;
        font-weight: 900;
        color: var(--text-primary);
        letter-spacing: -0.5px;
        font-family: var(--ngx-heading-font-family, 'Outfit', sans-serif);
      }
      .page-header-text p {
        margin: 0;
        font-size: 14px;
        color: var(--text-secondary);
        line-height: 1.7;
        max-width: 720px;
      }

      .header-badges {
        display: flex;
        gap: 10px;
        flex-shrink: 0;
        flex-wrap: wrap;
      }
      .badge {
        font-size: 11px;
        font-weight: 700;
        padding: 6px 12px;
        border-radius: 16px;
        transition: all 0.2s ease;
      }
      .badge-green {
        background: rgba(16, 185, 129, 0.15);
        color: #10b981;
        border: 1px solid rgba(16, 185, 129, 0.1);
      }
      .badge-blue {
        background: rgba(59, 130, 246, 0.15);
        color: #3b82f6;
        border: 1px solid rgba(59, 130, 246, 0.1);
      }
      .badge-purple {
        background: rgba(139, 92, 246, 0.15);
        color: #8b5cf6;
        border: 1px solid rgba(139, 92, 246, 0.1);
      }
      .badge:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      }

      .component-selector {
        display: flex;
        flex-direction: column;
        gap: 16px;
        background: var(--bg-secondary);
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 24px;
        box-shadow: var(--shadow-sm);
      }
      .selector-label {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 1.2px;
        color: var(--text-secondary);
      }
      .selector-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 12px;
      }
      .selector-btn {
        padding: 10px 14px;
        background: var(--bg-primary);
        border: 1px solid var(--border-color);
        border-radius: 8px;
        cursor: pointer;
        font-size: 12px;
        font-weight: 600;
        color: var(--text-primary);
        transition: all 0.2s ease;
        font-family: inherit;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 48px;
        white-space: normal;
        text-align: center;
      }
      .selector-btn:hover {
        border-color: var(--primary-color);
        background: var(--primary-glow);
        color: var(--primary-color);
        transform: translateY(-2px);
        box-shadow: 0 4px 12px var(--primary-glow);
      }
      .selector-btn.active {
        background: var(--primary-gradient, linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%));
        color: #ffffff;
        border-color: transparent;
        box-shadow: 0 8px 20px var(--primary-glow);
      }
      .selector-btn.active:hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 28px var(--primary-glow);
      }
      .btn-label {
        display: block;
        font-weight: 700;
        letter-spacing: 0.3px;
      }

      .tab-nav {
        display: flex;
        gap: 0;
        border-bottom: 2px solid var(--border-color);
        overflow-x: auto;
        padding-bottom: 0;
      }
      .tab-btn {
        padding: 12px 20px;
        background: none;
        border: none;
        font-size: 13px;
        font-weight: 500;
        color: var(--text-secondary);
        cursor: pointer;
        border-bottom: 3px solid transparent;
        margin-bottom: -2px;
        font-family: inherit;
        transition: all 0.2s ease;
        white-space: nowrap;
      }
      .tab-btn:hover {
        color: var(--text-primary);
        background: rgba(79, 70, 229, 0.05);
      }
      .tab-btn.active {
        color: var(--primary-color, #4f46e5);
        border-bottom-color: var(--primary-color, #4f46e5);
        font-weight: 600;
        background: rgba(79, 70, 229, 0.04);
      }

      .tab-content {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      .section-label {
        font-size: 10px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 1.2px;
        color: #8892a0;
        border-bottom: 2px solid var(--border-color);
        padding-bottom: 12px;
      }

      .demo-cards-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
        gap: 20px;
      }
      .demo-card {
        background: var(--bg-secondary);
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 24px;
        transition:
          border-color 0.2s ease,
          box-shadow 0.2s ease;
        box-shadow: var(--shadow-sm);
        position: relative;
        overflow: visible;
      }
      .demo-card::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        border-radius: 12px 12px 0 0;
        background: var(--primary-gradient, linear-gradient(90deg, #4f46e5, #7c3aed));
        opacity: 0;
        transition: opacity 0.2s ease;
      }
      .demo-card:hover {
        border-color: var(--primary-color);
        box-shadow: var(--shadow-md);
      }
      .demo-card:hover::before {
        opacity: 1;
      }

      .demo-card-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--text-secondary);
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 16px;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .demo-card-title::before {
        content: '';
        display: inline-block;
        width: 3px;
        height: 16px;
        background: var(--primary-gradient, linear-gradient(180deg, #4f46e5, #7c3aed));
        border-radius: 2px;
      }

      .input-stack {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .demo-note {
        font-size: 12px;
        color: var(--text-secondary);
        line-height: 1.5;
      }

      .value-display {
        margin-top: 14px;
        padding: 12px 14px;
        background: var(--bg-primary);
        border-radius: 8px;
        font-size: 12px;
        font-family: 'Courier New', monospace;
        color: var(--text-primary);
        border-left: 3px solid var(--primary-color);
        transition: all 0.2s ease;
      }
      .value-display:hover {
        border-left-color: #ff6b6b;
        transform: translateX(2px);
      }

      .code-block {
        background: #0f172a;
        color: #f8fafc;
        padding: 20px;
        border-radius: 12px;
        font-size: 12px;
        font-family: 'Cascadia Code', Consolas, monospace;
        overflow-x: auto;
        white-space: pre;
        margin: 0;
        border: 1px solid rgba(255, 255, 255, 0.05);
        box-shadow: var(--shadow-md);
      }

      .api-table-wrap {
        overflow-x: auto;
        border: 1px solid var(--border-color);
        border-radius: 12px;
        margin-top: 12px;
        background: var(--bg-secondary);
      }
      .api-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .api-table thead tr {
        background: var(--ngx-grid-header-bg, #f8fafc);
        border-bottom: 1.5px solid var(--border-color);
      }
      .api-table th {
        padding: 12px 16px;
        text-align: left;
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.7px;
        color: var(--text-secondary);
        white-space: nowrap;
        font-family: var(--ngx-heading-font-family, 'Outfit', sans-serif);
      }
      .api-table td {
        padding: 12px 16px;
        border-bottom: 1px solid var(--border-light);
        color: var(--text-primary);
        vertical-align: top;
      }
      .api-table tbody tr {
        transition: background 0.2s ease;
      }
      .api-table tbody tr:hover td {
        background: var(--ngx-grid-hover-bg);
      }
      .api-table tbody tr:last-child td {
        border-bottom: none;
      }

      .api-name {
        color: var(--primary-color) !important;
        font-family: monospace;
        font-weight: 700;
        white-space: nowrap;
      }
      .api-type {
        color: #a855f7 !important;
        font-family: monospace;
        white-space: nowrap;
      }
      .api-default {
        font-family: monospace;
        white-space: nowrap;
        color: #f43f5e;
        font-weight: 500;
      }

      @media (max-width: 768px) {
        .demo-page {
          padding: 20px 16px;
          gap: 20px;
        }
        .demo-cards-grid {
          grid-template-columns: 1fr;
        }
        .page-header {
          flex-direction: column;
          gap: 12px;
        }
        .selector-grid {
          grid-template-columns: repeat(auto-fill, minmax(95px, 1fr));
          gap: 10px;
        }
        .component-selector {
          padding: 16px;
          gap: 12px;
        }
        .selector-btn {
          padding: 10px 12px;
          min-height: 44px;
          font-size: 11px;
        }
        .tab-nav {
          font-size: 12px;
        }
        .tab-btn {
          padding: 10px 14px;
        }
      }
    `,
  ],
})
export class InputsDemoComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  activeTab = signal('TextBox');
  readonly inputCatalog: CatalogExplorerItem[] = [
    // Text & Formatted
    { id: 'TextBox', label: 'TextBox', category: 'Text & Formatted', selector: 'ngx-textbox' },
    { id: 'Textarea', label: 'Textarea', category: 'Text & Formatted', selector: 'ngx-textarea' },
    { id: 'NumericTextBox', label: 'NumericTextBox', category: 'Text & Formatted', selector: 'ngx-numeric-textbox' },
    { id: 'CurrencyInput', label: 'CurrencyInput', category: 'Text & Formatted', selector: 'ngx-currency-input' },
    { id: 'PhoneInput', label: 'PhoneInput', category: 'Text & Formatted', selector: 'ngx-phone-input' },
    { id: 'MaskedInput', label: 'MaskedInput', category: 'Text & Formatted', selector: 'ngx-masked-input' },
    { id: 'OtpInput', label: 'OtpInput', category: 'Text & Formatted', selector: 'ngx-otp-input' },
    { id: 'InlineEdit', label: 'InlineEdit', category: 'Text & Formatted', selector: 'ngx-inline-edit' },
    // Selection & Lists
    { id: 'Dropdown', label: 'Dropdown', category: 'Selection & Lists', selector: 'ngx-dropdown' },
    {
      id: 'DropDownTree',
      label: 'DropDownTree',
      category: 'Selection & Lists',
      selector: 'ngx-dropdown-tree',
      badge: 'New',
    },
    {
      id: 'MultiColumnComboBox',
      label: 'MultiColumnComboBox',
      category: 'Selection & Lists',
      selector: 'ngx-multi-column-combobox',
      badge: 'New',
    },
    { id: 'MultiSelect', label: 'MultiSelect', category: 'Selection & Lists', selector: 'ngx-multi-select' },
    { id: 'Autocomplete', label: 'Autocomplete', category: 'Selection & Lists', selector: 'ngx-autocomplete' },
    { id: 'TransferList', label: 'TransferList', category: 'Selection & Lists', selector: 'ngx-transfer-list' },
    { id: 'Checkbox', label: 'Checkbox', category: 'Selection & Lists', selector: 'ngx-checkbox' },
    { id: 'Radio', label: 'Radio Group', category: 'Selection & Lists', selector: 'ngx-radio-group' },
    { id: 'Switch', label: 'Switch', category: 'Selection & Lists', selector: 'ngx-switch' },
    // Date, Time & Color
    { id: 'DatePicker', label: 'DatePicker', category: 'Date, Time & Color', selector: 'ngx-date-picker' },
    {
      id: 'DateTimePicker',
      label: 'DateTimePicker',
      category: 'Date, Time & Color',
      selector: 'ngx-datetime-picker',
      badge: 'New',
    },
    {
      id: 'DateRangePicker',
      label: 'DateRangePicker',
      category: 'Date, Time & Color',
      selector: 'ngx-date-range-picker',
    },
    { id: 'TimePicker', label: 'TimePicker', category: 'Date, Time & Color', selector: 'ngx-time-picker' },
    { id: 'ColorPicker', label: 'ColorPicker', category: 'Date, Time & Color', selector: 'ngx-color-picker' },
    // Sliders, Rating & Files
    { id: 'Slider', label: 'Slider', category: 'Sliders, Rating & Files', selector: 'ngx-slider' },
    { id: 'Rating', label: 'Rating', category: 'Sliders, Rating & Files', selector: 'ngx-rating' },
    { id: 'FileUpload', label: 'FileUpload', category: 'Sliders, Rating & Files', selector: 'ngx-file-upload' },
    // Editors & Builders
    {
      id: 'MarkdownEditor',
      label: 'MarkdownEditor',
      category: 'Editors & Builders',
      selector: 'ngx-markdown-editor',
    },
    {
      id: 'FormDesigner',
      label: 'FormDesigner',
      category: 'Editors & Builders',
      selector: 'ngx-form-designer',
      badge: 'Pro',
    },
    {
      id: 'RichTextEditorLink',
      label: 'Rich Text Editor',
      category: 'Editors & Builders',
      selector: 'ngx-rich-text-editor',
      badge: 'New',
      route: '/rich-text-editor',
    },
  ];
  tabs = [
    'TextBox',
    'Dropdown',
    'DropDownTree',
    'MultiColumnComboBox',
    'DatePicker',
    'DateTimePicker',
    'MultiSelect',
    'Checkbox',
    'Radio',
    'Autocomplete',
    'Slider',
    'Switch',
    'Rating',
    'NumericTextBox',
    'Textarea',
    'ColorPicker',
    'TimePicker',
    'DateRangePicker',
    'FileUpload',
    'FormDesigner',
    'MaskedInput',
    'OtpInput',
    'MarkdownEditor',
    'TransferList',
    'CurrencyInput',
    'PhoneInput',
    'InlineEdit',
  ];

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const tab = params.get('tab');
      if (tab && this.tabs.includes(tab)) {
        this.activeTab.set(tab);
      }
    });
  }

  selectTab(tab: string): void {
    this.activeTab.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
    });
  }

  currencyUsd = signal<number | null>(12500.5);
  currencyEur = signal<number | null>(-420.75);
  phoneNumber = signal('+1 5550109900');
  phoneCountry = signal('US (+1)');
  inlineTitle = signal('Q4 Platform Modernization');
  inlineStatus = signal('');

  maskedPhone = signal('4155550199');
  maskedCard = signal('');
  maskedCurrency = signal('1250.75');
  otpCode = signal('');
  otpCompleted = signal('');
  richTextBody = signal(
    '<h2>Release Notes</h2><p>Welcome to <strong>ngx-core-components</strong>! Try typing <code>/</code> for commands, <code>@</code> to mention someone, or click <strong>✨ AI</strong>.</p><ul><li>Zero external dependencies</li><li>HTML, Markdown &amp; JSON output</li></ul>'
  );
  demoAiHandler = async (req: RichTextAiActionEvent): Promise<string> => {
    const src = req.selectedText || req.fullText || 'Sample text';
    switch (req.command) {
      case 'summarize':
        return `<p><strong>Summary:</strong> ${src.slice(0, 90)}${src.length > 90 ? '…' : ''}</p>`;
      case 'professional':
        return `<p>${src} — refined for executive clarity.</p>`;
      default:
        return `<p>${src} <em>(polished via AI hook)</em></p>`;
    }
  };
  markdownBody = signal(
    '## Release Summary\n\n- **Zero runtime dependencies**\n- `Ctrl+B` / `Ctrl+I` shortcuts\n- Sanitized preview'
  );
  transferItems: TransferListItem[] = [
    { key: 'read', label: 'Read Reports', description: 'Access dashboards and charts' },
    { key: 'write', label: 'Edit Records', description: 'Create and modify entities' },
    { key: 'export', label: 'Export Workbooks', description: 'Download CSV / XLSX / PDF' },
    { key: 'audit', label: 'View Audit Trail', description: 'Inspect activity logs' },
    { key: 'admin', label: 'Manage Members', description: 'Invite and revoke access' },
  ];
  transferTargetKeys = signal<string[]>(['read', 'export']);

  textValue = signal('');
  emailValue = signal('');
  emailError = signal('');
  lastUploadEvent = signal<string>('');
  selectedCountry = signal<unknown>(null);
  filteredCountry = signal<unknown>(null);
  selectedDate = signal<Date | null>(null);
  selectedSkills = signal<unknown[]>([]);
  filteredSkills = signal<unknown[]>([]);

  // Checkbox state
  termsChecked = signal(false);
  newsletterChecked = signal(true);

  // Radio state
  selectedPlan = signal<string | number>('pro');
  selectedPriority = signal<string | number>('medium');

  // Autocomplete state
  selectedFramework = signal('');
  selectedAcCountry = signal('');

  sliderValue = signal(40);
  priceRange = signal<[number, number]>([200, 750]);
  switchSmall = signal(false);
  switchMedium = signal(false);
  switchLarge = signal(false);
  ratingValue = signal(0);
  quantity = signal(12);
  price = signal(249.5);
  description = signal('');
  accentColor = signal('#1a73e8');
  selectedTreeCategory = signal<string | string[] | null>('chairs');
  selectedTreeCategories = signal<string[]>(['tables', 'chairs']);
  selectedComboContact = signal<unknown>('c1');

  onTreeCategoriesChange(val: string | string[] | null): void {
    this.selectedTreeCategories.set(Array.isArray(val) ? val : val ? [val] : []);
  }

  categoryTree: DropDownTreeNode[] = [
    {
      id: 'furniture',
      label: 'Furniture',
      expanded: true,
      children: [
        { id: 'tables', label: 'Tables' },
        { id: 'chairs', label: 'Chairs' },
        { id: 'sofas', label: 'Sofas' },
      ],
    },
    {
      id: 'decor',
      label: 'Decor',
      expanded: false,
      children: [
        { id: 'lamps', label: 'Floor Lamps' },
        { id: 'rugs', label: 'Woven Rugs' },
      ],
    },
  ];

  comboContacts: Record<string, unknown>[] = [
    { id: 'c1', name: 'Alice Chen', role: 'Architect', city: 'Seattle' },
    { id: 'c2', name: 'Bob Patel', role: 'Lead Engineer', city: 'London' },
    { id: 'c3', name: 'Clara Diaz', role: 'Product Manager', city: 'Madrid' },
    { id: 'c4', name: 'David Kim', role: 'Staff Designer', city: 'Seoul' },
  ];

  comboColumns: ComboBoxColumn[] = [
    { field: 'name', title: 'Name', width: '40%' },
    { field: 'role', title: 'Role', width: '35%' },
    { field: 'city', title: 'City', width: '25%' },
  ];

  dropDownTreeCode = `import { DropDownTreeComponent } from 'ngx-core-components/inputs';

<ngx-dropdown-tree
  label="Category"
  [nodes]="categoryTree"
  [multiple]="true"
  (valueChange)="selected.set($event)"
/>`;

  multiColumnComboCode = `import { MultiColumnComboBoxComponent } from 'ngx-core-components/inputs';

<ngx-multi-column-combobox
  label="Account Owner"
  [data]="contacts"
  [columns]="columns"
  textField="name"
  valueField="id"
  (valueChange)="selectedId.set($event)"
/>`;

  time24 = signal('14:30');
  time12 = signal('14:30');
  meetingDateTime = signal<Date | null>(new Date(2026, 11, 29, 14, 30));
  appointmentDateTime = signal<Date | null>(new Date(2026, 11, 30, 10, 15));
  selectedRange = signal<{ start: string; end: string }>({ start: '', end: '' });

  dateTimePickerCode = `import { DateTimePickerComponent } from 'ngx-core-components/inputs';

@Component({
  standalone: true,
  imports: [DateTimePickerComponent],
  template: \`
    <ngx-datetime-picker
      label="Meeting Start"
      [value]="meeting()"
      [use12h]="true"
      [minuteStep]="15"
      (valueChange)="meeting.set($event)"
    />
  \`,
})
export class DemoComponent {
  meeting = signal<Date | null>(new Date());
}`;

  dateTimePickerApi: ApiRow[] = [
    { name: 'value', type: 'Date | string | null', default: 'null', description: 'Bound date and time value.' },
    { name: 'label', type: 'string', default: "''", description: 'Field label displayed above the input.' },
    { name: 'use12h', type: 'boolean', default: 'false', description: 'Toggle 12-hour AM/PM clock mode.' },
    { name: 'minuteStep', type: 'number', default: '1', description: 'Interval between minute options.' },
    { name: 'clearable', type: 'boolean', default: 'true', description: 'Show clear button when a value is set.' },
    {
      name: 'min / max',
      type: 'Date | string | null',
      default: 'null',
      description: 'Optional selectable date bounds.',
    },
    { name: 'showNow', type: 'boolean', default: 'true', description: 'Show Now shortcut inside Time tab.' },
    {
      name: 'valueChange',
      type: 'output<Date | null>',
      default: '—',
      description: 'Emitted when user clicks Set or clears.',
    },
  ];

  countries: DropdownOption[] = [
    { label: 'United States', value: 'us' },
    { label: 'United Kingdom', value: 'uk' },
    { label: 'Germany', value: 'de' },
    { label: 'France', value: 'fr' },
    { label: 'Japan', value: 'jp' },
    { label: 'Australia', value: 'au' },
    { label: 'Canada', value: 'ca' },
    { label: 'India', value: 'in' },
  ];

  skills: DropdownOption[] = [
    { label: 'Angular', value: 'angular' },
    { label: 'React', value: 'react' },
    { label: 'Vue.js', value: 'vue' },
    { label: 'TypeScript', value: 'ts' },
    { label: 'Node.js', value: 'node' },
    { label: 'Python', value: 'python' },
    { label: 'Docker', value: 'docker' },
    { label: 'Kubernetes', value: 'k8s' },
  ];

  planOptions: RadioOption[] = [
    { label: 'Free — 5 projects', value: 'free' },
    { label: 'Pro — Unlimited projects', value: 'pro' },
    { label: 'Enterprise — SSO + priority support', value: 'enterprise' },
  ];

  priorityOptions: RadioOption[] = [
    { label: 'Low', value: 'low' },
    { label: 'Medium', value: 'medium' },
    { label: 'High', value: 'high' },
    { label: 'Critical', value: 'critical' },
  ];

  frameworkOptions: DropdownOption[] = [
    { label: 'Angular', value: 'angular' },
    { label: 'React', value: 'react' },
    { label: 'Vue.js', value: 'vue' },
    { label: 'Svelte', value: 'svelte' },
    { label: 'SolidJS', value: 'solidjs' },
    { label: 'Next.js', value: 'nextjs' },
    { label: 'Nuxt', value: 'nuxt' },
    { label: 'Remix', value: 'remix' },
    { label: 'Astro', value: 'astro' },
  ];

  countryOptions: DropdownOption[] = [
    'Afghanistan',
    'Albania',
    'Algeria',
    'Australia',
    'Austria',
    'Belgium',
    'Brazil',
    'Canada',
    'Chile',
    'China',
    'Colombia',
    'Croatia',
    'Czech Republic',
    'Denmark',
    'Egypt',
    'Finland',
    'France',
    'Germany',
    'Greece',
    'Hungary',
    'India',
    'Indonesia',
    'Iran',
    'Ireland',
    'Israel',
    'Italy',
    'Japan',
    'Kenya',
    'Mexico',
    'Netherlands',
    'New Zealand',
    'Nigeria',
    'Norway',
    'Pakistan',
    'Philippines',
    'Poland',
    'Portugal',
    'Romania',
    'Russia',
    'Saudi Arabia',
    'South Africa',
    'South Korea',
    'Spain',
    'Sweden',
    'Switzerland',
    'Thailand',
    'Turkey',
    'Ukraine',
    'United Kingdom',
    'United States',
  ].map(c => ({ label: c, value: c.toLowerCase().replace(/ /g, '-') }));

  selectedLabel(): string {
    return this.countries.find(c => c.value === this.selectedCountry())?.label ?? 'none';
  }

  selectedSkillLabels(): string {
    const vals = this.selectedSkills() as string[];
    return vals.map(v => this.skills.find(s => s.value === v)?.label ?? v).join(', ') || 'none';
  }

  onEmailChange(val: string): void {
    this.emailValue.set(val);
    this.emailError.set(val && !val.includes('@') ? 'Please enter a valid email address' : '');
  }

  formatDate(d: Date): string {
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }

  onFilesSelected(files: File[]): void {
    this.lastUploadEvent.set(`Selected: ${files.map(f => f.name).join(', ')}`);
  }

  onFileRemoved(file: File): void {
    this.lastUploadEvent.set(`Removed: ${file.name}`);
  }

  onUploadComplete(event: { file: File; response: any }): void {
    this.lastUploadEvent.set(`Uploaded: ${event.file.name}`);
  }

  onUploadError(event: { file: File; error: any }): void {
    this.lastUploadEvent.set(`Error uploading ${event.file.name}: ${event.error}`);
  }

  // ===== CODE SNIPPETS =====
  textboxCode = `import { TextBoxComponent } from 'ngx-core-components';

@Component({
  imports: [TextBoxComponent],
  template: \`
    <ngx-textbox
      [value]="name()"
      label="Full Name"
      placeholder="Enter your name"
      hint="Your full legal name"
      [error]="nameError()"
      (valueChange)="name.set($event)"
      (blur)="onBlur()"
    />

    <!-- Read-only -->
    <ngx-textbox value="Jane Smith" label="Author" [readonly]="true" />

    <!-- Disabled -->
    <ngx-textbox value="" label="Inactive" [disabled]="true" />

    <!-- Password -->
    <ngx-textbox [value]="pwd()" label="Password" type="password"
      (valueChange)="pwd.set($event)" />
  \`
})
export class MyComponent {
  name = signal('');
  nameError = signal('');
  pwd = signal('');

  onBlur(): void {
    this.nameError.set(this.name().length < 2 ? 'Name is too short' : '');
  }
}`;

  dropdownCode = `import { DropdownComponent, DropdownOption } from 'ngx-core-components';

@Component({
  imports: [DropdownComponent],
  template: \`
    <!-- Basic dropdown -->
    <ngx-dropdown
      [options]="options"
      [value]="selected()"
      label="Country"
      placeholder="Select a country..."
      (valueChange)="selected.set($event)"
    />

    <!-- Filterable dropdown (type to search) -->
    <ngx-dropdown
      [options]="options"
      [value]="selected2()"
      label="Filterable"
      [filterable]="true"
      placeholder="Search..."
      (valueChange)="selected2.set($event)"
    />
  \`
})
export class MyComponent {
  selected = signal<unknown>(null);
  selected2 = signal<unknown>(null);

  options: DropdownOption[] = [
    { label: 'United States', value: 'us' },
    { label: 'Germany', value: 'de' },
    { label: 'Japan', value: 'jp' },
  ];
}`;

  datePickerCode = `import { DatePickerComponent } from 'ngx-core-components';

@Component({
  imports: [DatePickerComponent],
  template: \`
    <ngx-date-picker
      [value]="date()"
      label="Start Date"
      placeholder="Pick a date..."
      format="MM/DD/YYYY"
      [min]="minDate"
      [max]="maxDate"
      (valueChange)="date.set($event)"
    />

    <p>Selected: {{ date() | date:'longDate' }}</p>
  \`
})
export class MyComponent {
  date = signal<Date | null>(null);
  minDate = new Date(2024, 0, 1);
  maxDate = new Date(2026, 11, 31);
}`;

  multiSelectCode = `import { MultiSelectComponent, DropdownOption } from 'ngx-core-components';

@Component({
  imports: [MultiSelectComponent],
  template: \`
    <!-- Basic multi-select -->
    <ngx-multi-select
      [options]="options"
      [values]="selected()"
      label="Skills"
      placeholder="Select skills..."
      (valuesChange)="selected.set($event)"
    />

    <!-- Filterable with max tags shown -->
    <ngx-multi-select
      [options]="options"
      [values]="selected2()"
      label="Technologies"
      [filterable]="true"
      [maxTags]="3"
      placeholder="Search..."
      (valuesChange)="selected2.set($event)"
    />
  \`
})
export class MyComponent {
  selected = signal<unknown[]>([]);
  selected2 = signal<unknown[]>([]);

  options: DropdownOption[] = [
    { label: 'Angular', value: 'angular' },
    { label: 'React', value: 'react' },
    { label: 'TypeScript', value: 'ts' },
  ];
}`;

  // ===== API TABLES =====
  textboxApi: ApiRow[] = [
    { name: 'value', type: 'string', default: "''", description: 'Current text value.' },
    { name: 'label', type: 'string', default: "''", description: 'Label text shown above the input.' },
    { name: 'placeholder', type: 'string', default: "''", description: 'Placeholder shown when the input is empty.' },
    {
      name: 'type',
      type: 'string',
      default: "'text'",
      description: 'HTML input type: text, email, password, number, tel, url.',
    },
    { name: 'hint', type: 'string', default: "''", description: 'Helper text shown below the input.' },
    {
      name: 'error',
      type: 'string',
      default: "''",
      description: 'Error message. When non-empty, the input renders in error state.',
    },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the input entirely.' },
    {
      name: 'readonly',
      type: 'boolean',
      default: 'false',
      description: 'Makes the input read-only (focusable but not editable).',
    },
    {
      name: 'passwordToggle',
      type: 'boolean',
      default: 'false',
      description: 'Enables a password visibility toggle button when type is password.',
    },
    {
      name: '(valueChange)',
      type: 'string',
      default: '—',
      description: 'Emitted on every keystroke with the current string value.',
    },
    { name: '(focus)', type: 'void', default: '—', description: 'Emitted when the input receives focus.' },
    { name: '(blur)', type: 'void', default: '—', description: 'Emitted when the input loses focus.' },
  ];

  dropdownApi: ApiRow[] = [
    { name: 'options', type: 'DropdownOption[]', default: '[]', description: 'Array of { label, value } options.' },
    {
      name: 'value',
      type: 'unknown',
      default: 'null',
      description: 'The currently selected value (matches an option.value).',
    },
    { name: 'label', type: 'string', default: "''", description: 'Label text shown above the dropdown.' },
    {
      name: 'placeholder',
      type: 'string',
      default: "'Select...'",
      description: 'Placeholder text shown when nothing is selected.',
    },
    {
      name: 'filterable',
      type: 'boolean',
      default: 'false',
      description: 'Add a search input to filter options by label.',
    },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Prevents opening the dropdown.' },
    {
      name: '(valueChange)',
      type: 'unknown',
      default: '—',
      description: 'Emitted when the user selects an option. Value is option.value.',
    },
  ];

  datePickerApi: ApiRow[] = [
    { name: 'value', type: 'Date | null', default: 'null', description: 'The currently selected date.' },
    { name: 'label', type: 'string', default: "''", description: 'Label text above the input.' },
    { name: 'placeholder', type: 'string', default: "'Select date'", description: 'Placeholder text.' },
    { name: 'format', type: 'string', default: "'MM/DD/YYYY'", description: 'Display format for the date string.' },
    {
      name: 'min',
      type: 'Date | null',
      default: 'null',
      description: 'Minimum selectable date. Dates before this are disabled in the calendar.',
    },
    { name: 'max', type: 'Date | null', default: 'null', description: 'Maximum selectable date.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the picker.' },
    {
      name: '(valueChange)',
      type: 'Date | null',
      default: '—',
      description: 'Emitted when a date is selected or the input is cleared.',
    },
  ];

  multiSelectApi: ApiRow[] = [
    {
      name: 'options',
      type: 'DropdownOption[]',
      default: '[]',
      description: 'Array of { label, value } selectable options.',
    },
    { name: 'values', type: 'unknown[]', default: '[]', description: 'Array of currently selected values.' },
    { name: 'label', type: 'string', default: "''", description: 'Label text above the input.' },
    {
      name: 'placeholder',
      type: 'string',
      default: "'Select...'",
      description: 'Placeholder when nothing is selected.',
    },
    {
      name: 'filterable',
      type: 'boolean',
      default: 'false',
      description: 'Adds a search field to filter the dropdown list.',
    },
    {
      name: 'maxTags',
      type: 'number',
      default: 'Infinity',
      description: 'Maximum number of tag chips shown. Excess is shown as "+N more".',
    },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the component.' },
    {
      name: '(valuesChange)',
      type: 'unknown[]',
      default: '—',
      description: 'Emitted when the selection changes. Contains full array of selected values.',
    },
  ];

  checkboxApi: ApiRow[] = [
    { name: 'label', type: 'string', default: "''", description: 'Label text rendered next to the checkbox.' },
    {
      name: 'checked',
      type: 'boolean',
      default: 'false',
      description: 'Initial checked state in template-driven usage.',
    },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables interaction.' },
    {
      name: 'indeterminate',
      type: 'boolean',
      default: 'false',
      description: 'Renders the indeterminate visual state.',
    },
    {
      name: 'status',
      type: "'default'|'success'|'warning'|'error'",
      default: "'default'",
      description: 'Enterprise validation status state.',
    },
    { name: 'error', type: 'string', default: "''", description: 'Error message. If present, sets status to error.' },
    { name: 'hint', type: 'string', default: "''", description: 'Helper text shown below the checkbox.' },
    { name: '(checkedChange)', type: 'boolean', default: '—', description: 'Emitted when the checked state toggles.' },
  ];

  radioApi: ApiRow[] = [
    {
      name: 'options',
      type: 'RadioOption[]',
      default: '[]',
      description: 'Array of radio options with label, value, and optional disabled state.',
    },
    { name: 'label', type: 'string', default: "''", description: 'Group label shown above the options.' },
    { name: 'value', type: 'unknown', default: 'null', description: 'Current selected value.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the full radio group.' },
    {
      name: 'inline',
      type: 'boolean',
      default: 'false',
      description: 'Displays options horizontally instead of stacked.',
    },
    {
      name: 'status',
      type: "'default'|'success'|'warning'|'error'",
      default: "'default'",
      description: 'Enterprise validation status state.',
    },
    { name: 'error', type: 'string', default: "''", description: 'Error message. If present, sets status to error.' },
    { name: 'hint', type: 'string', default: "''", description: 'Helper text shown below the group.' },
    { name: '(valueChange)', type: 'unknown', default: '—', description: 'Emitted when the selected option changes.' },
  ];

  autocompleteApi: ApiRow[] = [
    {
      name: 'options',
      type: 'DropdownOption[]',
      default: '[]',
      description: 'Available options to search and select.',
    },
    { name: 'label', type: 'string', default: "''", description: 'Label displayed above the input.' },
    {
      name: 'placeholder',
      type: 'string',
      default: "'Type to search...'",
      description: 'Placeholder text inside the input.',
    },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables typing and selection.' },
    { name: 'error', type: 'string', default: "''", description: 'Error text shown below the component.' },
    {
      name: 'minLength',
      type: 'number',
      default: '1',
      description: 'Minimum typed characters before the suggestion panel opens.',
    },
    {
      name: '(valueChange)',
      type: 'unknown',
      default: '—',
      description: 'Emitted when an option is selected or cleared.',
    },
  ];

  checkboxCode = `import { CheckboxComponent } from 'ngx-core-components';

@Component({
  imports: [CheckboxComponent],
  template: \`
    <!-- Standard Checkbox with Form validation -->
    <ngx-checkbox
      label="Accept terms"
      [checked]="checked()"
      status="error"
      error="You must accept the terms before proceeding"
      (checkedChange)="checked.set($event)"
    />
  \`
})
export class MyComponent {
  checked = signal(false);
}`;

  radioCode = `import { RadioGroupComponent, RadioOption } from 'ngx-core-components';

@Component({
  imports: [RadioGroupComponent],
  template: \`
    <ngx-radio-group
      label="Plan"
      [options]="plans"
      [value]="plan()"
      status="success"
      hint="Standard enterprise subscription"
      (valueChange)="plan.set($event)"
    />
  \`
})
export class MyComponent {
  plan = signal('pro');
  plans: RadioOption[] = [
    { label: 'Free', value: 'free' },
    { label: 'Pro', value: 'pro' },
    { label: 'Enterprise', value: 'enterprise' },
  ];
}`;

  autocompleteCode = `import { AutocompleteComponent } from 'ngx-core-components';

@Component({
  imports: [AutocompleteComponent],
  template: \`
    <ngx-autocomplete label="Framework" [options]="frameworks"
      [value]="selected()" (valueChange)="selected.set($event)" />
  \`
})
export class MyComponent {
  selected = signal('');
  frameworks = ['Angular', 'React', 'Vue.js', 'Svelte'];
}`;

  sliderCode = `import { SliderComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [SliderComponent],
  template: \`
    <!-- Single value -->
    <ngx-slider
      label="Volume"
      [min]="0"
      [max]="100"
      [step]="1"
      [showTicks]="true"
      (valueChange)="volume.set($event)"
    />

    <!-- Range mode: two thumbs on one track -->
    <ngx-slider
      label="Price Range"
      [min]="0"
      [max]="1000"
      [step]="10"
      [range]="true"
      [showValue]="true"
      (rangeChange)="priceRange.set($event)"
    />
  \`
})
export class MyComponent {
  volume = signal(40);
  priceRange = signal<[number, number]>([150, 700]);
}`;

  switchCode = `import { SwitchComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [SwitchComponent],
  template: \`
    <!-- Bound with Reactive Forms or Template Forms CVA -->
    <ngx-switch
      [formControl]="switchControl"
      onLabel="On"
      offLabel="Off"
      size="md"
      status="warning"
      hint="SSL only mode active"
    />
  \`
})
export class MyComponent {
  switchControl = new FormControl(true);
}`;

  ratingCode = `import { RatingComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [RatingComponent],
  template: \`
    <!-- Star rating using CVA form control -->
    <ngx-rating
      [formControl]="ratingControl"
      label="Product Rating"
      [max]="5"
      [showValue]="true"
      status="success"
      hint="Thank you for your rating!"
    />
  \`
})
export class MyComponent {
  ratingControl = new FormControl(4);
}`;

  numericTextBoxCode = `import { NumericTextBoxComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [NumericTextBoxComponent],
  template: \`
    <ngx-numeric-textbox
      [value]="quantity()"
      label="Quantity"
      [min]="0"
      [max]="100"
      [step]="1"
      (valueChange)="quantity.set($event)"
    />
  \`
})
export class MyComponent {
  quantity = signal(1);
}`;

  textareaCode = `import { TextareaComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [TextareaComponent],
  template: \`
    <ngx-textarea
      label="Description"
      [rows]="5"
      [maxlength]="280"
      hint="Supports markdown text"
      (valueChange)="description.set($event)"
    />
  \`
})
export class MyComponent {
  description = signal('');
}`;

  colorPickerCode = `import { ColorPickerComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [ColorPickerComponent],
  template: \`
    <ngx-color-picker
      label="Accent Color"
      [value]="color()"
      (colorChange)="color.set($event)"
    />
  \`
})
export class MyComponent {
  color = signal('#1a73e8');
}`;

  timePickerCode = `import { TimePickerComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [TimePickerComponent],
  template: \`
    <ngx-time-picker
      [value]="time()"
      label="Meeting Time"
      [use12h]="true"
      (timeChange)="time.set($event)"
    />
  \`
})
export class MyComponent {
  time = signal('');
}`;

  dateRangePickerCode = `import { DateRangePickerComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [DateRangePickerComponent],
  template: \`
    <ngx-date-range-picker
      label="Travel Dates"
      (rangeChange)="range.set($event)"
    />
  \`
})
export class MyComponent {
  range = signal<{ start: string; end: string }>({ start: '', end: '' });
}`;

  sliderApi: ApiRow[] = [
    { name: 'label', type: 'string', default: "''", description: 'Label text displayed above the slider.' },
    { name: 'min', type: 'number', default: '0', description: 'Minimum selectable value.' },
    { name: 'max', type: 'number', default: '100', description: 'Maximum selectable value.' },
    { name: 'step', type: 'number', default: '1', description: 'Step interval for the thumb movement.' },
    {
      name: 'range',
      type: 'boolean',
      default: 'false',
      description: 'When true, renders dual thumbs on a single track for range selection.',
    },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables user interaction.' },
    {
      name: 'showValue',
      type: 'boolean',
      default: 'true',
      description: 'Shows current value or low-high range in the label row.',
    },
    {
      name: 'showTicks',
      type: 'boolean',
      default: 'false',
      description: 'Displays min/max tick labels below the track.',
    },
    { name: '(valueChange)', type: 'number', default: '—', description: 'Emitted when single-value mode changes.' },
    {
      name: '(rangeChange)',
      type: '[number, number]',
      default: '—',
      description: 'Emitted when range mode changes as [low, high].',
    },
  ];

  switchApi: ApiRow[] = [
    { name: 'onLabel', type: 'string', default: "'On'", description: 'Text shown for the enabled state.' },
    { name: 'offLabel', type: 'string', default: "'Off'", description: 'Text shown for the disabled state.' },
    { name: 'size', type: "'sm'|'md'|'lg'", default: "'md'", description: 'Visual size of the switch.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables clicking the switch.' },
    {
      name: 'status',
      type: "'default'|'success'|'warning'|'error'",
      default: "'default'",
      description: 'Enterprise validation status state.',
    },
    { name: 'error', type: 'string', default: "''", description: 'Error message. If present, sets status to error.' },
    { name: 'hint', type: 'string', default: "''", description: 'Helper text shown below the switch.' },
    { name: '(checkedChange)', type: 'boolean', default: '—', description: 'Emitted when the switch toggles.' },
  ];

  ratingApi: ApiRow[] = [
    { name: 'max', type: 'number', default: '5', description: 'Number of rating stars to render.' },
    { name: 'label', type: 'string', default: "''", description: 'Label shown before the stars.' },
    { name: 'readonly', type: 'boolean', default: 'false', description: 'Prevents the user from changing the rating.' },
    {
      name: 'showValue',
      type: 'boolean',
      default: 'false',
      description: 'Shows the numeric rating value next to the stars.',
    },
    {
      name: 'status',
      type: "'default'|'success'|'warning'|'error'",
      default: "'default'",
      description: 'Enterprise validation status state.',
    },
    { name: 'error', type: 'string', default: "''", description: 'Error message. If present, sets status to error.' },
    { name: 'hint', type: 'string', default: "''", description: 'Helper text shown below the stars.' },
    { name: '(ratingChange)', type: 'number', default: '—', description: 'Emitted when the selected rating changes.' },
  ];

  numericTextBoxApi: ApiRow[] = [
    { name: 'label', type: 'string', default: "''", description: 'Label text shown above the numeric input.' },
    { name: 'value', type: 'number', default: '0', description: 'Controlled numeric value displayed in the input.' },
    { name: 'min', type: 'number', default: '-Infinity', description: 'Minimum allowed value.' },
    { name: 'max', type: 'number', default: 'Infinity', description: 'Maximum allowed value.' },
    { name: 'step', type: 'number', default: '1', description: 'Increment or decrement amount.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables text entry and spinner buttons.' },
    { name: 'placeholder', type: 'string', default: "''", description: 'Placeholder text when empty.' },
    { name: 'prefix', type: 'string', default: "''", description: 'Text shown before the numeric input.' },
    { name: 'suffix', type: 'string', default: "''", description: 'Text shown after the numeric input.' },
    {
      name: '(valueChange)',
      type: 'number',
      default: '—',
      description: 'Emitted when the value changes through typing or spin buttons.',
    },
  ];

  textareaApi: ApiRow[] = [
    { name: 'label', type: 'string', default: "''", description: 'Label displayed above the textarea.' },
    { name: 'placeholder', type: 'string', default: "''", description: 'Placeholder text when empty.' },
    { name: 'rows', type: 'number', default: '4', description: 'Initial visible textarea rows.' },
    {
      name: 'maxlength',
      type: 'number',
      default: '0',
      description: 'Maximum characters allowed. 0 disables the limit.',
    },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables typing.' },
    {
      name: 'autoResize',
      type: 'boolean',
      default: 'false',
      description: 'Marks the textarea for auto-resize styling behavior.',
    },
    { name: 'hint', type: 'string', default: "''", description: 'Helper text shown below the textarea.' },
    { name: 'error', type: 'string', default: "''", description: 'Error text shown instead of the hint.' },
    { name: '(valueChange)', type: 'string', default: '—', description: 'Emitted whenever the text changes.' },
  ];

  colorPickerApi: ApiRow[] = [
    { name: 'label', type: 'string', default: "''", description: 'Label shown above the color picker trigger.' },
    { name: '(colorChange)', type: 'string', default: '—', description: 'Emitted with the selected hex color value.' },
  ];

  timePickerApi: ApiRow[] = [
    { name: 'label', type: 'string', default: "''", description: 'Label shown above the time picker.' },
    {
      name: 'value',
      type: 'string',
      default: "'09:00'",
      description: 'Controlled time value. Accepts HH:mm or h:mm AM/PM input.',
    },
    { name: 'use12h', type: 'boolean', default: 'false', description: 'Uses 12-hour display with AM/PM selector.' },
    {
      name: '(timeChange)',
      type: 'string',
      default: '—',
      description: 'Emitted with the selected time as HH:mm, even in 12-hour mode.',
    },
  ];

  dateRangePickerApi: ApiRow[] = [
    { name: 'label', type: 'string', default: "''", description: 'Label shown above the range picker.' },
    {
      name: '(rangeChange)',
      type: '{ start: string; end: string }',
      default: '—',
      description: 'Emitted when a full date range is selected.',
    },
  ];

  inputCssVars: { name: string; default: string; description: string }[] = [
    { name: '--ngx-input-border', default: '#ced4da', description: 'Default border color.' },
    { name: '--ngx-input-focus', default: '#1a73e8', description: 'Border and ring color when focused.' },
    { name: '--ngx-input-error', default: '#e74c3c', description: 'Border and text color in error state.' },
    { name: '--ngx-input-bg', default: '#ffffff', description: 'Input background color.' },
    { name: '--ngx-input-disabled-bg', default: '#f8f9fa', description: 'Background when disabled.' },
    { name: '--ngx-input-label', default: '#495057', description: 'Label text color.' },
    { name: '--ngx-input-hint', default: '#6c757d', description: 'Hint and placeholder text color.' },
  ];

  fileUploadCode = `import { FileUploadComponent } from 'ngx-core-components/inputs';

@Component({
  imports: [FileUploadComponent],
  template: \\\`
    <!-- Standard uploader supporting images & PDFs up to 10MB -->
    <ngx-file-upload
      [multiple]="true"
      accept="image/*, .pdf"
      [maxSize]="10485760"
      (filesSelected)="onFilesSelected($event)"
      (fileRemoved)="onFileRemoved($event)"
      (uploadComplete)="onUploadComplete($event)"
      (uploadError)="onUploadError($event)"
    />
  \\\`
})
export class MyComponent {
  onFilesSelected(files: File[]) {
    console.log('Files added to queue:', files);
  }

  onFileRemoved(file: File) {
    console.log('File removed from queue:', file);
  }

  onUploadComplete(event: { file: File; response: any }) {
    console.log('Upload complete for:', event.file.name);
  }

  onUploadError(event: { file: File; error: any }) {
    console.error('Upload failed for:', event.file.name, event.error);
  }
}`;

  fileUploadApi: ApiRow[] = [
    { name: 'multiple', type: 'boolean', default: 'false', description: 'Allows selecting/dropping multiple files.' },
    {
      name: 'accept',
      type: 'string',
      default: "''",
      description: 'Comma-separated list of allowed file extensions or MIME types (e.g. "image/*, .pdf").',
    },
    {
      name: 'maxSize',
      type: 'number',
      default: '0',
      description: 'Maximum file size in bytes. 0 means unlimited size.',
    },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables drag-and-drop and clicks.' },
    { name: 'theme', type: "'light' | 'dark'", default: "'light'", description: 'Color scheme variant.' },
    {
      name: 'uploadUrl',
      type: 'string',
      default: "''",
      description: 'Endpoint destination for files (currently simulates upload progress).',
    },
    {
      name: '(filesSelected)',
      type: 'File[]',
      default: '—',
      description: 'Emitted when new valid files are selected/dropped.',
    },
    {
      name: '(fileRemoved)',
      type: 'File',
      default: '—',
      description: 'Emitted when a file is removed from the queue.',
    },
    {
      name: '(uploadProgress)',
      type: '{ file: File, progress: number }',
      default: '—',
      description: 'Emitted during upload progress tick.',
    },
    {
      name: '(uploadComplete)',
      type: '{ file: File, response: any }',
      default: '—',
      description: 'Emitted on successful upload completion.',
    },
    {
      name: '(uploadError)',
      type: '{ file: File, error: any }',
      default: '—',
      description: 'Emitted when the file upload fails.',
    },
  ];

  maskedInputCode = `import { MaskedInputComponent } from 'ngx-core-components/inputs';

<ngx-masked-input label="Phone" mask="phone" [(ngModel)]="phone" />
<ngx-masked-input label="Budget" mode="currency" currencySymbol="$" [(ngModel)]="budget" />`;

  maskedInputApi: ApiRow[] = [
    {
      name: 'mask',
      type: "'phone' | 'credit-card' | 'date' | 'ssn' | string",
      default: "'(000) 000-0000'",
      description: 'Preset mask key or custom pattern using 0/A/*.',
    },
    {
      name: 'mode',
      type: "'mask' | 'currency'",
      default: "'mask'",
      description: 'Pattern mask mode or formatted currency input.',
    },
    { name: 'currencySymbol', type: 'string', default: "'$'", description: 'Currency prefix in currency mode.' },
    {
      name: 'emitMasked',
      type: 'boolean',
      default: 'false',
      description: 'Emit formatted value instead of unmasked value.',
    },
  ];

  otpInputCode = `import { OtpInputComponent } from 'ngx-core-components/inputs';

<ngx-otp-input label="Verification Code" [length]="6" (completed)="onComplete($event)" />`;

  otpInputApi: ApiRow[] = [
    { name: 'length', type: 'number', default: '6', description: 'Number of verification cells.' },
    {
      name: 'inputType',
      type: "'numeric' | 'alphanumeric'",
      default: "'numeric'",
      description: 'Allowed character set.',
    },
    { name: 'masked', type: 'boolean', default: 'false', description: 'Masks digit characters as password dots.' },
    { name: '(completed)', type: 'string', default: '—', description: 'Emitted once all cells are populated.' },
  ];

  markdownEditorCode = `import { MarkdownEditorComponent } from 'ngx-core-components/inputs';

<ngx-markdown-editor label="Notes" mode="split" [(ngModel)]="markdown" [showToolbar]="true" />`;

  markdownEditorApi: ApiRow[] = [
    {
      name: 'mode',
      type: "'write' | 'preview' | 'split'",
      default: "'write'",
      description: 'Editor view layout mode.',
    },
    {
      name: 'showToolbar',
      type: 'boolean',
      default: 'true',
      description: 'Shows formatting toolbar and mode toggle buttons.',
    },
    { name: 'minHeight', type: 'number', default: '180', description: 'Minimum height (px) for editor/preview panes.' },
  ];

  transferListCode = `import { TransferListComponent } from 'ngx-core-components/inputs';

<ngx-transfer-list [items]="items" [(targetKeys)]="assignedKeys" [searchable]="true" />`;

  transferListApi: ApiRow[] = [
    { name: 'items', type: 'TransferListItem[]', default: '[]', description: 'Available source/target items.' },
    {
      name: 'targetKeys',
      type: 'model<string[]>',
      default: '[]',
      description: 'Two-way signal array of assigned item keys.',
    },
    { name: 'searchable', type: 'boolean', default: 'true', description: 'Enables per-column search inputs.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables list selection and move controls.' },
  ];

  currencyInputCode = `import { CurrencyInputComponent } from 'ngx-core-components/inputs';

<ngx-currency-input label="Contract Value" currency="USD" locale="en-US" [(ngModel)]="amount" />`;

  currencyInputApi: ApiRow[] = [
    {
      name: 'currency',
      type: 'string',
      default: "'USD'",
      description: 'ISO 4217 currency code used for Intl formatting.',
    },
    {
      name: 'locale',
      type: 'string',
      default: "'en-US'",
      description: 'BCP 47 locale tag for decimal and grouping format.',
    },
    { name: 'decimals', type: 'number', default: '2', description: 'Number of decimal places formatted on blur.' },
    { name: 'allowNegative', type: 'boolean', default: 'false', description: 'Allows negative currency amounts.' },
    { name: '(valueChange)', type: 'number | null', default: '—', description: 'Emitted when numeric value updates.' },
  ];

  phoneInputCode = `import { PhoneInputComponent } from 'ngx-core-components/inputs';

<ngx-phone-input label="Phone" defaultCountry="US" [(ngModel)]="phone" />`;

  phoneInputApi: ApiRow[] = [
    { name: 'defaultCountry', type: 'string', default: "'US'", description: 'Initial ISO country code.' },
    {
      name: 'countries',
      type: 'PhoneCountryCode[]',
      default: 'DEFAULT_PHONE_COUNTRIES',
      description: 'Country dial codes.',
    },
    { name: '(valueChange)', type: 'string', default: '—', description: 'Emits dial code + national number.' },
    { name: '(countryChange)', type: 'PhoneCountryCode', default: '—', description: 'Emits selected country entry.' },
  ];

  inlineEditCode = `import { InlineEditComponent } from 'ngx-core-components/inputs';

<ngx-inline-edit [value]="title()" (saved)="title.set($event)" />`;

  inlineEditApi: ApiRow[] = [
    { name: 'value', type: 'string', default: 'undefined', description: 'Bound text value.' },
    { name: 'required', type: 'boolean', default: 'false', description: 'Requires non-empty input before saving.' },
    { name: 'showActions', type: 'boolean', default: 'true', description: 'Shows inline save/cancel action buttons.' },
    { name: '(saved)', type: 'string', default: '—', description: 'Emitted when the draft is committed.' },
    {
      name: '(cancelled)',
      type: 'void',
      default: '—',
      description: 'Emitted when editing is cancelled via Escape/button.',
    },
  ];
}
