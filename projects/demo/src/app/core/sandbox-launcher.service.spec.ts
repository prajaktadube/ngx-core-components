import { ComponentFixture, TestBed } from '@angular/core/testing';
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
      expect(files['package.json']).toContain('"ngx-core-components"');
      expect(files['src/main.ts']).toContain('bootstrapApplication');
      expect(files['src/app/app.component.ts']).toContain(recipe.templateCode.slice(0, 16));
      expect(files['src/styles.css']).toContain('ngx-core-components/themes/theme.css');
    }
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

  it('renders StackBlitz, CodeSandbox, CodePen, Copy, How-to-Use, and Export actions', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('StackBlitz');
    expect(text).toContain('CodeSandbox');
    expect(text).toContain('CodePen');
    expect(text).toContain('Copy Code');
    expect(text).toContain('How to Use');
    expect(text).toContain('Export');
  });

  it('toggles inline usage drawer and opens sandbox providers via form submission', () => {
    const launcher = TestBed.inject(SandboxLauncherService);
    const openSpy = spyOn(launcher, 'openInSandbox');

    const toggleBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find(b => b.textContent?.includes('How to Use'))!;
    toggleBtn.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sandbox-code-drawer')?.textContent).toContain(
      'npm install ngx-core-components'
    );

    const sbBtn = fixture.nativeElement.querySelector('.sb-blitz') as HTMLButtonElement;
    sbBtn.click();
    expect(openSpy).toHaveBeenCalledWith(jasmine.any(Object), 'stackblitz');

    const csbBtn = fixture.nativeElement.querySelector('.sb-csb') as HTMLButtonElement;
    csbBtn.click();
    expect(openSpy).toHaveBeenCalledWith(jasmine.any(Object), 'codesandbox');

    const penBtn = fixture.nativeElement.querySelector('.sb-pen') as HTMLButtonElement;
    penBtn.click();
    expect(openSpy).toHaveBeenCalledWith(jasmine.any(Object), 'codepen');
  });
});
