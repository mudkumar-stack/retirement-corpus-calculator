import { describe, it, expect } from 'vitest';
import {
  futureValue,
  futureValueAnnuity,
  sipFutureValue,
  sipFutureValueClosedForm,
  presentValueAnnuity,
  solveForMonthlySip,
  pctToDecimal,
} from '../utils';

describe('pctToDecimal', () => {
  it('converts percentage to decimal', () => {
    expect(pctToDecimal(6)).toBeCloseTo(0.06);
    expect(pctToDecimal(12)).toBeCloseTo(0.12);
    expect(pctToDecimal(0)).toBe(0);
    expect(pctToDecimal(100)).toBe(1);
    expect(pctToDecimal(8.15)).toBeCloseTo(0.0815);
  });
});

describe('futureValue', () => {
  it('computes FV of a lump sum correctly', () => {
    // 10L at 10% for 10 years = 25,93,742.46
    expect(futureValue(10_00_000, 0.10, 10)).toBeCloseTo(25_93_742.46, 0);
  });

  it('handles 0 rate', () => {
    expect(futureValue(10_00_000, 0, 10)).toBe(10_00_000);
  });

  it('handles 0 years', () => {
    expect(futureValue(10_00_000, 0.10, 0)).toBe(10_00_000);
  });

  it('handles large compounding periods', () => {
    // 1L at 12% for 30 years
    const result = futureValue(1_00_000, 0.12, 30);
    expect(result).toBeCloseTo(29_95_992.21, 0);
  });

  it('handles very small amounts', () => {
    expect(futureValue(100, 0.06, 5)).toBeCloseTo(133.82, 0);
  });
});

describe('futureValueAnnuity', () => {
  it('computes FV of level payments', () => {
    // Rs 10,000/month at 1% per month for 12 months
    // FV = 10000 × [(1.01)^12 - 1] / 0.01 = 10000 × 12.6825 = 1,26,825.03
    expect(futureValueAnnuity(10_000, 0.01, 12)).toBeCloseTo(1_26_825.03, 0);
  });

  it('handles 0 rate', () => {
    expect(futureValueAnnuity(5_000, 0, 12)).toBe(60_000);
  });

  it('handles 0 periods', () => {
    expect(futureValueAnnuity(5_000, 0.01, 0)).toBe(0);
  });

  it('handles single period', () => {
    expect(futureValueAnnuity(10_000, 0.01, 1)).toBeCloseTo(10_000, 0);
  });
});

describe('sipFutureValue', () => {
  it('computes SIP FV without step-up', () => {
    // Rs 10,000/month, 12% p.a., 0% step-up, 30 years
    const result = sipFutureValue(10_000, 0.12, 0, 30);
    // Should be a large number (roughly 3.5 Cr)
    expect(result).toBeGreaterThan(3_00_00_000);
    expect(result).toBeLessThan(4_00_00_000);
  });

  it('computes SIP FV with 10% step-up', () => {
    const result = sipFutureValue(10_000, 0.12, 0.10, 30);
    // With step-up, should be significantly more than without
    const withoutStepUp = sipFutureValue(10_000, 0.12, 0, 30);
    expect(result).toBeGreaterThan(withoutStepUp);
  });

  it('returns 0 for 0 SIP', () => {
    expect(sipFutureValue(0, 0.12, 0.10, 30)).toBe(0);
  });

  it('returns 0 for 0 years', () => {
    expect(sipFutureValue(10_000, 0.12, 0.10, 0)).toBe(0);
  });

  it('handles 1 year correctly', () => {
    // 1 year: just 12 monthly payments at monthly rate, no compounding forward
    const monthlyRate = 0.12 / 12;
    const expected = futureValueAnnuity(10_000, monthlyRate, 12);
    expect(sipFutureValue(10_000, 0.12, 0.10, 1)).toBeCloseTo(expected, 0);
  });
});

describe('sipFutureValueClosedForm', () => {
  it('approximately matches iterative method for no step-up', () => {
    const iterative = sipFutureValue(10_000, 0.12, 0, 20);
    const closedForm = sipFutureValueClosedForm(10_000, 0.12, 0, 20);
    // Should be very close (within 1%)
    const diff = Math.abs(iterative - closedForm) / iterative;
    expect(diff).toBeLessThan(0.01);
  });

  it('approximately matches iterative method with step-up', () => {
    const iterative = sipFutureValue(10_000, 0.12, 0.10, 20);
    const closedForm = sipFutureValueClosedForm(10_000, 0.12, 0.10, 20);
    // Growing annuity approximation — within 5% since it uses annual lumps vs monthly
    const diff = Math.abs(iterative - closedForm) / iterative;
    expect(diff).toBeLessThan(0.05);
  });

  it('handles equal rate and step-up', () => {
    const result = sipFutureValueClosedForm(10_000, 0.10, 0.10, 10);
    expect(result).toBeGreaterThan(0);
    expect(isFinite(result)).toBe(true);
  });
});

describe('presentValueAnnuity', () => {
  it('computes PV of annuity correctly', () => {
    // Rs 10L/year at 5% for 25 years
    // PV = 10L × [1 - (1.05)^-25] / 0.05
    const result = presentValueAnnuity(10_00_000, 0.05, 25);
    expect(result).toBeCloseTo(1_40_93_944.71, 0);
  });

  it('handles 0 rate', () => {
    expect(presentValueAnnuity(10_00_000, 0, 25)).toBe(2_50_00_000);
  });

  it('handles 0 periods', () => {
    expect(presentValueAnnuity(10_00_000, 0.05, 0)).toBe(0);
  });

  it('handles single period', () => {
    // PV of Rs 10L received at end of 1 period at 10%
    expect(presentValueAnnuity(10_00_000, 0.10, 1)).toBeCloseTo(
      10_00_000 / 1.1,
      0,
    );
  });

  it('with very long retirement (50 years)', () => {
    const result = presentValueAnnuity(10_00_000, 0.03, 50);
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThan(10_00_000 * 50); // Must be less than undiscounted sum
  });
});

describe('solveForMonthlySip', () => {
  it('finds correct SIP to achieve a target FV', () => {
    // If sipFV(10000, 0.12, 0.10, 30) = X,
    // then solving for X should return ~10000
    const target = sipFutureValue(10_000, 0.12, 0.10, 30);
    const solved = solveForMonthlySip(target, 0.12, 0.10, 30);
    expect(solved).not.toBeNull();
    expect(solved!).toBeCloseTo(10_000, 0);
  });

  it('returns 0 for 0 target', () => {
    expect(solveForMonthlySip(0, 0.12, 0.10, 30)).toBe(0);
  });

  it('returns 0 for 0 years', () => {
    expect(solveForMonthlySip(1_00_00_000, 0.12, 0.10, 0)).toBe(0);
  });

  it('handles very large targets', () => {
    const solved = solveForMonthlySip(10_00_00_000, 0.12, 0.10, 30);
    expect(solved).not.toBeNull();
    expect(solved!).toBeGreaterThan(0);
    // Verify: plug back in
    const fv = sipFutureValue(solved!, 0.12, 0.10, 30);
    expect(Math.abs(fv - 10_00_00_000)).toBeLessThan(100);
  });

  it('handles no step-up', () => {
    const target = sipFutureValue(15_000, 0.10, 0, 20);
    const solved = solveForMonthlySip(target, 0.10, 0, 20);
    expect(solved).not.toBeNull();
    expect(solved!).toBeCloseTo(15_000, 0);
  });
});
