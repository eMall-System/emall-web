'use client';

import { useState } from 'react';
import { AdminReport } from '@/lib/authTypes';

const BAR_COLOR = '#257de0';

export const formatRand = (value: number) =>
  new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 2 }).format(value);

// "2026-12-07" as a local calendar date (not UTC midnight, which can shift the day).
const parseDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function bucketLabel(start: string, bucket: AdminReport['bucket'], long = false) {
  const d = parseDay(start);
  if (bucket === 'month') return d.toLocaleDateString('en-ZA', { month: long ? 'long' : 'short', year: 'numeric' });
  const day = d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
  return bucket === 'week' && long ? `Week of ${day}` : day;
}

interface SalesChartProps {
  series: AdminReport['sales']['series'];
  bucket: AdminReport['bucket'];
}

// Paid sales per bucket as columns on one baseline. Every value is also in the table view.
export default function SalesChart({ series, bucket }: SalesChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...series.map((p) => p.value), 0);
  const chartHeight = 180;

  // Label only a few columns on the x-axis so labels never collide.
  const labelEvery = Math.max(1, Math.ceil(series.length / 7));

  if (max === 0) {
    return (
      <div className="flex h-[180px] items-center justify-center rounded-md bg-gray-50 text-sm text-gray-500">
        No paid orders in this period.
      </div>
    );
  }

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      <div className="flex items-end justify-between border-b border-gray-300" style={{ height: chartHeight }} role="list">
        {series.map((p, i) => {
          const h = p.value === 0 ? 0 : Math.max(2, Math.round((p.value / max) * (chartHeight - 8)));
          const label = bucketLabel(p.start, bucket, true);
          return (
            // The whole slot is the hit target, not just the bar.
            <div
              key={p.start}
              role="listitem"
              tabIndex={0}
              aria-label={`${label}: ${formatRand(p.value)}, ${p.orders} paid order${p.orders === 1 ? '' : 's'}`}
              className="relative flex h-full flex-1 cursor-default items-end justify-center outline-none focus-visible:bg-gray-100"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <div
                className="w-full max-w-6 rounded-t"
                style={{ height: h, backgroundColor: BAR_COLOR, opacity: active === null || active === i ? 1 : 0.55, margin: '0 1px' }}
              />
              {active === i && (
                <div
                  className={`pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-md border bg-white px-2.5 py-1.5 text-xs shadow-md ${
                    i < series.length / 2 ? 'left-0' : 'right-0'
                  }`}
                >
                  <div className="font-semibold text-gray-900">{formatRand(p.value)}</div>
                  <div className="text-gray-500">
                    {p.orders} paid order{p.orders === 1 ? '' : 's'} · {label}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-xs text-gray-500" aria-hidden="true">
        {series.map((p, i) => (
          <span key={p.start} className="flex-1 text-center">
            {i % labelEvery === 0 ? bucketLabel(p.start, bucket) : ''}
          </span>
        ))}
      </div>
      <p className="mt-1 text-xs text-gray-400">Tallest column: {formatRand(max)}</p>
    </div>
  );
}
