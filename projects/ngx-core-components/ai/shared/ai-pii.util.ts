export type PiiType = 'email' | 'phone' | 'ssn' | 'credit_card' | 'api_key';

export interface PiiMatch {
  type: PiiType;
  label: string;
  value: string;
  start: number;
  end: number;
}

const PII_PATTERNS: { type: PiiType; label: string; regex: RegExp }[] = [
  {
    type: 'api_key',
    label: 'API Key / Token',
    regex: /\b(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{20,})\b/g,
  },
  {
    type: 'email',
    label: 'Email',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    type: 'ssn',
    label: 'SSN',
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
  },
  {
    type: 'credit_card',
    label: 'Payment Card',
    regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
  },
  {
    type: 'phone',
    label: 'Phone',
    regex: /(?<!\w)(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g,
  },
];

function passesLuhn(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Detects likely PII and leaked secrets in user prompts before sending to an LLM.
 */
export function detectPii(text: string): PiiMatch[] {
  if (!text) return [];
  const matches: PiiMatch[] = [];

  for (const rule of PII_PATTERNS) {
    const regex = new RegExp(rule.regex.source, rule.regex.flags);
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      const value = m[0];
      if (rule.type === 'credit_card' && !passesLuhn(value)) {
        continue;
      }
      const start = m.index;
      const end = start + value.length;
      const overlaps = matches.some(existing => start < existing.end && end > existing.start);
      if (!overlaps) {
        matches.push({ type: rule.type, label: rule.label, value, start, end });
      }
    }
  }

  return matches.sort((a, b) => a.start - b.start);
}

/**
 * Redacts detected PII spans with deterministic placeholder tokens.
 */
export function redactPii(text: string, types?: PiiType[]): { redacted: string; matches: PiiMatch[] } {
  const allowed = types ? new Set(types) : null;
  const matches = detectPii(text).filter(m => !allowed || allowed.has(m.type));
  if (matches.length === 0) return { redacted: text, matches: [] };

  let cursor = 0;
  let out = '';
  for (const match of matches) {
    out += text.slice(cursor, match.start);
    out += `[REDACTED_${match.type.toUpperCase()}]`;
    cursor = match.end;
  }
  out += text.slice(cursor);
  return { redacted: out, matches };
}
