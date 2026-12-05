import { Point } from '../../ng-statistics/models/point';
import { LinearRegressionResult, StatisticsService } from '../../ng-statistics/statistics/statistics.service';
import {
  COLORS,
  LINE_Y,
  drawBellCurve,
  drawBracket,
  drawDot,
  drawLabel,
  drawLine,
  drawMarker,
  drawNumberLine,
  drawScatterAxes,
  plotX,
  plotY,
  stackDots,
  xFor,
} from './canvas-helpers';

export interface StatDemo {
  /** Function signature shown as the card title */
  name: string;
  /** Short explanation of what the function does */
  summary: string;
  /** Live result computed by the service */
  result: string;
  /** Draws the illustration onto a cleared canvas */
  draw: (ctx: CanvasRenderingContext2D) => void;
}

const SAMPLE = [2, 4, 4, 4, 5, 5, 7, 9];
const XS = [1, 2, 3, 4, 5, 6, 7];
const YS = [2, 5, 4, 3, 7, 1, 8];
const PERCENTILE_VALUE = 5;
const QUANTILE_P = 0.9;
const CDF_Z = 1;
const Z_VALUE = 9;

const fmt = (value: number): string => String(Math.round(value * 10000) / 10000);

export function createStatDemos(stats: StatisticsService): StatDemo[] {
  const mean = stats.mean(SAMPLE);
  const median = stats.median(SAMPLE);
  const min = stats.min(SAMPLE);
  const max = stats.max(SAMPLE);
  const sampleSd = stats.sampleStandardDeviation(SAMPLE);
  const popSd = stats.populationStandardDeviation(SAMPLE);
  const quantile = stats.quantile(SAMPLE, QUANTILE_P);
  const iqr = stats.interquartileRange(SAMPLE);
  const q1 = stats.quantile(SAMPLE, 0.25);
  const q2 = stats.quantile(SAMPLE, 0.5);
  const q3 = stats.quantile(SAMPLE, 0.75);
  const zValue = stats.zScore(Z_VALUE, mean, popSd);
  const points = XS.map((x, i) => new Point(x, YS[i]));
  const fit = stats.linearRegression(points);

  return [
    {
      name: 'mean(array)',
      summary: 'The average: the sum of all values divided by the count. Drawn as the balance point of the dots.',
      result: `mean = ${fmt(mean)}`,
      draw: (ctx) => {
        drawNumberLine(ctx);
        stackDots(ctx, SAMPLE);
        drawMarker(ctx, mean, `mean ${fmt(mean)}`);
      },
    },
    {
      name: 'median(array)',
      summary: 'The middle value once the data is sorted. With an even count it is the average of the two middle values, so extreme values have little effect.',
      result: `median = ${fmt(median)}`,
      draw: (ctx) => {
        drawNumberLine(ctx);
        stackDots(ctx, SAMPLE);
        drawMarker(ctx, median, `median ${fmt(median)}`);
      },
    },
    {
      name: 'range(arr)',
      summary: 'The distance from the smallest value to the largest: max minus min.',
      result: `range = ${fmt(stats.range(SAMPLE))}`,
      draw: (ctx) => {
        drawNumberLine(ctx);
        stackDots(ctx, SAMPLE);
        drawBracket(ctx, xFor(min), xFor(max), 55, `range ${fmt(stats.range(SAMPLE))}`);
      },
    },
    {
      name: 'percentile(set, value)',
      summary: 'The share of values less than or equal to a given value, from 0 to 1. Green dots are at or below the chosen value.',
      result: `percentile(${PERCENTILE_VALUE}) = ${fmt(stats.percentile(SAMPLE, PERCENTILE_VALUE))}`,
      draw: (ctx) => {
        drawNumberLine(ctx);
        stackDots(ctx, SAMPLE, (value) => (value <= PERCENTILE_VALUE ? COLORS.good : COLORS.muted));
        drawMarker(ctx, PERCENTILE_VALUE, `value ${PERCENTILE_VALUE}`);
      },
    },
    {
      name: 'sampleVariance(numArray)',
      summary: 'The average squared distance from the mean, dividing by n - 1 for a sample. Each orange bar is one value\'s distance from the mean.',
      result: `sample variance = ${fmt(stats.sampleVariance(SAMPLE))}`,
      draw: (ctx) => drawDeviations(ctx, mean),
    },
    {
      name: 'sampleStandardDeviation(array)',
      summary: 'The typical distance of a value from the mean: the square root of the variance. The shaded band covers one standard deviation either side of the mean.',
      result: `sample standard deviation = ${fmt(sampleSd)}`,
      draw: (ctx) => drawSpread(ctx, mean, sampleSd, `±${fmt(sampleSd)}`),
    },
    {
      name: 'populationVariance(numArray)',
      summary: 'Like sample variance, but divides by n because the values are treated as the whole population.',
      result: `population variance = ${fmt(stats.populationVariance(SAMPLE))}`,
      draw: (ctx) => drawDeviations(ctx, mean),
    },
    {
      name: 'populationStandardDeviation(array)',
      summary: 'The square root of the population variance. The shaded band covers one standard deviation either side of the mean.',
      result: `population standard deviation = ${fmt(popSd)}`,
      draw: (ctx) => drawSpread(ctx, mean, popSd, `±${fmt(popSd)}`),
    },
    {
      name: 'sum(values)',
      summary: 'Adds every value together. Each bar is one value; the sum is all the bars combined.',
      result: `sum = ${fmt(stats.sum(SAMPLE))}`,
      draw: (ctx) => {
        drawBars(ctx, SAMPLE);
        drawLabel(ctx, `total ${fmt(stats.sum(SAMPLE))}`, 40, 20, { align: 'left', bold: true });
      },
    },
    {
      name: 'min(values)',
      summary: 'The smallest value in the set, highlighted in red.',
      result: `min = ${fmt(min)}`,
      draw: (ctx) => {
        drawNumberLine(ctx);
        stackDots(ctx, SAMPLE, (value) => (value === min ? COLORS.bad : COLORS.dot));
        drawLabel(ctx, `min ${fmt(min)}`, xFor(min), 30, { color: COLORS.bad, bold: true });
      },
    },
    {
      name: 'max(values)',
      summary: 'The largest value in the set, highlighted in red.',
      result: `max = ${fmt(max)}`,
      draw: (ctx) => {
        drawNumberLine(ctx);
        stackDots(ctx, SAMPLE, (value) => (value === max ? COLORS.bad : COLORS.dot));
        drawLabel(ctx, `max ${fmt(max)}`, xFor(max), 30, { color: COLORS.bad, bold: true });
      },
    },
    {
      name: 'mode(values)',
      summary: 'The most frequent value(s). Bars count how often each value appears; the tallest (red) are the mode.',
      result: `mode = ${stats.mode(SAMPLE).map((value) => fmt(value)).join(', ')}`,
      draw: (ctx) => drawHistogram(ctx, SAMPLE, stats.mode(SAMPLE)),
    },
    {
      name: 'quantile(values, p)',
      summary: 'The value at proportion p (0 to 1) of the sorted data, interpolating between neighbouring values. quantile(0.5) equals the median.',
      result: `quantile(${QUANTILE_P}) = ${fmt(quantile)}`,
      draw: (ctx) => {
        drawNumberLine(ctx);
        stackDots(ctx, SAMPLE);
        drawMarker(ctx, quantile, `p ${QUANTILE_P}: ${fmt(quantile)}`);
      },
    },
    {
      name: 'interquartileRange(values)',
      summary: 'The spread of the middle half of the data: the 75th percentile minus the 25th. The box covers Q1 to Q3, with the median as a line inside.',
      result: `interquartile range = ${fmt(iqr)}`,
      draw: (ctx) => {
        drawNumberLine(ctx);
        SAMPLE.forEach((value) => drawDot(ctx, xFor(value), LINE_Y));
        drawLine(ctx, xFor(min), 110, xFor(max), 110);
        drawLine(ctx, xFor(min), 104, xFor(min), 116);
        drawLine(ctx, xFor(max), 104, xFor(max), 116);
        ctx.save();
        ctx.fillStyle = COLORS.band;
        ctx.strokeStyle = COLORS.dot;
        ctx.lineWidth = 2;
        ctx.fillRect(xFor(q1), 95, xFor(q3) - xFor(q1), 30);
        ctx.strokeRect(xFor(q1), 95, xFor(q3) - xFor(q1), 30);
        ctx.restore();
        drawLine(ctx, xFor(q2), 95, xFor(q2), 125, COLORS.dot, 2);
        drawBracket(ctx, xFor(q1), xFor(q3), 70, `IQR ${fmt(iqr)}`);
      },
    },
    {
      name: 'sampleCovariance(xs, ys)',
      summary: 'How two variables move together. Pairs above-right or below-left of their means add a positive product (green); the others subtract (red).',
      result: `sample covariance = ${fmt(stats.sampleCovariance(XS, YS))}`,
      draw: (ctx) => {
        const mx = stats.mean(XS);
        const my = stats.mean(YS);
        drawScatterAxes(ctx);
        drawLine(ctx, plotX(mx), 30, plotX(mx), 190, COLORS.muted, 1, [4, 4]);
        drawLine(ctx, 50, plotY(my), 440, plotY(my), COLORS.muted, 1, [4, 4]);
        XS.forEach((x, i) => {
          const product = (x - mx) * (YS[i] - my);
          const color = product > 0 ? COLORS.good : product < 0 ? COLORS.bad : COLORS.dot;
          drawDot(ctx, plotX(x), plotY(YS[i]), color);
        });
      },
    },
    {
      name: 'correlation(xs, ys)',
      summary: 'Pearson r, from -1 to 1: how closely the points follow a straight line, and in which direction. Unlike covariance, it does not depend on units.',
      result: `r = ${fmt(stats.correlation(XS, YS))}`,
      draw: (ctx) => {
        drawScatterAxes(ctx);
        drawScatterPoints(ctx, points);
        drawTrendLine(ctx, fit);
      },
    },
    {
      name: 'linearRegression(points)',
      summary: 'The least-squares line through the points, with R squared (the share of variation it explains). Red dashed lines are the residuals the fit minimises.',
      result: `y = ${fmt(fit.slope)}x + ${fmt(fit.intercept)}, R² = ${fmt(fit.rSquared)}`,
      draw: (ctx) => {
        drawScatterAxes(ctx);
        points.forEach((point) => {
          const predicted = fit.slope * point.X + fit.intercept;
          drawLine(ctx, plotX(point.X), plotY(point.Y), plotX(point.X), plotY(predicted), COLORS.bad, 1, [3, 3]);
        });
        drawScatterPoints(ctx, points);
        drawTrendLine(ctx, fit);
      },
    },
    {
      name: 'zScore(value, mean, stdDev)',
      summary: 'How many standard deviations a value is from the mean: (value - mean) / standard deviation. Shown as a position on the standard normal curve.',
      result: `z of ${Z_VALUE} = ${fmt(zValue)}`,
      draw: (ctx) => drawBellCurve(ctx, { markZ: zValue, markLabel: `z = ${fmt(zValue)}` }),
    },
    {
      name: 'normalCdf(z)',
      summary: 'The probability that a standard normal value is less than or equal to z, read from the z-table. The shaded area is that probability.',
      result: `P(Z ≤ ${CDF_Z}) = ${fmt(stats.normalCdf(CDF_Z))}`,
      draw: (ctx) => drawBellCurve(ctx, { shadeTo: CDF_Z, markZ: CDF_Z, markLabel: `z = ${CDF_Z}` }),
    },
  ];
}

