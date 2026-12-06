import { Injectable } from '@angular/core';
import { SandboxRecipe } from './sandbox-recipes.config';

export type SandboxProvider = 'stackblitz' | 'codesandbox' | 'codepen';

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
      scripts: { start: 'ng serve', build: 'ng build' },
      dependencies: {
        '@angular/common': '^19.2.0',
        '@angular/compiler': '^19.2.0',
        '@angular/core': '^19.2.0',
        '@angular/forms': '^19.2.0',
        '@angular/platform-browser': '^19.2.0',
        'ngx-core-components': '^0.3.34',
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

  openInSandbox(recipe: SandboxRecipe, provider: SandboxProvider): void {
    if (typeof document === 'undefined') return;
    if (provider === 'stackblitz') {
      this.submitPostForm('https://stackblitz.com/run', this.buildStackBlitzFields(recipe));
      return;
    }
    if (provider === 'codesandbox') {
      const files = this.buildProjectFiles(recipe);
      const csFiles: Record<string, { content: string }> = {};
      for (const [path, content] of Object.entries(files)) {
        csFiles[path] = { content };
      }
      const parameters = compressToBase64(JSON.stringify({ files: csFiles }));
      this.submitPostForm('https://codesandbox.io/api/v1/sandboxes/define', { parameters });
      return;
    }
    const payload = {
      title: `${recipe.title} (ngx-core-components)`,
      description: recipe.description,
      html: `<!-- Install: npm install ngx-core-components -->\n<!-- Import from: ${recipe.packageImport} -->\n\n${recipe.templateCode}`,
      css:
        recipe.stylesCode ??
        `.demo-stack {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  max-width: 720px;\n  margin: 24px auto;\n  font-family: system-ui, sans-serif;\n}`,
      js: `/* Complete Angular Standalone Component */\n\n${this.buildAppComponentSource(recipe)}`,
    };
    this.submitPostForm('https://codepen.io/pen/define', { data: JSON.stringify(payload) });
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

  private buildStackBlitzFields(recipe: SandboxRecipe): Record<string, string> {
    const files = this.buildProjectFiles(recipe);
    const fields: Record<string, string> = {
      'project[title]': `${recipe.title} — ngx-core-components`,
      'project[description]': recipe.description,
      'project[template]': 'angular-cli',
    };
    for (const [path, content] of Object.entries(files)) {
      fields[`project[files][${path}]`] = content;
    }
    return fields;
  }

  private submitPostForm(action: string, fields: Record<string, string>): void {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = action;
    form.target = '_blank';
    form.style.display = 'none';
    for (const [name, value] of Object.entries(fields)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.appendChild(input);
    }
    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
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

const KEY_STR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';

function compressToBase64(input: string): string {
  if (!input) return '';
  let res = compressLzw(input, 6, a => KEY_STR.charAt(a));
  switch (res.length % 4) {
    case 1:
      res += '===';
      break;
    case 2:
      res += '==';
      break;
    case 3:
      res += '=';
      break;
  }
  return res.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function compressLzw(uncompressed: string, bitsPerChar: number, getCharFromInt: (n: number) => string): string {
  const dictionary = new Map<string, number>();
  const dictToCreate = new Set<string>();
  let c = '';
  let wc = '';
  let w = '';
  let enlargeIn = 2;
  let dictSize = 3;
  let numBits = 2;
  const data: string[] = [];
  let dataVal = 0;
  let dataPos = 0;

  const pushBits = (count: number, val: number): void => {
    for (let i = 0; i < count; i++) {
      dataVal = (dataVal << 1) | (val & 1);
      if (dataPos === bitsPerChar - 1) {
        dataPos = 0;
        data.push(getCharFromInt(dataVal));
        dataVal = 0;
      } else {
        dataPos++;
      }
      val >>= 1;
    }
  };

  const writeCode = (code: number): void => {
    let val = code;
    for (let i = 0; i < numBits; i++) {
      dataVal = (dataVal << 1) | (val & 1);
      if (dataPos === bitsPerChar - 1) {
        dataPos = 0;
        data.push(getCharFromInt(dataVal));
        dataVal = 0;
      } else {
        dataPos++;
      }
      val >>= 1;
    }
  };

  const decrementEnlarge = (): void => {
    enlargeIn--;
    if (enlargeIn === 0) {
      enlargeIn = Math.pow(2, numBits);
      numBits++;
    }
  };

  for (let ii = 0; ii < uncompressed.length; ii++) {
    c = uncompressed.charAt(ii);
    if (!dictionary.has(c)) {
      dictionary.set(c, dictSize++);
      dictToCreate.add(c);
    }
    wc = w + c;
    if (dictionary.has(wc)) {
      w = wc;
    } else {
      if (dictToCreate.has(w)) {
        const charCode = w.charCodeAt(0);
        if (charCode < 256) {
          writeCode(0);
          pushBits(8, charCode);
        } else {
          let val = 1;
          for (let i = 0; i < numBits; i++) {
            dataVal = (dataVal << 1) | val;
            if (dataPos === bitsPerChar - 1) {
              dataPos = 0;
              data.push(getCharFromInt(dataVal));
              dataVal = 0;
            } else {
              dataPos++;
            }
            val = 0;
          }
          pushBits(16, charCode);
        }
        decrementEnlarge();
        dictToCreate.delete(w);
      } else {
        writeCode(dictionary.get(w) ?? 0);
      }
      decrementEnlarge();
      dictionary.set(wc, dictSize++);
      w = c;
    }
  }

  if (w !== '') {
    if (dictToCreate.has(w)) {
      const charCode = w.charCodeAt(0);
      if (charCode < 256) {
        writeCode(0);
        pushBits(8, charCode);
      } else {
        let val = 1;
        for (let i = 0; i < numBits; i++) {
          dataVal = (dataVal << 1) | val;
          if (dataPos === bitsPerChar - 1) {
            dataPos = 0;
            data.push(getCharFromInt(dataVal));
            dataVal = 0;
          } else {
            dataPos++;
          }
          val = 0;
        }
        pushBits(16, charCode);
      }
      decrementEnlarge();
      dictToCreate.delete(w);
    } else {
      writeCode(dictionary.get(w) ?? 0);
    }
    decrementEnlarge();
  }

  writeCode(2);
  while (true) {
    dataVal = dataVal << 1;
    if (dataPos === bitsPerChar - 1) {
      data.push(getCharFromInt(dataVal));
      break;
    }
    dataPos++;
  }
  return data.join('');
}
