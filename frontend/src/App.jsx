import React, { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, ScanLine, ArrowLeftRight, CheckCircle2, AlertTriangle, Barcode, SlidersHorizontal } from 'lucide-react';
import UploadPanel from './components/UploadPanel';
import BsScoreGauge from './components/BsScoreGauge';
import ServingTrickCard from './components/ServingTrickCard';
import ClaimsTable from './components/ClaimsTable';
import HiddenIngredientsList from './components/HiddenIngredientsList';
import CompareView from './components/CompareView';

const DIETARY_OPTIONS = [
  { id: 'low_sugar', label: 'Low Sugar / Diabetes' },
  { id: 'low_sodium', label: 'Low Sodium' },
  { id: 'no_palm_oil', label: 'Avoid Palm Oil' },
  { id: 'no_artificial', label: 'No Artificial Sweeteners' },
];

export default function App() {
  const [tab, setTab] = useState('audit');
  const [health, setHealth] = useState(null);
  const [scans, setScans] = useState([]);
  const [currentAudit, setCurrentAudit] = useState(null);
  const [loading, setLoading] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [dietaryPrefs, setDietaryPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('labellie_prefs') || '[]');
    } catch {
      return [];
    }
  });

  const togglePref = (id) => {
    setDietaryPrefs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('labellie_prefs', JSON.stringify(next));
      return next;
    });
  };

  const fetchInitialData = useCallback(async () => {
    try {
      const [healthRes, scansRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/scans'),
      ]);
      if (healthRes.ok) setHealth(await healthRes.json());
      if (scansRes.ok) {
        const scansData = await scansRes.json();
        setScans(scansData);
        if (!currentAudit && scansData.length > 0) {
          setCurrentAudit({
            ...scansData[0].audit,
            scan_id: scansData[0].id,
            created_at: scansData[0].created_at,
            model_used: 'saved-history',
          });
        }
      }
    } catch {
      setError('Cannot reach backend API. Ensure FastAPI is running on port 8000.');
    }
  }, [currentAudit]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const refreshScans = async () => {
    const res = await fetch('/api/scans');
    if (res.ok) setScans(await res.json());
  };

  const handleAudit = async (frontFile, backFile) => {
    setError('');
    setLoading(true);
    try {
      const form = new FormData();
      form.append('front_image', frontFile);
      form.append('back_image', backFile);

      const res = await fetch('/api/audit', { method: 'POST', body: form });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.detail || `Audit failed (${res.status})`);
      }
      const data = await res.json();
      setCurrentAudit(data);
      await refreshScans();
    } catch (err) {
      setError(err.message || 'Failed to audit images.');
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeAudit = async (e, overrideCode) => {
    if (e) e.preventDefault();
    const code = (overrideCode || barcode).trim();
    if (!code || barcodeLoading) return;
    setError('');
    setBarcodeLoading(true);
    try {
      const form = new FormData();
      form.append('barcode', code);
      const res = await fetch('/api/audit/barcode', { method: 'POST', body: form });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.detail || `Barcode lookup failed (${res.status})`);
      }
      const data = await res.json();
      setCurrentAudit(data);
      await refreshScans();
    } catch (err) {
      setError(err.message || 'Failed to look up barcode.');
    } finally {
      setBarcodeLoading(false);
    }
  };

  const handleLoadScan = (scan) => {
    setCurrentAudit({
      ...scan.audit,
      scan_id: scan.id,
      created_at: scan.created_at,
      model_used: 'saved-history',
    });
    setTab('audit');
  };

  const handleDeleteScan = async (scanId) => {
    const res = await fetch(`/api/scans/${scanId}`, { method: 'DELETE' });
    if (res.ok) await refreshScans();
  };

  const handleCopySummary = async () => {
    if (!currentAudit) return;
    const text = `LabelLie Audit: ${currentAudit.product_name}\nBS Score: ${currentAudit.bs_score}/100\nVerdict: ${currentAudit.verdict_summary}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  // Compute personalized dietary alerts for the current audit
  const dietaryAlerts = [];
  if (currentAudit && dietaryPrefs.length > 0) {
    const pkt = currentAudit.serving_trick?.per_packet;
    const ingNames = (currentAudit.hidden_ingredients || []).map((i) => i.name.toLowerCase()).join(' ');
    if (dietaryPrefs.includes('low_sugar') && (pkt?.sugar_g > 10 || ingNames.includes('sugar') || ingNames.includes('glucose') || ingNames.includes('maltodextrin'))) {
      dietaryAlerts.push(`High Sugar Alert: ${pkt?.sugar_g}g sugar per packet (plus disguised sugars if flagged).`);
    }
    if (dietaryPrefs.includes('low_sodium') && (pkt?.sodium_mg ?? 0) > 400) {
      dietaryAlerts.push(`High Sodium Alert: ${pkt?.sodium_mg}mg sodium per packet.`);
    }
    if (dietaryPrefs.includes('no_palm_oil') && ingNames.includes('palm')) {
      dietaryAlerts.push('Contains Palm Oil / Palm Kernel Oil.');
    }
    if (dietaryPrefs.includes('no_artificial') && (ingNames.includes('sucralose') || ingNames.includes('aspartame') || ingNames.includes('acesulfame') || ingNames.includes('maltitol'))) {
      dietaryAlerts.push('Contains Artificial Sweeteners / Sugar Alcohols.');
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-white">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-stone-900">LabelLie</h1>
              <p className="text-[11px] font-medium text-stone-500">Food-Label Truth Auditor</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {health && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  health.gemini_configured
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {health.gemini_configured ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Gemini Vision Ready
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    API Key Required (.env)
                  </>
                )}
              </span>
            )}

            <nav className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setTab('audit')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === 'audit' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                <ScanLine className="h-3.5 w-3.5" />
                Audit
              </button>
              <button
                type="button"
                onClick={() => setTab('compare')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === 'compare' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Compare ({scans.length})
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {tab === 'audit' ? (
          <>
            <UploadPanel onAudit={handleAudit} loading={loading} />

            {/* Barcode Lookup */}
            <form
              onSubmit={(e) => handleBarcodeAudit(e)}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <Barcode className="h-5 w-5 text-stone-700" />
                <div>
                  <p className="text-sm font-bold text-stone-900">Barcode Lookup</p>
                  <p className="text-xs text-stone-500">Fetch live nutrition & ingredients from OpenFoodFacts</p>
                </div>
              </div>
              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <input
                  type="text"
                  inputMode="numeric"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Enter barcode (e.g. 3017620422003)"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none sm:w-56"
                />
                <button
                  type="submit"
                  disabled={!barcode.trim() || barcodeLoading}
                  className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
                >
                  {barcodeLoading ? 'Looking up...' : 'Audit Barcode'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBarcode('3017620422003');
                    handleBarcodeAudit(null, '3017620422003');
                  }}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  Try Nutella
                </button>
              </div>
            </form>

            {/* Dietary Profile */}
            <div className="no-print flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 mr-1">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Dietary Alerts:
              </span>
              {DIETARY_OPTIONS.map((opt) => {
                const active = dietaryPrefs.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => togglePref(opt.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {currentAudit && (
              <section className="space-y-5 pt-1">
                {dietaryAlerts.length > 0 && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-1">
                    <p className="font-bold">Personal Dietary Alerts:</p>
                    {dietaryAlerts.map((a, i) => (
                      <p key={i}>• {a}</p>
                    ))}
                  </div>
                )}

                <BsScoreGauge
                  score={currentAudit.bs_score}
                  productName={currentAudit.product_name}
                  verdictSummary={currentAudit.verdict_summary}
                  modelUsed={currentAudit.model_used}
                  onCopySummary={handleCopySummary}
                  copied={copied}
                />

                <ServingTrickCard servingTrick={currentAudit.serving_trick} />

                <ClaimsTable claims={currentAudit.claims_vs_reality} />

                <HiddenIngredientsList ingredients={currentAudit.hidden_ingredients} />
              </section>
            )}
          </>
        ) : (
          <CompareView
            scans={scans}
            onLoadScan={handleLoadScan}
            onDeleteScan={handleDeleteScan}
          />
        )}
      </main>
    </div>
  );
}
