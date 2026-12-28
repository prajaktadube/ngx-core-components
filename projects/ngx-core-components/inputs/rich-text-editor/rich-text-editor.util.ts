/**
 * Safe HTML sanitizer, Markdown converter, and JSON document serializer
 * for `RichTextEditorComponent`. Zero external dependencies.
 */

export interface RichTextMention {
  id: string;
  label: string;
  subtitle?: string;
}

export interface RichTextDocNode {
  type: string;
  attrs?: Record<string, unknown>;
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: RichTextDocNode[];
}

export type RichTextAiCommand = 'rewrite' | 'summarize' | 'fix-grammar' | 'professional' | 'expand' | 'shorten';

export interface RichTextAiActionEvent {
  command: RichTextAiCommand;
  selectedText: string;
  fullText: string;
  fullHtml: string;
}

export type RichTextEditorMode = 'visual' | 'html' | 'markdown' | 'json';

export function sanitizeRichHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof DOMParser === 'undefined') {
    return rawHtml
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
      .replace(/javascript:/gi, '');
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  doc.querySelectorAll('script, style, iframe, object, embed, form').forEach(el => el.remove());
  doc.querySelectorAll('*').forEach(el => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      } else if ((name === 'href' || name === 'src') && val.startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML;
}

export function htmlToMarkdown(html: string): string {
  if (!html) return '';
  let md = sanitizeRichHtml(html);
  md = md
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '# $1\n\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '## $1\n\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '### $1\n\n')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, '> $1\n\n')
    .replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, '```\n$1\n```\n\n')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
    .replace(/<(s|strike|del)[^>]*>([\s\S]*?)<\/\1>/gi, '~~$2~~')
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*\/?>/gi, '![$2]($1)')
    .replace(/<img[^>]*src="([^"]*)"[^>]*\/?>/gi, '![]($1)')
    .replace(/<input[^>]*type="checkbox"[^>]*checked[^>]*>\s*/gi, '[x] ')
    .replace(/<input[^>]*type="checkbox"[^>]*>\s*/gi, '[ ] ')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
    .replace(/<\/?(ul|ol)[^>]*>/gi, '\n')
    .replace(/<hr\s*\/?>/gi, '\n---\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '$1\n\n')
    .replace(/<[^>]+>/g, '');
  return md
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function htmlToDocJson(html: string): RichTextDocNode {
  const safe = sanitizeRichHtml(html);
  if (typeof DOMParser === 'undefined') {
    return { type: 'doc', content: [{ type: 'paragraph', content: safe ? [{ type: 'text', text: safe }] : [] }] };
  }
  const doc = new DOMParser().parseFromString(safe, 'text/html');
  const convertInline = (node: Node): RichTextDocNode[] => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = node.textContent ?? '';
      return txt ? [{ type: 'text', text: txt }] : [];
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return [];
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'span' && el.classList.contains('rte-mention')) {
      return [
        {
          type: 'mention',
          attrs: { id: el.getAttribute('data-mention-id') ?? '', label: el.textContent ?? '' },
        },
      ];
    }
    if (tag === 'br') return [{ type: 'hardBreak' }];
    const children = Array.from(el.childNodes).flatMap(convertInline);
    if (tag === 'strong' || tag === 'b') {
      return children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'bold' }] }));
    }
    if (tag === 'em' || tag === 'i') {
      return children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'italic' }] }));
    }
    if (tag === 'u') {
      return children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'underline' }] }));
    }
    if (tag === 'code') {
      return children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'code' }] }));
    }
    if (tag === 'a') {
      const href = el.getAttribute('href') ?? '';
      return children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'link', attrs: { href } }] }));
    }
    return children;
  };

  const convertBlock = (el: Element): RichTextDocNode => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      return {
        type: 'heading',
        attrs: { level: Number(tag[1]) },
        content: Array.from(el.childNodes).flatMap(convertInline),
      };
    }
    if (tag === 'pre') return { type: 'codeBlock', content: [{ type: 'text', text: el.textContent ?? '' }] };
    if (tag === 'blockquote') return { type: 'blockquote', content: Array.from(el.childNodes).flatMap(convertInline) };
    if (tag === 'hr') return { type: 'horizontalRule' };
    if (tag === 'img') {
      return { type: 'image', attrs: { src: el.getAttribute('src') ?? '', alt: el.getAttribute('alt') ?? '' } };
    }
    if (tag === 'ul' || tag === 'ol') {
      return {
        type: tag === 'ul' ? 'bulletList' : 'orderedList',
        content: Array.from(el.children).map(li => ({
          type: 'listItem',
          content: Array.from(li.childNodes).flatMap(convertInline),
        })),
      };
    }
    if (tag === 'table') {
      return {
        type: 'table',
        content: Array.from(el.querySelectorAll('tr')).map(tr => ({
          type: 'tableRow',
          content: Array.from(tr.querySelectorAll('th,td')).map(cell => ({
            type: cell.tagName.toLowerCase() === 'th' ? 'tableHeader' : 'tableCell',
            content: Array.from(cell.childNodes).flatMap(convertInline),
          })),
        })),
      };
    }
    return { type: 'paragraph', content: Array.from(el.childNodes).flatMap(convertInline) };
  };

  const blocks = Array.from(doc.body.children).map(convertBlock);
  if (!blocks.length && doc.body.textContent?.trim()) {
    blocks.push({ type: 'paragraph', content: [{ type: 'text', text: doc.body.textContent.trim() }] });
  }
  return { type: 'doc', content: blocks };
}
