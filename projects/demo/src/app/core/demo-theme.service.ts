import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class DemoThemeService {
  readonly isDark = signal(false);

  setDark(dark: boolean): void {
    this.isDark.set(dark);
  }
}
