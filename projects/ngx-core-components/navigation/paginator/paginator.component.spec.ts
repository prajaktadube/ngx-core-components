import { TestBed } from '@angular/core/testing';
import { PaginatorComponent } from './paginator.component';

describe('PaginatorComponent', () => {
  it('calculates page range, emits pageChange, and resets page on pageSize change', () => {
    const fixture = TestBed.createComponent(PaginatorComponent);
    fixture.componentRef.setInput('total', 95);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('page', 1);
    const pageSpy = jasmine.createSpy('pageChange');
    fixture.componentInstance.pageChange.subscribe(pageSpy);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.paginator-summary').textContent).toContain('1–10 of 95');

    const nextBtn = fixture.nativeElement.querySelector('button[aria-label="Next Page"]') as HTMLButtonElement;
    nextBtn.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.page()).toBe(2);
    expect(pageSpy).toHaveBeenCalledWith({ page: 2, pageSize: 10, total: 95 });

    const select = fixture.nativeElement.querySelector('.size-select') as HTMLSelectElement;
    select.value = '25';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.componentInstance.page()).toBe(1);
    expect(fixture.componentInstance.pageSize()).toBe(25);
  });

  it('reverses arrow icons under RTL', () => {
    const fixture = TestBed.createComponent(PaginatorComponent);
    fixture.nativeElement.setAttribute('dir', 'rtl');
    fixture.componentRef.setInput('total', 30);
    fixture.detectChanges();

    const nextBtn = fixture.nativeElement.querySelector('button[aria-label="Next Page"]') as HTMLButtonElement;
    expect(nextBtn.textContent?.trim()).toBe('‹');
  });
});
