import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SandboxLauncherService } from './sandbox-launcher.service';
import { SandboxRecipe, getRecipeById, getRecipesForRoute } from './sandbox-recipes.config';

@Component({
  selector: 'app-sandbox-bar',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (activeRecipe(); as recipe) {
      <aside class="sandbox-bar" [class.compact]="compact()" aria-label="Try component in online sandbox">
        <div class="sandbox-meta">
          <span class="sandbox-badge">Live Sandbox</span>
          @if (recipes().length > 1) {
            <select
              class="sandbox-select"
              aria-label="Choose component preset for sandbox"
              [value]="recipe.id"
              (change)="selectedRecipeId.set($any($event.target).value)"
            >
              @for (item of recipes(); track item.id) {
                <option [value]="item.id">{{ item.title }}</option>
              }
            </select>
          } @else {
            <strong class="sandbox-title">{{ recipe.title }}</strong>
          }
          <code class="sandbox-pkg">{{ recipe.packageImport }}</code>
        </div>

        <div class="sandbox-actions">
          <button type="button" class="sb-btn sb-blitz" (click)="launch(recipe)">⚡ Open in StackBlitz</button>
          <button type="button" class="sb-btn" (click)="copyCode(recipe)">
            {{ copied() ? 'Copied ✓' : '📋 Copy Code' }}
          </button>
          <button type="button" class="sb-btn" (click)="toggleUsage()" [attr.aria-expanded]="showUsage()">
            {{ showUsage() ? 'Hide How to Use' : '📖 How to Use' }}
          </button>
          <button
            type="button"
            class="sb-btn"
            (click)="sandbox.downloadBundle(recipe)"
            title="Download sandbox files JSON"
          >
            ⬇ Export
          </button>
        </div>
      </aside>

      @if (showUsage()) {
        <section class="sandbox-code-drawer" aria-label="Standalone usage instructions">
          <div class="drawer-head">
            <span>Install: <code>npm install ngx-core-components</code></span>
            <span class="drawer-desc">{{ recipe.description }}</span>
          </div>
          <pre class="drawer-pre">{{ generatedSource() }}</pre>
        </section>
      }
    }
  `,
  styles: [
    `
      .sandbox-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px 14px;
        padding: 10px 16px;
        margin-bottom: 16px;
        border-radius: 12px;
        border: 1px solid var(--ngx-border, #e2e8f0);
        background: var(--ngx-surface, #ffffff);
      }
      .sandbox-bar.compact {
        padding: 8px 12px;
        margin: 10px 0 0;
      }
      .sandbox-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .sandbox-badge {
        padding: 3px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        background: rgba(79, 70, 229, 0.12);
        color: #4f46e5;
      }
      .sandbox-title {
        font-size: 13px;
        color: inherit;
      }
      .sandbox-select {
        min-height: 34px;
        padding: 4px 10px;
        border-radius: 8px;
        border: 1px solid var(--ngx-border, #cbd5e1);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 13px;
        font-weight: 600;
      }
      .sandbox-pkg {
        font-size: 12px;
        padding: 2px 8px;
        border-radius: 6px;
        background: rgba(100, 116, 139, 0.12);
      }
      .sandbox-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .sb-btn {
        min-height: 34px;
        padding: 5px 11px;
        border-radius: 8px;
        border: 1px solid var(--ngx-border, #cbd5e1);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .sb-btn:hover {
        border-color: #4f46e5;
        background: rgba(79, 70, 229, 0.08);
      }
      .sb-blitz {
        background: #1389fd;
        border-color: #1389fd;
        color: #ffffff;
      }
      .sb-blitz:hover {
        background: #0b74de;
      }
      .sandbox-code-drawer {
        margin: -8px 0 16px;
        padding: 14px 16px;
        border-radius: 12px;
        border: 1px solid var(--ngx-border, #cbd5e1);
        background: #0f172a;
        color: #e2e8f0;
      }
      .drawer-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
        font-size: 12px;
      }
      .drawer-desc {
        color: #94a3b8;
      }
      .drawer-pre {
        margin: 0;
        overflow-x: auto;
        font-size: 12px;
        line-height: 1.5;
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .sandbox-bar {
          background: #111827;
          border-color: #374151;
          color: #f3f4f6;
        }
      }
    `,
  ],
})
export class SandboxBarComponent {
  readonly sandbox = inject(SandboxLauncherService);

  readonly routePath = input<string>('/home');
  readonly recipeId = input<string | null>(null);
  readonly compact = input<boolean>(false);

  readonly selectedRecipeId = signal<string | null>(null);
  readonly showUsage = signal(false);
  readonly copied = signal(false);

  readonly recipes = computed<SandboxRecipe[]>(() => {
    const explicit = this.recipeId();
    if (explicit) {
      const found = getRecipeById(explicit);
      return found ? [found] : getRecipesForRoute(this.routePath());
    }
    return getRecipesForRoute(this.routePath());
  });

  readonly activeRecipe = computed<SandboxRecipe | null>(() => {
    const list = this.recipes();
    if (list.length === 0) return null;
    const chosen = this.selectedRecipeId();
    return list.find(item => item.id === chosen) ?? list[0];
  });

  readonly generatedSource = computed(() => {
    const recipe = this.activeRecipe();
    return recipe ? this.sandbox.buildAppComponentSource(recipe) : '';
  });

  constructor() {
    effect(() => {
      this.routePath();
      this.recipeId();
      this.selectedRecipeId.set(null);
      this.showUsage.set(false);
    });
  }

  launch(recipe: SandboxRecipe): void {
    this.sandbox.openInStackBlitz(recipe);
  }

  toggleUsage(): void {
    this.showUsage.update(v => !v);
  }

  async copyCode(recipe: SandboxRecipe): Promise<void> {
    const text = this.sandbox.buildAppComponentSource(recipe);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        this.copyWithFallback(text);
      }
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      try {
        this.copyWithFallback(text);
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 1800);
      } catch {
        this.copied.set(false);
      }
    }
  }

  private copyWithFallback(text: string): void {
    if (typeof document === 'undefined') return;
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(field);
    if (!ok) {
      throw new Error('Clipboard copy failed');
    }
  }
}
