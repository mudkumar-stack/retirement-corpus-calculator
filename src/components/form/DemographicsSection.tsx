import type { UseFormReturn } from 'react-hook-form';
import type { RetirementFormData } from '@/lib/schema';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';

interface DemographicsSectionProps {
  form: UseFormReturn<RetirementFormData>;
}

/**
 * Demographics section: current age, retirement age, life expectancy.
 * Three fields in a horizontal row on desktop, stacked on mobile.
 */
export function DemographicsSection({ form }: DemographicsSectionProps) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-foreground">Demographics</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField
          label="Current Age"
          htmlFor="current_age"
          error={errors.current_age?.message}
        >
          <Input
            id="current_age"
            type="number"
            placeholder="30"
            {...register('current_age', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Retirement Age"
          htmlFor="target_retirement_age"
          error={errors.target_retirement_age?.message}
        >
          <Input
            id="target_retirement_age"
            type="number"
            placeholder="60"
            {...register('target_retirement_age', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Life Expectancy"
          htmlFor="life_expectancy"
          error={errors.life_expectancy?.message}
        >
          <Input
            id="life_expectancy"
            type="number"
            placeholder="85"
            {...register('life_expectancy', { valueAsNumber: true })}
          />
        </FormField>
      </div>
    </div>
  );
}
