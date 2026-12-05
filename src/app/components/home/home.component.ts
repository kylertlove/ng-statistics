import { AfterViewInit, Component, ElementRef, OnInit, QueryList, ViewChildren } from '@angular/core';
import { StatisticsService } from '../../ng-statistics/statistics/statistics.service';
import { CANVAS_HEIGHT, CANVAS_WIDTH, clearCanvas } from './canvas-helpers';
import { StatDemo, createStatDemos } from './statistics-demos';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, AfterViewInit {

  @ViewChildren('demoCanvas') private demoCanvases!: QueryList<ElementRef<HTMLCanvasElement>>;

  readonly canvasWidth = CANVAS_WIDTH;
  readonly canvasHeight = CANVAS_HEIGHT;
  readonly demos: StatDemo[];

  constructor(private stats: StatisticsService) {
    // console.log(stats.mean([1,2,3,4,5,6,7,8,9,8,7,6,5,4,3,2,1]));
    // console.log(stats.median([1,2,3,4,5,6,5,4,3,2,1]));
    let arr = [1, 2, 2, 3, 3, 4, 5, 5, 5, 7,7,8,4,3,2,3,4,4,7,3];
    console.log('variance', stats.sampleVariance(arr));
    console.log('standard deviation', stats.sampleStandardDeviation(arr));
    this.demos = createStatDemos(stats);
   }

  ngOnInit() {
  }

  ngAfterViewInit(): void {
    const canvases = this.demoCanvases.toArray();
    this.demos.forEach((demo, i) => {
      const ctx = canvases[i].nativeElement.getContext('2d');
      if (!ctx) {
        return;
      }
      clearCanvas(ctx);
      demo.draw(ctx);
    });
  }

}
