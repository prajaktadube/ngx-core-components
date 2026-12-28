import type { Meta, StoryObj } from '@storybook/angular';
import { GridImportWizardComponent } from './grid-import-wizard.component';

const meta: Meta<GridImportWizardComponent> = {
  title: 'Data Presentation/Data Grid/GridImportWizard',
  component: GridImportWizardComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<GridImportWizardComponent>;

export const Default: Story = {
  args: {
    columns: [
      { field: 'name', title: 'Name', validators: [{ type: 'required', message: 'Required' }] },
      { field: 'department', title: 'Department' },
      { field: 'salary', title: 'Salary', columnType: 'number' },
    ],
  },
};
