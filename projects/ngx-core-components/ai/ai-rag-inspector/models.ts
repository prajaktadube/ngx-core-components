export interface RAGSource {
  id: string;
  title: string;
  sourceType: 'pdf' | 'docx' | 'txt' | 'csv' | 'web' | 'other';
  score: number; // between 0 and 1, representing similarity
  snippet: string;
  metadata?: {
    pageNumber?: number;
    filePath?: string;
    url?: string;
    author?: string;
    publishDate?: string;
    chunkIndex?: number;
    [key: string]: any;
  };
}

export interface RAGInspectorConfig {
  highConfidenceThreshold?: number;
  showTelemetry?: boolean;
  showFilters?: boolean;
  showFeedback?: boolean;
  showViewToggle?: boolean;
  allowExclude?: boolean;
  allowCopy?: boolean;
  /** Optional context window budget in approximate tokens (0 hides the meter). */
  maxContextTokens?: number;
  /** Shows Markdown / APA / JSON formatted citation export controls. */
  showCitationExport?: boolean;
}
