import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { NgxCoreI18nService } from 'ngx-core-components/i18n';
import type { GanttTask } from '../models';

export type GanttContextMenuAction =
  'edit' | 'add-subtask' | 'add-milestone' | 'toggle-milestone' | 'split' | 'indent' | 'outdent' | 'scroll' | 'delete';

@Component({
  selector: 'ngx-gantt-context-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (menu(); as m) {
      <div
        class="k-context-backdrop"
        role="presentation"
        (click)="closed.emit()"
        (contextmenu)="$event.preventDefault(); closed.emit()"
      >
        <div
          class="k-context-menu"
          [class.dark]="dark()"
          [style.left.px]="m.x"
          [style.top.px]="m.y"
          role="menu"
          tabindex="-1"
          (click)="$event.stopPropagation()"
          (keydown.escape)="closed.emit()"
        >
          <button type="button" role="menuitem" (click)="action.emit({ type: 'edit', task: m.task })">
            ✎ {{ i18n().gantt.editTask }}
          </button>
          <button type="button" role="menuitem" (click)="action.emit({ type: 'add-subtask', task: m.task })">
            + Add Subtask
          </button>
          <button type="button" role="menuitem" (click)="action.emit({ type: 'add-milestone', task: m.task })">
            ◆ Add Milestone
          </button>
          <button type="button" role="menuitem" (click)="action.emit({ type: 'toggle-milestone', task: m.task })">
            {{ m.task.isMilestone ? '▭ Convert to Task' : '◆ Convert to Milestone' }}
          </button>
          <button type="button" role="menuitem" (click)="action.emit({ type: 'split', task: m.task })">
            ✂ Split Task
          </button>
          <button type="button" role="menuitem" (click)="action.emit({ type: 'indent', task: m.task })">
            → Indent
          </button>
          <button type="button" role="menuitem" (click)="action.emit({ type: 'outdent', task: m.task })">
            ← Outdent
          </button>
          <button type="button" role="menuitem" (click)="action.emit({ type: 'scroll', task: m.task })">
            ⌖ Scroll to Task
          </button>
          <button type="button" role="menuitem" class="danger" (click)="action.emit({ type: 'delete', task: m.task })">
            🗑 {{ i18n().gantt.deleteTask }}
          </button>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .k-context-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1100;
      }
      .k-context-menu {
        position: fixed;
        min-width: 185px;
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        box-shadow: 0 16px 36px rgba(15, 23, 42, 0.2);
        padding: 5px;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .k-context-menu.dark {
        background: #1e293b;
        color: #f1f5f9;
        border-color: #334155;
      }
      .k-context-menu button {
        text-align: left;
        border: none;
        background: transparent;
        color: inherit;
        padding: 7px 10px;
        border-radius: 6px;
        font-size: 12px;
        cursor: pointer;
      }
      .k-context-menu button:hover {
        background: rgba(74, 144, 217, 0.14);
      }
      .k-context-menu button.danger {
        color: #dc2626;
      }
    `,
  ],
})
export class GanttContextMenuComponent {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(() => this.i18nService.translations());

  readonly menu = input<{ task: GanttTask; x: number; y: number } | null>(null);
  readonly dark = input<boolean>(false);

  readonly action = output<{ type: GanttContextMenuAction; task: GanttTask }>();
  readonly closed = output<void>();
}
