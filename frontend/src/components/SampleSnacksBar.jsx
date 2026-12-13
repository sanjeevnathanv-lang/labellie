import React from 'react';
import { Sparkles } from 'lucide-react';

export default function SampleSnacksBar({ samples, onSelectSample, loadingSlug }) {
  if (!samples || samples.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Load Sample Snack (Offline Demo Mode)
          </h3>
        </div>
        <span className="text-xs text-slate-400">
          One-click cached audits — zero Wi-Fi or API quota required
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {samples.map((snack) => {
          const isLoading = loadingSlug === snack.slug;
          const badgeColor =
            snack.bs_score >= 60
              ? 'bg-red-500/15 text-red-300 border-red-500/30'
              : snack.bs_score >= 30
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';

          return (
            <button
              key={snack.slug}
              type="button"
              disabled={Boolean(loadingSlug)}
              onClick={() => onSelectSample(snack.slug)}
              className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-left transition hover:border-amber-500/60 hover:bg-slate-900 disabled:opacity-50"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <img
                  src={snack.front_img_path}
                  alt={snack.product_name}
                  className="h-10 w-14 rounded border border-slate-800 object-cover"
                />
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${badgeColor}`}>
                  BS {snack.bs_score}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-100 group-hover:text-amber-300 line-clamp-2">
                {isLoading ? 'Loading...' : snack.product_name}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
