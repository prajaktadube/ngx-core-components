import { Injectable } from '@angular/core';
import StackBlitzSDK from '@stackblitz/sdk';
import type { SandboxRecipe } from './sandbox-recipes.config';

export const SANDBOX_LIBRARY_VERSION = '^0.5.3';

export type SandboxAngularVersion = 19 | 20 | 21;
export type SandboxThemeMode = 'light' | 'dark';
export type SandboxLocale = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'ar';
export type SandboxViewMode = 'default' | 'editor' | 'preview';

export interface SandboxLaunchOptions {
  angularVersion?: SandboxAngularVersion;
  theme?: SandboxThemeMode;
  locale?: SandboxLocale;
  rtl?: boolean;
  zoneless?: boolean;
  view?: SandboxViewMode;
  /** Optional provider expressions appended to `bootstrapApplication` (e.g. `provideRouter([])`). */
  includeRouter?: boolean;
  includeHttp?: boolean;
}

export const DEFAULT_SANDBOX_OPTIONS: Required<Omit<SandboxLaunchOptions, 'includeRouter' | 'includeHttp'>> & {
  includeRouter: boolean;
  includeHttp: boolean;
} = {
  angularVersion: 19,
  theme: 'light',
  locale: 'en',
  rtl: false,
  zoneless: false,
  view: 'default',
  includeRouter: false,
  includeHttp: false,
};

const ANGULAR_VERSION_MATRIX: Record<SandboxAngularVersion, { core: string; cli: string; ts: string }> = {
  19: { core: '^19.2.0', cli: '^19.2.23', ts: '~5.7.2' },
  20: { core: '^20.0.0', cli: '^20.0.0', ts: '~5.8.0' },
  21: { core: '^21.0.0', cli: '^21.0.0', ts: '~5.9.0' },
};

const SANDBOX_DARK_THEME_OVERRIDES = `
[data-theme='dark'],
body.sb-dark-body {
  --ngx-color-surface: #0f172a;
  --ngx-color-surface-alt: #1e293b;
  --ngx-color-surface-overlay: rgba(255, 255, 255, 0.06);
  --ngx-color-border: #334155;
  --ngx-color-text: #f8fafc;
  --ngx-color-text-secondary: #94a3b8;
  --ngx-color-text-disabled: #64748b;
  --ngx-chart-grid: #1e293b;
  --ngx-chart-axis: #475569;
  --ngx-grid-stripe: rgba(255, 255, 255, 0.03);
}
`;

