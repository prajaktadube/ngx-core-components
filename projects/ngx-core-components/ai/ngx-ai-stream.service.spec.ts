import { TestBed } from '@angular/core/testing';
import { NgxAiStreamService } from './ngx-ai-stream.service';

function makeSseResponse(chunks: string[], status = 200): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const c of chunks) {
        controller.enqueue(encoder.encode(c));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

describe('NgxAiStreamService', () => {
  let service: NgxAiStreamService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NgxAiStreamService);
  });

  it('streams OpenAI SSE tokens and records metrics', async () => {
    spyOn(window, 'fetch').and.resolveTo(
      makeSseResponse([
        'data: {"choices":[{"delta":{"content":"Hello "}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"Angular"}}]}\n\n',
        'data: [DONE]\n\n',
      ])
    );

    const deltas: string[] = [];
    const result = await service.streamChat(
      { url: '/api/chat', provider: 'openai', model: 'gpt-4o', messages: [{ role: 'user', content: 'Hi' }] },
      { onToken: d => deltas.push(d) }
    );

    expect(deltas).toEqual(['Hello ', 'Angular']);
    expect(result.content).toBe('Hello Angular');
    expect(result.aborted).toBeFalse();
    expect(result.approxTokens).toBeGreaterThan(0);
    expect(service.isStreaming()).toBeFalse();
  });

  it('retries transient 429 responses before succeeding', async () => {
    const fetchSpy = spyOn(window, 'fetch').and.returnValues(
      Promise.resolve(new Response('rate limited', { status: 429 })),
      Promise.resolve(makeSseResponse(['data: {"type":"content_block_delta","delta":{"text":"OK"}}\n\n']))
    );

    const result = await service.streamChat({
      url: '/api/anthropic',
      provider: 'anthropic',
      maxRetries: 1,
      retryDelayMs: 1,
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(result.content).toBe('OK');
  });

  it('returns aborted result when AbortController cancels the stream', async () => {
    spyOn(window, 'fetch').and.callFake((_url, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    });

    const controller = new AbortController();
    const promise = service.streamChat({ url: '/api/chat', signal: controller.signal });
    controller.abort();
    const result = await promise;

    expect(result.aborted).toBeTrue();
    expect(service.isStreaming()).toBeFalse();
  });
});
