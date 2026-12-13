export interface FeaturedComponent {
  path: string;
  title: string;
  description: string;
  icon: string;
  preview: 'grid' | 'timeline' | 'chart' | 'form';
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
    description: 'Integrate conversational UI and prompt studios into Angular.',
    ctaLabel: 'Discover more',
    kind: 'ai',
    icon: '✦',
  },
];
