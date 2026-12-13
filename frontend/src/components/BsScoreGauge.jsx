import React from 'react';
import { ShieldCheck, AlertTriangle, Flame, Printer, Share2, Check } from 'lucide-react';

export default function BsScoreGauge({
  score,
  productName,
  verdictSummary,
  modelUsed,
  onCopySummary,
  copied,
}) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  let tone = {
    stroke: '#047857',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    label: 'Honest Labeling',
    Icon: ShieldCheck,
  };
  if (clamped >= 60) {
    tone = {
      stroke: '#b91c1c',
      badge: 'bg-red-50 text-red-800 border-red-200',
      label: 'High Marketing Distortion',
      Icon: Flame,
    };
  } else if (clamped >= 30) {
    tone = {
      stroke: '#b45309',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      label: 'Misleading Claims',
      Icon: AlertTriangle,
    };
  }

  const StatusIcon = tone.Icon;

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        <div className="relative flex shrink-0 items-center justify-center self-center">
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
            <circle cx="64" cy="64" r={radius} fill="none" stroke="#f5f5f4" strokeWidth="10" />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke={tone.stroke}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute flex flex-col items-center text-center">
            <span className="text-3xl font-extrabold tracking-tight text-stone-900">{clamped}</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-stone-500">
              BS Score
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tone.badge}`}
              >
                <StatusIcon className="h-3.5 w-3.5" />
                {tone.label}
              </span>
              {modelUsed && (
                <span className="text-xs text-stone-400">Source: {modelUsed}</span>
              )}
            </div>

            <div className="no-print flex items-center gap-2">
              <button
                type="button"
                onClick={onCopySummary}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / PDF
              </button>
            </div>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-stone-900">{productName}</h2>
          <p className="text-sm leading-relaxed text-stone-600">{verdictSummary}</p>
        </div>
      </div>
    </div>
  );
}
