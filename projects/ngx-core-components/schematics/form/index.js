function toNames(rawName, fallback) {
  const name = rawName || fallback;
  const dashedName = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const camelName = dashedName.replace(/-([a-z])/g, g => g[1].toUpperCase());
  const pascalName = camelName.charAt(0).toUpperCase() + camelName.slice(1);
  return { dashedName, camelName, pascalName };
}

function form(options) {
  return (tree, context) => {
    const { dashedName, pascalName } = toNames(options && options.name, 'custom-form');
    const filePath = `src/app/${dashedName}/${dashedName}.component.ts`;

    const content = `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilderComponent, FormBuilderField } from 'ngx-core-components/inputs';

@Component({
  selector: 'app-${dashedName}',
  standalone: true,
  imports: [CommonModule, FormBuilderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`
    <section style="max-width: 720px; padding: 24px;">
      <h2 style="margin-top: 0; font-family: var(--ngx-font-family, system-ui);">${pascalName}</h2>
      <ngx-form-builder
        [fields]="fields"
        submitLabel="Save"
        (formSubmit)="onSubmit($event)"
      />
      @if (submittedData()) {
        <pre style="margin-top: 16px; padding: 12px; border-radius: 8px; background: #f8fafc;">{{ submittedData() | json }}</pre>
      }
    </section>
  \`,
})
export class ${pascalName}Component {
  readonly submittedData = signal<Record<string, unknown> | null>(null);

  readonly fields: FormBuilderField[] = [
    { key: 'fullName', label: 'Full Name', type: 'text', required: true, step: 'Profile', stepTitle: 'Profile' },
    { key: 'email', label: 'Email', type: 'email', required: true, step: 'Profile', stepTitle: 'Profile' },
    {
      key: 'accountType',
      label: 'Account Type',
      type: 'select',
      step: 'Preferences',
      stepTitle: 'Preferences',
      options: [
        { label: 'Personal', value: 'personal' },
        { label: 'Enterprise', value: 'enterprise' },
      ],
    },
    {
      key: 'companyName',
      label: 'Company Name',
      type: 'text',
      step: 'Preferences',
      stepTitle: 'Preferences',
      visibleWhen: { field: 'accountType', operator: 'eq', value: 'enterprise' },
    },
  ];

  onSubmit(value: Record<string, unknown>): void {
    this.submittedData.set(value);
  }
}
`;

    if (tree.exists(filePath)) {
      context.logger.warn(`File ${filePath} already exists. Skipping.`);
    } else {
      tree.create(filePath, content);
      context.logger.info(`Generated ${pascalName}Component at ${filePath}`);
    }
    return tree;
  };
}

module.exports = { form };
