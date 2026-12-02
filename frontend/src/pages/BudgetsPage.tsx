import React, { useState, useEffect } from 'react';
import { 
  PieChart, Plus, Sparkles, AlertTriangle, 
  CheckCircle2, Trash2, ArrowRight, Check 
} from 'lucide-react';
import { budgetsApi, aiApi, formatINR } from '../api/client';
import { Budget } from '../types';
import { CategoryBadge } from '../components/CategoryBadge';
import { useSync } from '../context/SyncContext';

const CATEGORIES = [
  'Food & Dining', 'Groceries', 'Transportation', 'Shopping',
  'Bills & Utilities', 'Entertainment', 'Education', 'Healthcare', 'Subscriptions'
];

export const BudgetsPage: React.FC = () => {
  const { lastSyncTime, triggerSyncNotification } = useSync();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [limit, setLimit] = useState('');
  const [threshold, setThreshold] = useState('0.80');

  const fetchBudgetsAndRecs = async () => {
    try {
      const [bRes, rRes] = await Promise.all([
        budgetsApi.getBudgets(),
        aiApi.getBudgetRecommendations(),
      ]);
      setBudgets(bRes.data);
      setRecommendations(rRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgetsAndRecs();
  }, [lastSyncTime]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!limit) return;
    try {
      await budgetsApi.createOrUpdate({
        category,
        monthly_limit: parseFloat(limit),
        alert_threshold: parseFloat(threshold),
      });
      setShowModal(false);
      setLimit('');
      fetchBudgetsAndRecs();
      triggerSyncNotification(`Budget for ${category} saved!`, 'success');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAcceptRecommendation = async (rec: any) => {
    try {
      await budgetsApi.createOrUpdate({
        category: rec.category,
        monthly_limit: rec.recommended_limit,
        alert_threshold: 0.80,
      });
      fetchBudgetsAndRecs();
      triggerSyncNotification(`Accepted AI recommendation for ${rec.category}!`, 'success');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Remove this budget?')) return;
    try {
      await budgetsApi.deleteBudget(id);
      fetchBudgetsAndRecs();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Monthly Budgets</h2>
          <p className="text-xs text-slate-400">Set spending caps by category and receive automated threshold alerts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald transition flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Budget</span>
        </button>
      </div>

      {/* AI Smart Recommendations Panel */}
      {recommendations.length > 0 && (
        <div className="glass-panel p-6 rounded-3xl border border-cyan-500/20 bg-cyan-950/20 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Smart AI Budget Recommendations</h3>
              <p className="text-[11px] text-slate-400">
                Calculated using your past 60-day spending trends and essential vs discretionary allocation
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {recommendations.slice(0, 3).map((rec, idx) => (
              <div key={idx} className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between space-y-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white">{rec.category}</span>
                    <span className="font-mono text-xs font-bold text-cyan-400">
                      {formatINR(rec.recommended_limit)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{rec.rationale}</p>
                </div>

                <button
                  onClick={() => handleAcceptRecommendation(rec)}
                  className="w-full py-1.5 px-3 rounded-xl text-[11px] font-semibold bg-cyan-950/80 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-800/50 transition flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3 h-3" />
                  <span>Apply Limit ({formatINR(rec.recommended_limit)})</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Budget Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgets.map((b) => {
          const isExceeded = b.status === 'exceeded';
          const isWarning = b.status === 'warning';

          return (
            <div
              key={b.id}
              className={`p-6 rounded-3xl glass-panel relative overflow-hidden transition-all duration-200 ${
                isExceeded ? 'border-rose-500/40' : isWarning ? 'border-amber-500/40' : 'border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <CategoryBadge category={b.category} />
                  <p className="text-[11px] text-slate-400 mt-2 font-mono">Limit: {formatINR(b.monthly_limit)}</p>
                </div>
                <button
                  onClick={() => handleDelete(b.id)}
                  title="Remove Budget"
                  className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-950/20 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="my-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-white">{formatINR(b.spent_amount)} spent</span>
                  <span
                    className={`font-bold ${
                      isExceeded ? 'text-rose-400' : isWarning ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {b.percentage_used}%
                  </span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isExceeded
                        ? 'bg-rose-500'
                        : isWarning
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, b.percentage_used)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-800 text-slate-400">
                <span>Remaining: <strong className="text-slate-200 font-mono">{formatINR(b.remaining_amount)}</strong></span>
                <span className="text-[10px] uppercase font-bold tracking-wider">
                  {isExceeded ? (
                    <span className="text-rose-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Exceeded
                    </span>
                  ) : isWarning ? (
                    <span className="text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Warning
                    </span>
                  ) : (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> On Track
                    </span>
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-slate-800 shadow-2xl space-y-5 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">Create Category Budget</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Expense Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Monthly Spending Limit (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="8000.00"
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Alert Threshold</label>
                <select
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                >
                  <option value="0.70">70% of limit</option>
                  <option value="0.80">80% of limit (Recommended)</option>
                  <option value="0.90">90% of limit</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition shadow-glow-emerald"
                >
                  Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
