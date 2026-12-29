import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'ngx-ai-chat-variant-switcher',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="variant-switcher" aria-label="Message versions">
      <button type="button" class="variant-btn" (click)="step.emit(-1)" title="Previous version">‹</button>
      <span class="variant-count">{{ activeIndex() + 1 }} / {{ total() }}</span>
      <button type="button" class="variant-btn" (click)="step.emit(1)" title="Next version">›</button>
    </div>
  `,
  styles: [
    `
      .variant-switcher {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 6px;
        font-size: 11px;
        opacity: 0.85;
      }
      .variant-btn {
        cursor: pointer;
        border-radius: 4px;
        font-size: 11px;
        border: none;
        background: rgba(148, 163, 184, 0.22);
        color: inherit;
        padding: 0 5px;
      }
      .variant-count {
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
})
export class AIChatVariantSwitcherComponent {
  activeIndex = input.required<number>();
  total = input.required<number>();
  step = output<number>();
}
