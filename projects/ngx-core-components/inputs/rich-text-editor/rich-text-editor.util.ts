/**
 * Safe HTML sanitizer, Markdown converter, and JSON document serializer
 * for `RichTextEditorComponent`. Zero external dependencies.
 *
 * Uses a single-pass, allowlist-based HTML tokenizer/AST builder so sanitization,
 * Markdown conversion, and JSON serialization all share the same safe parser
 * without regex HTML filtering, `DOMParser.parseFromString`, or `innerHTML`.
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

type AstNode = AstTextNode | AstElementNode;

interface AstTextNode {
  kind: 'text';
  text: string;
}

interface AstElementNode {
  kind: 'element';
  tag: string;
  attrs: Record<string, string>;
  children: AstNode[];
}

const ALLOWED_TAGS = new Set([
  'p',
  'div',
  'span',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'del',
  'sub',
  'sup',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'input',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img', 'input']);

const DROP_SUBTREE_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'svg',
  'math',
  'textarea',
  'title',
  'noscript',
  'template',
]);

const RAW_TEXT_TAGS = new Set(['script', 'style', 'textarea', 'title', 'noscript']);

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const ALLOWED_URL_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|gif|webp|bmp);base64,[a-z0-9+/=\s]+$/i;
const SAFE_SIZE_RE = /^\d{1,4}(?:%|px)?$/;
const SAFE_SPAN_RE = /^\d{1,3}$/;
const SAFE_CLASS_TOKEN_RE = /^[a-zA-Z0-9_-]+$/;

function decodeEntitiesOnce(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#[0-9]+|nbsp|amp|lt|gt|quot|apos);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith('#x')) {
      const code = Number.parseInt(lower.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    if (lower.startsWith('#')) {
      const code = Number.parseInt(lower.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[lower] ?? match;
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, ch => HTML_ESCAPE_MAP[ch] ?? ch);
}

/** Strips ASCII whitespace and control characters before inspecting a URL scheme. */
function normalizeForSchemeCheck(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) continue;
    out += raw[i];
  }
  return out;
}

function isSafeUrl(rawUrl: string, allowDataImage: boolean): boolean {
  const normalized = normalizeForSchemeCheck(rawUrl);
  if (!normalized) return false;
  if (normalized.startsWith('//')) return false;
  if (
    normalized.startsWith('/') ||
    normalized.startsWith('./') ||
    normalized.startsWith('../') ||
    normalized.startsWith('#') ||
    normalized.startsWith('?')
  ) {
    return true;
  }

  const colonIdx = normalized.indexOf(':');
  if (colonIdx === -1) return true;

  const firstSlash = normalized.indexOf('/');
  const firstQuery = normalized.indexOf('?');
  const firstHash = normalized.indexOf('#');
  const firstDelimiter = [firstSlash, firstQuery, firstHash].filter(i => i !== -1).sort((a, b) => a - b)[0] ?? -1;
  if (firstDelimiter !== -1 && firstDelimiter < colonIdx) {
    return true;
  }

  const scheme = normalized.slice(0, colonIdx).toLowerCase();
  if (ALLOWED_URL_SCHEMES.has(scheme)) {
    return true;
  }
  if (allowDataImage && scheme === 'data') {
    return SAFE_DATA_IMAGE_RE.test(normalized);
  }
  return false;
}

