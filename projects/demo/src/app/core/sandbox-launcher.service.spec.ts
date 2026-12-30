import { ComponentFixture, TestBed } from '@angular/core/testing';
import StackBlitzSDK from '@stackblitz/sdk';
import { SandboxBarComponent } from './sandbox-bar.component';
import { SandboxLauncherService } from './sandbox-launcher.service';
import { DEMO_SANDBOX_RECIPES, getRecipesForRoute } from './sandbox-recipes.config';

describe('SandboxLauncherService', () => {
  let service: SandboxLauncherService;

  beforeEach(() => {
    service = TestBed.inject(SandboxLauncherService);
  });

  it('builds complete Angular standalone sandbox project files for every recipe', () => {
    for (const recipe of DEMO_SANDBOX_RECIPES) {
      const files = service.buildProjectFiles(recipe);
      expect(files['.stackblitzrc']).toContain('"startCommand": "npm start"');
      expect(files['package.json']).toContain('"ngx-core-components": "^0.5.1"');
      expect(files['package.json']).toContain('"startCommand": "npm start"');
      expect(files['angular.json']).toContain('"analytics": false');
      expect(files['tsconfig.json']).toContain('"strictTemplates": true');
      expect(files['src/main.ts']).toContain('bootstrapApplication');
      expect(files['src/app/app.component.ts']).toContain(recipe.templateCode.slice(0, 16));
      expect(files['src/theme.css']).toContain('--ngx-color-primary');
      expect(files['src/styles.css']).toContain("@import './theme.css';");
    }
  });

  it('merges duplicate module imports and avoids [(ngModel)] on signals', () => {
    const dialogRecipes = getRecipesForRoute('/dialog');
    const source = service.buildAppComponentSource(dialogRecipes[0]);
    const coreImportCount = (source.match(/from '@angular\/core'/g) || []).length;
    expect(coreImportCount).toBe(1);

    for (const recipe of DEMO_SANDBOX_RECIPES) {
      expect(recipe.templateCode).not.toMatch(/\[\(ngModel\)\]="(phone|budget|markdown|otp)"/);
    }
  });

  it('opens generated Angular examples through StackBlitz WebContainers', () => {
    const openProjectSpy = spyOn(StackBlitzSDK, 'openProject');
    const recipe = DEMO_SANDBOX_RECIPES[0];

    service.openInStackBlitz(recipe);

    expect(openProjectSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        title: jasmine.stringContaining(recipe.title),
        template: 'node',
        files: jasmine.objectContaining({
          'package.json': jasmine.stringContaining('ng serve --host 0.0.0.0'),
          'src/app/app.component.ts': jasmine.stringContaining(recipe.templateCode.slice(0, 16)),
        }),
      }),
      jasmine.objectContaining({ newWindow: true, openFile: 'src/app/app.component.ts' })
    );
  });

  it('resolves component recipes for specific demo routes including fallback routes', () => {
    expect(getRecipesForRoute('/inputs').map(r => r.id)).toContain('masked-input');
    expect(getRecipesForRoute('/inputs').map(r => r.id)).toContain('otp-input');
    expect(getRecipesForRoute('/inputs').map(r => r.id)).toContain('markdown-editor');
    expect(getRecipesForRoute('/inputs').map(r => r.id)).toContain('transfer-list');
    expect(getRecipesForRoute('/navigation').map(r => r.id)).toContain('paginator');
    expect(getRecipesForRoute('/feedback').map(r => r.id)).toContain('tour');
    expect(getRecipesForRoute('/tag-input')[0]?.componentName).toBe('TagInputComponent');
    expect(getRecipesForRoute('/spreadsheet')[0]?.componentName).toBe('SpreadsheetComponent');
    expect(getRecipesForRoute('/pdf-viewer')[0]?.componentName).toBe('PdfViewerComponent');
    expect(getRecipesForRoute('/rich-text-editor')[0]?.componentName).toBe('RichTextEditorComponent');
    expect(getRecipesForRoute('/grid').map(r => r.id)).toContain('tree-list-grid');
    expect(getRecipesForRoute('/inputs').map(r => r.id)).toContain('date-time-picker');
    expect(getRecipesForRoute('/inputs').map(r => r.id)).toContain('dropdown-tree');
    expect(getRecipesForRoute('/inputs').map(r => r.id)).toContain('multi-column-combobox');
    expect(getRecipesForRoute('/ai').map(r => r.id)).toContain('ai-code-editor-diff');
    expect(getRecipesForRoute('/ai').map(r => r.id)).toContain('ai-rag-inspector-budget');
    expect(getRecipesForRoute('/ai').map(r => r.id)).toContain('ai-prompt-editor-schema');
  });

  it('supports Angular 19/20/21, dark theme, locale/RTL, zoneless, router/http, and view options', () => {
    const recipe = getRecipesForRoute('/spreadsheet')[0];

    const files19 = service.buildProjectFiles(recipe, {
      angularVersion: 19,
      theme: 'dark',
      locale: 'ar',
      zoneless: true,
      includeRouter: true,
      includeHttp: true,
      view: 'preview',
    });
    expect(files19['package.json']).toContain('"@angular/core": "^19.2.0"');
    expect(files19['package.json']).not.toContain('"zone.js"');
    expect(files19['angular.json']).toContain('"polyfills": []');
    expect(files19['src/index.html']).toContain('lang="ar" dir="rtl" data-theme="dark"');
    expect(files19['src/theme.css']).toContain("[data-theme='dark']");
    expect(files19['src/main.ts']).toContain('provideExperimentalZonelessChangeDetection()');
    expect(files19['src/main.ts']).toContain("provideNgxLocale('ar')");
    expect(files19['src/main.ts']).toContain('provideRouter([])');
    expect(files19['src/main.ts']).toContain('provideHttpClient()');
    expect(files19['src/app/app.component.ts']).toContain('sb-shell sb-dark');
    expect(files19['src/app/app.component.ts']).toContain('dir="rtl"');

    const files21 = service.buildProjectFiles(recipe, { angularVersion: 21, zoneless: true });
    expect(files21['package.json']).toContain('"@angular/core": "^21.0.0"');
    expect(files21['package.json']).toContain('"typescript": "~5.9.0"');
    expect(files21['src/main.ts']).toContain('provideZonelessChangeDetection()');

    const openProjectSpy = spyOn(StackBlitzSDK, 'openProject');
    service.openInStackBlitz(recipe, { view: 'editor' });
    expect(openProjectSpy).toHaveBeenCalledWith(jasmine.any(Object), jasmine.objectContaining({ view: 'editor' }));

    const snippet = service.buildUsageSnippet(recipe);
    expect(snippet).not.toContain('.sb-shell');
    expect(snippet).not.toContain('.demo-card');
    expect(snippet).toContain("selector: 'app-example'");
  });

  it('imports Pipes cleanly and ignores type-only imports', () => {
    const source = service.buildAppComponentSource({
      id: 'pipe-test',
      route: '/inputs',
      title: 'Pipe Test',
      componentName: 'SampleComponent',
      packageImport: 'ngx-core-components/inputs',
      description: 'Verifies Pipe import extraction.',
      imports: [
        "import { Component } from '@angular/core';",
        "import type { SomeType } from 'ngx-core-components/inputs';",
        "import { SampleComponent, HighlightPipe, type OtherType } from 'ngx-core-components/inputs';",
      ],
      templateCode: '<div />',
      tsCode: '',
    });
    expect(source).toContain('imports: [SampleComponent, HighlightPipe],');
    expect(source).not.toContain('SomeType,');
    expect(source).not.toContain('OtherType,');
  });
});

