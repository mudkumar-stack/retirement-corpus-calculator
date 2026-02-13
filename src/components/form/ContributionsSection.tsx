import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from 'react-hook-form';
import type { RetirementFormData } from '@/lib/schema';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, X } from 'lucide-react';

interface ContributionsSectionProps {
  form: UseFormReturn<RetirementFormData>;
}

/**
 * Contributions section: current corpus, monthly SIP, annual step-up,
 * and a dynamic list of one-time inflows.
 */
export function ContributionsSection({ form }: ContributionsSectionProps) {
  const {
    register,
    formState: { errors },
    control,
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'one_time_inflows',
  });

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-foreground">Contributions</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField
          label="Current Corpus"
          htmlFor="current_corpus"
          error={errors.current_corpus?.message}
        >
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono-numbers">
              Rs
            </span>
            <Input
              id="current_corpus"
              type="number"
              className="pl-10 font-mono-numbers"
              placeholder="0"
              {...register('current_corpus', { valueAsNumber: true })}
            />
          </div>
        </FormField>

        <FormField
          label="Monthly SIP"
          htmlFor="monthly_sip"
          error={errors.monthly_sip?.message}
        >
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono-numbers">
              Rs
            </span>
            <Input
              id="monthly_sip"
              type="number"
              className="pl-10 font-mono-numbers"
              placeholder="10000"
              {...register('monthly_sip', { valueAsNumber: true })}
            />
          </div>
        </FormField>

        <FormField
          label="Annual Step-up (%)"
          htmlFor="annual_step_up"
          error={errors.annual_step_up?.message}
          tooltip="Percentage by which you increase your SIP each year. Mirrors expected salary growth."
        >
          <Input
            id="annual_step_up"
            type="number"
            step="1"
            placeholder="10"
            {...register('annual_step_up', { valueAsNumber: true })}
          />
        </FormField>
      </div>

      {/* One-time inflows */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-foreground">
            One-time Inflows
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ year_from_now: 1, amount: 0 })}
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Inflow
          </Button>
        </div>

        {fields.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No one-time inflows added. Add expected bonuses, inheritance, or
            other lump sums.
          </p>
        )}

        {fields.map((field, index) => (
          <div key={field.id} className="flex items-start gap-3">
            <FormField
              label="Year from now"
              htmlFor={`one_time_inflows.${index}.year_from_now`}
              error={
                errors.one_time_inflows?.[index]?.year_from_now?.message
              }
              className="flex-1"
            >
              <Input
                id={`one_time_inflows.${index}.year_from_now`}
                type="number"
                {...register(`one_time_inflows.${index}.year_from_now`, {
                  valueAsNumber: true,
                })}
              />
            </FormField>

            <FormField
              label="Amount"
              htmlFor={`one_time_inflows.${index}.amount`}
              error={errors.one_time_inflows?.[index]?.amount?.message}
              className="flex-1"
            >
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono-numbers">
                  Rs
                </span>
                <Input
                  id={`one_time_inflows.${index}.amount`}
                  type="number"
                  className="pl-10 font-mono-numbers"
                  {...register(`one_time_inflows.${index}.amount`, {
                    valueAsNumber: true,
                  })}
                />
              </div>
            </FormField>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-6 shrink-0 text-muted-foreground hover:text-destructive"
              onClick={() => remove(index)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
