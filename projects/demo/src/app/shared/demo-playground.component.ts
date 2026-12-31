import { Component, OnInit, input, signal } from '@angular/core';

export interface PlaygroundToggle {
  kind: 'toggle';
  key: string;
  label: string;
  value: boolean;
}

export interface PlaygroundSelect {
  kind: 'select';
  key: string;
  label: string;
  value: string;
  options: { label: string; value: string }[];
}

export interface PlaygroundRange {
  kind: 'range';
  key: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

export type PlaygroundControl = PlaygroundToggle | PlaygroundSelect | PlaygroundRange;

export interface PlaygroundChangeEvent {
  key: string;
  value: boolean | string | number;
}

@Component({
  selector: 'app-demo-playground',
  standalone: true,
  template: `
    <section class="pg-card" [class.pg-dark]="dark()" aria-label="Interactive playground configuration">
      <div class="pg-head">
        <div class="pg-title-wrap">
          <span class="pg-badge">LIVE PLAYGROUND</span>
          <strong class="pg-title">{{ title() }}</strong>
        </div>
        <div class="pg-actions">
          <button type="button" class="pg-btn" (click)="codeOpen.set(!codeOpen())">
            @if (codeOpen()) {
              Hide Code
            } @else {
              &lt;/&gt; Show Code
            }
          </button>
          <button type="button" class="pg-btn pg-btn-primary" (click)="copyCode()">
            {{ copied() ? 'Copied ✓' : 'Copy Code' }}
          </button>
        </div>
      </div>

      @if (controls().length > 0) {
        <div class="pg-controls">
          @for (ctrl of controls(); track ctrl.key) {
            @if (ctrl.kind === 'toggle') {
              <label class="pg-ctrl pg-toggle">
                <input
                  type="checkbox"
                  [checked]="ctrl.value"
                  (change)="onControlChange(ctrl.key, $any($event.target).checked)"
                />
                <span>{{ ctrl.label }}</span>
              </label>
            } @else if (ctrl.kind === 'select') {
              <label class="pg-ctrl">
                <span>{{ ctrl.label }}</span>
                <select [value]="ctrl.value" (change)="onControlChange(ctrl.key, $any($event.target).value)">
                  @for (opt of ctrl.options; track opt.value) {
                    <option [value]="opt.value" [selected]="opt.value === ctrl.value">{{ opt.label }}</option>
                  }
                </select>
              </label>
            } @else {
              <label class="pg-ctrl pg-range">
                <span>
                  {{ ctrl.label }} <strong>{{ ctrl.value }}{{ ctrl.unit ?? '' }}</strong>
                </span>
                <input
                  type="range"
                  [min]="ctrl.min"
                  [max]="ctrl.max"
                  [step]="ctrl.step ?? 1"
                  [value]="ctrl.value"
                  (input)="onControlChange(ctrl.key, +$any($event.target).value)"
                />
              </label>
            }
          }
        </div>
      }

      @if (codeOpen()) {
        <pre class="pg-code"><code>{{ code() }}</code></pre>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .pg-card {
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        background: #f8fafc;
        overflow: hidden;
      }
      .pg-card.pg-dark {
        border-color: #334155;
        background: #0f172a;
        color: #f1f5f9;
      }
      .pg-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 14px;
        border-bottom: 1px solid #e2e8f0;
      }
      .pg-dark .pg-head {
        border-bottom-color: #334155;
      }
      .pg-title-wrap {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .pg-badge {
        padding: 2px 7px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--primary-color, #0d9488) 12%, transparent);
        color: var(--primary-color, #0d9488);
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.06em;
      }
      .pg-dark .pg-badge {
        background: color-mix(in srgb, var(--primary-color, #14b8a6) 22%, transparent);
        color: color-mix(in srgb, var(--primary-color, #14b8a6) 85%, #ffffff);
      }
      .pg-title {
        font-size: 13px;
        color: #0f172a;
      }
      .pg-dark .pg-title {
        color: #f1f5f9;
      }
      .pg-actions {
        display: inline-flex;
        gap: 6px;
      }
      .pg-btn {
        height: 28px;
        padding: 0 10px;
        border: 1px solid #cbd5e1;
        border-radius: 7px;
        background: #ffffff;
        color: #0f172a;
        font: inherit;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .pg-dark .pg-btn {
        border-color: #475569;
        background: #1e293b;
        color: #e2e8f0;
      }
      .pg-btn-primary {
        border-color: var(--primary-color, #0d9488);
        background: var(--primary-color, #0d9488);
        color: #ffffff;
      }
      .pg-dark .pg-btn-primary {
        border-color: var(--primary-color, #14b8a6);
        background: var(--primary-hover, #0f766e);
      }
      .pg-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 10px;
        padding: 9px 12px;
      }
      .pg-ctrl {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11.5px;
        font-weight: 600;
        color: #334155;
        white-space: nowrap;
      }
      .pg-dark .pg-ctrl {
        color: #cbd5e1;
      }
      .pg-toggle {
        cursor: pointer;
        user-select: none;
      }
      .pg-toggle input[type='checkbox'] {
        accent-color: var(--primary-color, #0d9488);
        margin: 0;
      }
      .pg-ctrl select {
        height: 26px;
        padding: 0 6px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        background: #ffffff;
        color: #0f172a;
        font: inherit;
        font-size: 11.5px;
      }
      .pg-dark .pg-ctrl select {
        border-color: #475569;
        background: #1e293b;
        color: #f1f5f9;
      }
      .pg-range {
        gap: 6px;
      }
      .pg-range input[type='range'] {
        width: 72px;
        accent-color: var(--primary-color, #0d9488);
      }
      .pg-code {
        margin: 0;
        padding: 12px 14px;
        overflow: auto;
        max-height: 240px;
        background: #0b1220;
        color: #e2e8f0;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 12px;
        line-height: 1.5;
        border-top: 1px solid #1e293b;
      }
      :host-context(body.dark-theme) {
        .pg-card {
          border-color: #334155;
          background: #0f172a;
          color: #f1f5f9;
        }
        .pg-head {
          border-bottom-color: #334155;
        }
        .pg-badge {
          background: color-mix(in srgb, var(--primary-color, #14b8a6) 22%, transparent);
          color: color-mix(in srgb, var(--primary-color, #14b8a6) 85%, #ffffff);
        }
        .pg-title {
          color: #f1f5f9;
        }
        .pg-btn {
          border-color: #475569;
          background: #1e293b;
          color: #e2e8f0;
        }
        .pg-btn-primary {
          border-color: var(--primary-color, #14b8a6);
          background: var(--primary-hover, #0f766e);
          color: #ffffff;
        }
        .pg-ctrl {
          color: #cbd5e1;
        }
        .pg-ctrl select {
          border-color: #475569;
          background: #1e293b;
          color: #f1f5f9;
        }
      }
    `,
  ],
})
export class DemoPlaygroundComponent implements OnInit {
  readonly title = input<string>('Configure & Copy Live Snippet');
  readonly controls = input<PlaygroundControl[]>([]);
  readonly code = input<string>('');
  readonly dark = input<boolean>(false);
  readonly defaultOpen = input<boolean>(true);
  readonly controlChange = input<((ev: PlaygroundChangeEvent) => void) | null>(null);

  readonly codeOpen = signal(true);
  readonly copied = signal(false);

  ngOnInit(): void {
    this.codeOpen.set(this.defaultOpen());
  }

  onControlChange(key: string, value: boolean | string | number): void {
    this.controlChange()?.({ key, value });
  }

  async copyCode(): Promise<void> {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(this.code());
      }
      this.copied.set(true);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => this.copied.set(false), 1600);
      }
    } catch {
      this.copied.set(false);
    }
  }
}