function sanitizeAttributes(tag: string, rawAttrs: Record<string, string>): Record<string, string> | null {
  const safe: Record<string, string> = {};

  if (tag === 'input') {
    if ((rawAttrs['type'] ?? '').trim().toLowerCase() !== 'checkbox') {
      return null;
    }
    safe['type'] = 'checkbox';
    if ('checked' in rawAttrs) safe['checked'] = '';
    if ('disabled' in rawAttrs) safe['disabled'] = '';
    return safe;
  }

  if (tag === 'a') {
    const href = rawAttrs['href'];
    if (href !== undefined && isSafeUrl(href, false)) {
      safe['href'] = href.trim();
    }
    if (rawAttrs['title'] !== undefined) {
      safe['title'] = rawAttrs['title'];
    }
    const target = (rawAttrs['target'] ?? '').trim().toLowerCase();
    if (target === '_blank' || target === '_self') {
      safe['target'] = target;
      if (target === '_blank') {
        safe['rel'] = 'noopener noreferrer';
      }
    }
    return safe;
  }

  if (tag === 'img') {
    const src = rawAttrs['src'];
    if (src !== undefined && isSafeUrl(src, true)) {
      safe['src'] = src.trim();
    }
    if (rawAttrs['alt'] !== undefined) safe['alt'] = rawAttrs['alt'];
    if (rawAttrs['title'] !== undefined) safe['title'] = rawAttrs['title'];
    if (rawAttrs['width'] !== undefined && SAFE_SIZE_RE.test(rawAttrs['width'].trim())) {
      safe['width'] = rawAttrs['width'].trim();
    }
    if (rawAttrs['height'] !== undefined && SAFE_SIZE_RE.test(rawAttrs['height'].trim())) {
      safe['height'] = rawAttrs['height'].trim();
    }
    return safe;
  }

  if (tag === 'span') {
    if (rawAttrs['class'] !== undefined) {
      const classes = rawAttrs['class'].split(/\s+/).filter(token => SAFE_CLASS_TOKEN_RE.test(token));
      if (classes.length) safe['class'] = classes.join(' ');
    }
    if ((rawAttrs['contenteditable'] ?? '').trim().toLowerCase() === 'false') {
      safe['contenteditable'] = 'false';
    }
    if (rawAttrs['data-mention-id'] !== undefined) {
      safe['data-mention-id'] = rawAttrs['data-mention-id'];
    }
    return safe;
  }

  if (tag === 'th' || tag === 'td') {
    if (rawAttrs['colspan'] !== undefined && SAFE_SPAN_RE.test(rawAttrs['colspan'].trim())) {
      safe['colspan'] = rawAttrs['colspan'].trim();
    }
    if (rawAttrs['rowspan'] !== undefined && SAFE_SPAN_RE.test(rawAttrs['rowspan'].trim())) {
      safe['rowspan'] = rawAttrs['rowspan'].trim();
    }
    return safe;
  }

  return safe;
}