export const SANDBOX_THEME_CSS = `:root {
  --ngx-color-primary: #4f46e5;
  --ngx-color-primary-hover: #4338ca;
  --ngx-color-primary-light: #e0e7ff;
  --ngx-color-secondary: #64748b;
  --ngx-color-success: #10b981;
  --ngx-color-warning: #f59e0b;
  --ngx-color-danger: #ef4444;
  --ngx-color-info: #06b6d4;
  --ngx-color-surface: #ffffff;
  --ngx-color-surface-alt: #f8fafc;
  --ngx-color-surface-overlay: rgba(15, 23, 42, 0.05);
  --ngx-color-border: #e2e8f0;
  --ngx-color-text: #0f172a;
  --ngx-color-text-secondary: #64748b;
  --ngx-color-text-disabled: #94a3b8;
  --ngx-color-text-inverse: #ffffff;
  --ngx-space-xs: 0.25rem;
  --ngx-space-sm: 0.5rem;
  --ngx-space-md: 0.75rem;
  --ngx-space-lg: 1rem;
  --ngx-space-xl: 1.5rem;
  --ngx-space-2xl: 2rem;
  --ngx-font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --ngx-font-size-xs: 0.75rem;
  --ngx-font-size-sm: 0.875rem;
  --ngx-font-size-md: 1rem;
  --ngx-font-size-lg: 1.125rem;
  --ngx-font-size-xl: 1.25rem;
  --ngx-font-weight-normal: 400;
  --ngx-font-weight-medium: 500;
  --ngx-font-weight-bold: 600;
  --ngx-line-height-tight: 1.25;
  --ngx-line-height-normal: 1.5;
  --ngx-line-height-relaxed: 1.625;
  --ngx-radius-sm: 0.125rem;
  --ngx-radius-md: 0.25rem;
  --ngx-radius-lg: 0.375rem;
  --ngx-radius-xl: 0.5rem;
  --ngx-radius-full: 9999px;
  --ngx-border-width: 1px;
  --ngx-border-color: var(--ngx-color-border);
  --ngx-shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ngx-shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  --ngx-shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  --ngx-focus-ring-color: var(--ngx-color-primary-light);
  --ngx-focus-ring-width: 3px;
  --ngx-focus-ring-offset: 1px;
  --ngx-input-border: var(--ngx-color-border);
  --ngx-input-bg: var(--ngx-color-surface);
  --ngx-input-focus: var(--ngx-color-primary);
  --ngx-input-radius: var(--ngx-radius-lg);
  --ngx-input-height: 2.5rem;
  --ngx-grid-border: var(--ngx-color-border);
  --ngx-grid-header-bg: var(--ngx-color-surface-alt);
  --ngx-grid-row-hover: var(--ngx-color-surface-alt);
  --ngx-grid-stripe: rgba(15, 23, 42, 0.02);
  --ngx-btn-padding: 0.5rem 1rem;
  --ngx-btn-radius: var(--ngx-radius-lg);
  --ngx-btn-font-weight: var(--ngx-font-weight-medium);
  --ngx-dialog-overlay-bg: rgba(15, 23, 42, 0.4);
  --ngx-dialog-bg: var(--ngx-color-surface);
  --ngx-dialog-text: var(--ngx-color-text);
  --ngx-dialog-radius: var(--ngx-radius-xl);
  --ngx-chart-text: var(--ngx-color-text);
  --ngx-chart-axis-text: var(--ngx-color-text-secondary);
  --ngx-chart-bg: var(--ngx-color-surface);
  --ngx-chart-grid: #ebedf0;
  --ngx-chart-axis: #ced4da;
  --ngx-chart-tooltip-bg: rgba(15, 23, 42, 0.92);
  --ngx-chart-tooltip-color: #f8fafc;
}
`;

@Injectable({ providedIn: 'root' })
export class SandboxLauncherService {
  readonly themeCss = SANDBOX_THEME_CSS;

  resolveOptions(options?: SandboxLaunchOptions): typeof DEFAULT_SANDBOX_OPTIONS {
    const locale = options?.locale ?? DEFAULT_SANDBOX_OPTIONS.locale;
    return {
      angularVersion: options?.angularVersion ?? DEFAULT_SANDBOX_OPTIONS.angularVersion,
      theme: options?.theme ?? DEFAULT_SANDBOX_OPTIONS.theme,
      locale,
      rtl: options?.rtl ?? locale === 'ar',
      zoneless: options?.zoneless ?? DEFAULT_SANDBOX_OPTIONS.zoneless,
      view: options?.view ?? DEFAULT_SANDBOX_OPTIONS.view,
      includeRouter: options?.includeRouter ?? DEFAULT_SANDBOX_OPTIONS.includeRouter,
      includeHttp: options?.includeHttp ?? DEFAULT_SANDBOX_OPTIONS.includeHttp,
    };
  }

  /**
   * Returns a clean, minimal standalone usage snippet without the StackBlitz
   * shell header or boilerplate `.sb-shell` / `.demo-*` CSS.
   */
  buildUsageSnippet(recipe: SandboxRecipe): string {
    const classNames = this.extractImportedSymbols(recipe.imports);
    const importList = this.mergeImports(recipe.imports).join('\n');
    const classBody = recipe.tsCode ? `\n${recipe.tsCode}\n` : '';
    const providersBlock = recipe.providersCode ? `  providers: [${recipe.providersCode}],\n` : '';
    const stylesBlock = recipe.stylesCode?.trim() ? `  styles: [\`\n${recipe.stylesCode}\n  \`],\n` : '';
    const templateBody = recipe.templateCode
      .split(/\r?\n/)
      .map(line => (line.trim() === '' ? '' : `    ${line.replace(/^ {4}/, '')}`))
      .join('\n');

    return `${importList}

@Component({
  selector: 'app-example',
  standalone: true,
  imports: [${classNames.join(', ')}],
${providersBlock}  template: \`
${templateBody}
  \`,
${stylesBlock}})
export class ExampleComponent {${classBody}}
`;
  }

