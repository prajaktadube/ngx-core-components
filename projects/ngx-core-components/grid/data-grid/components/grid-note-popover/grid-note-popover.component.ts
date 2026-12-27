import { ChangeDetectionStrategy, Component, input, output, signal, effect } from '@angular/core';

@Component({
  selector: 'ngx-grid-note-popover',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="gnp-pop"
      role="dialog"
      aria-label="Cell Note"
      [style.top.px]="top()"
      [style.left.px]="left()"
      (click)="$event.stopPropagation()"
      (keydown.escape)="closed.emit()"
    >
      <div class="gnp-head">
        <span>💬 Note · {{ fieldLabel() }}</span>
        <button type="button" class="gnp-x" (click)="closed.emit()">×</button>
      </div>
      <textarea
        class="gnp-text"
        rows="3"
        placeholder="Add an audit comment or cell note..."
        [value]="draft()"
        (input)="draft.set($any($event.target).value)"
      ></textarea>
      <div class="gnp-foot">
        @if (note()) {
          <button type="button" class="gnp-btn danger" (click)="save.emit('')">Remove</button>
        }
        <div class="gnp-right">
          <button type="button" class="gnp-btn" (click)="closed.emit()">Cancel</button>
          <button type="button" class="gnp-btn primary" (click)="save.emit(draft().trim())">Save</button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .gnp-pop {
        position: fixed;
        width: 260px;
        background: var(--ngx-grid-bg, #ffffff);
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 12px;
        box-shadow: 0 14px 32px rgba(15, 23, 42, 0.16);
        padding: 10px 12px;
        z-index: 2500;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .gnp-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        font-weight: 700;
        color: var(--ngx-grid-text, #0f172a);
      }
      .gnp-x {
        border: none;
        background: transparent;
        font-size: 16px;
        cursor: pointer;
        color: #64748b;
      }
      .gnp-text {
        width: 100%;
        box-sizing: border-box;
        padding: 7px 9px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 7px;
        font-family: inherit;
        font-size: 12px;
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
      }
      .gnp-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .gnp-right {
        display: flex;
        gap: 6px;
        margin-left: auto;
      }
      .gnp-btn {
        padding: 5px 10px;
        border-radius: 6px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        background: var(--ngx-grid-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .gnp-btn.primary {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .gnp-btn.danger {
        color: #dc2626;
        border-color: rgba(220, 38, 38, 0.3);
      }
    `,
  ],
})
export class GridNotePopoverComponent {
  top = input<number>(0);
  left = input<number>(0);
  fieldLabel = input<string>('');
  note = input<string>('');
  save = output<string>();
  closed = output<void>();

  readonly draft = signal('');

  constructor() {
    effect(() => this.draft.set(this.note()));
  }
}
