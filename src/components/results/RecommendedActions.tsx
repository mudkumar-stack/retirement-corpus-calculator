/**
 * Recommended actions — displayed when there is a shortfall.
 * Shows 4 actionable suggestions to close the gap.
 */

import { Card, CardContent } from '@/components/ui/card';
import type { GapRecommendations } from '@/finance/types';
import { formatINR, formatPercent, formatYears } from '@/lib/format';

interface RecommendedActionsProps {
  recommendations: GapRecommendations;
}

interface ActionItem {
  label: string;
  value: string | null;
}

export function RecommendedActions({ recommendations }: RecommendedActionsProps) {
  const actions: ActionItem[] = [
    {
      label: 'Start an additional SIP of',
      value: recommendations.additional_monthly_sip != null
        ? `${formatINR(recommendations.additional_monthly_sip)}/month`
        : null,
    },
    {
      label: 'Increase annual step-up to',
      value: recommendations.required_step_up_pct != null
        ? formatPercent(recommendations.required_step_up_pct)
        : null,
    },
    {
      label: 'Delay retirement by',
      value: recommendations.additional_retirement_years != null
        ? formatYears(recommendations.additional_retirement_years)
        : null,
    },
    {
      label: 'Reduce monthly expenses by',
      value: recommendations.expense_reduction_pct != null
        ? formatPercent(recommendations.expense_reduction_pct)
        : null,
    },
  ];

  return (
    <div className="space-y-3">
      <h3 className="text-base font-semibold text-foreground">
        Ways to Close the Gap
      </h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {actions.map((action) => (
          <Card key={action.label}>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{action.label}</p>
              {action.value != null ? (
                <p className="mt-1 text-lg font-semibold font-mono-numbers text-foreground">
                  {action.value}
                </p>
              ) : (
                <p className="mt-1 text-sm italic text-muted-foreground">
                  Not feasible within constraints
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
