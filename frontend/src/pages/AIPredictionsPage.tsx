import React, { useState, useEffect } from 'react';
import { 
  Sparkles, TrendingUp, AlertTriangle, ShieldAlert, 
  HelpCircle, Calculator, CheckCircle2, ArrowRight, Zap 
} from 'lucide-react';
import { aiApi, formatINR } from '../api/client';
import { SpendForecast, AnomalyItem, WhatIfResponse } from '../types';
import { CategoryBadge } from '../components/CategoryBadge';

export const AIPredictionsPage: React.FC = () => {
  const [forecast, setForecast] = useState<SpendForecast | null>(null);
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [loading, setLoading] = useState(true);

  // What-If Form State
  const [itemName, setItemName] = useState('Sony Noise-Cancelling Headphones');
  const [whatIfAmount, setWhatIfAmount] = useState('18500');
  const [whatIfCategory, setWhatIfCategory] = useState('Shopping');
  const [whatIfResult, setWhatIfResult] = useState<WhatIfResponse | null>(null);
  const [isSimulatingWhatIf, setIsSimulatingWhatIf] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [fRes, aRes] = await Promise.all([
          aiApi.getForecast(),
          aiApi.getAnomalies(),
        ]);
        setForecast(fRes.data);
        setAnomalies(aRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleWhatIfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName || !whatIfAmount) return;
    setIsSimulatingWhatIf(true);
    try {
      const res = await aiApi.whatIf({
        item_name: itemName,
        amount: parseFloat(whatIfAmount),
        category: whatIfCategory,
      });
      setWhatIfResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSimulatingWhatIf(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">AI Financial Predictions & Analytics</h2>
        <p className="text-xs text-slate-400">
          Machine learning velocity forecasting, spending anomaly detection, and What-If scenario simulations
        </p>
      </div>

      {/* Trajectory & Expense Forecasting Card */}
      {forecast && (
        <div className="glass-panel p-6 rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-slate-900/90 to-emerald-950/20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800 text-[10px] font-mono font-bold text-emerald-400">
                <Sparkles className="w-3 h-3" />
                <span>Velocity Forecast Model</span>
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">
                Projected Month-End Expenditure: {formatINR(forecast.predicted_month_end_total)}
              </h3>
            </div>
            <div className="text-right font-mono text-xs text-slate-400">
              <span>Day {forecast.days_elapsed} of {forecast.days_in_month}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
              <p className="text-[10px] text-slate-400 uppercase">Current Month-to-Date Spend</p>
              <p className="text-xl font-bold text-white">{formatINR(forecast.current_spent)}</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
              <p className="text-[10px] text-slate-400 uppercase">Estimated Daily Burn Rate</p>
              <p className="text-xl font-bold text-cyan-400">{formatINR(forecast.projected_daily_average)}/day</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
              <p className="text-[10px] text-slate-400 uppercase">90% Confidence Interval</p>
              <p className="text-xs font-semibold text-slate-200 mt-2">
                {formatINR(forecast.confidence_interval.lower)} — {formatINR(forecast.confidence_interval.upper)}
              </p>
            </div>
          </div>

          <div className={`p-4 rounded-2xl border text-xs leading-relaxed flex items-start gap-3 ${
            forecast.warning_flag
              ? 'bg-amber-950/40 border-amber-800/60 text-amber-200'
              : 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
          }`}>
            {forecast.warning_flag ? (
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <p className="font-medium">{forecast.message}</p>
          </div>
        </div>
      )}

      {/* What-If Spending Simulator */}
      <div className="glass-panel p-6 rounded-3xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">What-If Prospective Purchase Simulator</h3>
            <p className="text-xs text-slate-400">
              Evaluate the financial ramifications of an intended major expense before making the purchase
            </p>
          </div>
        </div>

        <form onSubmit={handleWhatIfSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-300 mb-1">Proposed Purchase</label>
            <input
              type="text"
              required
              placeholder="e.g. Flight to Goa or Electric Scooter"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Cost (₹)</label>
            <input
              type="number"
              required
              step="0.01"
              placeholder="15000"
              value={whatIfAmount}
              onChange={(e) => setWhatIfAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
            <select
              value={whatIfCategory}
              onChange={(e) => setWhatIfCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
            >
              <option value="Shopping">Shopping</option>
              <option value="Travel">Travel & Transportation</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Education">Education</option>
              <option value="Electronics">Electronics</option>
            </select>
          </div>

          <div className="sm:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={isSimulatingWhatIf}
              className="px-6 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-glow-blue transition flex items-center gap-2"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{isSimulatingWhatIf ? 'Computing Scenario...' : 'Run What-If Analysis'}</span>
            </button>
          </div>
        </form>

        {whatIfResult && (
          <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4 animate-scale-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                  Simulation Outcome
                </span>
                <h4 className="text-base font-bold text-white mt-1">
                  {whatIfResult.item_name} ({formatINR(whatIfResult.amount)})
                </h4>
              </div>

              <span
                className={`text-xs px-3 py-1 rounded-full font-mono font-bold uppercase ${
                  whatIfResult.impact_level === 'low'
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : whatIfResult.impact_level === 'medium'
                    ? 'bg-amber-950 text-amber-400 border border-amber-800'
                    : 'bg-rose-950 text-rose-400 border border-rose-800'
                }`}
              >
                {whatIfResult.impact_level} Impact
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                <p className="text-slate-400 text-[10px]">Current Balance</p>
                <p className="text-base font-bold text-white">{formatINR(whatIfResult.current_balance)}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                <p className="text-slate-400 text-[10px]">Balance After</p>
                <p className={`text-base font-bold ${whatIfResult.balance_after_purchase < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {formatINR(whatIfResult.balance_after_purchase)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                <p className="text-slate-400 text-[10px]">Budget Remaining</p>
                <p className="text-base font-bold text-white">{formatINR(whatIfResult.monthly_budget_remaining)}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                <p className="text-slate-400 text-[10px]">Budget After</p>
                <p className={`text-base font-bold ${whatIfResult.budget_after_purchase < 0 ? 'text-rose-400' : 'text-cyan-400'}`}>
                  {formatINR(whatIfResult.budget_after_purchase)}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
              <p className="font-semibold text-white mb-0.5">Recommendation:</p>
              <p>{whatIfResult.recommendation}</p>
            </div>
          </div>
        )}
      </div>

      {/* Spending Anomaly Detection Table */}
      <div className="glass-panel p-6 rounded-3xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Statistical Anomaly Detection</h3>
            <p className="text-xs text-slate-400">
              Unusual transactions deviating significantly from your historical category mean
            </p>
          </div>
        </div>

        {anomalies.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No statistical spending anomalies detected in your recent transaction history.
          </div>
        ) : (
          <div className="space-y-3">
            {anomalies.map((a, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-slate-900/60 border border-amber-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{a.description}</span>
                    <CategoryBadge category={a.category} />
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                      {a.deviation_factor}x Typical Mean
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px]">{a.reason}</p>
                </div>

                <div className="font-mono text-base font-bold text-rose-400 self-end sm:self-auto">
                  -{formatINR(a.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
