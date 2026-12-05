import { TestBed } from '@angular/core/testing';

import { StatisticsService } from './statistics.service';
import { ZTable } from '../models/zTable';
import { Point } from '../models/point';

describe('StatisticsService', () => {
  let service: StatisticsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [StatisticsService, ZTable]
    });
    service = TestBed.inject(StatisticsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('basic descriptives', () => {
    it('sums values, returning 0 for an empty array', () => {
      expect(service.sum([1, 2, 3])).toBe(6);
      expect(service.sum([])).toBe(0);
    });

    it('finds min and max', () => {
      expect(service.min([3, -1, 2])).toBe(-1);
      expect(service.max([3, -1, 2])).toBe(3);
    });

    it('throws on min/max of an empty array', () => {
      expect(() => service.min([])).toThrow(RangeError);
      expect(() => service.max([])).toThrow(RangeError);
    });

    it('returns every tied mode', () => {
      expect(service.mode([1, 2, 2, 3, 3])).toEqual([2, 3]);
      expect(service.mode([1, 2, 2, 4])).toEqual([2]);
    });
  });

  describe('quantile and interquartile range', () => {
    it('interpolates between ranks', () => {
      expect(service.quantile([1, 2, 3, 4], 0.5)).toBeCloseTo(2.5);
      expect(service.quantile([1, 2, 3, 4, 5], 0.25)).toBeCloseTo(2);
      expect(service.quantile([1, 2, 3, 4, 5], 0.1)).toBeCloseTo(1.4);
    });

    it('does not mutate the input array', () => {
      const values = [5, 1, 4, 2, 3];
      service.quantile(values, 0.5);
      expect(values).toEqual([5, 1, 4, 2, 3]);
    });

    it('rejects p outside 0 to 1', () => {
      expect(() => service.quantile([1, 2], 1.5)).toThrow(RangeError);
    });

    it('computes the interquartile range', () => {
      expect(service.interquartileRange([1, 2, 3, 4, 5])).toBeCloseTo(2);
    });
  });

  describe('bivariate statistics', () => {
    it('computes sample covariance', () => {
      expect(service.sampleCovariance([1, 2, 3], [2, 4, 6])).toBeCloseTo(2);
    });

    it('computes Pearson correlation', () => {
      expect(service.correlation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
      expect(service.correlation([1, 2, 3], [6, 4, 2])).toBeCloseTo(-1);
    });

    it('throws when correlation is undefined', () => {
      expect(() => service.correlation([1, 1, 1], [1, 2, 3])).toThrow(RangeError);
    });

    it('throws when arrays differ in length', () => {
      expect(() => service.sampleCovariance([1, 2, 3], [1, 2])).toThrow(RangeError);
    });

    it('fits a least-squares line through points', () => {
      const result = service.linearRegression([new Point(1, 2), new Point(2, 4), new Point(3, 6)]);
      expect(result.slope).toBeCloseTo(2);
      expect(result.intercept).toBeCloseTo(0);
      expect(result.rSquared).toBeCloseTo(1);
    });
  });

  describe('median and percentile', () => {
    it('sorts numerically, not lexicographically', () => {
      expect(service.median([10, 9, 1])).toBe(9);
    });

    it('averages the two middle values for even-length arrays', () => {
      expect(service.median([1, 2, 3, 4])).toBe(2.5);
      expect(service.median([4, 1, 3, 2])).toBe(2.5);
    });

    it('returns the middle value for odd-length arrays', () => {
      expect(service.median([5, 1, 3])).toBe(3);
    });

    it('does not mutate the input when computing the median', () => {
      const values = [3, 1, 2];
      service.median(values);
      expect(values).toEqual([3, 1, 2]);
    });

    it('throws on an empty array', () => {
      expect(() => service.median([])).toThrow(RangeError);
    });

    it('returns the proportion of values at or below the value', () => {
      expect(service.percentile([10, 9, 1], 9)).toBeCloseTo(2 / 3);
      expect(service.percentile([1, 2, 3, 4], 4)).toBe(1);
    });

    it('counts tied values as at or below', () => {
      expect(service.percentile([1, 2, 2, 3], 2)).toBe(0.75);
    });

    it('does not mutate the input when computing the percentile', () => {
      const values = [3, 1, 2];
      service.percentile(values, 2);
      expect(values).toEqual([3, 1, 2]);
    });

    it('throws when the value is not in the set', () => {
      expect(() => service.percentile([1, 2, 3], 5)).toThrow(RangeError);
    });
  });

  describe('normal distribution', () => {
    it('computes a z-score', () => {
      expect(service.zScore(12, 10, 2)).toBeCloseTo(1);
    });

    it('throws on a zero standard deviation', () => {
      expect(() => service.zScore(12, 10, 0)).toThrow(RangeError);
    });

    it('returns cumulative probabilities from the z-table', () => {
      expect(service.normalCdf(0)).toBeCloseTo(0.5);
      expect(service.normalCdf(1.96)).toBeCloseTo(0.975);
      expect(service.normalCdf(-1.96)).toBeCloseTo(0.025);
      expect(service.normalCdf(1.15)).toBeCloseTo(0.8749, 3);
    });
  });
});