function isAsciiLetter(code: number): boolean {
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function isTagNameChar(code: number): boolean {
  return isAsciiLetter(code) || (code >= 48 && code <= 57);
}

function isWhitespace(code: number): boolean {
  return code === 32 || code === 9 || code === 10 || code === 13 || code === 12;
}

function parseAttributes(input: string, start: number): { attrs: Record<string, string>; end: number } {
  const attrs: Record<string, string> = {};
  const len = input.length;
  let i = start;

  while (i < len) {
    while (i < len && isWhitespace(input.charCodeAt(i))) i++;
    if (i >= len) return { attrs, end: len };

    const ch = input[i];
    if (ch === '>') return { attrs, end: i + 1 };
    if (ch === '/') {
      i++;
      while (i < len && isWhitespace(input.charCodeAt(i))) i++;
      if (i < len && input[i] === '>') return { attrs, end: i + 1 };
      continue;
    }

    const nameStart = i;
    while (i < len && !isWhitespace(input.charCodeAt(i)) && input[i] !== '=' && input[i] !== '>' && input[i] !== '/') {
      i++;
    }
    const name = input.slice(nameStart, i).toLowerCase();
    if (!name) {
      i++;
      continue;
    }

    while (i < len && isWhitespace(input.charCodeAt(i))) i++;
    let value = '';
    if (i < len && input[i] === '=') {
      i++;
      while (i < len && isWhitespace(input.charCodeAt(i))) i++;
      if (i < len && (input[i] === '"' || input[i] === "'")) {
        const quote = input[i++];
        const valStart = i;
        while (i < len && input[i] !== quote) i++;
        value = input.slice(valStart, i);
        if (i < len && input[i] === quote) i++;
      } else {
        const valStart = i;
        while (i < len && !isWhitespace(input.charCodeAt(i)) && input[i] !== '>') i++;
        value = input.slice(valStart, i);
      }
    }

    if (!(name in attrs)) {
      attrs[name] = decodeEntitiesOnce(value);
    }
  }

  return { attrs, end: len };
}

/** Finds the end index right after `</tagName ...>` (handles whitespace inside closing tag). */
function findClosingTagEnd(input: string, start: number, tagName: string): number {
  const lower = input.toLowerCase();
  const needle = `</${tagName}`;
  let idx = lower.indexOf(needle, start);
  while (idx !== -1) {
    let cursor = idx + needle.length;
    if (cursor < lower.length && (isWhitespace(lower.charCodeAt(cursor)) || lower[cursor] === '>')) {
      while (cursor < lower.length && lower[cursor] !== '>') cursor++;
      return cursor < lower.length ? cursor + 1 : lower.length;
    }
    idx = lower.indexOf(needle, idx + 1);
  }
  return input.length;
}

function parseSafeAst(rawHtml: string): AstNode[] {
  const root: AstElementNode = { kind: 'element', tag: 'root', attrs: {}, children: [] };
  const stack: AstElementNode[] = [root];
  const dropStack: string[] = [];
  const len = rawHtml.length;
  let i = 0;

  const appendText = (chunk: string): void => {
    if (!chunk || dropStack.length > 0) return;
    const decoded = decodeEntitiesOnce(chunk);
    const parent = stack[stack.length - 1];
    const last = parent.children[parent.children.length - 1];
    if (last && last.kind === 'text') {
      last.text += decoded;
    } else {
      parent.children.push({ kind: 'text', text: decoded });
    }
  };

  while (i < len) {
    const lt = rawHtml.indexOf('<', i);
    if (lt === -1) {
      appendText(rawHtml.slice(i));
      break;
    }
    if (lt > i) {
      appendText(rawHtml.slice(i, lt));
    }

    // HTML comments: skip until closing `-->`
    if (rawHtml.startsWith('<!--', lt)) {
      const commentEnd = rawHtml.indexOf('-->', lt + 4);
      i = commentEnd === -1 ? len : commentEnd + 3;
      continue;
    }

    // Declarations / processing instructions: skip until `>`
    if (rawHtml[lt + 1] === '!' || rawHtml[lt + 1] === '?') {
      const gt = rawHtml.indexOf('>', lt + 2);
      i = gt === -1 ? len : gt + 1;
      continue;
    }

    // Closing tag
    if (rawHtml[lt + 1] === '/') {
      const nameStart = lt + 2;
      let cursor = nameStart;
      while (cursor < len && isTagNameChar(rawHtml.charCodeAt(cursor))) cursor++;
      const tag = rawHtml.slice(nameStart, cursor).toLowerCase();
      if (!tag) {
        appendText('<');
        i = lt + 1;
        continue;
      }
      const gt = rawHtml.indexOf('>', cursor);
      if (gt === -1) {
        // Malformed trailing closing tag — discard safely
        break;
      }
      i = gt + 1;

      if (dropStack.length > 0) {
        const dropIdx = dropStack.lastIndexOf(tag);
        if (dropIdx !== -1) dropStack.length = dropIdx;
        continue;
      }

      if (ALLOWED_TAGS.has(tag)) {
        for (let s = stack.length - 1; s >= 1; s--) {
          if (stack[s].tag === tag) {
            stack.length = s;
            break;
          }
        }
      }
      continue;
    }

    // Opening tag
    if (lt + 1 < len && isAsciiLetter(rawHtml.charCodeAt(lt + 1))) {
      let cursor = lt + 1;
      while (cursor < len && isTagNameChar(rawHtml.charCodeAt(cursor))) cursor++;
      const tag = rawHtml.slice(lt + 1, cursor).toLowerCase();
      const { attrs: rawAttrs, end } = parseAttributes(rawHtml, cursor);
      i = end;

      if (RAW_TEXT_TAGS.has(tag)) {
        i = findClosingTagEnd(rawHtml, i, tag);
        continue;
      }

      if (DROP_SUBTREE_TAGS.has(tag)) {
        dropStack.push(tag);
        continue;
      }

      if (dropStack.length > 0 || !ALLOWED_TAGS.has(tag)) {
        continue;
      }

      const safeAttrs = sanitizeAttributes(tag, rawAttrs);
      if (safeAttrs === null) continue;

      const node: AstElementNode = { kind: 'element', tag, attrs: safeAttrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!VOID_TAGS.has(tag)) {
        stack.push(node);
      }
      continue;
    }

    // Stray `<` not followed by a valid tag start
    appendText('<');
    i = lt + 1;
  }

  return root.children;
}

function serializeAstToHtml(nodes: AstNode[]): string {
  let out = '';
  for (const node of nodes) {
    if (node.kind === 'text') {
      out += escapeHtml(node.text);
      continue;
    }
    let attrStr = '';
    for (const [key, val] of Object.entries(node.attrs)) {
      if ((key === 'checked' || key === 'disabled') && val === '') {
        attrStr += ` ${key}`;
      } else {
        attrStr += ` ${key}="${escapeHtml(val)}"`;
      }
    }
    if (VOID_TAGS.has(node.tag)) {
      out += `<${node.tag}${attrStr}>`;
    } else {
      out += `<${node.tag}${attrStr}>${serializeAstToHtml(node.children)}</${node.tag}>`;
    }
  }
  return out;
}

function collectPlainText(nodes: AstNode[]): string {
  let out = '';
  for (const node of nodes) {
    if (node.kind === 'text') out += node.text;
    else if (node.tag === 'br') out += '\n';
    else out += collectPlainText(node.children);
  }
  return out;
}

function serializeAstToMarkdown(nodes: AstNode[]): string {
  let out = '';
  let afterCheckbox = false;
  for (const node of nodes) {
    if (node.kind === 'text') {
      out += afterCheckbox ? node.text.trimStart() : node.text;
      afterCheckbox = false;
      continue;
    }
    afterCheckbox = false;
    const inner = serializeAstToMarkdown(node.children);
    switch (node.tag) {
      case 'h1':
        out += `# ${inner}\n\n`;
        break;
      case 'h2':
        out += `## ${inner}\n\n`;
        break;
      case 'h3':
        out += `### ${inner}\n\n`;
        break;
      case 'h4':
        out += `#### ${inner}\n\n`;
        break;
      case 'h5':
        out += `##### ${inner}\n\n`;
        break;
      case 'h6':
        out += `###### ${inner}\n\n`;
        break;
      case 'blockquote':
        out += `> ${inner}\n\n`;
        break;
      case 'pre':
        out += `\`\`\`\n${collectPlainText(node.children)}\n\`\`\`\n\n`;
        break;
      case 'code':
        out += `\`${inner}\``;
        break;
      case 'strong':
      case 'b':
        out += `**${inner}**`;
        break;
      case 'em':
      case 'i':
        out += `*${inner}*`;
        break;
      case 's':
      case 'strike':
      case 'del':
        out += `~~${inner}~~`;
        break;
      case 'a':
        out += node.attrs['href'] ? `[${inner}](${node.attrs['href']})` : inner;
        break;
      case 'img':
        out += node.attrs['src'] ? `![${node.attrs['alt'] ?? ''}](${node.attrs['src']})` : '';
        break;
      case 'input':
        out += 'checked' in node.attrs ? '[x] ' : '[ ] ';
        afterCheckbox = true;
        break;
      case 'li':
        out += `- ${inner}\n`;
        break;
      case 'ul':
      case 'ol':
        out += `${inner}\n`;
        break;
      case 'hr':
        out += '\n---\n\n';
        break;
      case 'br':
        out += '\n';
        break;
      case 'p':
      case 'div':
        out += `${inner}\n\n`;
        break;
      default:
        out += inner;
        break;
    }
  }
  return out;
}

function astInlineToDocJson(nodes: AstNode[]): RichTextDocNode[] {
  const result: RichTextDocNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'text') {
      if (node.text) result.push({ type: 'text', text: node.text });
      continue;
    }
    if (node.tag === 'span' && (node.attrs['class'] ?? '').split(/\s+/).includes('rte-mention')) {
      result.push({
        type: 'mention',
        attrs: { id: node.attrs['data-mention-id'] ?? '', label: collectPlainText(node.children) },
      });
      continue;
    }
    if (node.tag === 'br') {
      result.push({ type: 'hardBreak' });
      continue;
    }
    const children = astInlineToDocJson(node.children);
    if (node.tag === 'strong' || node.tag === 'b') {
      result.push(...children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'bold' }] })));
    } else if (node.tag === 'em' || node.tag === 'i') {
      result.push(...children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'italic' }] })));
    } else if (node.tag === 'u') {
      result.push(...children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'underline' }] })));
    } else if (node.tag === 'code') {
      result.push(...children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'code' }] })));
    } else if (node.tag === 'a') {
      const href = node.attrs['href'] ?? '';
      result.push(...children.map(c => ({ ...c, marks: [...(c.marks ?? []), { type: 'link', attrs: { href } }] })));
    } else {
      result.push(...children);
    }
  }
  return result;
}

