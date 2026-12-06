function toNames(rawName, fallback) {
  const name = rawName || fallback;
  const dashedName = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const camelName = dashedName.replace(/-([a-z])/g, g => g[1].toUpperCase());
  const pascalName = camelName.charAt(0).toUpperCase() + camelName.slice(1);
  return { dashedName, camelName, pascalName };
}

function crudGrid(options) {
  return (tree, context) => {
    const { dashedName, pascalName } = toNames(options && options.name, 'crud-grid');
    const filePath = `src/app/${dashedName}/${dashedName}.component.ts`;

    const content = `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataGridComponent, GridColumnDef, GridRowUpdateEvent } from 'ngx-core-components/grid';

export interface ${pascalName}Record {
  id: number;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

@Component({
  selector: 'app-${dashedName}',
  standalone: true,
  imports: [CommonModule, DataGridComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`
    <section style="padding: 24px; display: flex; flex-direction: column; gap: 16px;">
      <header style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
        <h2 style="margin: 0; font-family: var(--ngx-font-family, system-ui);">${pascalName} Manager</h2>
        <button type="button" (click)="addRecord()" style="padding: 8px 14px; border-radius: 8px; border: 0; background: var(--ngx-color-primary, #4f46e5); color: #fff; cursor: pointer;">
          + Add Record
        </button>
      </header>

      <ngx-data-grid
        [data]="records()"
        [columns]="columns"
        [editable]="true"
        [selectable]="true"
        [showGlobalSearch]="true"
        [showColumnChooser]="true"
        [showFilterBuilder]="true"
        [showStatusBar]="true"
        [cellSelection]="true"
        [keyboardNavigation]="true"
        (rowUpdate)="onRowUpdate($event)"
      />
    </section>
  \`,
})
export class ${pascalName}Component {
  readonly records = signal<${pascalName}Record[]>([
    { id: 1, name: 'Alice Smith', email: 'alice@example.com', role: 'Admin', active: true },
    { id: 2, name: 'Bob Jones', email: 'bob@example.com', role: 'Editor', active: true },
    { id: 3, name: 'Charlie Brown', email: 'charlie@example.com', role: 'Viewer', active: false },
  ]);

  readonly columns: GridColumnDef<${pascalName}Record>[] = [
    { field: 'id', title: 'ID', width: 80, sortable: true },
    { field: 'name', title: 'Name', sortable: true, filterable: true, editable: true },
    { field: 'email', title: 'Email', sortable: true, filterable: true, editable: true },
    { field: 'role', title: 'Role', sortable: true, filterable: true, editable: true },
  ];

  addRecord(): void {
    const current = this.records();
    const nextId = current.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    this.records.set([
      ...current,
      { id: nextId, name: \`User \${nextId}\`, email: \`user\${nextId}@example.com\`, role: 'Viewer', active: true },
    ]);
  }

  onRowUpdate(event: GridRowUpdateEvent<${pascalName}Record>): void {
    this.records.update(list =>
      list.map((item, idx) => (idx === event.index ? event.updated : item))
    );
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

module.exports = { crudGrid };
