import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, ShieldAlert } from 'lucide-react';

const STATUS_STYLES = {
  Verified: {
    pill: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    Icon: CheckCircle2,
  },
  Exaggerated: {
    pill: 'border-amber-200 bg-amber-50 text-amber-800',
    Icon: AlertTriangle,
  },
  Misleading: {
    pill: 'border-orange-200 bg-orange-50 text-orange-800',
    Icon: ShieldAlert,
  },
  False: {
    pill: 'border-red-200 bg-red-50 text-red-800',
    Icon: XCircle,
  },
};

export default function ClaimsTable({ claims }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h3 className="text-base font-bold text-stone-900">Front-vs-Back Claim Audit</h3>
        <p className="text-xs text-stone-500">
          Every front-of-pack marketing claim cross-checked against the nutrition table & ingredient list.
        </p>
      </div>

      {!claims || claims.length === 0 ? (
        <p className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-500">
          No front-of-pack marketing claims were flagged.
        </p>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {claims.map((item, idx) => {
              const style = STATUS_STYLES[item.status] || STATUS_STYLES.Misleading;
              const Icon = style.Icon;
              return (
                <div key={idx} className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-stone-900">“{item.front_claim}”</p>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.pill}`}
                    >
                      <Icon className="h-3 w-3" />
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-stone-600">{item.reality}</p>
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase tracking-wider text-stone-500">
                  <th className="py-3 pr-4 font-semibold">Front Claim</th>
                  <th className="py-3 pr-4 font-semibold">Back-Label Reality</th>
                  <th className="py-3 font-semibold">Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {claims.map((item, idx) => {
                  const style = STATUS_STYLES[item.status] || STATUS_STYLES.Misleading;
                  const Icon = style.Icon;
                  return (
                    <tr key={idx} className="align-top">
                      <td className="py-3.5 pr-4 font-semibold text-stone-900">“{item.front_claim}”</td>
                      <td className="py-3.5 pr-4 text-stone-600">{item.reality}</td>
                      <td className="py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.pill}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
