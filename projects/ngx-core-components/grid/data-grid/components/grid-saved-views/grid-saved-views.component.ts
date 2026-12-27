import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import type { GridDensity, GridSavedViewPreset } from '../../models';

@Component({
  selector: 'ngx-grid-saved-views',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="gsv-wrap">
      @if (showDensity()) {
        <div class="gsv-density" role="group" aria-label="Grid density">
          @for (d of densities; track d) {
            <button
              type="button"
              class="gsv-density-btn"
              [class.active]="density() === d"
              [title]="'Density: ' + d"
              (click)="densityChange.emit(d)"
            >
              {{ d === 'compact' ? 'S' : d === 'normal' ? 'M' : 'L' }}
            </button>
          }
        </div>
      }

      @if (showViews()) {
        <div class="gsv-menu-anchor">
          <button
            type="button"
            class="grid-action-btn gsv-trigger"
            [attr.aria-expanded]="open()"
            aria-label="Saved grid views"
            (click)="open.set(!open())"
          >
            Views{{ views().length > 0 ? ' (' + views().length + ')' : '' }} ▾
          </button>

          @if (open()) {
            <div class="gsv-popover" role="menu">
              <div class="gsv-save-row">
                <input
                  type="text"
                  class="gsv-input"
                  placeholder="Save current view as..."
                  aria-label="View name"
                  [value]="draftName()"
                  (input)="draftName.set($any($event.target).value)"
                  (keydown.enter)="emitSave()"
                />
                <button type="button" class="gsv-save-btn" [disabled]="!draftName().trim()" (click)="emitSave()">
                  Save
                </button>
              </div>

              @if (views().length > 0) {
                <div class="gsv-list">
                  @for (view of views(); track view.id) {
                    <div class="gsv-row" [class.active]="activeViewId() === view.id">
                      <button type="button" class="gsv-load-btn" (click)="applyView.emit(view.id); open.set(false)">
                        {{ view.name }}
                      </button>
                      <button
                        type="button"
                        class="gsv-del-btn"
                        [attr.aria-label]="'Delete view ' + view.name"
                        (click)="deleteView.emit(view.id)"
                      >
                        ×
                      </button>
                    </div>
                  }
                </div>
              } @else {
                <div class="gsv-empty">No saved views yet.</div>
              }

              <div class="gsv-footer">
                <button type="button" class="gsv-reset-btn" (click)="resetView.emit(); open.set(false)">
                  Reset default view
                </button>
                <button type="button" class="gsv-reset-btn" (click)="open.set(false)">Close</button>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .gsv-wrap {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .gsv-density {
        display: inline-flex;
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-radius: 8px;
        overflow: hidden;
        background: var(--ngx-grid-bg, #ffffff);
      }
      .gsv-density-btn {
        border: none;
        background: transparent;
        color: var(--ngx-grid-text-secondary, #64748b);
        font-size: 12px;
        font-weight: 700;
        padding: 0 11px;
        min-height: 42px;
        cursor: pointer;
      }
      .gsv-density-btn.active {
        background: var(--ngx-btn-primary-bg, #4f46e5);
        color: #ffffff;
      }
      .gsv-menu-anchor {
        position: relative;
      }
      .gsv-trigger {
        white-space: nowrap;
        min-height: 44px;
        padding: 6px 14px;
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-radius: 8px;
        background: var(--ngx-grid-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        font-size: 12px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
      }
      .gsv-popover {
        position: absolute;
        right: 0;
        top: calc(100% + 6px);
        width: 260px;
        background: var(--bg-secondary, #ffffff);
        color: var(--text-primary, #0f172a);
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 10px;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.16);
        padding: 10px;
        z-index: 60;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .gsv-save-row {
        display: flex;
        gap: 6px;
      }
      .gsv-input {
        flex: 1;
        min-width: 0;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 6px;
        padding: 5px 8px;
        font-size: 12px;
        background: var(--bg-primary, #f8fafc);
        color: inherit;
      }
      .gsv-save-btn {
        border: none;
        border-radius: 6px;
        background: var(--primary-color, #4f46e5);
        color: #ffffff;
        padding: 5px 10px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .gsv-save-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .gsv-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-height: 180px;
        overflow-y: auto;
      }
      .gsv-row {
        display: flex;
        align-items: center;
        border-radius: 6px;
        padding: 2px 4px;
      }
      .gsv-row.active {
        background: rgba(79, 70, 229, 0.1);
      }
      .gsv-load-btn {
        flex: 1;
        border: none;
        background: transparent;
        color: inherit;
        text-align: left;
        font-size: 12px;
        font-weight: 600;
        padding: 4px 6px;
        cursor: pointer;
      }
      .gsv-del-btn {
        border: none;
        background: transparent;
        color: #94a3b8;
        cursor: pointer;
        font-size: 14px;
        padding: 2px 6px;
      }
      .gsv-del-btn:hover {
        color: #ef4444;
      }
      .gsv-empty {
        font-size: 11.5px;
        color: var(--text-secondary, #64748b);
        text-align: center;
        padding: 6px 0;
      }
      .gsv-footer {
        display: flex;
        justify-content: space-between;
        border-top: 1px solid var(--border-color, #e2e8f0);
        padding-top: 6px;
      }
      .gsv-reset-btn {
        border: none;
        background: transparent;
        color: var(--primary-color, #4f46e5);
        font-size: 11px;
        font-weight: 650;
        cursor: pointer;
      }
    `,
  ],
})
export class GridSavedViewsComponent {
  views = input<GridSavedViewPreset[]>([]);
  activeViewId = input<string | null>(null);
  density = input<GridDensity>('normal');
  showViews = input(false);
  showDensity = input(false);

  saveView = output<string>();
  applyView = output<string>();
  deleteView = output<string>();
  resetView = output<void>();
  densityChange = output<GridDensity>();

  readonly densities: GridDensity[] = ['compact', 'normal', 'comfortable'];
  open = signal(false);
  draftName = signal('');

  emitSave(): void {
    const clean = this.draftName().trim();
    if (!clean) return;
    this.saveView.emit(clean);
    this.draftName.set('');
  }
}
