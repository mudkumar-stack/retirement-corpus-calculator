import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { RetirementFormData } from '@/lib/schema';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NpsSectionProps {
  form: UseFormReturn<RetirementFormData>;
}

/**
 * NPS section: collapsible, shows summary when collapsed.
 * Fields: current balance, annual contribution, expected return.
 */
export function NpsSection({ form }: NpsSectionProps) {
  const {
    register,
    formState: { errors },
    watch,
    setValue,
  } = form;

  const npsEnabled = watch('nps_enabled');
  const npsBalance = watch('nps_current_balance');
  const [open, setOpen] = useState(npsEnabled);

  function handleToggleEnabled(checked: boolean) {
    setValue('nps_enabled', checked, { shouldValidate: true });
    if (checked) setOpen(true);
  }

  const summaryText = npsEnabled
    ? `Rs ${(npsBalance ?? 0).toLocaleString('en-IN')} balance`
    : 'Disabled';

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-semibold text-foreground">
              NPS (National Pension System)
            </h3>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={npsEnabled}
                onChange={(e) => handleToggleEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <span className="text-muted-foreground">Enable</span>
            </label>
          </div>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="p-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform duration-200',
                  open && 'rotate-180'
                )}
              />
            </button>
          </CollapsibleTrigger>
        </div>

        {!open && (
          <p className="text-sm text-muted-foreground">NPS: {summaryText}</p>
        )}

        <CollapsibleContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-1">
            <FormField
              label="Current NPS Balance"
              htmlFor="nps_current_balance"
              error={errors.nps_current_balance?.message}
            >
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono-numbers">
                  Rs
                </span>
                <Input
                  id="nps_current_balance"
                  type="number"
                  className="pl-10 font-mono-numbers"
                  disabled={!npsEnabled}
                  {...register('nps_current_balance', {
                    valueAsNumber: true,
                  })}
                />
              </div>
            </FormField>

            <FormField
              label="Annual Contribution"
              htmlFor="nps_annual_contribution"
              error={errors.nps_annual_contribution?.message}
            >
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono-numbers">
                  Rs
                </span>
                <Input
                  id="nps_annual_contribution"
                  type="number"
                  className="pl-10 font-mono-numbers"
                  disabled={!npsEnabled}
                  {...register('nps_annual_contribution', {
                    valueAsNumber: true,
                  })}
                />
              </div>
            </FormField>

            <FormField
              label="Expected Return (%)"
              htmlFor="nps_expected_return"
              error={errors.nps_expected_return?.message}
            >
              <Input
                id="nps_expected_return"
                type="number"
                step="0.5"
                disabled={!npsEnabled}
                {...register('nps_expected_return', { valueAsNumber: true })}
              />
            </FormField>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
