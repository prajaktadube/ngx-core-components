import { ChangeDetectionStrategy, Component, provideExperimentalZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from 'ngx-core-components/buttons';
import { LineChartComponent, ChartSeries } from 'ngx-core-components/charts';
import { DialogService } from 'ngx-core-components/dialog';
import { BadgeComponent } from 'ngx-core-components/feedback';
import { DataGridComponent, GridColumnDef } from 'ngx-core-components/grid';
import { CheckboxComponent, DropdownComponent, SwitchComponent, TextBoxComponent } from 'ngx-core-components/inputs';
import { CardComponent } from 'ngx-core-components/layout';
import { PaginatorComponent } from 'ngx-core-components/navigation';
import { NgxThemeService } from './theme/theme.service';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="zoneless-dialog-body">Zoneless dialog ready</p>`,
})
class ZonelessDialogContentComponent {}

@Component({
  standalone: true,
  imports: [
    FormsModule,
    ButtonComponent,
    TextBoxComponent,
    CheckboxComponent,
    SwitchComponent,
    DropdownComponent,
    LineChartComponent,
    DataGridComponent,
    CardComponent,
    BadgeComponent,
    PaginatorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ngx-card title="Zoneless Host">
      <ngx-badge [content]="clicks()">Alerts</ngx-badge>
      <ngx-button (clicked)="clicks.set(clicks() + 1)">Increment</ngx-button>
      <ngx-textbox label="Name" [(ngModel)]="name" />
      <ngx-checkbox label="Active" [(ngModel)]="active" />
      <ngx-switch [(checked)]="enabled" />
      <ngx-dropdown [options]="options" [(ngModel)]="selected" />
      <ngx-line-chart [series]="series" [categories]="categories" />
      <ngx-data-grid [data]="rows()" [columns]="columns" />
      <ngx-paginator [total]="50" [pageSize]="10" [(page)]="page" />
    </ngx-card>
  `,
})
class ZonelessHostComponent {
  readonly clicks = signal(0);
  name = 'Alice';
  active = true;
  readonly enabled = signal(true);
  selected = 'a';
  readonly page = signal(1);
  readonly options = [
    { label: 'Alpha', value: 'a' },
    { label: 'Beta', value: 'b' },
  ];
  readonly series: ChartSeries[] = [{ name: 'Revenue', data: [12, 18, 25] }];
  readonly categories = ['Jan', 'Feb', 'Mar'];
  readonly columns: GridColumnDef<{ id: number; name: string }>[] = [
    { field: 'id', title: 'ID' },
    { field: 'name', title: 'Name' },
  ];
  readonly rows = signal([
    { id: 1, name: 'Core' },
    { id: 2, name: 'Grid' },
  ]);
}

describe('Zoneless Angular compatibility', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ZonelessHostComponent],
      providers: [provideExperimentalZonelessChangeDetection()],
    }).compileComponents();
  });

  it('renders core components and propagates signal updates without Zone.js', async () => {
    const fixture = TestBed.createComponent(ZonelessHostComponent);
    await fixture.whenStable();

    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.querySelector('ngx-data-grid')).toBeTruthy();
    expect(hostEl.querySelector('ngx-line-chart svg')).toBeTruthy();

    const button = hostEl.querySelector('ngx-button button') as HTMLButtonElement;
    button.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.clicks()).toBe(1);

    const theme = TestBed.inject(NgxThemeService);
    theme.setTheme('dark');
    expect(theme.resolvedTheme()).toBe('dark');
    theme.setTheme('light');
  });

  it('opens and closes dialogs cleanly under zoneless change detection', async () => {
    const dialog = TestBed.inject(DialogService);
    const ref = dialog.open(ZonelessDialogContentComponent, { ariaLabel: 'Zoneless dialog' });
    await Promise.resolve();

    expect(document.querySelector('.zoneless-dialog-body')?.textContent).toContain('Zoneless dialog ready');
    ref.close('ok');
  });
});
