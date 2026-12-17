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
      expect(files['package.json']).toContain('"ngx-core-components": "^0.4.0"');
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
  });
});

describe('SandboxBarComponent', () => {
  let fixture: ComponentFixture<SandboxBarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SandboxBarComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(SandboxBarComponent);
    fixture.componentRef.setInput('routePath', '/inputs');
    fixture.detectChanges();
  });

  it('renders StackBlitz, Copy, How-to-Use, and Export actions', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('StackBlitz');
    expect(text).not.toContain('CodeSandbox');
    expect(text).not.toContain('CodePen');
    expect(text).toContain('Copy Code');
    expect(text).toContain('How to Use');
    expect(text).toContain('Export');
  });

  it('toggles inline usage drawer and opens the StackBlitz example', () => {
    const launcher = TestBed.inject(SandboxLauncherService);
    const openSpy = spyOn(launcher, 'openInStackBlitz');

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
    expect(openSpy).toHaveBeenCalledWith(jasmine.any(Object));
  });
});