/** Each value as a dashed line from the mean to the value, with the value's dot on the number line. */
function drawDeviations(ctx: CanvasRenderingContext2D, mean: number): void {
  drawNumberLine(ctx);
  SAMPLE.forEach((value, i) => {
    const y = 60 + i * 11;
    drawLine(ctx, xFor(mean), y, xFor(value), y, COLORS.marker, 3);
    drawDot(ctx, xFor(value), y, COLORS.marker, 3);
  });
  SAMPLE.forEach((value) => drawDot(ctx, xFor(value), LINE_Y));
  drawMarker(ctx, mean, `mean ${fmt(mean)}`);
}

/** Shaded band one standard deviation either side of the mean. */
function drawSpread(ctx: CanvasRenderingContext2D, mean: number, sd: number, label: string): void {
  const left = xFor(mean - sd);
  const right = xFor(mean + sd);
  ctx.save();
  ctx.fillStyle = COLORS.band;
  ctx.fillRect(left, 100, right - left, 50);
  ctx.restore();
  drawNumberLine(ctx);
  SAMPLE.forEach((value) => drawDot(ctx, xFor(value), LINE_Y));
  drawMarker(ctx, mean, `mean ${fmt(mean)}`);
  drawBracket(ctx, left, right, 90, label);
}

/** Bar chart: one bar per value, height proportional to the value. */
function drawBars(ctx: CanvasRenderingContext2D, values: number[]): void {
  const baseline = 185;
  drawLine(ctx, 40, baseline, 440, baseline);
  values.forEach((value, i) => {
    const x = 60 + i * 50;
    const height = value * 12;
    ctx.save();
    ctx.fillStyle = COLORS.dot;
    ctx.fillRect(x - 15, baseline - height, 30, height);
    ctx.restore();
    drawLabel(ctx, String(value), x, baseline - height - 9);
  });
}

