import type { Meta, StoryObj } from '@storybook/angular';
import { PdfViewerComponent } from './pdf-viewer.component';
import type { PdfDocumentPage } from './pdf-viewer.util';

const samplePages: PdfDocumentPage[] = [
  {
    pageNumber: 1,
    title: 'Architecture Review.pdf',
    heading: '1. Executive Summary',
    paragraphs: [
      'ngx-core-components ships 200+ standalone, signal-based Angular components with zero runtime dependencies beyond tslib.',
      'This document outlines the Q1 roadmap for enterprise Grid, Spreadsheet, TreeList, and PDF Viewer capabilities.',
    ],
    meta: 'Confidential — Internal Architecture Board',
  },
  {
    pageNumber: 2,
    title: 'Architecture Review.pdf',
    heading: '2. Security & Performance Benchmarks',
    paragraphs: [
      'Initial demo bundle remains under 500 kB thanks to secondary entrypoints (ngx-core-components/i18n/locales).',
      'All HTML exports and PDF print frames escape untrusted strings prior to rendering.',
    ],
    meta: 'Reviewed Dec 2026',
  },
];

const meta: Meta<PdfViewerComponent> = {
  title: 'Data Presentation/PDF Viewer/PdfViewer',
  component: PdfViewerComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<PdfViewerComponent>;

export const AnnotatedDocument: Story = {
  args: {
    title: 'Architecture Review.pdf',
    pages: samplePages,
    height: 540,
    allowAnnotations: true,
  },
};

export const ReadOnlyPreview: Story = {
  args: {
    title: 'Architecture Review.pdf',
    pages: samplePages,
    height: 480,
    allowAnnotations: false,
  },
};
