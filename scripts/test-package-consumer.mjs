import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const libraryRoot = join(workspaceRoot, 'projects', 'ngx-core-components');
const packageName = 'ngx-core-components';
const packageManifest = JSON.parse(await readFile(join(libraryRoot, 'package.json'), 'utf8'));
const lockfile = JSON.parse(await readFile(join(workspaceRoot, 'package-lock.json'), 'utf8'));
const angularMajor = Number(process.env.ANGULAR_MAJOR ?? '19');
if (![19, 20, 21].includes(angularMajor)) {
  throw new Error(`Unsupported ANGULAR_MAJOR "${process.env.ANGULAR_MAJOR}". Choose 19, 20, or 21.`);
}
const entryPoints = [];

for (const entry of await readdir(libraryRoot, { withFileTypes: true })) {
  if (entry.isDirectory()) {
    try {
      await readFile(join(libraryRoot, entry.name, 'ng-package.json'));
      entryPoints.push(entry.name);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
}

entryPoints.sort();

function run(command, args, cwd = workspaceRoot, captureOutput = false) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: process.env,
    stdio: captureOutput ? 'pipe' : 'inherit',
    shell: process.platform === 'win32' && command === npmCommand,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (captureOutput) {
      process.stderr.write(result.stdout ?? '');
      process.stderr.write(result.stderr ?? '');
    }
    throw new Error(`${command} ${args.join(' ')} failed with exit code ${result.status}.`);
  }
  return result;
}

