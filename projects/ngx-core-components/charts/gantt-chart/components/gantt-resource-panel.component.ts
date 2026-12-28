import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { GanttResourceSummary } from '../utils/gantt-schedule.util';

@Component({
  selector: 'ngx-gantt-resource-panel',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="gr-panel" [class.dark]="dark()" role="region" aria-label="Resource workload histogram">
      <div class="gr-header">
        <strong>Resource Workload &amp; Capacity</strong>
        <span class="gr-legend">
          <span class="dot ok"></span> ≤80% <span class="dot warn"></span> 81–100%
          <span class="dot over"></span> &gt;100% Over-allocated
        </span>
      </div>

      @if (resources().length === 0) {
        <div class="gr-empty">Assign resources to tasks to visualize daily utilization and over-allocation.</div>
      } @else {
        <div class="gr-rows">
          @for (res of resources(); track res.id) {
            <div class="gr-row">
              <div class="gr-label">
                <span class="gr-avatar" [style.background]="res.color">{{ getInitials(res.name) }}</span>
                <div class="gr-meta">
                  <span class="gr-name">{{ res.name }}</span>
                  <small [class.over]="res.overAllocatedDays > 0">
                    Peak {{ res.peakAllocation }}%
                    @if (res.overAllocatedDays > 0) {
                      · {{ res.overAllocatedDays }}d over
                    }
                  </small>
                </div>
              </div>
              <div class="gr-bars">
                @for (day of res.days; track day.dateKey) {
                  <div class="gr-bar-slot" [title]="res.name + ' · ' + day.dateKey + ': ' + day.allocation + '%'">
                    @if (day.allocation > 0) {
                      <div
                        class="gr-bar-fill"
                        [class.ok]="day.allocation <= 80"
                        [class.warn]="day.allocation > 80 && day.allocation <= 100"
                        [class.over]="day.overAllocated"
                        [style.height.%]="barHeightPct(day.allocation)"
                      ></div>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .gr-panel {
        border-top: 1px solid var(--ngx-gantt-border, #dee2e6);
        background: var(--ngx-gantt-bg, #ffffff);
        color: var(--ngx-gantt-text, #0f172a);
        padding: 10px 14px;
        font-size: 12px;
      }
      .gr-panel.dark {
        background: #0f172a;
        color: #f1f5f9;
        border-top-color: #334155;
      }
      .gr-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 8px;
      }
      .gr-legend {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 11px;
        opacity: 0.85;
      }
      .dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        display: inline-block;
      }
      .dot.ok,
      .gr-bar-fill.ok {
        background: #10b981;
      }
      .dot.warn,
      .gr-bar-fill.warn {
        background: #f59e0b;
      }
      .dot.over,
      .gr-bar-fill.over {
        background: #ef4444;
      }
      .gr-empty {
        padding: 10px;
        opacity: 0.7;
        font-style: italic;
      }
      .gr-rows {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 180px;
        overflow-y: auto;
      }
      .gr-row {
        display: grid;
        grid-template-columns: 190px 1fr;
        gap: 10px;
        align-items: center;
      }
      .gr-label {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .gr-avatar {
        width: 24px;
        height: 24px;
        border-radius: 999px;
        color: #ffffff;
        font-size: 10px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .gr-meta {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .gr-name {
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .gr-meta small {
        font-size: 10.5px;
        opacity: 0.75;
      }
      .gr-meta small.over {
        color: #ef4444;
        font-weight: 700;
        opacity: 1;
      }
      .gr-bars {
        display: flex;
        align-items: flex-end;
        gap: 2px;
        height: 28px;
        padding: 2px 4px;
        border-radius: 6px;
        background: rgba(148, 163, 184, 0.12);
        overflow: hidden;
      }
      .gr-bar-slot {
        flex: 1;
        min-width: 3px;
        height: 100%;
        display: flex;
        align-items: flex-end;
      }
      .gr-bar-fill {
        width: 100%;
        border-radius: 2px 2px 0 0;
        min-height: 3px;
      }
    `,
  ],
})
export class GanttResourcePanelComponent {
  readonly resources = input<GanttResourceSummary[]>([]);
  readonly dark = input<boolean>(false);

  barHeightPct(allocation: number): number {
    return Math.max(12, Math.min(100, Math.round((allocation / 150) * 100)));
  }

  getInitials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0]?.toUpperCase() ?? '')
      .join('');
  }
}
