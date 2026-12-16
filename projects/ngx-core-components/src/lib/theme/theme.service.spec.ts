import { TestBed } from '@angular/core/testing';
import { NgxThemeService, provideNgxTheme } from './theme.service';

describe('NgxThemeService', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-ngx-theme');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-ngx-density');
    document.documentElement.removeAttribute('data-ngx-contrast');
    document.documentElement.style.removeProperty('--ngx-color-primary');
    document.body.classList.remove('dark');
  });

  it('configures theme, density, high contrast, and custom tokens', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNgxTheme({
          theme: 'dark',
          density: 'compact',
          highContrast: true,
          tokens: { '--ngx-color-primary': '#0284c7' },
        }),
      ],
    });

    const service = TestBed.inject(NgxThemeService);
    expect(service.mode()).toBe('dark');
    expect(service.resolvedTheme()).toBe('dark');
    expect(service.density()).toBe('compact');
    expect(service.highContrast()).toBeTrue();
    expect(document.documentElement.getAttribute('data-ngx-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-ngx-density')).toBe('compact');
    expect(document.documentElement.getAttribute('data-ngx-contrast')).toBe('high');
    expect(document.body.classList.contains('dark')).toBeTrue();
    expect(document.documentElement.style.getPropertyValue('--ngx-color-primary')).toBe('#0284c7');

    service.toggleTheme();
    expect(service.resolvedTheme()).toBe('light');
    expect(document.body.classList.contains('dark')).toBeFalse();
  });
});
