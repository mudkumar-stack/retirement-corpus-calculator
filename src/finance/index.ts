/**
 * Finance engine barrel export.
 * Re-exports all public functions/types from the finance module.
 */

export type {
  RetirementInputs,
  OneTimeInflow,
  ExpenseProjectionResult,
  RequiredCorpusMethodResult,
  RequiredCorpusResult,
  ProjectedCorpusResult,
  GapAnalysisResult,
  GapRecommendations,
  YearProjectionEntry,
  EpfProjectionResult,
  NpsProjectionResult,
} from './types';

export {
  futureValue,
  futureValueAnnuity,
  sipFutureValue,
  sipFutureValueClosedForm,
  presentValueAnnuity,
  solveForMonthlySip,
  pctToDecimal,
} from './utils';

export { projectExpenses } from './expense';
export {
  requiredCorpusSWR,
  requiredCorpusAnnuity,
  applyBuffers,
  computeRequiredCorpus,
} from './corpus-required';
export { projectEpf } from './epf';
export { projectNps } from './nps';
export { effectiveReturn } from './tax';
export {
  computeProjectedCorpus,
  generateYearByYearProjection,
} from './corpus-projected';
export { analyzeGap } from './gap-analysis';
