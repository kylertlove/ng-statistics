import { TestBed } from '@angular/core/testing';

import { HomeComponent } from './home.component';
import { StatisticsService } from '../../ng-statistics/statistics/statistics.service';
import { ZTable } from '../../ng-statistics/models/zTable';

describe('HomeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [StatisticsService, ZTable]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders one canvas per statistics demo', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const canvases = fixture.nativeElement.querySelectorAll('canvas');
    expect(canvases.length).toBe(fixture.componentInstance.demos.length);
  });
});
