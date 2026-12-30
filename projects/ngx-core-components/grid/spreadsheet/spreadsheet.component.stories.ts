import type { Meta, StoryObj } from '@storybook/angular';
import { SpreadsheetComponent } from './spreadsheet.component';
import type { SpreadsheetSheet } from './spreadsheet-formula.util';

const budgetWorkbook: SpreadsheetSheet[] = [
  {
    id: 'budget',
    name: 'Q4 Budget',
    rows: 16,
    cols: 8,
    cells: {
      A1: { raw: 'Category', style: { bold: true, bg: '#eef2ff' } },
      B1: { raw: 'Q3 Actual', style: { bold: true, bg: '#eef2ff', align: 'right' } },
      C1: { raw: 'Q4 Forecast', style: { bold: true, bg: '#eef2ff', align: 'right' } },
      D1: { raw: 'Delta', style: { bold: true, bg: '#eef2ff', align: 'right' } },
      E1: { raw: 'Status', style: { bold: true, bg: '#eef2ff', align: 'center' } },
      A2: { raw: 'Cloud Infrastructure' },
      B2: { raw: '12400', style: { format: 'currency' } },
      C2: { raw: '14200', style: { format: 'currency' } },
      D2: { raw: '=C2-B2', style: { format: 'currency' } },
      E2: { raw: '=IF(D2>1500,"Watch","OK")', style: { align: 'center' } },
      A3: { raw: 'Design & Tooling' },
      B3: { raw: '3800', style: { format: 'currency' } },
      C3: { raw: '3600', style: { format: 'currency' } },
      D3: { raw: '=C3-B3', style: { format: 'currency' } },
      E3: { raw: '=IF(D3>1500,"Watch","OK")', style: { align: 'center' } },
      A4: { raw: 'Security Audits' },
      B4: { raw: '6500', style: { format: 'currency' } },
      C4: { raw: '7200', style: { format: 'currency' } },
      D4: { raw: '=C4-B4', style: { format: 'currency' } },
      E4: { raw: '=IF(D4>1500,"Watch","OK")', style: { align: 'center' } },
      A6: { raw: 'Total', style: { bold: true, bg: '#f1f5f9' } },
      B6: { raw: '=SUM(B2:B4)', style: { bold: true, bg: '#f1f5f9', format: 'currency' } },
      C6: { raw: '=SUM(C2:C4)', style: { bold: true, bg: '#f1f5f9', format: 'currency' } },
      D6: { raw: '=SUM(D2:D4)', style: { bold: true, bg: '#f1f5f9', format: 'currency' } },
    },
  },
  {
    id: 'notes',
    name: 'Assumptions',
    rows: 12,
    cols: 6,
    cells: {
      A1: { raw: 'Parameter', style: { bold: true } },
      B1: { raw: 'Value', style: { bold: true } },
      A2: { raw: 'Growth Target' },
      B2: { raw: '0.18', style: { format: 'percent' } },
    },
  },
];

const meta: Meta<SpreadsheetComponent> = {
  title: 'Data Presentation/Data Grid Enterprise/Spreadsheet',
  component: SpreadsheetComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<SpreadsheetComponent>;

export const BudgetWorkbook: Story = {
  args: {
    sheets: budgetWorkbook,
    height: 440,
  },
};

export const BlankWorkbook: Story = {
  args: {
    height: 380,
  },
};
