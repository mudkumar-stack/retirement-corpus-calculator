/**
 * Sticky summary bar showing key input values when the form is hidden.
 * Includes "Edit Inputs" and optional "Recalculate" buttons.
 */

import { Button } from '@/components/ui/button';
import { PenLine, RefreshCw } from 'lucide-react';
import { formatINR } from '@/lib/format';
import type { RetirementFormData } from '@/lib/schema';

interface InputSummaryBarProps {
  values: RetirementFormData;
  onShowForm: () => void;
  hasChanged: boolean;
  onRecalculate: () => void;
}

export function InputSummaryBar({
  values,
  onShowForm,
  hasChanged,
  onRecalculate,
}: InputSummaryBarProps) {
  const items = [
    `Age ${values.current_age} → ${values.target_retirement_age}`,
    `${formatINR(values.monthly_current_expense)}/mo`,
    `${values.pre_retirement_return}% returns`,
    values.monthly_sip > 0 ? `SIP ${formatINR(values.monthly_sip)}` : null,
  ].filter(Boolean);

  return (
    <div className="border-b bg-card/80 backdrop-blur-sm px-4 py-2">
      <div className="mx-auto flex max-w-7xl items-center gap-4">
        {/* Condensed input summary */}
        <p className="flex-1 truncate text-sm text-muted-foreground">
          {items.join(' | ')}
        </p>

        {/* Action buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {hasChanged && (
            <Button
              size="sm"
              variant="default"
              onClick={onRecalculate}
              className="animate-gentle-pulse"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Recalculate
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onShowForm}>
            <PenLine className="h-3.5 w-3.5" />
            Edit Inputs
          </Button>
        </div>
      </div>
    </div>
  );
}
