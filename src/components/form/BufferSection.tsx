import type { UseFormReturn } from 'react-hook-form';
import type { RetirementFormData } from '@/lib/schema';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';

interface BufferSectionProps {
  form: UseFormReturn<RetirementFormData>;
}

/**
 * Safety Buffers section: retirement buffer years and longevity buffer percentage.
 */
export function BufferSection({ form }: BufferSectionProps) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-foreground">
        Safety Buffers
      </h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label="Buffer Years"
          htmlFor="retirement_buffer_years"
          error={errors.retirement_buffer_years?.message}
          tooltip="Extra years of expenses added to the required corpus as an emergency cushion beyond life expectancy."
        >
          <Input
            id="retirement_buffer_years"
            type="number"
            placeholder="2"
            {...register('retirement_buffer_years', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Longevity Buffer (%)"
          htmlFor="longevity_buffer_pct"
          error={errors.longevity_buffer_pct?.message}
          tooltip="Percentage added on top of the required corpus to hedge against living longer than expected or unexpected expenses."
        >
          <Input
            id="longevity_buffer_pct"
            type="number"
            step="1"
            placeholder="10"
            {...register('longevity_buffer_pct', { valueAsNumber: true })}
          />
        </FormField>
      </div>
    </div>
  );
}
