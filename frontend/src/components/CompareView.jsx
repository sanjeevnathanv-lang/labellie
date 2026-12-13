import React, { useState, useEffect } from 'react';
import { ArrowLeftRight, Trash2, Eye } from 'lucide-react';

export default function CompareView({ scans, onLoadScan, onDeleteScan }) {
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');
  const [perPacket, setPerPacket] = useState(true);

  useEffect(() => {
    if (scans.length >= 1 && !leftId) setLeftId(String(scans[0].id));
    if (scans.length >= 2 && !rightId) setRightId(String(scans[1].id));
  }, [scans, leftId, rightId]);

  const leftScan = scans.find((s) => String(s.id) === String(leftId));
  const rightScan = scans.find((s) => String(s.id) === String(rightId));

  const getNutrition = (scan) => {
    if (!scan) return null;
    return perPacket ? scan.audit.serving_trick.per_packet : scan.audit.serving_trick.per_serving;
  };

  const leftNut = getNutrition(leftScan);
  const rightNut = getNutrition(rightScan);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-stone-700" />
            <div>
              <h2 className="text-base font-bold text-stone-900">Side-by-Side Comparison</h2>
              <p className="text-xs text-stone-500">Compare any two audited products from your scan history.</p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setPerPacket(false)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                !perPacket ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'
              }`}
            >
              Per Serving
            </button>
            <button
              type="button"
              onClick={() => setPerPacket(true)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                perPacket ? 'bg-stone-900 text-white shadow-sm' : 'text-stone-500'
              }`}
            >
              Full Packet
            </button>
          </div>
        </div>

        {scans.length < 2 ? (
          <p className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-500">
            Audit at least two products to compare them side by side.
          </p>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Product A
                </label>
                <select
                  value={leftId}
                  onChange={(e) => setLeftId(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
                >
                  {scans.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.id} — {s.product_name} (BS: {s.bs_score})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Product B
                </label>
                <select
                  value={rightId}
                  onChange={(e) => setRightId(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
                >
                  {scans.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.id} — {s.product_name} (BS: {s.bs_score})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {leftScan && rightScan && (
              <div className="overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-stone-50">
                    <tr className="border-b border-stone-200 text-xs uppercase tracking-wider text-stone-500">
                      <th className="p-3.5">Metric</th>
                      <th className="p-3.5 text-stone-900">{leftScan.product_name}</th>
                      <th className="p-3.5 text-stone-900">{rightScan.product_name}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    <tr>
                      <td className="p-3.5 font-medium text-stone-500">Marketing BS Score</td>
                      <td className="p-3.5 text-lg font-extrabold text-stone-900">{leftScan.bs_score}/100</td>
                      <td className="p-3.5 text-lg font-extrabold text-stone-900">{rightScan.bs_score}/100</td>
                    </tr>
                    <tr>
                      <td className="p-3.5 font-medium text-stone-500">Packet / Serving Size</td>
                      <td className="p-3.5 text-stone-700">
                        {leftScan.packet_weight_g}g ({leftScan.serving_size_g}g serving)
                      </td>
                      <td className="p-3.5 text-stone-700">
                        {rightScan.packet_weight_g}g ({rightScan.serving_size_g}g serving)
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3.5 font-medium text-stone-500">Calories</td>
                      <td className="p-3.5 font-semibold text-stone-900">{leftNut?.calories} kcal</td>
                      <td className="p-3.5 font-semibold text-stone-900">{rightNut?.calories} kcal</td>
                    </tr>
                    <tr>
                      <td className="p-3.5 font-medium text-stone-500">Sugar</td>
                      <td className="p-3.5 font-semibold text-stone-900">{leftNut?.sugar_g} g</td>
                      <td className="p-3.5 font-semibold text-stone-900">{rightNut?.sugar_g} g</td>
                    </tr>
                    <tr>
                      <td className="p-3.5 font-medium text-stone-500">Total Fat</td>
                      <td className="p-3.5 font-semibold text-stone-900">{leftNut?.fat_g} g</td>
                      <td className="p-3.5 font-semibold text-stone-900">{rightNut?.fat_g} g</td>
                    </tr>
                    <tr>
                      <td className="p-3.5 font-medium text-stone-500">Sodium</td>
                      <td className="p-3.5 font-semibold text-stone-900">{leftNut?.sodium_mg ?? 0} mg</td>
                      <td className="p-3.5 font-semibold text-stone-900">{rightNut?.sodium_mg ?? 0} mg</td>
                    </tr>
                    <tr>
                      <td className="p-3.5 font-medium text-stone-500">Red-Flag Ingredients</td>
                      <td className="p-3.5 text-stone-700">{leftScan.audit.hidden_ingredients.length} flagged</td>
                      <td className="p-3.5 text-stone-700">{rightScan.audit.hidden_ingredients.length} flagged</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h3 className="mb-3 text-base font-bold text-stone-900">Saved Scan History ({scans.length})</h3>
        <div className="divide-y divide-stone-100">
          {scans.map((scan) => (
            <div key={scan.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-semibold text-stone-900">
                  {scan.product_name}{' '}
                  <span className="ml-2 rounded-full border border-stone-200 bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-700">
                    BS {scan.bs_score}
                  </span>
                </p>
                <p className="text-xs text-stone-500">
                  {scan.packet_weight_g}g pack · {scan.serving_size_g}g serving · {scan.created_at}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLoadScan(scan)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Audit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteScan(scan.id)}
                  aria-label={`Delete ${scan.product_name}`}
                  className="rounded-lg border border-stone-200 p-1.5 text-stone-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
