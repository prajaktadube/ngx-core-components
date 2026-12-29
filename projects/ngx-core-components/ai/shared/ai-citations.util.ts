import type { RAGSource } from '../ai-rag-inspector/models';

export type CitationExportFormat = 'markdown' | 'apa' | 'json';

export function escapeHtml(unsafe: string): string {
  return (unsafe ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

/**
 * Splits text into plain/matched segments without generating raw HTML strings,
 * making snippet highlighting immune to XSS injection.
 */
export function splitHighlightSegments(text: string, query: string): HighlightSegment[] {
  const source = text ?? '';
  const trimmed = (query ?? '').trim();
  if (!source || !trimmed) return [{ text: source, match: false }];

  const tokens = trimmed
    .split(/\s+/)
    .filter(t => t.length > 0)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);

  if (tokens.length === 0) return [{ text: source, match: false }];

  const regex = new RegExp(`(${tokens.join('|')})`, 'gi');
  const segments: HighlightSegment[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = regex.exec(source)) !== null) {
    if (m.index > lastIndex) {
      segments.push({ text: source.slice(lastIndex, m.index), match: false });
    }
    segments.push({ text: m[0], match: true });
    lastIndex = m.index + m[0].length;
    if (m[0].length === 0) break;
  }

  if (lastIndex < source.length) {
    segments.push({ text: source.slice(lastIndex), match: false });
  }
  return segments;
}

/**
 * Formats RAG sources into Markdown, APA-style references, or structured JSON.
 */
export function formatCitations(sources: RAGSource[], format: CitationExportFormat): string {
  if (format === 'json') {
    return JSON.stringify(
      sources.map((s, idx) => ({
        index: idx + 1,
        id: s.id,
        title: s.title,
        sourceType: s.sourceType,
        score: Number(s.score.toFixed(4)),
        author: s.metadata?.author,
        publishDate: s.metadata?.publishDate,
        url: s.metadata?.url,
        pageNumber: s.metadata?.pageNumber,
        snippet: s.snippet,
      })),
      null,
      2
    );
  }

  if (format === 'apa') {
    return sources
      .map(s => {
        const author = s.metadata?.author || s.title;
        const year = s.metadata?.publishDate ? ` (${s.metadata.publishDate})` : ' (n.d.)';
        const page = s.metadata?.pageNumber ? `, p. ${s.metadata.pageNumber}` : '';
        const url = s.metadata?.url && /^https?:\/\//i.test(s.metadata.url) ? ` ${s.metadata.url}` : '';
        return `${author}${year}. *${s.title}*${page}.${url}`.trim();
      })
      .join('\n');
  }

  return sources
    .map((s, i) => {
      const score = `${Math.round(s.score * 100)}%`;
      const metaParts = [
        s.sourceType.toUpperCase(),
        s.metadata?.pageNumber ? `p.${s.metadata.pageNumber}` : '',
        score,
      ].filter(Boolean);
      const url = s.metadata?.url && /^https?:\/\//i.test(s.metadata.url) ? s.metadata.url : '';
      const heading = url ? `[${s.title}](${url})` : `**${s.title}**`;
      return `${i + 1}. ${heading} (${metaParts.join(' · ')})\n   > ${s.snippet.replace(/\r?\n/g, '\n   > ')}`;
    })
    .join('\n\n');
}
