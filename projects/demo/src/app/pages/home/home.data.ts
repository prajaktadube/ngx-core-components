import type { HomeNewPreviewKind } from './home-new-preview.component';

export interface FeaturedComponent {
  path: string;
  title: string;
  description: string;
  icon: string;
  preview: 'grid' | 'timeline' | 'chart' | 'form';
}

export interface NewComponentCard {
  path: string;
  title: string;
  description: string;
  icon: string;
  preview: HomeNewPreviewKind;
  badge?: string;
}

export interface ExampleCard {
  path: string;
  title: string;
  description: string;
  ctaLabel: string;
  kind: 'dashboard' | 'project' | 'ai';
  icon: string;
}

export const FEATURED_COMPONENTS: FeaturedComponent[] = [
  {
    path: '/grid',
    title: 'Data Grid',
    description: 'Flexible tables with sorting, filtering, and inline editing.',
    icon: '▦',
    preview: 'grid',
  },
  {
    path: '/gantt',
    title: 'Gantt',
    description: 'Visualize project plans with interactive timelines.',
    icon: '▤',
    preview: 'timeline',
  },
  {
    path: '/charts',
    title: 'Charts',
    description: 'Interactive native SVG charts for complex datasets.',
    icon: '▥',
    preview: 'chart',
  },
  {
    path: '/inputs',
    title: 'Form Builder',
    description: 'Compose dynamic forms with accessible Angular controls.',
    icon: '▣',
    preview: 'form',
  },
];

export const NEW_COMPONENTS: NewComponentCard[] = [
  {
    path: '/flow-editor',
    title: 'Flow Editor',
    description: 'Node-graph studio for AI pipelines, circuits, custom icons & bridges.',
    icon: '⬡',
    preview: 'flow',
    badge: 'NEW',
  },
  {
    path: '/query-builder',
    title: 'Query Builder',
    description: 'Visual AND/OR/NOT rules exporting SQL, MongoDB, OData & JSON-Logic.',
    icon: '⫰',
    preview: 'query',
    badge: 'NEW',
  },
  {
    path: '/spreadsheet',
    title: 'Spreadsheet',
    description: 'Excel-like workbook with formulas, ranges, clipboard & sheet tabs.',
    icon: '⊞',
    preview: 'sheet',
    badge: 'NEW',
  },
  {
    path: '/pdf-viewer',
    title: 'PDF Viewer',
    description: 'Zero-dep PDF preview, zoom, search, annotations & print.',
    icon: '◫',
    preview: 'pdf',
    badge: 'NEW',
  },
];

export const EXAMPLE_CARDS: ExampleCard[] = [
  {
    path: '/dashboard-layout',
    title: 'Enterprise dashboard',
    description: 'Build interactive dashboards with draggable grid widgets.',
    ctaLabel: 'Explore example',
    kind: 'dashboard',
    icon: '▥',
  },
  {
    path: '/kanban',
    title: 'Project management',
    description: 'Streamline workflows with Kanban boards and task tracking.',
    ctaLabel: 'View example',
    kind: 'project',
    icon: '▦',
  },
  {
    path: '/ai',
    title: 'AI-powered interfaces',
    description: 'Build AI chat, RAG inspector, prompt studio & SSE streaming UI.',
    ctaLabel: 'Discover more',
    kind: 'ai',
    icon: '✦',
  },
];
