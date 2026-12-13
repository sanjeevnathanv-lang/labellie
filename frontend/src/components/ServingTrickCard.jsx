import React, { useState } from 'react';
import { Scale, AlertCircle } from 'lucide-react';

export default function ServingTrickCard({ servingTrick }) {
  const [mode, setMode] = useState('per_packet');
  if (!servingTrick) return null;

  const isPacket = mode === 'per_packet';
  const data = isPacket ? servingTrick.per_packet : servingTrick.per_serving;
  const multiplier = servingTrick.servings_per_packet;
  const isTricky = multiplier > 1.5;

  const stats = [
    { label: 'Calories', value: data.calories, unit: 'kcal', highlight: data.calories >= 250, sub: null },
    {
      label: 'Total Sugar',
      value: data.sugar_g,
      unit: 'g',
      highlight: data.sugar_g >= 10,
      sub: `${Math.round((data.sugar_g / 25) * 100)}% of 25g WHO daily limit`,
    },
    { label: 'Total Fat', value: data.fat_g, unit: 'g', highlight: data.fat_g >= 12, sub: null },
    {
      label: 'Sodium',
      value: data.sodium_mg ?? 0,
      unit: 'mg',
      highlight: (data.sodium_mg ?? 0) >= 400,
      sub: `${Math.round(((data.sodium_mg ?? 0) / 2000) * 100)}% of 2,000mg daily limit`,
    },
  ];

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-stone-700" />
            <h3 className="text-base font-bold text-stone-900">Serving-Size Reality Check</h3>
          </div>
          <p className="text-xs text-stone-500">
            Claimed serving: <strong className="text-stone-800">{servingTrick.claimed_serving_g}g</strong> · Full packet:{' '}
            <strong className="text-stone-800">{servingTrick.total_packet_g}g</strong> ({multiplier} servings)
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => setMode('per_serving')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              !isPacket ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Per Serving ({servingTrick.claimed_serving_g}g)
          </button>
          <button
            type="button"
            onClick={() => setMode('per_packet')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isPacket ? 'bg-stone-900 text-white shadow-sm' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Entire Packet ({servingTrick.total_packet_g}g)
          </button>
        </div>
      </div>

      {isTricky && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>Shrunken Serving Alert:</strong> Splitting this {servingTrick.total_packet_g}g pack into{' '}
            <strong>{multiplier} servings</strong> makes nutrition numbers look {multiplier}x smaller.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`rounded-xl border p-4 ${
              isPacket && s.highlight
                ? 'border-red-200 bg-red-50/50'
                : 'border-stone-200 bg-stone-50/60'
            }`}
          >
            <p className="text-xs font-medium text-stone-500">{s.label}</p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900">
              {s.value}
              <span className="ml-1 text-xs font-semibold text-stone-500">{s.unit}</span>
            </p>
            {s.sub && <p className="mt-1 text-[11px] text-stone-500">{s.sub}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
