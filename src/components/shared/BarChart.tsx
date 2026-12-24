'use client';

import React, { useEffect, useRef } from 'react';
import type { Chart } from 'chart.js';

interface BarChartProps {
  data: { label: string; value: number; secondaryValue?: number; hint?: string }[];
  primaryColor?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}

/** Horizontal bars drawn by Chart.js, with the same numbers available to screen readers. */
export const BarChart: React.FC<BarChartProps> = ({
  data,
  primaryColor = '#0F5132',
  secondaryColor = '#94A3B8',
  primaryLabel = 'Total',
  secondaryLabel,
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const content = JSON.stringify({ data, primaryColor, secondaryColor, primaryLabel, secondaryLabel });

  useEffect(() => {
    let chart: Chart | undefined;
    let cancelled = false;
    const props = JSON.parse(content) as Required<BarChartProps>;
    // Loaded only when a chart is on screen.
    import('chart.js').then(({ Chart: ChartJs, BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip }) => {
      if (cancelled || !canvas.current) return;
      ChartJs.register(BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip);
      chart = new ChartJs(canvas.current, {
        type: 'bar',
        data: {
          labels: props.data.map((d) => d.label),
          datasets: [
            { label: props.primaryLabel, data: props.data.map((d) => d.value), backgroundColor: props.primaryColor, borderRadius: 3 },
            ...(props.secondaryLabel
              ? [{ label: props.secondaryLabel, data: props.data.map((d) => d.secondaryValue ?? 0), backgroundColor: props.secondaryColor, borderRadius: 3 }]
              : []),
          ],
        },
        options: {
          indexAxis: 'y',
          maintainAspectRatio: false,
          animation: false,
          plugins: {
            legend: { display: Boolean(props.secondaryLabel), position: 'top', align: 'start', labels: { boxWidth: 10, color: '#475569' } },
            tooltip: { callbacks: { afterLabel: (item) => props.data[item.dataIndex].hint ?? '' } },
          },
          scales: {
            x: { beginAtZero: true, ticks: { precision: 0, color: '#475569' }, grid: { color: '#EDF2F7' } },
            y: { ticks: { color: '#0B192C' }, grid: { display: false } },
          },
        },
      });
    });
    return () => {
      cancelled = true;
      chart?.destroy();
    };
  }, [content]);

  if (data.length === 0) return <p className="text-xs text-[#475569]">No data to show yet.</p>;
  return (
    <>
      <div style={{ height: data.length * (secondaryLabel ? 40 : 30) + 60 }} className="relative">
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <ul className="sr-only">
        {data.map((d) => (
          <li key={d.label}>
            {d.label}: {primaryLabel} {d.value}
            {secondaryLabel ? `, ${secondaryLabel} ${d.secondaryValue ?? 0}` : ''}
            {d.hint ? `, ${d.hint}` : ''}
          </li>
        ))}
      </ul>
    </>
  );
};
