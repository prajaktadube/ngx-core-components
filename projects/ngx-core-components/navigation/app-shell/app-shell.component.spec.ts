import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppShellComponent, AppShellNavItem } from './app-shell.component';

describe('AppShellComponent', () => {
  let fixture: ComponentFixture<AppShellComponent>;
  let component: AppShellComponent;

  const items: AppShellNavItem[] = [
    { id: 'overview', label: 'Overview', icon: '🏠' },
    {
      id: 'admin',
      label: 'Admin',
      children: [{ id: 'users', label: 'Users', badge: 4 }],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AppShellComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('appTitle', 'Enterprise App');
    fixture.componentRef.setInput('navItems', items);
    fixture.detectChanges();
  });

  it('renders nav items, collapses sidebar, and emits selection', () => {
    const selected: AppShellNavItem[] = [];
    component.itemSelect.subscribe(item => selected.push(item));

    const buttons = fixture.nativeElement.querySelectorAll('.ngx-shell-nav-item') as NodeListOf<HTMLButtonElement>;
    expect(buttons.length).toBeGreaterThanOrEqual(3);

    buttons[0].click();
    fixture.detectChanges();
    expect(component.activeId()).toBe('overview');
    expect(selected.map(i => i.id)).toEqual(['overview']);

    component.toggleCollapsed();
    fixture.detectChanges();
    expect(component.collapsed()).toBeTrue();
    expect(fixture.nativeElement.querySelector('.ngx-app-shell.sidebar-collapsed')).toBeTruthy();
  });
});
