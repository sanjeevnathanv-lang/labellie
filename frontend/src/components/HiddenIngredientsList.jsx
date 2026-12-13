import React from 'react';
import { FlaskConical, CheckCircle2 } from 'lucide-react';

export default function HiddenIngredientsList({ ingredients }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <FlaskConical className="h-4 w-4 text-red-600" />
        <div>
          <h3 className="text-base font-bold text-stone-900">Hidden-Ingredient Decoder</h3>
          <p className="text-xs text-stone-500">
            Disguised sugars, cheap fillers, and ultra-processed additives in plain English.
          </p>
        </div>
      </div>

      {!ingredients || ingredients.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <span>No disguised sugars or ultra-processed red-flag additives detected.</span>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {ingredients.map((item, idx) => (
            <div key={idx} className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-bold text-stone-900">{item.name}</span>
                <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                  {item.category}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-stone-600">{item.explanation}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