  buildAppComponentSource(recipe: SandboxRecipe, options?: SandboxLaunchOptions): string {
    const resolved = this.resolveOptions(options);
    const classNames = this.extractImportedSymbols(recipe.imports);
    const importList = this.mergeImports(recipe.imports).join('\n');
    const classBody = recipe.tsCode ? `\n${recipe.tsCode}\n` : '';
    const providersBlock = recipe.providersCode ? `  providers: [${recipe.providersCode}],\n` : '';
    const customStyles = recipe.stylesCode ? `\n${recipe.stylesCode}` : '';
    const shellClass = resolved.theme === 'dark' ? 'sb-shell sb-dark' : 'sb-shell';
    const dirAttr = resolved.rtl ? ' dir="rtl"' : '';
    const configMeta = [
      `Angular ${resolved.angularVersion}`,
      resolved.theme === 'dark' ? 'Dark' : 'Light',
      resolved.locale.toUpperCase(),
      resolved.rtl ? 'RTL' : 'LTR',
      resolved.zoneless ? 'Zoneless' : 'Zone.js',
    ].join(' · ');
    const stylesBlock = `  styles: [\`
      .sb-shell { max-width: 1080px; margin: 20px auto; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; background: #ffffff; box-shadow: 0 8px 24px -12px rgba(15, 23, 42, 0.12); font-family: var(--ngx-font-family, system-ui, -apple-system, sans-serif); }
      .sb-shell.sb-dark { background: #0f172a; border-color: #1e293b; color: #f1f5f9; }
      .sb-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 14px; margin-bottom: 18px; border-bottom: 1px solid rgba(148, 163, 184, 0.24); }
      .sb-eyebrow { display: inline-flex; align-items: center; gap: 6px; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: rgba(79, 70, 229, 0.12); color: #4f46e5; margin-bottom: 6px; }
      .sb-dark .sb-eyebrow { background: rgba(129, 140, 248, 0.2); color: #a5b4fc; }
      .sb-title { margin: 0 0 4px; font-size: 18px; font-weight: 700; }
      .sb-desc { margin: 0; font-size: 13px; color: #64748b; }
      .sb-dark .sb-desc { color: #94a3b8; }
      .sb-pkg { font-size: 12px; padding: 4px 10px; border-radius: 8px; background: rgba(15, 23, 42, 0.05); color: #334155; }
      .sb-dark .sb-pkg { background: rgba(255, 255, 255, 0.08); color: #e2e8f0; }
      .sb-config-pill { display: inline-block; margin-top: 6px; font-size: 11px; color: #64748b; }
      .sb-dark .sb-config-pill { color: #94a3b8; }
      .demo-stack { display: flex; flex-direction: column; gap: 14px; }
      .demo-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
      .demo-card { padding: 14px 16px; border-radius: 10px; border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(148, 163, 184, 0.06); }
      .demo-btn { padding: 7px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #4f46e5; color: #fff; font-weight: 600; cursor: pointer; }
      .demo-status { margin: 0; font-size: 13px; color: #475569; }
      .sb-dark .demo-status { color: #cbd5e1; }${customStyles}
    \`],\n`;

    return `${importList}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [${classNames.join(', ')}],
${providersBlock}  template: \`
    <main class="${shellClass}"${dirAttr}>
      <header class="sb-head">
        <div>
          <span class="sb-eyebrow">ngx-core-components Sandbox</span>
          <h1 class="sb-title">${this.escapeTemplateText(recipe.title)}</h1>
          <p class="sb-desc">${this.escapeTemplateText(recipe.description)}</p>
          <span class="sb-config-pill">${configMeta}</span>
        </div>
        <code class="sb-pkg">${this.escapeTemplateText(recipe.packageImport)}</code>
      </header>
${recipe.templateCode}
    </main>
  \`,
${stylesBlock}})
export class AppComponent {${classBody}}
`;
  }

