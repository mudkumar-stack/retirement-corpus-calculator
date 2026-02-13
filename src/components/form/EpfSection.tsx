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

interface EpfSectionProps {
  form: UseFormReturn<RetirementFormData>;
}

/**
 * EPF section: collapsible, shows summary when collapsed.
 * Fields: current balance, annual basic, employee %, employer %, interest rate.
 */
export function EpfSection({ form }: EpfSectionProps) {
  const {
    register,
    formState: { errors },
    watch,
    setValue,
  } = form;

  const epfEnabled = watch('epf_enabled');
  const epfBalance = watch('epf_current_balance');
  const employeePct = watch('employee_pct_of_basic');
  const [open, setOpen] = useState(epfEnabled);

  function handleToggleEnabled(checked: boolean) {
    setValue('epf_enabled', checked, { shouldValidate: true });
    if (checked) setOpen(true);
  }

  const summaryText = epfEnabled
    ? `Rs ${(epfBalance ?? 0).toLocaleString('en-IN')} balance, ${employeePct ?? 12}% contribution`
    : 'Disabled';

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-semibold text-foreground">
              EPF (Employee Provident Fund)
            </h3>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={epfEnabled}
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
          <p className="text-sm text-muted-foreground">EPF: {summaryText}</p>
        )}

        <CollapsibleContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
            <FormField
              label="Current EPF Balance"
              htmlFor="epf_current_balance"
              error={errors.epf_current_balance?.message}
            >
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono-numbers">
                  Rs
                </span>
                <Input
                  id="epf_current_balance"
                  type="number"
                  className="pl-10 font-mono-numbers"
                  disabled={!epfEnabled}
                  {...register('epf_current_balance', {
                    valueAsNumber: true,
                  })}
                />
              </div>
            </FormField>

            <FormField
              label="Annual Basic Salary"
              htmlFor="annual_basic"
              error={errors.annual_basic?.message}
            >
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono-numbers">
                  Rs
                </span>
                <Input
                  id="annual_basic"
                  type="number"
                  className="pl-10 font-mono-numbers"
                  disabled={!epfEnabled}
                  {...register('annual_basic', { valueAsNumber: true })}
                />
              </div>
            </FormField>

            <FormField
              label="Employee Contribution (%)"
              htmlFor="employee_pct_of_basic"
              error={errors.employee_pct_of_basic?.message}
            >
              <Input
                id="employee_pct_of_basic"
                type="number"
                step="1"
                disabled={!epfEnabled}
                {...register('employee_pct_of_basic', {
                  valueAsNumber: true,
                })}
              />
            </FormField>

            <FormField
              label="Employer Contribution (%)"
              htmlFor="employer_pct_of_basic"
              error={errors.employer_pct_of_basic?.message}
            >
              <Input
                id="employer_pct_of_basic"
                type="number"
                step="1"
                disabled={!epfEnabled}
                {...register('employer_pct_of_basic', {
                  valueAsNumber: true,
                })}
              />
            </FormField>

            <FormField
              label="EPF Interest Rate (%)"
              htmlFor="epf_interest_rate"
              error={errors.epf_interest_rate?.message}
            >
              <Input
                id="epf_interest_rate"
                type="number"
                step="0.05"
                disabled={!epfEnabled}
                {...register('epf_interest_rate', { valueAsNumber: true })}
              />
            </FormField>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