function findElementsByTag(nodes: AstNode[], tags: Set<string>, out: AstElementNode[] = []): AstElementNode[] {
  for (const node of nodes) {
    if (node.kind !== 'element') continue;
    if (tags.has(node.tag)) out.push(node);
    findElementsByTag(node.children, tags, out);
  }
  return out;
}

function astBlockToDocJson(node: AstElementNode): RichTextDocNode {
  switch (node.tag) {
    case 'h1':
    case 'h2':
    case 'h3':
      return {
        type: 'heading',
        attrs: { level: Number(node.tag[1]) },
        content: astInlineToDocJson(node.children),
      };
    case 'pre':
      return { type: 'codeBlock', content: [{ type: 'text', text: collectPlainText(node.children) }] };
    case 'blockquote':
      return { type: 'blockquote', content: astInlineToDocJson(node.children) };
    case 'hr':
      return { type: 'horizontalRule' };
    case 'img':
      return { type: 'image', attrs: { src: node.attrs['src'] ?? '', alt: node.attrs['alt'] ?? '' } };
    case 'ul':
    case 'ol':
      return {
        type: node.tag === 'ul' ? 'bulletList' : 'orderedList',
        content: node.children
          .filter((child): child is AstElementNode => child.kind === 'element')
          .map(li => ({
            type: 'listItem',
            content: astInlineToDocJson(li.children),
          })),
      };
    case 'table':
      return {
        type: 'table',
        content: findElementsByTag(node.children, new Set(['tr'])).map(tr => ({
          type: 'tableRow',
          content: findElementsByTag(tr.children, new Set(['th', 'td'])).map(cell => ({
            type: cell.tag === 'th' ? 'tableHeader' : 'tableCell',
            content: astInlineToDocJson(cell.children),
          })),
        })),
      };
    default:
      return { type: 'paragraph', content: astInlineToDocJson(node.children) };
  }
}

export function sanitizeRichHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  return serializeAstToHtml(parseSafeAst(rawHtml));
}

export function htmlToMarkdown(html: string): string {
  if (!html) return '';
  return serializeAstToMarkdown(parseSafeAst(html))
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function htmlToDocJson(html: string): RichTextDocNode {
  if (!html) return { type: 'doc', content: [] };
  const ast = parseSafeAst(html);
  const blocks = ast.filter((node): node is AstElementNode => node.kind === 'element').map(astBlockToDocJson);
  if (!blocks.length) {
    const text = collectPlainText(ast).trim();
    if (text) {
      blocks.push({ type: 'paragraph', content: [{ type: 'text', text }] });
    }
  }
  return { type: 'doc', content: blocks };
}