function lockedVersion(name) {
  const entry = lockfile.packages[`node_modules/${name}`];
  if (!entry?.version) throw new Error(`Could not find a locked version for ${name}.`);
  return entry.version;
}

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npmCli = process.env.npm_execpath;
const ngCli = join(workspaceRoot, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const tempRoot = await mkdtemp(join(tmpdir(), 'ngx-core-components-consumer-'));
const consumerRoot = join(tempRoot, 'consumer');

try {
  run(process.execPath, [ngCli, 'build', 'ngx-core-components']);
  run(process.execPath, [join(workspaceRoot, 'scripts', 'generate-devex-artifacts.mjs')]);
  await mkdir(join(consumerRoot, 'src'), { recursive: true });

  const packArgs = ['pack', join(workspaceRoot, 'dist', packageName), '--pack-destination', tempRoot, '--json'];
  const packed = npmCli
    ? run(process.execPath, [npmCli, ...packArgs], workspaceRoot, true)
    : run(npmCommand, packArgs, workspaceRoot, true);
  const packResult = JSON.parse(packed.stdout);
  const tarballPath = join(tempRoot, packResult[0].filename);
  const packedFiles = new Set(packResult[0].files.map(file => file.path));

  for (const requiredAsset of [
    'themes/theme.css',
    'themes/design-tokens.json',
    'themes/tailwind-v4.css',
    'web-types.json',
    'vscode-html-custom-data.json',
    'llms.txt',
  ]) {
    if (!packedFiles.has(requiredAsset)) {
      throw new Error(`The npm tarball does not contain ${requiredAsset}.`);
    }
  }

  for (const entryPoint of entryPoints) {
    const declarationPath = `fesm2022/${packageName}-${entryPoint}.mjs`;
    if (!packedFiles.has(declarationPath)) {
      throw new Error(`The npm tarball does not contain the ${entryPoint} entry point bundle.`);
    }
  }

  const angularPackages = [
    '@angular/common',
    '@angular/compiler',
    '@angular/compiler-cli',
    '@angular/core',
    '@angular/forms',
    '@angular/platform-browser',
    '@angular/router',
  ];
  const dependencies = Object.fromEntries(
    angularPackages.map(name => [name, angularMajor === 19 ? lockedVersion(name) : `^${angularMajor}.0.0`])
  );
  dependencies['ngx-core-components'] = `file:${relative(consumerRoot, tarballPath).replaceAll('\\', '/')}`;
  dependencies.rxjs = lockedVersion('rxjs');
  dependencies.tslib = lockedVersion('tslib');
  dependencies['zone.js'] = lockedVersion('zone.js');

  const devDependencies = {
    '@angular-devkit/build-angular':
      angularMajor === 19 ? lockedVersion('@angular-devkit/build-angular') : `^${angularMajor}.0.0`,
    '@angular/cli': angularMajor === 19 ? lockedVersion('@angular/cli') : `^${angularMajor}.0.0`,
    typescript: angularMajor === 19 ? lockedVersion('typescript') : angularMajor === 20 ? '^5.8.0' : '^5.9.0',
  };

  await writeFile(
    join(consumerRoot, 'package.json'),
    `${JSON.stringify(
      {
        name: 'ngx-core-components-consumer-smoke-test',
        private: true,
        version: '1.0.0',
        scripts: { build: 'ng build consumer --configuration production' },
        dependencies,
        devDependencies,
      },
      null,
      2
    )}\n`
  );

  const imports = [
    `import { FormsModule } from '@angular/forms';`,
    `import { TextBoxComponent, QueryBuilderComponent } from '${packageName}/inputs';`,
    `import { FlowEditorComponent, DiffViewerComponent } from '${packageName}/views';`,
    `import * as primary from '${packageName}';`,
    ...entryPoints.map((entryPoint, index) => `import * as entry${index} from '${packageName}/${entryPoint}';`),
  ];
  const namespaceNames = [
    'primary',
    'QueryBuilderComponent',
    'FlowEditorComponent',
    'DiffViewerComponent',
    ...entryPoints.map((_, index) => `entry${index}`),
  ];
  await writeFile(
    join(consumerRoot, 'src', 'main.ts'),
    [
      `import { Component } from '@angular/core';`,
      `import { bootstrapApplication } from '@angular/platform-browser';`,
      ...imports,
      '',
      `@Component({`,
      `  selector: 'consumer-root',`,
      `  standalone: true,`,
      `  imports: [FormsModule, TextBoxComponent],`,
      `  template: '<main>Package consumer smoke test <ngx-textbox [(ngModel)]="value"></ngx-textbox></main>',`,
      `})`,
      `class ConsumerRootComponent { value = ''; }`,
      '',
      `void [${namespaceNames.join(', ')}];`,
      `bootstrapApplication(ConsumerRootComponent).catch(error => {`,
      `  console.error(error);`,
      `  throw error;`,
      `});`,
      '',
    ].join('\n')
  );
  await writeFile(
    join(consumerRoot, 'src', 'index.html'),
    '<!doctype html><html><head><meta charset="utf-8"><title>Consumer</title></head><body><consumer-root></consumer-root></body></html>\n'
  );
  await writeFile(join(consumerRoot, 'src', 'styles.css'), "@import 'ngx-core-components/themes/theme.css';\n");
  await writeFile(
    join(consumerRoot, 'angular.json'),
    `${JSON.stringify(
      {
        $schema: './node_modules/@angular/cli/lib/config/schema.json',
        version: 1,
        projects: {
          consumer: {
            projectType: 'application',
            root: '',
            sourceRoot: 'src',
            architect: {
              build: {
                builder: '@angular-devkit/build-angular:application',
                options: {
                  outputPath: 'dist/consumer',
                  index: 'src/index.html',
                  browser: 'src/main.ts',
                  polyfills: ['zone.js'],
                  tsConfig: 'tsconfig.app.json',
                  assets: [],
                  styles: ['src/styles.css'],
                },
                configurations: {
                  production: {
                    optimization: true,
                    outputHashing: 'none',
                  },
                },
                defaultConfiguration: 'production',
              },
            },
          },
        },
      },
      null,
      2
    )}\n`
  );
  await writeFile(
    join(consumerRoot, 'tsconfig.json'),
    `${JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'preserve',
          moduleResolution: 'bundler',
          strict: true,
          skipLibCheck: true,
          esModuleInterop: true,
          experimentalDecorators: true,
          importHelpers: true,
        },
        angularCompilerOptions: { strictTemplates: true, strictInjectionParameters: true },
      },
      null,
      2
    )}\n`
  );
  await writeFile(
    join(consumerRoot, 'tsconfig.app.json'),
    `${JSON.stringify(
      {
        extends: './tsconfig.json',
        compilerOptions: { outDir: './out-tsc/app', types: [] },
        files: ['src/main.ts'],
      },
      null,
      2
    )}\n`
  );

  const lockArgs = ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund'];
  const ciArgs = ['ci', '--no-audit', '--no-fund'];
  if (npmCli) {
    run(process.execPath, [npmCli, ...lockArgs], consumerRoot);
    run(process.execPath, [npmCli, ...ciArgs], consumerRoot);
  } else {
    run(npmCommand, lockArgs, consumerRoot);
    run(npmCommand, ciArgs, consumerRoot);
  }
  run(
    process.execPath,
    [join(consumerRoot, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '-p', 'tsconfig.app.json'],
    consumerRoot
  );
  run(
    process.execPath,
    [
      join(consumerRoot, 'node_modules', '@angular', 'cli', 'bin', 'ng.js'),
      'build',
      'consumer',
      '--configuration',
      'production',
    ],
    consumerRoot
  );

  const installedVersion = async packageName =>
    JSON.parse(await readFile(join(consumerRoot, 'node_modules', packageName, 'package.json'), 'utf8')).version;
  const installedAngular = await installedVersion('@angular/core');
  const installedCli = await installedVersion('@angular/cli');
  const installedTypeScript = await installedVersion('typescript');
  console.log(
    `Packed ${packageName}@${packageManifest.version} and built a clean consumer with Angular ${installedAngular}, CLI ${installedCli}, TypeScript ${installedTypeScript}, and Node ${process.version}.`
  );
  console.log(
    `Covered entry points: root, ${entryPoints.map(entryPoint => `${packageName}/${entryPoint}`).join(', ')}.`
  );
  console.log(
    'Verified package assets: themes/theme.css, themes/design-tokens.json, themes/tailwind-v4.css, web-types.json, vscode-html-custom-data.json, llms.txt.'
  );
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
