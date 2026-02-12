import { describe, it, expect } from 'vitest';
import { effectiveReturn } from '../tax';

describe('effectiveReturn', () => {
  it('returns nominal rate when regime is none', () => {
    expect(effectiveReturn(12, 10, 'none')).toBeCloseTo(0.12, 6);
  });

  it('applies tax drag for old regime', () => {
    // 12% return with 10% tax drag → 12 × 0.9 = 10.8% → 0.108
    expect(effectiveReturn(12, 10, 'old')).toBeCloseTo(0.108, 6);
  });

  it('applies tax drag for new regime', () => {
    expect(effectiveReturn(10, 20, 'new')).toBeCloseTo(0.08, 6);
  });

  it('handles 0% tax drag', () => {
    expect(effectiveReturn(12, 0, 'old')).toBeCloseTo(0.12, 6);
  });

  it('handles 0% return', () => {
    expect(effectiveReturn(0, 10, 'old')).toBeCloseTo(0, 6);
  });
});
