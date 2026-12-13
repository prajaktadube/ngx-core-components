import { Injectable } from '@angular/core';
import StackBlitzSDK from '@stackblitz/sdk';
import { SandboxRecipe } from './sandbox-recipes.config';

@Injectable({ providedIn: 'root' })
export class SandboxLauncherService {
  buildAppComponentSource(recipe: SandboxRecipe): string {
    const classNames = this.extractImportedSymbols(recipe.imports);
    const importList = Array.from(new Set(recipe.imports)).join('\n');
    const classBody = recipe.tsCode ? `\n${recipe.tsCode}\n` : '';
    const stylesBlock = recipe.stylesCode
      ? `  styles: [\`\n${recipe.stylesCode}\n  \`],\n`
      : `  styles: [\`.demo-stack { display: flex; flex-direction: column; gap: 12px; max-width: 720px; margin: 24px auto; font-family: system-ui, sans-serif; }\`],\n`;

    return `${importList}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [${classNames.join(', ')}],
  template: \`
${recipe.templateCode}
  \`,
${stylesBlock}})
export class AppComponent {${classBody}}
`;
  }

  buildProjectFiles(recipe: SandboxRecipe): Record<string, string> {
    const pkg = {
      name: `ngx-core-demo-${recipe.id}`,
      private: true,
      version: '0.0.0',
      scripts: { start: 'ng serve --host 0.0.0.0', build: 'ng build' },
      stackblitz: { installDependencies: true, startCommand: 'npm start' },
      dependencies: {
        '@angular/common': '^19.2.0',
        '@angular/compiler': '^19.2.0',
        '@angular/core': '^19.2.0',
        '@angular/forms': '^19.2.0',
        '@angular/platform-browser': '^19.2.0',
        'ngx-core-components': '^0.3.38',
        rxjs: '~7.8.0',
        'zone.js': '~0.15.0',
      },
      devDependencies: {
        '@angular-devkit/build-angular': '^19.2.0',
        '@angular/cli': '^19.2.0',
        '@angular/compiler-cli': '^19.2.0',
        typescript: '~5.7.0',
      },
    };

    const angularJson = {
      $schema: './node_modules/@angular/cli/lib/config/schema.json',
      version: 1,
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
                polyfills: ['zone.js'],
                tsConfig: 'tsconfig.app.json',
                styles: ['src/styles.css'],
              },
            },
            serve: {
              builder: '@angular-devkit/build-angular:dev-server',
              options: { buildTarget: 'demo:build' },
            },
          },
        },
      },
    };

    const tsconfig = {
      compileOnSave: false,
      compilerOptions: {
        target: 'ES2022',
        module: 'ES2022',
        moduleResolution: 'bundler',
        experimentalDecorators: true,
        strict: true,
        skipLibCheck: true,
      },
    };

    return {
      'package.json': JSON.stringify(pkg, null, 2),
      'angular.json': JSON.stringify(angularJson, null, 2),
      'tsconfig.json': JSON.stringify(tsconfig, null, 2),
      'tsconfig.app.json': JSON.stringify({ extends: './tsconfig.json', files: ['src/main.ts'] }, null, 2),
      'src/index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${recipe.title} — ngx-core-components</title>
    <base href="/" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>`,
      'src/styles.css': `@import 'ngx-core-components/themes/theme.css';

body {
  margin: 0;
  padding: 20px;
  font-family: var(--ngx-font-family, system-ui, -apple-system, sans-serif);
  background: #f8fafc;
  color: #0f172a;
}`,
      'src/main.ts': `import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent).catch(err => console.error(err));
`,
      'src/app/app.component.ts': this.buildAppComponentSource(recipe),
      'README.md': `# ${recipe.title}\n\n${recipe.description}\n\nPackage: \`${recipe.packageImport}\`\n`,
    };
  }

  openInStackBlitz(recipe: SandboxRecipe): void {
    this.openProjectInStackBlitz(
      `${recipe.title} — ngx-core-components`,
      recipe.description,
      this.buildProjectFiles(recipe),
      'src/app/app.component.ts'
    );
  }

  openProjectInStackBlitz(title: string, description: string, files: Record<string, string>, openFile: string): void {
    if (typeof window === 'undefined') return;
    StackBlitzSDK.openProject(
      {
        title,
        description,
        template: 'node',
        files,
        settings: { compile: { trigger: 'auto' } },
      },
      { newWindow: true, openFile, view: 'default' }
    );
  }

  downloadBundle(recipe: SandboxRecipe): void {
    if (typeof document === 'undefined') return;
    const files = this.buildProjectFiles(recipe);
    const blob = new Blob([JSON.stringify({ title: recipe.title, files }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ngx-core-${recipe.id}-sandbox.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private extractImportedSymbols(imports: string[]): string[] {
    const names: string[] = [];
    for (const line of imports) {
      const match = line.match(/import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/);
      if (!match || match[2] === '@angular/core') continue;
      for (const raw of match[1].split(',')) {
        const clean = raw
          .trim()
          .split(/\s+as\s+/)[0]
          .trim();
        if (clean && /(Component|Directive|Module)$/.test(clean)) {
          names.push(clean);
        }
      }
    }
    return names;
  }
}