/** Histogram of value counts, with the most frequent values highlighted. */
function drawHistogram(ctx: CanvasRenderingContext2D, values: number[], highlighted: number[]): void {
  const counts = new Map<number, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const baseline = 185;
  drawLine(ctx, 40, baseline, 440, baseline);
  for (const [value, count] of counts) {
    const x = xFor(value);
    const height = count * 30;
    ctx.save();
    ctx.fillStyle = highlighted.includes(value) ? COLORS.bad : COLORS.dot;
    ctx.fillRect(x - 13, baseline - height, 26, height);
    ctx.restore();
    drawLabel(ctx, String(count), x, baseline - height - 9);
    drawLabel(ctx, String(value), x, baseline + 14, { color: COLORS.subtle });
  }
}

function drawScatterPoints(ctx: CanvasRenderingContext2D, points: Point[]): void {
  points.forEach((point) => drawDot(ctx, plotX(point.X), plotY(point.Y)));
}

function drawTrendLine(ctx: CanvasRenderingContext2D, fit: LinearRegressionResult): void {
  const from = 0.5;
  const to = 7.5;
  drawLine(
    ctx,
    plotX(from),
    plotY(fit.slope * from + fit.intercept),
    plotX(to),
    plotY(fit.slope * to + fit.intercept),
    COLORS.marker,
    2
  );
}
