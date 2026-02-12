import { describe, it, expect } from 'vitest';
import {
  requiredCorpusSWR,
  requiredCorpusAnnuity,
  applyBuffers,
  computeRequiredCorpus,
} from '../corpus-required';

describe('requiredCorpusSWR', () => {
  it('computes SWR corpus correctly', () => {
    // Rs 20L annual expense at 4% SWR → 5 Cr
    expect(requiredCorpusSWR(20_00_000, 4)).toBeCloseTo(5_00_00_000, 0);
  });

  it('computes with 3% SWR', () => {
    // Rs 10L at 3% → 3.33 Cr
    expect(requiredCorpusSWR(10_00_000, 3)).toBeCloseTo(3_33_33_333.33, 0);
  });

  it('handles high expense', () => {
    expect(requiredCorpusSWR(50_00_000, 4)).toBeCloseTo(12_50_00_000, 0);
  });
});

describe('requiredCorpusAnnuity', () => {
  it('computes annuity corpus with positive real return', () => {
    // Rs 20L/year, 8% nominal return, 6.6% inflation, 25 years retirement
    // real = 1.08/1.066 - 1 ≈ 0.01313
    const result = requiredCorpusAnnuity(20_00_000, 8, 0.066, 25);
    expect(result).toBeGreaterThan(0);
    // Should be less than simple multiplication (some discounting benefit)
    expect(result).toBeLessThan(20_00_000 * 25);
  });

  it('falls back to multiplication when real return is 0', () => {
    // If post-return = 6% and inflation = 6%, real return ≈ 0
    // Use inflation that makes real return exactly 0
    // r_real = 1.06/1.06 - 1 = 0
    const result = requiredCorpusAnnuity(20_00_000, 6, 0.06, 25);
    // With 0 real return, should be expense × years
    expect(result).toBeCloseTo(20_00_000 * 25, 0);
  });

  it('falls back when real return is negative', () => {
    // Post return 4%, inflation 6%: real = 1.04/1.06 - 1 ≈ -0.0189
    const result = requiredCorpusAnnuity(20_00_000, 4, 0.06, 25);
    expect(result).toBeCloseTo(20_00_000 * 25, 0);
  });

  it('returns 0 when retirement years is 0', () => {
    expect(requiredCorpusAnnuity(20_00_000, 8, 0.066, 0)).toBe(0);
  });
});

describe('applyBuffers', () => {
  it('applies buffers correctly', () => {
    // Base: 5 Cr, annual expense: 20L, 2 buffer years, 10% longevity
    const result = applyBuffers(5_00_00_000, 20_00_000, 2, 10);
    expect(result.base_corpus).toBe(5_00_00_000);
    expect(result.buffer_years_amount).toBe(40_00_000); // 2 × 20L
    expect(result.longevity_buffer_amount).toBe(50_00_000); // 10% of 5Cr
    expect(result.total).toBe(5_00_00_000 + 50_00_000 + 40_00_000);
  });

  it('handles 0 buffers', () => {
    const result = applyBuffers(5_00_00_000, 20_00_000, 0, 0);
    expect(result.total).toBe(5_00_00_000);
    expect(result.buffer_years_amount).toBe(0);
    expect(result.longevity_buffer_amount).toBe(0);
  });
});

describe('computeRequiredCorpus', () => {
  it('computes both methods', () => {
    const result = computeRequiredCorpus(
      20_00_000, // annual expense
      4, // SWR
      8, // post-retirement return
      0.066, // weighted inflation
      60, // retirement age
      85, // life expectancy
      2, // buffer years
      10, // longevity buffer %
    );

    expect(result.swr.total).toBeGreaterThan(0);
    expect(result.annuity.total).toBeGreaterThan(0);
    expect(result.annual_expense).toBe(20_00_000);
    expect(result.retirement_years).toBe(25);
  });

  it('SWR and annuity differ', () => {
    const result = computeRequiredCorpus(
      20_00_000, 4, 8, 0.066, 60, 85, 2, 10,
    );
    // They should generally produce different results
    expect(result.swr.base_corpus).not.toBeCloseTo(
      result.annuity.base_corpus,
      0,
    );
  });
});
