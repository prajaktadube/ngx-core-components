import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'ngx-ai-chat-pii-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pii-guard-banner" role="alert">
      <span>
        ⚠️ Potential sensitive data detected ({{ summary() }})
        @if (mode() === 'block') {
          — sending blocked until redacted.
        } @else if (mode() === 'redact') {
          — will be auto-redacted on send.
        }
      </span>
      <button type="button" class="pii-redact-btn" (click)="redactClick.emit()">Redact</button>
    </div>
  `,
  styles: [
    `
      .pii-guard-banner {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 6px 14px;
        border-bottom: 1px solid rgba(245, 158, 11, 0.25);
        background: rgba(245, 158, 11, 0.12);
        color: #92400e;
        font-size: 11.5px;
      }
      .pii-redact-btn {
        cursor: pointer;
        border: 1px solid #d97706;
        background: #fff;
        color: #b45309;
        border-radius: 4px;
        padding: 2px 8px;
        font-size: 11px;
        font-weight: 600;
      }
    `,
  ],
})
export class AIChatPiiBannerComponent {
  summary = input.required<string>();
  mode = input<'warn' | 'redact' | 'block'>('warn');
  redactClick = output<void>();
}
