export interface ChartCatalogCategory {
  id: string;
  label: string;
  icon: string;
  description: string;
  charts: readonly string[];
}

export const CHART_CATALOG_CATEGORIES: readonly ChartCatalogCategory[] = [
  {
    id: 'core',
    label: 'Core & Comparison',
    icon: '📊',
    description: 'Common chart types, comparisons, and KPI views',
    charts: [
      'Bar Chart',
      'Line Chart',
      'Area Chart',
      'Pie / Donut',
      'Combo Chart',
      'Scatter Plot',
      'Bubble Chart',
      'Sparkline',
      'Gauge Chart',
      'Radar Chart',
      'Heatmap Chart',
      'Treemap Chart',
      'Funnel / Pyramid Chart',
      'Waterfall Chart',
      'Radial Bar Chart',
      'Polar Area Chart',
      'Bullet Chart',
      'Dumbbell Chart',
      'Lollipop Chart',
      'Slope Chart',
      'Marimekko Chart',
      'Variable Pie',
      'Packed Bubble',
      'Column Pyramid',
      'Variwide',
      'Nested Donut',
      'Pyramid Chart',
      'Multi-Needle Gauge',
    ],
  },
  {
    id: 'statistics',
    label: 'Statistics & Distribution',
    icon: '📐',
    description: 'Distributions, statistical ranges, and proportions',
    charts: [
      'Box Plot Chart',
      'Violin Plot',
      'Ridgeline Chart',
      'Pareto Chart',
      'Biplot / PCA Plot',
      'Venn Diagram',
      'Word Cloud',
      'Bell Curve',
      'Histogram',
      'Error Bar',
    ],
  },
  {
    id: 'financial',
    label: 'Financial & Trading',
    icon: '📈',
    description: 'Market prices and trading-oriented views',
    charts: ['Candlestick Chart', 'Renko Chart', 'Kagi Chart', 'Point & Figure Chart'],
  },
  {
    id: 'flows',
    label: 'Flows & Hierarchies',
    icon: '🔀',
    description: 'Relationships, networks, and hierarchical data',
    charts: [
      'Sunburst Chart',
      'Sankey Chart',
      'Chord Diagram',
      'Dependency Wheel',
      'Adjacency Matrix',
      'Network Graph',
      'Treegraph',
      'Org Chart',
      'Arc Diagram',
    ],
  },
  {
    id: 'time',
    label: 'Time & Ranges',
    icon: '⏱️',
    description: 'Timelines, calendars, and interval-based data',
    charts: [
      'Step Line Chart',
      'Calendar Heatmap',
      'Range Bar',
      'Timeline Chart',
      'Area Range',
      'Area Spline Range',
      'Streamgraph',
      'Column Range',
      'Flags',
    ],
  },
  {
    id: 'maps',
    label: 'Maps & Spatial',
    icon: '🗺️',
    description: 'Geographic and spatial visualizations',
    charts: ['Wind Rose', 'Map Choropleth', 'Flowmap', 'Tilemap'],
  },
  {
    id: 'ai',
    label: 'AI & Real-time',
    icon: '🤖',
    description: 'Model, agent, and streaming data visualizations',
    charts: ['Token Streaming', 'Embedding Projection', 'Agent Cognitive Topology', 'Attention Heatmap'],
  },
];

export function getChartCategory(chart: string): ChartCatalogCategory | undefined {
  return CHART_CATALOG_CATEGORIES.find(category => category.charts.includes(chart));
}
