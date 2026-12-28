import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChartSkeletonComponent } from './chart-skeleton.component';

describe('ChartSkeletonComponent', () => {
  let fixture: ComponentFixture<ChartSkeletonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChartSkeletonComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ChartSkeletonComponent);
  });

  it('renders loading skeleton and empty state message', () => {
    fixture.componentRef.setInput('mode', 'loading');
    fixture.componentRef.setInput('chartType', 'bar');
    fixture.detectChanges();
    expect(fixture.nativeElement.children.length).toBeGreaterThan(0);

    fixture.componentRef.setInput('mode', 'empty');
    fixture.componentRef.setInput('message', 'No records yet');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No records yet');
  });
});