  buildMainTs(options?: SandboxLaunchOptions): string {
    const resolved = this.resolveOptions(options);
    const imports: string[] = ["import { bootstrapApplication } from '@angular/platform-browser';"];
    const providers: string[] = [];

    if (resolved.zoneless) {
      const zonelessFn =
        resolved.angularVersion === 19
          ? 'provideExperimentalZonelessChangeDetection'
          : 'provideZonelessChangeDetection';
      imports.push(`import { ${zonelessFn} } from '@angular/core';`);
      providers.push(`${zonelessFn}()`);
    }
    if (resolved.locale !== 'en') {
      imports.push("import { provideNgxLocale } from 'ngx-core-components/i18n/locales';");
      providers.push(`provideNgxLocale('${resolved.locale}')`);
    }
    if (resolved.includeRouter) {
      imports.push("import { provideRouter } from '@angular/router';");
      providers.push('provideRouter([])');
    }
    if (resolved.includeHttp) {
      imports.push("import { provideHttpClient } from '@angular/common/http';");
      providers.push('provideHttpClient()');
    }
    imports.push("import { AppComponent } from './app/app.component';");

    const configArg = providers.length > 0 ? `, {\n  providers: [${providers.join(', ')}],\n}` : '';
    return `${imports.join('\n')}\n\nbootstrapApplication(AppComponent${configArg}).catch(err => console.error(err));\n`;
  }

  buildProjectFiles(recipe: SandboxRecipe, options?: SandboxLaunchOptions): Record<string, string> {
    const resolved = this.resolveOptions(options);
    const versions = ANGULAR_VERSION_MATRIX[resolved.angularVersion];
    const isDark = resolved.theme === 'dark';

    const deps: Record<string, string> = {
      '@angular/common': versions.core,
      '@angular/compiler': versions.core,
      '@angular/core': versions.core,
      '@angular/forms': versions.core,
      '@angular/platform-browser': versions.core,
      '@angular/platform-browser-dynamic': versions.core,
      '@angular/router': versions.core,
      'ngx-core-components': SANDBOX_LIBRARY_VERSION,
      rxjs: '~7.8.0',
      tslib: '^2.3.0',
    };
    if (!resolved.zoneless) {
      deps['zone.js'] = '~0.15.0';
    }

    const pkg = {
      name: `ngx-core-demo-${recipe.id}`,
      private: true,
      version: '0.0.0',
      scripts: { start: 'ng serve --host 0.0.0.0', build: 'ng build' },
      stackblitz: { installDependencies: true, startCommand: 'npm start' },
      dependencies: deps,
      devDependencies: {
        '@angular-devkit/build-angular': versions.cli,
        '@angular/cli': versions.cli,
        '@angular/compiler-cli': versions.core,
        typescript: versions.ts,
      },
    };

    const angularJson = {
      $schema: './node_modules/@angular/cli/lib/config/schema.json',
      version: 1,
      cli: {
        analytics: false,
      },
      projects: {
        demo: {
          projectType: 'application',
          root: '',
          sourceRoot: 'src',
          architect: {
            build: {
              builder: '@angular-devkit/build-angular:application',
              options: {
                outputPath: 'dist/demo',
                index: 'src/index.html',
                browser: 'src/main.ts',
                polyfills: resolved.zoneless ? [] : ['zone.js'],
                tsConfig: 'tsconfig.app.json',
                styles: ['src/styles.css'],
              },
              configurations: {
                production: { optimization: true, outputHashing: 'all' },
                development: { optimization: false, sourceMap: true },
              },
              defaultConfiguration: 'development',
            },
            serve: {
              builder: '@angular-devkit/build-angular:dev-server',
              configurations: {
                production: { buildTarget: 'demo:build:production' },
                development: { buildTarget: 'demo:build:development' },
              },
              defaultConfiguration: 'development',
            },
          },
        },
      },
    };

    const tsconfig = {
      compileOnSave: false,
      compilerOptions: {
        target: 'ES2022',
        module: 'preserve',
        moduleResolution: 'bundler',
        experimentalDecorators: true,
        esModuleInterop: true,
        importHelpers: true,
        strict: true,
        skipLibCheck: true,
      },
      angularCompilerOptions: {
        strictTemplates: true,
        strictInjectionParameters: true,
      },
    };

    const dir = resolved.rtl ? 'rtl' : 'ltr';
    const bodyBg = isDark ? '#020617' : '#f1f5f9';
    const bodyColor = isDark ? '#f8fafc' : '#0f172a';
    const bodyClass = isDark ? ' class="sb-dark-body"' : '';

    return {
      '.stackblitzrc': JSON.stringify({ installDependencies: true, startCommand: 'npm start' }, null, 2),
      'package.json': JSON.stringify(pkg, null, 2),
      'angular.json': JSON.stringify(angularJson, null, 2),
      'tsconfig.json': JSON.stringify(tsconfig, null, 2),
      'tsconfig.app.json': JSON.stringify(
        { extends: './tsconfig.json', compilerOptions: { outDir: './out-tsc/app', types: [] }, files: ['src/main.ts'] },
        null,
        2
      ),
      'src/index.html': `<!doctype html>
<html lang="${resolved.locale}" dir="${dir}"${isDark ? ' data-theme="dark"' : ''}>
  <head>
    <meta charset="utf-8" />
    <title>${recipe.title} — ngx-core-components</title>
    <base href="/" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body${bodyClass}>
    <app-root></app-root>
  </body>
</html>`,
      'src/theme.css': isDark ? `${this.themeCss}\n${SANDBOX_DARK_THEME_OVERRIDES}` : this.themeCss,
      'src/styles.css': `@import './theme.css';

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 16px;
  font-family: var(--ngx-font-family, system-ui, -apple-system, sans-serif);
  background: ${bodyBg};
  color: ${bodyColor};
}`,
      'src/main.ts': this.buildMainTs(resolved),
      'src/app/app.component.ts': this.buildAppComponentSource(recipe, resolved),
      'README.md': `# ${recipe.title}\n\n${recipe.description}\n\nPackage: \`${recipe.packageImport}\`\n\nConfiguration: Angular ${resolved.angularVersion} · ${resolved.theme} · ${resolved.locale} (${dir}) · ${resolved.zoneless ? 'Zoneless' : 'Zone.js'}\n`,
    };
  }

