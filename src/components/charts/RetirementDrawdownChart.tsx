/**
 * Remaining Corpus During Retirement — Mixed bar/line chart.
 *
 * Shows the declining corpus as an area, investment returns earned
 * as green bars, and expenses withdrawn as red (negative) bars.
 * Annotates the crossover point (returns < expenses) and the
 * ruin year (corpus depleted).
 */

import { useState, useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  BarElement,
  BarController,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
import { Chart } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChartModal } from '@/components/charts/ChartModal';
import type { CalculationResults } from '@/hooks/useCalculation';
import { formatINR, formatINRCompact } from '@/lib/format';
import { Maximize2 } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  BarElement,
  BarController,
  Filler,
  Tooltip,
  Legend,
  annotationPlugin,
);

interface RetirementDrawdownChartProps {
  results: CalculationResults;
}

export function RetirementDrawdownChart({ results }: RetirementDrawdownChartProps) {
  const [expanded, setExpanded] = useState(false);
  const { yearByYear } = results;

  const drawdownEntries = useMemo(
    () => yearByYear.filter((e) => e.phase === 'drawdown'),
    [yearByYear],
  );

  // Find the first year where annual expense exceeds return earned
  const crossoverAge = useMemo(() => {
    for (const entry of drawdownEntries) {
      const ret = entry.return_earned ?? 0;
      const exp = entry.annual_expense_withdrawn ?? 0;
      if (exp > ret && ret > 0) return entry.age;
    }
    return null;
  }, [drawdownEntries]);

  // Find the first year where corpus is depleted
  const ruinAge = useMemo(() => {
    const found = drawdownEntries.find((e) => e.corpus_depleted);
    return found?.age ?? null;
  }, [drawdownEntries]);

  const chartData = useMemo(() => {
    const labels = drawdownEntries.map((e) => e.age.toString());

    return {
      labels,
      datasets: [
        {
          type: 'line' as const,
          label: 'Remaining Corpus',
          data: drawdownEntries.map((e) => e.corpus_nominal),
          borderColor: 'oklch(0.457 0.24 277.023)',
          backgroundColor: 'oklch(0.457 0.24 277.023 / 0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5,
          borderWidth: 2.5,
          yAxisID: 'y',
          order: 0,
        },
        {
          type: 'bar' as const,
          label: 'Returns Earned',
          data: drawdownEntries.map((e) => e.return_earned ?? 0),
          backgroundColor: 'oklch(0.627 0.194 149.214 / 0.6)',
          borderColor: 'oklch(0.627 0.194 149.214)',
          borderWidth: 1,
          yAxisID: 'y1',
          order: 1,
        },
        {
          type: 'bar' as const,
          label: 'Expenses Withdrawn',
          data: drawdownEntries.map((e) => -(e.annual_expense_withdrawn ?? 0)),
          backgroundColor: 'oklch(0.577 0.245 27.325 / 0.6)',
          borderColor: 'oklch(0.577 0.245 27.325)',
          borderWidth: 1,
          yAxisID: 'y1',
          order: 2,
        },
      ],
    };
  }, [drawdownEntries]);

  const options = useMemo((): ChartOptions<'bar'> => {
    // Build annotations dynamically
    const annotations: Record<string, unknown> = {};

    if (crossoverAge !== null) {
      annotations.crossoverLine = {
        type: 'line',
        xMin: crossoverAge.toString(),
        xMax: crossoverAge.toString(),
        borderColor: 'oklch(0.554 0.022 257.417 / 0.6)',
        borderWidth: 1.5,
        borderDash: [6, 3],
        label: {
          display: true,
          content: 'Returns < Expenses',
          position: 'start',
          backgroundColor: 'oklch(0.968 0.007 264.536)',
          color: 'oklch(0.554 0.022 257.417)',
          font: { family: 'Inter, sans-serif', size: 10, weight: 500 as const },
          padding: 4,
        },
      };
    }

    if (ruinAge !== null) {
      annotations.ruinLine = {
        type: 'line',
        xMin: ruinAge.toString(),
        xMax: ruinAge.toString(),
        borderColor: 'oklch(0.577 0.245 27.325 / 0.8)',
        borderWidth: 2,
        borderDash: [4, 4],
        label: {
          display: true,
          content: 'Corpus Depleted',
          position: 'start',
          backgroundColor: 'oklch(0.577 0.245 27.325 / 0.1)',
          color: 'oklch(0.577 0.245 27.325)',
          font: { family: 'Inter, sans-serif', size: 10, weight: 600 as const },
          padding: 4,
        },
      };
    }

    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index' as const,
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top' as const,
          labels: {
            usePointStyle: true,
            padding: 16,
            font: { family: 'Inter, sans-serif', size: 12 },
          },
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
              return `Age ${drawdownEntries[idx].age}`;
            },
            label: (item) => {
              const val = item.raw as number;
              if (item.dataset.label === 'Expenses Withdrawn') {
                return ` ${item.dataset.label}: ${formatINR(Math.abs(val))}`;
              }
              return ` ${item.dataset.label}: ${formatINR(val)}`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx == null) return '';
              const entry = drawdownEntries[idx];
              const ret = entry.return_earned ?? 0;
              const exp = entry.annual_expense_withdrawn ?? 0;
              const net = ret - exp;
              return `\n Net: ${formatINR(net)}`;
            },
          },
        },
        annotation: {
          annotations: annotations as Record<string, object>,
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
          type: 'linear' as const,
          display: true,
          position: 'left' as const,
          title: {
            display: true,
            text: 'Corpus (INR)',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 as const },
          },
          ticks: {
            font: { family: 'JetBrains Mono, monospace', size: 11 },
            callback: (value) => formatINRCompact(value as number),
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.5)' },
          beginAtZero: true,
        },
        y1: {
          type: 'linear' as const,
          display: true,
          position: 'right' as const,
          title: {
            display: true,
            text: 'Annual Amount (INR)',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 as const },
          },
          ticks: {
            font: { family: 'JetBrains Mono, monospace', size: 11 },
            callback: (value) => formatINRCompact(value as number),
          },
          grid: { drawOnChartArea: false },
        },
      },
    };
  }, [drawdownEntries, crossoverAge, ruinAge]);

  if (drawdownEntries.length === 0) return null;

  const chart = (
    <div className="h-full w-full">
      <Chart type="bar" data={chartData as never} options={options} />
    </div>
  );

  return (
    <>
      <Card>
        <CardContent className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">
              Remaining Corpus During Retirement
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
          <div className="h-[350px]">{chart}</div>
        </CardContent>
      </Card>

      <ChartModal
        open={expanded}
        onClose={() => setExpanded(false)}
        title="Remaining Corpus During Retirement"
      >
        {chart}
      </ChartModal>
    </>
  );
}
