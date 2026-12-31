export type PdfAnnotationTool = 'select' | 'highlight' | 'note' | 'text' | 'draw';

export interface PdfAnnotation {
  id: string;
  page: number; // 1-indexed
  type: Exclude<PdfAnnotationTool, 'select'>;
  x: number; // % 0-100
  y: number; // % 0-100
  width?: number; // %
  height?: number; // %
  color: string;
  text?: string;
  path?: { x: number; y: number }[];
  createdAt: string;
}

export interface PdfDocumentPage {
  pageNumber: number;
  title?: string;
  heading?: string;
  paragraphs: string[];
  meta?: string;
}

export interface PdfSearchMatch {
  pageNumber: number;
  paragraphIndex: number;
  matchIndexInPage: number;
  snippet: string;
}

export interface PdfMetadata {
  version: string;
  pageCount: number;
  byteSize: number;
  title: string;
}

export interface TextHighlightPart {
  text: string;
  hit: boolean;
}

export function inspectPdfBytes(bytes: Uint8Array, fallbackName = 'Document.pdf'): PdfMetadata {
  const sampleLen = Math.min(bytes.byteLength, 200_000);
  const decoder = new TextDecoder('latin1');
  const text = decoder.decode(bytes.subarray(0, sampleLen));
  const fullText = bytes.byteLength <= 2_000_000 ? decoder.decode(bytes) : text;

  const versionMatch = text.match(/%PDF-(\d+\.\d+)/);
  const pageMatches = fullText.match(/\/Type\s*\/Page\b(?!s)/g);
  const titleMatch = text.match(/\/Title\s*\(([^)]{1,120})\)/);

  return {
    version: versionMatch ? versionMatch[1] : '1.7',
    pageCount: pageMatches ? Math.max(1, pageMatches.length) : 1,
    byteSize: bytes.byteLength,
    title: titleMatch ? titleMatch[1].replace(/\\([()\\])/g, '$1') : fallbackName,
  };
}

export function searchDocumentPages(pages: PdfDocumentPage[], query: string): PdfSearchMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const matches: PdfSearchMatch[] = [];

  for (const page of pages) {
    let pageMatchIdx = 0;
    const allLines = [...(page.heading ? [page.heading] : []), ...page.paragraphs];
    allLines.forEach((line, pIdx) => {
      const lower = line.toLowerCase();
      let from = 0;
      while (true) {
        const idx = lower.indexOf(q, from);
        if (idx === -1) break;
        const start = Math.max(0, idx - 24);
        const end = Math.min(line.length, idx + q.length + 24);
        matches.push({
          pageNumber: page.pageNumber,
          paragraphIndex: pIdx,
          matchIndexInPage: pageMatchIdx++,
          snippet: line.slice(start, end),
        });
        from = idx + q.length;
      }
    });
  }
  return matches;
}

export function highlightTextParts(text: string, query: string): TextHighlightPart[] {
  const q = query.trim();
  if (!q) return [{ text, hit: false }];
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const parts: TextHighlightPart[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const idx = lower.indexOf(qLower, cursor);
    if (idx === -1) {
      parts.push({ text: text.slice(cursor), hit: false });
      break;
    }
    if (idx > cursor) parts.push({ text: text.slice(cursor, idx), hit: false });
    parts.push({ text: text.slice(idx, idx + q.length), hit: true });
    cursor = idx + q.length;
  }
  return parts;
}

export function pointsToSvgPath(points: { x: number; y: number }[] | undefined): string {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y} L ${points[0].x + 0.1} ${points[0].y + 0.1}`;
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
}

export function escapePrintHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates a PDF iframe/resource URL before passing it to `bypassSecurityTrustResourceUrl`.
 * Allows `blob:`, `http:`, `https:`, `data:application/pdf;`, and safe relative paths.
 * Rejects `javascript:`, unsafe `data:` MIME types, protocol-relative URLs, and control chars.
 */
export function sanitizePdfResourceUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (
    [...trimmed].some(ch => {
      const code = ch.charCodeAt(0);
      return code <= 0x1f || code === 0x7f;
    })
  ) {
    return null;
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('blob:') || lower.startsWith('data:application/pdf;')) {
    return trimmed;
  }
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : null;
    } catch {
      return null;
    }
  }
  // Reject protocol-relative URLs (`//evil.com`) and any unknown scheme (`javascript:`, `vbscript:`, etc.)
  if (trimmed.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return null;
  }
  return trimmed;
}