  openInStackBlitz(recipe: SandboxRecipe, options?: SandboxLaunchOptions): void {
    const resolved = this.resolveOptions(options);
    this.openProjectInStackBlitz(
      `${recipe.title} — ngx-core-components`,
      recipe.description,
      this.buildProjectFiles(recipe, resolved),
      'src/app/app.component.ts',
      resolved.view
    );
  }

  openProjectInStackBlitz(
    title: string,
    description: string,
    files: Record<string, string>,
    openFile: string,
    view: SandboxViewMode = 'default'
  ): void {
    if (typeof window === 'undefined') return;
    StackBlitzSDK.openProject(
      {
        title,
        description,
        template: 'node',
        files,
        settings: { compile: { trigger: 'auto' } },
      },
      { newWindow: true, openFile, view }
    );
  }

  downloadBundle(recipe: SandboxRecipe, options?: SandboxLaunchOptions): void {
    if (typeof document === 'undefined') return;
    const resolved = this.resolveOptions(options);
    const files = this.buildProjectFiles(recipe, resolved);
    const blob = new Blob([JSON.stringify({ title: recipe.title, options: resolved, files }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ngx-core-${recipe.id}-sandbox.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private mergeImports(imports: string[]): string[] {
    const grouped = new Map<string, Set<string>>();
    const passthrough: string[] = [];

    for (const line of imports) {
      const match = line.match(/^\s*import\s+\{([^}]+)\}\s+from\s+(['"][^'"]+['"])\s*;?\s*$/);
      if (!match) {
        if (!passthrough.includes(line)) passthrough.push(line);
        continue;
      }
      const mod = match[2];
      let bucket = grouped.get(mod);
      if (!bucket) {
        bucket = new Set<string>();
        grouped.set(mod, bucket);
      }
      for (const spec of match[1].split(',')) {
        const clean = spec.trim();
        if (clean) bucket.add(clean);
      }
    }

    const merged = Array.from(grouped.entries()).map(
      ([mod, syms]) => `import { ${Array.from(syms).join(', ')} } from ${mod};`
    );
    return [...merged, ...passthrough];
  }

  private escapeTemplateText(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/`/g, '\\`');
  }

  private extractImportedSymbols(imports: string[]): string[] {
    const names = new Set<string>();
    for (const line of imports) {
      if (/^\s*import\s+type\s+/.test(line)) continue;
      const match = line.match(/import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/);
      if (!match || match[2] === '@angular/core') continue;
      for (const raw of match[1].split(',')) {
        const cleaned = raw.trim();
        if (!cleaned || /^type\s+/.test(cleaned)) continue;
        const parts = cleaned.split(/\s+as\s+/);
        const localName = (parts[1] ?? parts[0]).trim();
        if (localName && /(Component|Directive|Module|Pipe)$/.test(localName)) {
          names.add(localName);
        }
      }
    }
    return Array.from(names);
  }
}
