export interface JourneyCard {
  catalogId: string;
  description: string;
  tags: string[];
}

export interface CompareTrack {
  name: string;
  bestFor: string;
  route: string;
  queryParams?: Record<string, string>;
  note: string;
}

export const BUILD_CARDS: JourneyCard[] = [
  {
    catalogId: '/getting-started',
    description: 'Install the library and render your first standalone component.',
    tags: ['Install', 'Setup', 'First render'],
  },
  {
    catalogId: '/inputs',
    description: 'Build forms with textbox, dropdown, slider, date, and multiselect controls.',
    tags: ['Forms', 'Validation', 'CVA'],
  },
  {
    catalogId: '/buttons',
    description: 'Define action hierarchy with primary, secondary, split, and chip interactions.',
    tags: ['Action hierarchy', 'States', 'A11y'],
  },
  {
    catalogId: '/layout',
    description: 'Compose page structure with cards, tabs, accordions, and stepper flow.',
    tags: ['Structure', 'Progressive disclosure'],
  },
];

export const EXPLORE_CARDS: JourneyCard[] = [
  {
    catalogId: '/charts',
    description: 'Inspect line, bar, pie, sparkline, and timeline visualization patterns.',
    tags: ['Data viz', 'Tooltips', 'Legends'],
  },
  {
    catalogId: '/grid',
    description: 'Test sorting, filtering, grouping, paging, templates, and editing.',
    tags: ['Server mode', 'Editing', 'Grouping'],
  },
  {
    catalogId: '/tree-list',
    description: 'Evaluate hierarchical navigation, selection states, and keyboard control.',
    tags: ['Hierarchy', 'Keyboard', 'Selection'],
  },
  {
    catalogId: '/tooltip',
    description: 'Preview lightweight hinting versus rich contextual overlays.',
    tags: ['Overlay', 'Positioning', 'Discoverability'],
  },
];

export const COMPARE_TRACKS: CompareTrack[] = [
  {
    name: 'Gantt Basic',
    bestFor: 'Simple scheduling walkthroughs',
    route: '/gantt',
    queryParams: { tab: 'basic' },
    note: 'Fast intro to timeline interactions',
  },
  {
    name: 'Gantt Large Dataset',
    bestFor: 'Performance and virtualization checks',
    route: '/gantt',
    queryParams: { tab: 'performance' },
    note: 'Useful for enterprise-scale scenarios',
  },
  {
    name: 'Gantt Interactive',
    bestFor: 'Edit-heavy workflows with drag and dependencies',
    route: '/gantt',
    queryParams: { tab: 'interactive' },
    note: 'Best for power-user behavior validation',
  },
  {
    name: 'Transport Gantt',
    bestFor: 'Real-time vehicle logistics and multi-segment tracking',
    route: '/gantt',
    queryParams: { tab: 'fleet' },
    note: 'Allows multiple task blocks per row',
  },
  {
    name: 'Theming',
    bestFor: 'Visual consistency and token alignment',
    route: '/theming',
    note: 'Validate brand fit across components',
  },
];

export const INTEGRATE_CARDS: JourneyCard[] = [
  {
    catalogId: '/dialog',
    description: 'Embed form and confirmation flows in overlay-driven interactions.',
    tags: ['Modal flow', 'Backdrop', 'Programmatic open'],
  },
  {
    catalogId: '/feedback',
    description: 'Add status communication with badge, progress, skeleton, and notifications.',
    tags: ['Async UX', 'Load states', 'Alerts'],
  },
  {
    catalogId: '/navigation',
    description: 'Connect routes with breadcrumb and menu structures.',
    tags: ['Information architecture', 'Wayfinding'],
  },
  {
    catalogId: '/barcodes',
    description: 'Integrate utility rendering for labels, inventory, and scan workflows.',
    tags: ['Utility', 'Print', 'Scan ready'],
  },
];
