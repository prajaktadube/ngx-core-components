import { applyDiffHunks, computeLineDiff, groupDiffHunks } from './ai-code-diff.util';
import { detectPii, redactPii } from './ai-pii.util';
import { validateJsonSchema } from './ai-json-schema.util';
import { escapeHtml, escapeRegExp, formatCitations, splitHighlightSegments } from './ai-citations.util';
import { extractProviderDelta, parseSseChunk } from '../ngx-ai-stream.service';
import type { RAGSource } from '../ai-rag-inspector/models';

describe('AI Suite pure utilities', () => {
  describe('ai-code-diff.util', () => {
    it('computes equal, removed, and added lines with LCS and builds hunks', () => {
      const original = [
        'const a = 1;',
        'const b = 2;',
        'const c = 3;',
        'const d = 4;',
        'const e = 5;',
        'return a;',
      ].join('\n');
      const proposed = [
        'const a = 1;',
        'const b = 20;',
        'const c = 3;',
        'const d = 4;',
        'const e = 5;',
        'return a + b;',
      ].join('\n');

      const lines = computeLineDiff(original, proposed);
      const hunks = groupDiffHunks(lines, 0);

      expect(hunks.length).toBe(2);
      expect(hunks[0].removedCount).toBe(1);
      expect(hunks[0].addedCount).toBe(1);

      const partial = applyDiffHunks(lines, hunks, { 'hunk-1': 'accept', 'hunk-2': 'reject' }, 'reject');
      expect(partial).toContain('const b = 20;');
      expect(partial).toContain('return a;');
      expect(partial).not.toContain('return a + b;');
    });

    it('handles empty inputs gracefully', () => {
      expect(computeLineDiff('', '')).toEqual([]);
      expect(groupDiffHunks(computeLineDiff('same', 'same'))).toEqual([]);
    });
  });

  describe('ai-pii.util', () => {
    it('detects and redacts email, SSN, phone, API keys, and Luhn-valid cards', () => {
      const key = ['sk', 'projTestKey1234567890abcd'].join('-');
      const card = ['4111', '1111', '1111', '1111'].join(' ');
      const text = `Email alice@example.com, SSN 123-45-6789, Phone (555) 123-4567, Key ${key}, Card ${card}`;
      const matches = detectPii(text);

      expect(matches.map(m => m.type)).toEqual(['email', 'ssn', 'phone', 'api_key', 'credit_card']);
      const { redacted } = redactPii(text);
      expect(redacted).toContain('[REDACTED_EMAIL]');
      expect(redacted).toContain('[REDACTED_SSN]');
      expect(redacted).toContain('[REDACTED_PHONE]');
      expect(redacted).toContain('[REDACTED_API_KEY]');
      expect(redacted).toContain('[REDACTED_CREDIT_CARD]');
      expect(redacted).not.toContain('alice@example.com');
    });

    it('ignores non-Luhn 16-digit numbers and supports filtering by type', () => {
      const text = 'Order 1234-5678-9012-3456 and user@test.io';
      const matches = detectPii(text);
      expect(matches.length).toBe(1);
      expect(matches[0].type).toBe('email');

      expect(redactPii(text, ['ssn']).redacted).toBe(text);
    });
  });

  describe('ai-json-schema.util', () => {
    const schema = {
      type: 'object',
      required: ['summary', 'confidence'],
      additionalProperties: false,
      properties: {
        summary: { type: 'string', minLength: 5 },
        confidence: { type: 'number', minimum: 0, maximum: 1 },
        tags: { type: 'array', items: { type: 'string', enum: ['ui', 'api', 'docs'] } },
      },
    };

    it('accepts valid payloads', () => {
      expect(validateJsonSchema({ summary: 'All checks passed', confidence: 0.92, tags: ['ui'] }, schema)).toEqual([]);
    });

    it('reports missing required fields, range errors, enum errors, and extra keys', () => {
      const issues = validateJsonSchema({ summary: 'ok', tags: ['invalid'], extra: true }, schema);
      expect(issues.some(i => i.path === '$.confidence')).toBeTrue();
      expect(issues.some(i => i.path === '$.summary')).toBeTrue();
      expect(issues.some(i => i.path === '$.tags[0]')).toBeTrue();
      expect(issues.some(i => i.path === '$.extra')).toBeTrue();
    });
  });

  describe('ai-citations.util', () => {
    const sampleSources: RAGSource[] = [
      {
        id: 's1',
        title: 'Security Guide',
        sourceType: 'pdf',
        score: 0.93,
        snippet: 'Always escape <script> tags and validate tokens.',
        metadata: { author: 'Core Team', publishDate: '2026', pageNumber: 4, url: 'https://example.com/sec' },
      },
    ];

    it('splits highlight segments safely without creating raw HTML', () => {
      const segs = splitHighlightSegments('Use <script> carefully with script tags', '<script>');
      expect(segs.some(s => s.match && s.text === '<script>')).toBeTrue();
      expect(escapeHtml('<b>"x"</b>')).toBe('&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
      expect(escapeRegExp('a+b(c)?')).toBe('a\\+b\\(c\\)\\?');
    });

    it('formats citations as markdown, APA, and JSON', () => {
      expect(formatCitations(sampleSources, 'markdown')).toContain('[Security Guide](https://example.com/sec)');
      expect(formatCitations(sampleSources, 'apa')).toContain('Core Team (2026). *Security Guide*, p. 4.');
      const parsed = JSON.parse(formatCitations(sampleSources, 'json')) as { id: string; score: number }[];
      expect(parsed[0].id).toBe('s1');
      expect(parsed[0].score).toBe(0.93);
    });
  });

  describe('SSE & provider delta parsing', () => {
    it('buffers incomplete SSE frames cleanly', () => {
      const chunk = 'data: {"choices":[{"delta":{"content":"Hi"}}]}\n\ndata: {"choices":[{"del';
      const parsed = parseSseChunk(chunk);
      expect(parsed.events.length).toBe(1);
      expect(parsed.rest).toContain('{"choices":[{"del');
    });

    it('extracts deltas for OpenAI, Anthropic, and Gemini', () => {
      expect(extractProviderDelta({ choices: [{ delta: { content: 'Hello' } }] }, 'openai')).toBe('Hello');
      expect(extractProviderDelta({ type: 'content_block_delta', delta: { text: 'World' } }, 'anthropic')).toBe(
        'World'
      );
      expect(extractProviderDelta({ candidates: [{ content: { parts: [{ text: '!' }] } }] }, 'gemini')).toBe('!');
    });
  });
});
