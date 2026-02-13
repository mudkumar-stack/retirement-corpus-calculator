/**
 * Results summary — 4 cards showing required corpus (SWR & annuity),
 * projected corpus, and gap/surplus.
 */

import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { CalculationResults } from '@/hooks/useCalculation';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

interface ResultsSummaryProps {
  results: CalculationResults;
  /** When true, cards use a wider grid (4-col on xl). */
  fullWidth?: boolean;
}

export function ResultsSummary({ results, fullWidth = false }: ResultsSummaryProps) {
  const { required, projected, gap } = results;

  return (
    <div className="space-y-4">
      <div
        className={cn(
          'grid grid-cols-1 gap-4 sm:grid-cols-2',
          fullWidth && 'xl:grid-cols-4',
        )}
      >
        {/* Required Corpus — SWR */}
        <SummaryCard
          label="Required Corpus (SWR)"
          value={required.swr.total}
          subtitle={`Safe Withdrawal Rate method over ${required.retirement_years} years`}
        />

        {/* Required Corpus — Annuity */}
        <SummaryCard
          label="Required Corpus (Annuity)"
          value={required.annuity.total}
          subtitle={`Present Value of Annuity over ${required.retirement_years} years`}
        />

        {/* Projected Corpus */}
        <SummaryCard
          label="Projected Corpus"
          value={projected.total_nominal}
          subtitle={`${formatINR(projected.total_real)} inflation-adjusted`}
        >
          <CorpusBreakdown projected={projected} />
        </SummaryCard>

        {/* Gap / Surplus */}
        <Card
          className={cn(
            'border-2',
            gap.is_surplus
              ? 'border-surplus/30 bg-surplus/5'
              : 'border-deficit/30 bg-deficit/5',
          )}
        >
          <CardContent className="p-4">
            <p className="text-sm font-medium text-muted-foreground">
              {gap.is_surplus ? 'Surplus' : 'Shortfall'}
            </p>
            <p
              className={cn(
                'mt-1 text-2xl font-bold font-mono-numbers',
                gap.is_surplus ? 'text-surplus' : 'text-deficit',
              )}
            >
              {formatINR(Math.abs(gap.gap))}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {gap.is_surplus
                ? 'Your projected corpus exceeds the requirement'
                : 'Additional savings needed to meet the target'}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ── Helper Components ───────────────────────────────────────

interface SummaryCardProps {
  label: string;
  value: number;
  subtitle?: string;
  children?: React.ReactNode;
}

function SummaryCard({ label, value, subtitle, children }: SummaryCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold font-mono-numbers text-foreground">
          {formatINR(value)}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

function CorpusBreakdown({
  projected,
}: {
  projected: CalculationResults['projected'];
}) {
  const items = [
    { label: 'SIP', value: projected.fv_sip },
    { label: 'Current Corpus', value: projected.fv_current_corpus },
    { label: 'EPF', value: projected.epf_balance },
    { label: 'NPS', value: projected.nps_balance },
    { label: 'Inflows', value: projected.fv_one_time_inflows },
  ].filter((item) => item.value > 0);

  if (items.length === 0) return null;

  return (
    <>
      <Separator className="my-2" />
      <div className="space-y-1">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between text-xs text-muted-foreground"
          >
            <span>{item.label}</span>
            <span className="font-mono-numbers">{formatINR(item.value)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
