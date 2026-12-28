import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrgChartComponent, OrgNode } from './org-chart.component';

describe('OrgChartComponent', () => {
  const tree: OrgNode = {
    id: 'ceo',
    name: 'Alice',
    title: 'CEO',
    expanded: true,
    children: [
      { id: 'cto', name: 'Bob', title: 'CTO', department: 'Eng' },
      { id: 'cfo', name: 'Carol', title: 'CFO', department: 'Finance' },
    ],
  };

  let fixture: ComponentFixture<OrgChartComponent>;
  let component: OrgChartComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrgChartComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(OrgChartComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('rootNode', tree);
    fixture.detectChanges();
  });

  it('renders org chart nodes and supports horizontal orientation', () => {
    expect(fixture.nativeElement.querySelector('svg')).not.toBeNull();
    expect(component.getColor(0)).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Alice');

    fixture.componentRef.setInput('orientation', 'horizontal');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Bob');
  });
});