describe('SandboxBarComponent', () => {
  let fixture: ComponentFixture<SandboxBarComponent>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SandboxBarComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(SandboxBarComponent);
    fixture.componentRef.setInput('routePath', '/inputs');
    await fixture.componentInstance.loadRecipes();
    fixture.detectChanges();
  });

  it('renders Configure, StackBlitz, Copy, How-to-Use, and Export actions', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Configure');
    expect(text).toContain('StackBlitz');
    expect(text).not.toContain('CodeSandbox');
    expect(text).not.toContain('CodePen');
    expect(text).toContain('Copy Code');
    expect(text).toContain('How to Use');
    expect(text).toContain('Export');
  });

  it('toggles inline usage drawer and opens StackBlitz with selected configuration', () => {
    const launcher = TestBed.inject(SandboxLauncherService);
    const openSpy = spyOn(launcher, 'openInStackBlitz');
    const comp = fixture.componentInstance;

    comp.toggleConfig();
    comp.setAngularVersion(20);
    comp.setTheme('dark');
    comp.setLocale('ar');
    comp.zoneless.set(true);
    comp.setView('preview');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.sandbox-config-panel')).not.toBeNull();
    expect(comp.rtl()).toBeTrue();

    const toggleBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find(b => b.textContent?.includes('How to Use'))!;
    toggleBtn.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sandbox-code-drawer')?.textContent).toContain(
      'npm install ngx-core-components'
    );

    const stackBlitzButton = fixture.nativeElement.querySelector('.sb-blitz') as HTMLButtonElement;
    stackBlitzButton.click();
    expect(openSpy).toHaveBeenCalledWith(
      jasmine.any(Object),
      jasmine.objectContaining({
        angularVersion: 20,
        theme: 'dark',
        locale: 'ar',
        rtl: true,
        zoneless: true,
        view: 'preview',
      })
    );

    comp.resetOptions();
    expect(comp.angularVersion()).toBe(19);
    expect(comp.theme()).toBe('light');
    expect(comp.rtl()).toBeFalse();
  });
});
