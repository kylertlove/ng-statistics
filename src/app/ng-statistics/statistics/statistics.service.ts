import { Injectable } from '@angular/core';
import { ZTable } from '../models/zTable';
import { Point } from '../models/point';

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  rSquared: number;
}

@Injectable()
export class StatisticsService {

  constructor(private zTable: ZTable) { }

  /** Returns the average of a given number array */
  mean(array: number[]){
    let y = 0;
    array.forEach( (val) => {
      y += val;
    });
    return y / array.length;
  }

  /** Returns the median of a given array. For even-length arrays, the average of the two middle values. Does not mutate the input. */
  median(array: number[]): number {
    this.assertNonEmpty(array);
    const sorted = [...array].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  }

  /** Returns the Range of a number set */
  range(arr: number[]) {
    return Math.max(...arr) - Math.min(...arr);
  }
  /**
   * Percentile rank of a value in the set: the proportion of values less than or equal to it (0 to 1).
   * Throws a RangeError if the value is not in the set. Does not mutate the input.
   */
  percentile(set: number[], value: number): number {
    this.assertNonEmpty(set);
    if (!set.includes(value)) {
      throw new RangeError('value not included in set');
    }
    const atOrBelow = set.filter((item) => item <= value).length;
    return atOrBelow / set.length;
  }

  /** Gives the Variance for a sample from the given array of numbers */
  sampleVariance(numArray: number[]){
    let avg = this.mean(numArray);
    let sum = 0;
    numArray.forEach( (num) => {
      num -= avg;
      num *= num;
      sum += num;
    });
    return (sum / (numArray.length -1));
  }

  /** Gives the Standard Deviation for a sample from the given array of numbers */
  sampleStandardDeviation(array: number[]){
    return Math.sqrt(this.sampleVariance(array));
  }

  /** Gives the Variance for a Population from the given array of numbers */
  populationVariance(numArray: number[]){
    let avg = this.mean(numArray);
    const sum: number[] = [];
    numArray.forEach( (num) => {
      num -= avg;
      num *= num;
      sum.push(num);
    });
    return this.mean(sum);
  }
  /** Gives the Standard Deviation for a Population from the given array of numbers */
  populationStandardDeviation(array: number[]){
    return Math.sqrt(this.populationVariance(array));
  }

  /** Sum of all values in the array (0 for an empty array) */
  sum(values: number[]): number {
    return values.reduce((total, value) => total + value, 0);
  }

  /** Smallest value in the array */
  min(values: number[]): number {
    this.assertNonEmpty(values);
    return values.reduce((a, b) => Math.min(a, b));
  }

  /** Largest value in the array */
  max(values: number[]): number {
    this.assertNonEmpty(values);
    return values.reduce((a, b) => Math.max(a, b));
  }

  /** Most frequent value(s). Returns every value tied for the highest count. */
  mode(values: number[]): number[] {
    this.assertNonEmpty(values);
    const counts = new Map<number, number>();
    for (const value of values) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const highest = Math.max(...counts.values());
    return [...counts]
      .filter(([, count]) => count === highest)
      .map(([value]) => value);
  }

  /**
   * Value at proportion p (0 to 1) using linear interpolation between the
   * two closest ranks (same method as Excel PERCENTILE.INC). Does not mutate the input.
   */
  quantile(values: number[], p: number): number {
    this.assertNonEmpty(values);
    if (p < 0 || p > 1) {
      throw new RangeError('p must be between 0 and 1');
    }
    const sorted = [...values].sort((a, b) => a - b);
    const position = (sorted.length - 1) * p;
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
  }

  /** Interquartile range: the 75th percentile minus the 25th percentile */
  interquartileRange(values: number[]): number {
    return this.quantile(values, 0.75) - this.quantile(values, 0.25);
  }

  /** Sample covariance of two equal-length arrays */
  sampleCovariance(xs: number[], ys: number[]): number {
    this.assertPaired(xs, ys);
    const meanX = this.mean(xs);
    const meanY = this.mean(ys);
    let sum = 0;
    for (let i = 0; i < xs.length; i++) {
      sum += (xs[i] - meanX) * (ys[i] - meanY);
    }
    return sum / (xs.length - 1);
  }

  /** Pearson correlation coefficient (r), between -1 and 1 */
  correlation(xs: number[], ys: number[]): number {
    this.assertPaired(xs, ys);
    const sdX = this.sampleStandardDeviation(xs);
    const sdY = this.sampleStandardDeviation(ys);
    if (sdX === 0 || sdY === 0) {
      throw new RangeError('Correlation is undefined when a series has zero variance');
    }
    return this.sampleCovariance(xs, ys) / (sdX * sdY);
  }

  /** Least-squares line through the points (Y = slope * X + intercept), with R squared */
  linearRegression(points: Point[]): LinearRegressionResult {
    const xs = points.map((point) => point.X);
    const ys = points.map((point) => point.Y);
    if (this.sampleVariance(xs) === 0) {
      throw new RangeError('All X values are identical; the slope is undefined');
    }
    const slope = this.sampleCovariance(xs, ys) / this.sampleVariance(xs);
    const intercept = this.mean(ys) - slope * this.mean(xs);
    const r = this.correlation(xs, ys);
    return { slope, intercept, rSquared: r * r };
  }

  /** Standard score: how many standard deviations a value is from the mean */
  zScore(value: number, mean: number, stdDev: number): number {
    if (stdDev === 0) {
      throw new RangeError('stdDev must be non-zero');
    }
    return (value - mean) / stdDev;
  }

  /** Probability that a standard normal value is less than or equal to z (from the z-table) */
  normalCdf(z: number): number {
    return this.zTable.getScore(z);
  }

  private assertNonEmpty(values: number[]): void {
    if (values.length === 0) {
      throw new RangeError('Expected a non-empty array');
    }
  }

  private assertPaired(xs: number[], ys: number[]): void {
    if (xs.length !== ys.length) {
      throw new RangeError('Arrays must have the same length');
    }
    if (xs.length < 2) {
      throw new RangeError('At least two pairs are required');
    }
  }

}
