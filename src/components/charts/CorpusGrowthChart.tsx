/**
 * Corpus Growth Over Time — Chart.js line chart.
 *
 * Shows the projected corpus trajectory from current age to life expectancy,
 * with horizontal reference lines for required corpus (SWR & annuity)
 * starting at retirement age, and a vertical retirement marker.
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

interface CorpusGrowthChartProps {
  results: CalculationResults;
}

export function CorpusGrowthChart({ results }: CorpusGrowthChartProps) {
  const [expanded, setExpanded] = useState(false);
  const { yearByYear, required } = results;

  const retirementAge =
    yearByYear.find((e) => e.phase === 'drawdown')?.age ??
    yearByYear[yearByYear.length - 1].age;

  const chartData = useMemo(() => {
    const labels = yearByYear.map((e) => e.age.toString());

    // Required corpus lines — show only from retirement age onward
    const swrLine = yearByYear.map((e) =>
      e.age >= retirementAge ? required.swr.total : null,
    );
    const annuityLine = yearByYear.map((e) =>
      e.age >= retirementAge ? required.annuity.total : null,
    );

    return {
      labels,
      datasets: [
        {
          label: 'Projected Corpus',
          data: yearByYear.map((e) => e.corpus_nominal),
          borderColor: 'oklch(0.457 0.24 277.023)', // indigo-600
          backgroundColor: 'oklch(0.457 0.24 277.023 / 0.08)',
          fill: false,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5,
          borderWidth: 2.5,
        },
        {
          label: 'Required (SWR)',
          data: swrLine,
          borderColor: 'oklch(0.554 0.022 257.417)', // slate-500
          borderDash: [8, 4],
          fill: false,
          tension: 0,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 1.5,
        },
        {
          label: 'Required (Annuity)',
          data: annuityLine,
          borderColor: 'oklch(0.554 0.022 257.417 / 0.6)',
          borderDash: [4, 4],
          fill: false,
          tension: 0,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 1.5,
        },
      ],
    };
  }, [yearByYear, required, retirementAge]);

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
          position: 'top' as const,
          labels: {
            usePointStyle: true,
            pointStyle: 'line',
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
              const entry = yearByYear[idx];
              return `Age ${entry.age} (Year ${entry.year})`;
            },
            label: (item) => {
              const val = item.raw as number | null;
              if (val == null) return '';
              return ` ${item.dataset.label}: ${formatINR(val)}`;
            },
          },
        },
        annotation: {
          annotations: {
            retirementLine: {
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
                font: { family: 'Inter, sans-serif', size: 11, weight: 500 },
                padding: 4,
              },
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Age',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 },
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
            text: 'Corpus (INR)',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 },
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
    [yearByYear, retirementAge],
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
              Corpus Growth Over Time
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
        title="Corpus Growth Over Time"
      >
        {chart}
      </ChartModal>
    </>
  );
}
