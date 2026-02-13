/**
 * Corpus Runway Chart — "How many years of expenses does my corpus cover?"
 *
 * Reduces financial complexity to one intuitive metric: years of runway.
 * Shows the runway line declining over time against a "years remaining to
 * life expectancy" reference line. Green fill when funded, red when underfunded.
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
import { formatINR } from '@/lib/format';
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

interface CorpusRunwayChartProps {
  results: CalculationResults;
}

export function CorpusRunwayChart({ results }: CorpusRunwayChartProps) {
  const [expanded, setExpanded] = useState(false);
  const { yearByYear, projected } = results;

  const lifeExpectancy = yearByYear[yearByYear.length - 1].age;

  const drawdownEntries = useMemo(
    () => yearByYear.filter((e) => e.phase === 'drawdown'),
    [yearByYear],
  );

  // Compute runway and reference for each drawdown year
  const { runwayData, referenceData, crossoverAge } = useMemo(() => {
    const runway: number[] = [];
    const reference: number[] = [];
    let crossover: number | null = null;

    for (let i = 0; i < drawdownEntries.length; i++) {
      const entry = drawdownEntries[i];
      // Corpus at start of year = previous year's end-of-year corpus
      // For first drawdown year, use projected corpus at retirement
      const corpusAtStart =
        i === 0
          ? projected.total_nominal
          : drawdownEntries[i - 1].corpus_nominal;

      const expense = entry.annual_expense_withdrawn ?? 0;
      const years =
        expense > 0 && corpusAtStart > 0 ? corpusAtStart / expense : 0;

      const yearsToLE = lifeExpectancy - entry.age;

      runway.push(Math.round(years * 10) / 10); // round to 1 decimal
      reference.push(yearsToLE);

      // Track crossover: first year runway drops below years-to-LE
      if (crossover === null && years < yearsToLE && years > 0) {
        crossover = entry.age;
      }
    }

    return { runwayData: runway, referenceData: reference, crossoverAge: crossover };
  }, [drawdownEntries, projected.total_nominal, lifeExpectancy]);

  const chartData = useMemo(() => {
    const labels = drawdownEntries.map((e) => e.age.toString());

    return {
      labels,
      datasets: [
        {
          label: 'Corpus Runway (Years Covered)',
          data: runwayData,
          borderColor: 'oklch(0.457 0.24 277.023)',
          fill: {
            target: 1, // Fill toward the reference dataset
            above: 'oklch(0.627 0.194 149.214 / 0.12)', // green when funded
            below: 'oklch(0.577 0.245 27.325 / 0.12)', // red when underfunded
          },
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5,
          borderWidth: 2.5,
        },
        {
          label: 'Years to Life Expectancy',
          data: referenceData,
          borderColor: 'oklch(0.554 0.022 257.417)',
          borderDash: [8, 4],
          fill: false,
          tension: 0,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 1.5,
        },
      ],
    };
  }, [drawdownEntries, runwayData, referenceData]);

  const options = useMemo((): ChartOptions<'line'> => {
    const annotations: Record<string, unknown> = {};

    if (crossoverAge !== null) {
      annotations.crossoverPoint = {
        type: 'line' as const,
        xMin: crossoverAge.toString(),
        xMax: crossoverAge.toString(),
        borderColor: 'oklch(0.577 0.245 27.325 / 0.6)',
        borderWidth: 1.5,
        borderDash: [6, 3],
        label: {
          display: true,
          content: `Funding gap starts at age ${crossoverAge}`,
          position: 'start' as const,
          backgroundColor: 'oklch(0.577 0.245 27.325 / 0.1)',
          color: 'oklch(0.577 0.245 27.325)',
          font: { family: 'Inter, sans-serif', size: 10, weight: 500 as const },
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
              return `Age ${drawdownEntries[idx].age}`;
            },
            label: (item) => {
              const val = item.raw as number;
              if (item.datasetIndex === 0) {
                return ` Corpus covers: ${val.toFixed(1)} years of expenses`;
              }
              return ` Need to cover: ${val} more years`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx == null) return '';
              const entry = drawdownEntries[idx];
              return `\n Remaining corpus: ${formatINR(entry.corpus_nominal)}`;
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
          title: {
            display: true,
            text: 'Years',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 as const },
          },
          ticks: {
            font: { family: 'JetBrains Mono, monospace', size: 11 },
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.5)' },
          beginAtZero: true,
        },
      },
    };
  }, [drawdownEntries, crossoverAge]);

  if (drawdownEntries.length === 0) return null;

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
              Years of Expenses Covered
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
            Green = corpus covers more years than needed. Red = funding gap.
          </p>
          <div className="h-[350px]">{chart}</div>
        </CardContent>
      </Card>

      <ChartModal
        open={expanded}
        onClose={() => setExpanded(false)}
        title="Years of Expenses Covered — Corpus Runway"
      >
        {chart}
      </ChartModal>
    </>
  );
}
