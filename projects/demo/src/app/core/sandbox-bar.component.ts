import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  DEFAULT_SANDBOX_OPTIONS,
  SandboxAngularVersion,
  SandboxLauncherService,
  SandboxLaunchOptions,
  SandboxLocale,
  SandboxThemeMode,
  SandboxViewMode,
} from './sandbox-launcher.service';
import type { SandboxRecipe } from './sandbox-recipes.config';
import { DemoAnalyticsService } from './demo-analytics.service';

const STORAGE_KEY = 'ngx-core-sandbox-options-v1';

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
          <button
            type="button"
            class="sb-btn"
            (click)="toggleConfig()"
            [attr.aria-expanded]="showConfig()"
            title="Configure Angular version, theme, locale, RTL, zoneless, and view mode"
          >
            ⚙ Configure
          </button>
          <button type="button" class="sb-btn sb-blitz" (click)="launch(recipe)">⚡ Open in StackBlitz</button>
          <button type="button" class="sb-btn" (click)="copyCode(recipe)">
            {{ copied() ? 'Copied ✓' : '📋 Copy Code' }}
          </button>
          <button type="button" class="sb-btn" (click)="toggleUsage()" [attr.aria-expanded]="showUsage()">
            {{ showUsage() ? 'Hide How to Use' : '📖 How to Use' }}
          </button>
          <button type="button" class="sb-btn" (click)="exportBundle(recipe)" title="Download sandbox files JSON">
            ⬇ Export
          </button>
        </div>
      </aside>

      @if (showConfig()) {
        <section class="sandbox-config-panel" aria-label="Sandbox launch configuration">
          <label class="cfg-field">
            <span>Angular</span>
            <select
              class="sandbox-select cfg-select"
              [value]="angularVersion()"
              (change)="setAngularVersion(+$any($event.target).value)"
            >
              <option [value]="19">Angular 19</option>
              <option [value]="20">Angular 20</option>
              <option [value]="21">Angular 21</option>
            </select>
          </label>
          <label class="cfg-field">
            <span>Theme</span>
            <select class="sandbox-select cfg-select" [value]="theme()" (change)="setTheme($any($event.target).value)">
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label class="cfg-field">
            <span>Locale</span>
            <select
              class="sandbox-select cfg-select"
              [value]="locale()"
              (change)="setLocale($any($event.target).value)"
            >
              <option value="en">EN · English</option>
              <option value="es">ES · Español</option>
              <option value="fr">FR · Français</option>
              <option value="de">DE · Deutsch</option>
              <option value="ja">JA · 日本語</option>
              <option value="ar">AR · العربية</option>
            </select>
          </label>
          <label class="cfg-field">
            <span>View</span>
            <select class="sandbox-select cfg-select" [value]="view()" (change)="setView($any($event.target).value)">
              <option value="default">Split</option>
              <option value="editor">Editor</option>
              <option value="preview">Preview</option>
            </select>
          </label>
          <label class="cfg-check">
            <input type="checkbox" [checked]="rtl()" (change)="rtl.set($any($event.target).checked)" />
            <span>RTL</span>
          </label>
          <label class="cfg-check">
            <input type="checkbox" [checked]="zoneless()" (change)="zoneless.set($any($event.target).checked)" />
            <span>Zoneless</span>
          </label>
          <button type="button" class="sb-btn cfg-reset" (click)="resetOptions()">Reset</button>
        </section>
      }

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
      .sandbox-config-panel {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 10px 14px;
        margin: -8px 0 16px;
        padding: 12px 16px;
        border-radius: 12px;
        border: 1px solid var(--ngx-border, #e2e8f0);
        background: var(--ngx-surface, #f8fafc);
        font-size: 12px;
      }
      .cfg-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-weight: 600;
        color: #475569;
      }
      .cfg-select {
        min-height: 30px;
        font-size: 12px;
        padding: 2px 8px;
      }
      .cfg-check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 30px;
        font-weight: 600;
        color: #334155;
        cursor: pointer;
      }
      .cfg-reset {
        margin-left: auto;
        min-height: 30px;
        padding: 3px 10px;
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .sandbox-bar,
        .sandbox-config-panel {
          background: #111827;
          border-color: #374151;
          color: #f3f4f6;
        }
        .cfg-field,
        .cfg-check {
          color: #cbd5e1;
        }
      }
    `,
  ],
})
export class SandboxBarComponent {
  readonly sandbox = inject(SandboxLauncherService);
  private readonly analytics = inject(DemoAnalyticsService);

  readonly routePath = input<string>('/home');
  readonly recipeId = input<string | null>(null);
  readonly compact = input<boolean>(false);

  readonly selectedRecipeId = signal<string | null>(null);
  readonly showUsage = signal(false);
  readonly showConfig = signal(false);
  readonly copied = signal(false);

  readonly angularVersion = signal<SandboxAngularVersion>(DEFAULT_SANDBOX_OPTIONS.angularVersion);
  readonly theme = signal<SandboxThemeMode>(DEFAULT_SANDBOX_OPTIONS.theme);
  readonly locale = signal<SandboxLocale>(DEFAULT_SANDBOX_OPTIONS.locale);
  readonly rtl = signal<boolean>(DEFAULT_SANDBOX_OPTIONS.rtl);
  readonly zoneless = signal<boolean>(DEFAULT_SANDBOX_OPTIONS.zoneless);
  readonly view = signal<SandboxViewMode>(DEFAULT_SANDBOX_OPTIONS.view);

  readonly launchOptions = computed<SandboxLaunchOptions>(() => ({
    angularVersion: this.angularVersion(),
    theme: this.theme(),
    locale: this.locale(),
    rtl: this.rtl(),
    zoneless: this.zoneless(),
    view: this.view(),
  }));

  private readonly recipesApi = signal<typeof import('./sandbox-recipes.config') | null>(null);

  readonly recipes = computed<SandboxRecipe[]>(() => {
    const api = this.recipesApi();
    if (!api) return [];
    const explicit = this.recipeId();
    if (explicit) {
      const found = api.getRecipeById(explicit);
      return found ? [found] : api.getRecipesForRoute(this.routePath());
    }
    return api.getRecipesForRoute(this.routePath());
  });

  readonly activeRecipe = computed<SandboxRecipe | null>(() => {
    const list = this.recipes();
    if (list.length === 0) return null;
    const chosen = this.selectedRecipeId();
    return list.find(item => item.id === chosen) ?? list[0];
  });

  readonly generatedSource = computed(() => {
    const recipe = this.activeRecipe();
    return recipe ? this.sandbox.buildAppComponentSource(recipe, this.launchOptions()) : '';
  });

  constructor() {
    this.restoreOptions();
    void this.loadRecipes();
    effect(() => {
      this.routePath();
      this.recipeId();
      this.selectedRecipeId.set(null);
      this.showUsage.set(false);
    });
    effect(() => {
      this.persistOptions(this.launchOptions());
    });
  }

  async loadRecipes(): Promise<void> {
    if (this.recipesApi()) return;
    const mod = await import('./sandbox-recipes.config');
    this.recipesApi.set(mod);
  }

  setAngularVersion(v: number): void {
    if (v === 19 || v === 20 || v === 21) {
      this.angularVersion.set(v);
    }
  }

  setTheme(v: string): void {
    this.theme.set(v === 'dark' ? 'dark' : 'light');
  }

  setLocale(v: string): void {
    if (v === 'en' || v === 'es' || v === 'fr' || v === 'de' || v === 'ja' || v === 'ar') {
      this.locale.set(v);
      this.rtl.set(v === 'ar');
    }
  }

  setView(v: string): void {
    if (v === 'default' || v === 'editor' || v === 'preview') {
      this.view.set(v);
    }
  }

  resetOptions(): void {
    this.angularVersion.set(DEFAULT_SANDBOX_OPTIONS.angularVersion);
    this.theme.set(DEFAULT_SANDBOX_OPTIONS.theme);
    this.locale.set(DEFAULT_SANDBOX_OPTIONS.locale);
    this.rtl.set(DEFAULT_SANDBOX_OPTIONS.rtl);
    this.zoneless.set(DEFAULT_SANDBOX_OPTIONS.zoneless);
    this.view.set(DEFAULT_SANDBOX_OPTIONS.view);
  }

  toggleConfig(): void {
    this.showConfig.update(v => !v);
  }

  launch(recipe: SandboxRecipe): void {
    const opts = this.launchOptions();
    this.analytics.track('stackblitz_open', {
      recipe_id: recipe.id,
      route: recipe.route,
      angular_version: opts.angularVersion,
      theme: opts.theme,
      locale: opts.locale,
      rtl: opts.rtl,
      zoneless: opts.zoneless,
      view: opts.view,
    });
    this.sandbox.openInStackBlitz(recipe, opts);
  }

  exportBundle(recipe: SandboxRecipe): void {
    this.analytics.track('sandbox_export', { recipe_id: recipe.id, route: recipe.route });
    this.sandbox.downloadBundle(recipe, this.launchOptions());
  }

  toggleUsage(): void {
    this.showUsage.update(v => !v);
  }

  async copyCode(recipe: SandboxRecipe): Promise<void> {
    const text = this.sandbox.buildAppComponentSource(recipe, this.launchOptions());
    this.analytics.track('copy_code', { recipe_id: recipe.id, route: recipe.route, source: 'sandbox_bar' });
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

  private restoreOptions(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as SandboxLaunchOptions;
      if (saved.angularVersion) this.setAngularVersion(saved.angularVersion);
      if (saved.theme) this.setTheme(saved.theme);
      if (saved.locale) this.setLocale(saved.locale);
      if (typeof saved.rtl === 'boolean') this.rtl.set(saved.rtl);
      if (typeof saved.zoneless === 'boolean') this.zoneless.set(saved.zoneless);
      if (saved.view) this.setView(saved.view);
    } catch {
      // Ignore storage errors in private browsing or SSR contexts
    }
  }

  private persistOptions(options: SandboxLaunchOptions): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
    } catch {
      // Ignore storage errors in private browsing or SSR contexts
    }
  }
}
