/**
 * Inflation Erosion Chart — Shows what today's lifestyle will cost at every age.
 *
 * A single rising line of monthly expenses compounding with inflation,
 * with milestone annotations at key ages and a flat reference line
 * at the current monthly expense.
 */

import { useState, useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
import { Line } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChartModal } from '@/components/charts/ChartModal';
import type { CalculationResults } from '@/hooks/useCalculation';
import type { RetirementInputs } from '@/finance/types';
import { formatINR, formatINRCompact } from '@/lib/format';
import { Maximize2 } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  annotationPlugin,
);

interface InflationErosionChartProps {
  results: CalculationResults;
  inputs: RetirementInputs;
}

export function InflationErosionChart({ results, inputs }: InflationErosionChartProps) {
  const [expanded, setExpanded] = useState(false);
  const weightedInflation = results.expense.weighted_inflation;

  const { ages, expenses, currentExpense, retirementAge, lifeExpectancy } = useMemo(() => {
    const first = inputs.current_age;
    const last = inputs.life_expectancy;
    const retAge = inputs.target_retirement_age;
    const monthly = inputs.monthly_current_expense;
    const ageList: number[] = [];
    const expList: number[] = [];

    for (let age = first; age <= last; age++) {
      ageList.push(age);
      expList.push(monthly * Math.pow(1 + weightedInflation, age - first));
    }

    return {
      ages: ageList,
      expenses: expList,
      currentExpense: monthly,
      retirementAge: retAge,
      lifeExpectancy: last,
    };
  }, [inputs, weightedInflation]);

  // Build milestone annotations at key ages
  const milestoneAnnotations = useMemo(() => {
    const milestoneAges = [
      ...new Set([retirementAge, 70, 80, lifeExpectancy]),
    ]
      .filter((a) => a >= inputs.current_age && a <= lifeExpectancy)
      .sort((a, b) => a - b);

    const annotations: Record<string, unknown> = {};

    // Retirement vertical marker
    annotations.retirementLine = {
      type: 'line' as const,
      xMin: retirementAge.toString(),
      xMax: retirementAge.toString(),
      borderColor: 'oklch(0.554 0.022 257.417 / 0.5)',
      borderWidth: 1.5,
      borderDash: [6, 3],
      label: {
        display: true,
        content: 'Retirement',
        position: 'start' as const,
        backgroundColor: 'oklch(0.968 0.007 264.536)',
        color: 'oklch(0.554 0.022 257.417)',
        font: { family: 'Inter, sans-serif', size: 11, weight: 500 as const },
        padding: 4,
      },
    };

    // Current expense reference horizontal line
    annotations.currentExpenseLine = {
      type: 'line' as const,
      yMin: currentExpense,
      yMax: currentExpense,
      borderColor: 'oklch(0.554 0.022 257.417 / 0.4)',
      borderWidth: 1,
      borderDash: [4, 4],
      label: {
        display: true,
        content: `Today: ${formatINR(currentExpense)}/mo`,
        position: 'start' as const,
        backgroundColor: 'oklch(0.968 0.007 264.536)',
        color: 'oklch(0.554 0.022 257.417)',
        font: { family: 'Inter, sans-serif', size: 10 },
        padding: 3,
      },
    };

    // Milestone point annotations
    milestoneAges.forEach((age, idx) => {
      const yearIdx = age - inputs.current_age;
      if (yearIdx >= 0 && yearIdx < expenses.length) {
        const val = expenses[yearIdx];
        const multiplier = (val / currentExpense).toFixed(1);
        annotations[`milestone_${age}`] = {
          type: 'label' as const,
          xValue: age.toString(),
          yValue: val,
          content: `${formatINR(Math.round(val))}/mo`,
          backgroundColor: 'oklch(0.968 0.007 264.536 / 0.9)',
          color: 'oklch(0.444 0.177 26.899)',
          font: { family: 'JetBrains Mono, monospace', size: 10, weight: 500 as const },
          padding: { x: 4, y: 2 },
          position: {
            x: 'center' as const,
            y: idx % 2 === 0 ? 'start' as const : 'end' as const,
          },
          yAdjust: idx % 2 === 0 ? -16 : 16,
          callout: {
            display: true,
            borderColor: 'oklch(0.554 0.022 257.417 / 0.3)',
          },
        };
        // Small point dot at milestone
        annotations[`point_${age}`] = {
          type: 'point' as const,
          xValue: age.toString(),
          yValue: val,
          backgroundColor: 'oklch(0.577 0.245 27.325)',
          radius: 4,
          borderWidth: 0,
        };
        void multiplier; // suppress unused warning — used conceptually
      }
    });

    return annotations;
  }, [retirementAge, lifeExpectancy, inputs.current_age, expenses, currentExpense]);

  const chartData = useMemo(() => {
    return {
      labels: ages.map(String),
      datasets: [
        {
          label: 'Monthly Expense',
          data: expenses,
          borderColor: 'oklch(0.577 0.245 27.325)',
          backgroundColor: 'oklch(0.577 0.245 27.325 / 0.06)',
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5,
          borderWidth: 2.5,
        },
      ],
    };
  }, [ages, expenses]);

  const options = useMemo(
    (): ChartOptions<'line'> => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index' as const,
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          titleFont: { family: 'Inter, sans-serif', size: 13 },
          bodyFont: { family: 'JetBrains Mono, monospace', size: 12 },
          padding: 12,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx == null) return '';
              return `Age ${ages[idx]}`;
            },
            label: (item) => {
              const val = item.raw as number;
              return ` Monthly expense: ${formatINR(Math.round(val))}`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx == null) return '';
              const val = expenses[idx];
              const multiplier = (val / currentExpense).toFixed(1);
              return ` ${multiplier}x today's expense`;
            },
          },
        },
        annotation: {
          annotations: milestoneAnnotations as Record<string, object>,
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Age',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 as const },
          },
          ticks: {
            font: { family: 'Inter, sans-serif', size: 11 },
            maxTicksLimit: 15,
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.5)' },
        },
        y: {
          title: {
            display: true,
            text: 'Monthly Expense (INR)',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 as const },
          },
          ticks: {
            font: { family: 'JetBrains Mono, monospace', size: 11 },
            callback: (value) => formatINRCompact(value as number),
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.5)' },
          beginAtZero: true,
        },
      },
    }),
    [ages, expenses, currentExpense, milestoneAnnotations],
  );

  const chart = (
    <div className="h-full w-full">
      <Line data={chartData} options={options} />
    </div>
  );

  return (
    <>
      <Card>
        <CardContent className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">
              Inflation Impact on Expenses
            </h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setExpanded(true)}
              aria-label="Expand chart"
              className="h-8 w-8"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
          <p className="mb-2 text-xs text-muted-foreground">
            What your current {formatINR(currentExpense)}/mo lifestyle will cost at each age.
          </p>
          <div className="h-[350px]">{chart}</div>
        </CardContent>
      </Card>

      <ChartModal
        open={expanded}
        onClose={() => setExpanded(false)}
        title="Inflation Impact on Expenses"
      >
        {chart}
      </ChartModal>
    </>
  );
}
