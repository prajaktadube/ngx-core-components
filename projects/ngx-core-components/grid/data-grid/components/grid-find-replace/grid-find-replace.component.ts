import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'ngx-grid-find-replace',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="gfr-bar" role="search" aria-label="Find and Replace">
      <div class="gfr-row">
        <input
          type="text"
          class="gfr-input"
          placeholder="Find in grid..."
          [value]="query()"
          (input)="queryChange.emit($any($event.target).value)"
          (keydown.enter)="next.emit()"
          (keydown.escape)="closed.emit()"
          aria-label="Find text"
        />
        <span class="gfr-count" aria-live="polite">
          @if (query().trim()) {
            {{ totalMatches() > 0 ? activeIndex() + 1 + ' / ' + totalMatches() : '0 / 0' }}
          }
        </span>
        <button
          type="button"
          class="gfr-btn"
          [disabled]="totalMatches() === 0"
          title="Previous match"
          (click)="prev.emit()"
        >
          ↑
        </button>
        <button
          type="button"
          class="gfr-btn"
          [disabled]="totalMatches() === 0"
          title="Next match"
          (click)="next.emit()"
        >
          ↓
        </button>
        @if (editable()) {
          <button
            type="button"
            class="gfr-btn"
            [class.active]="showReplace()"
            title="Toggle replace"
            (click)="showReplace.set(!showReplace())"
          >
            ⇄
          </button>
        }
        <button
          type="button"
          class="gfr-btn close"
          title="Close (Esc)"
          aria-label="Close find bar"
          (click)="closed.emit()"
        >
          ×
        </button>
      </div>
      @if (editable() && showReplace()) {
        <div class="gfr-row replace-row">
          <input
            type="text"
            class="gfr-input"
            placeholder="Replace with..."
            [value]="replaceText()"
            (input)="replaceText.set($any($event.target).value)"
            aria-label="Replace text"
          />
          <button
            type="button"
            class="gfr-btn primary"
            [disabled]="totalMatches() === 0"
            (click)="replaceCurrent.emit(replaceText())"
          >
            Replace
          </button>
          <button
            type="button"
            class="gfr-btn primary"
            [disabled]="totalMatches() === 0"
            (click)="replaceAll.emit(replaceText())"
          >
            Replace All
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .gfr-bar {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px 14px;
        background: var(--ngx-grid-header-bg, #f8fafc);
        border-bottom: 1px solid var(--ngx-grid-border, #e2e8f0);
      }
      .gfr-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .gfr-input {
        min-width: 190px;
        height: 30px;
        padding: 0 10px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 7px;
        font-size: 12px;
        font-family: inherit;
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        outline: none;
      }
      .gfr-input:focus {
        border-color: var(--ngx-input-focus, #4f46e5);
        box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.14);
      }
      .gfr-count {
        font-size: 11px;
        font-weight: 700;
        color: var(--ngx-grid-text-secondary, #64748b);
        min-width: 44px;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }
      .gfr-btn {
        height: 30px;
        padding: 0 9px;
        border-radius: 7px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        background: var(--ngx-grid-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .gfr-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .gfr-btn.active {
        border-color: #4f46e5;
        color: #4f46e5;
        background: rgba(79, 70, 229, 0.08);
      }
      .gfr-btn.primary {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .gfr-btn.close {
        margin-left: auto;
        font-size: 15px;
      }
    `,
  ],
})
export class GridFindReplaceComponent {
  query = input<string>('');
  activeIndex = input<number>(0);
  totalMatches = input<number>(0);
  editable = input<boolean>(false);

  queryChange = output<string>();
  next = output<void>();
  prev = output<void>();
  replaceCurrent = output<string>();
  replaceAll = output<string>();
  closed = output<void>();

  readonly showReplace = signal(false);
  readonly replaceText = signal('');
}
