import { Injectable, signal } from '@angular/core';

export type AiStreamProvider = 'openai' | 'anthropic' | 'gemini' | 'custom';

export interface AiStreamMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiStreamRequest {
  url: string;
  provider?: AiStreamProvider;
  model?: string;
  messages?: AiStreamMessage[];
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
  maxRetries?: number;
  retryDelayMs?: number;
  signal?: AbortSignal;
  /** Optional parser for custom SSE/JSON event shapes. Return text delta or null. */
  extractDelta?: (payload: unknown) => string | null;
}

export interface AiStreamHandlers {
  onToken?: (delta: string, accumulated: string) => void;
  onComplete?: (result: AiStreamResult) => void;
  onError?: (error: Error) => void;
}

export interface AiStreamResult {
  content: string;
  latencyMs: number;
  approxTokens: number;
  aborted: boolean;
}

/**
 * Extracts raw `data:` payload strings from an SSE chunk while keeping incomplete trailing lines buffered.
 */
export function parseSseChunk(buffer: string): { events: string[]; rest: string } {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const parts = normalized.split('\n\n');
  const rest = parts.pop() ?? '';
  const events: string[] = [];

  for (const block of parts) {
    const dataLines = block
      .split('\n')
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trimStart());
    if (dataLines.length > 0) {
      events.push(dataLines.join('\n'));
    }
  }
  return { events, rest };
}

/**
 * Extracts a text token delta from common OpenAI, Anthropic, and Gemini SSE JSON payloads.
 */
export function extractProviderDelta(payload: unknown, provider: AiStreamProvider = 'openai'): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;

  if (provider === 'anthropic') {
    const delta = obj['delta'] as Record<string, unknown> | undefined;
    if (obj['type'] === 'content_block_delta' && typeof delta?.['text'] === 'string') {
      return delta['text'];
    }
    return null;
  }

  if (provider === 'gemini') {
    const candidates = obj['candidates'] as { content?: { parts?: { text?: string }[] } }[] | undefined;
    const text = candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('');
    return text || null;
  }

  // OpenAI Chat Completions / Responses / compatible gateways
  const choices = obj['choices'] as { delta?: { content?: string }; text?: string }[] | undefined;
  if (typeof choices?.[0]?.delta?.content === 'string') return choices[0].delta.content;
  if (typeof choices?.[0]?.text === 'string') return choices[0].text;
  if (typeof obj['delta'] === 'string') return obj['delta'];
  if (typeof obj['content'] === 'string') return obj['content'];
  return null;
}

/**
 * Zero-dependency SSE / ReadableStream client for connecting `AIChatComponent` or
 * `AIChatWidgetComponent` to OpenAI, Anthropic, Gemini, or custom streaming endpoints.
 */
@Injectable({ providedIn: 'root' })
export class NgxAiStreamService {
  readonly isStreaming = signal(false);
  readonly lastLatencyMs = signal<number | null>(null);
  readonly lastApproxTokens = signal<number | null>(null);

  private activeController: AbortController | null = null;

  abort(): void {
    this.activeController?.abort();
    this.activeController = null;
    this.isStreaming.set(false);
  }

  async streamChat(request: AiStreamRequest, handlers: AiStreamHandlers = {}): Promise<AiStreamResult> {
    this.abort();

    const controller = new AbortController();
    this.activeController = controller;
    if (request.signal) {
      if (request.signal.aborted) {
        controller.abort();
      } else {
        request.signal.addEventListener('abort', () => controller.abort(), { once: true });
      }
    }

    const provider = request.provider ?? 'openai';
    const maxRetries = request.maxRetries ?? 2;
    const retryDelayMs = request.retryDelayMs ?? 300;
    const startedAt = performance.now();
    let accumulated = '';
    let aborted = false;

    this.isStreaming.set(true);

    try {
      const response = await this.fetchWithRetry(request, controller.signal, maxRetries, retryDelayMs);
      if (!response.body) {
        const text = await response.text();
        accumulated = text;
        if (text) handlers.onToken?.(text, accumulated);
      } else {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const { events, rest } = parseSseChunk(buffer);
          buffer = rest;

          for (const rawEvent of events) {
            if (rawEvent === '[DONE]') continue;
            const delta = this.parseEventDelta(rawEvent, provider, request.extractDelta);
            if (delta) {
              accumulated += delta;
              handlers.onToken?.(delta, accumulated);
            }
          }
        }

        if (buffer.trim()) {
          const trailing = parseSseChunk(`${buffer}\n\n`).events;
          for (const rawEvent of trailing) {
            if (rawEvent === '[DONE]') continue;
            const delta = this.parseEventDelta(rawEvent, provider, request.extractDelta);
            if (delta) {
              accumulated += delta;
              handlers.onToken?.(delta, accumulated);
            }
          }
        }
      }
    } catch (err) {
      if (controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        aborted = true;
      } else {
        const error = err instanceof Error ? err : new Error(String(err));
        handlers.onError?.(error);
        throw error;
      }
    } finally {
      if (this.activeController === controller) {
        this.activeController = null;
      }
      this.isStreaming.set(false);
    }

    const result: AiStreamResult = {
      content: accumulated,
      latencyMs: Math.max(0, Math.round(performance.now() - startedAt)),
      approxTokens: Math.ceil(accumulated.length / 4),
      aborted,
    };
    this.lastLatencyMs.set(result.latencyMs);
    this.lastApproxTokens.set(result.approxTokens);
    handlers.onComplete?.(result);
    return result;
  }

  private parseEventDelta(
    rawEvent: string,
    provider: AiStreamProvider,
    extractDelta?: (payload: unknown) => string | null
  ): string | null {
    try {
      const json = JSON.parse(rawEvent) as unknown;
      return extractDelta ? extractDelta(json) : extractProviderDelta(json, provider);
    } catch {
      return provider === 'custom' ? rawEvent : null;
    }
  }

  private async fetchWithRetry(
    request: AiStreamRequest,
    signal: AbortSignal,
    maxRetries: number,
    baseDelayMs: number
  ): Promise<Response> {
    const payload =
      request.body ??
      ({
        ...(request.model ? { model: request.model } : {}),
        ...(request.messages ? { messages: request.messages } : {}),
        stream: true,
      } satisfies Record<string, unknown>);

    let attempt = 0;
    while (true) {
      const response = await fetch(request.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...(request.headers ?? {}),
        },
        body: JSON.stringify(payload),
        signal,
      });

      if (response.ok) return response;
      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt >= maxRetries || signal.aborted) {
        throw new Error(`AI stream failed with HTTP ${response.status}`);
      }
      attempt++;
      await new Promise(resolve => setTimeout(resolve, baseDelayMs * Math.pow(2, attempt - 1)));
    }
  }
}
