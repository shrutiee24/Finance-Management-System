import React, { useState, useEffect } from 'react';
import { 
  Wallet, ArrowDownLeft, ArrowUpRight, PiggyBank, 
  Percent, PieChart as PieIcon, Sparkles, TrendingUp, 
  Calendar, RefreshCw, Zap, ArrowRight, ShieldAlert 
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  Tooltip, PieChart, Pie, Cell, Legend 
} from 'recharts';
import { dashboardApi, formatINR } from '../api/client';
import { DashboardSummary } from '../types';
import { MetricCard } from '../components/MetricCard';
import { CategoryBadge } from '../components/CategoryBadge';
import { useSync } from '../context/SyncContext';
import { Link } from 'react-router-dom';

const DONUT_COLORS = [
  '#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', 
  '#EC4899', '#06B6D4', '#6366F1', '#F43F5E'
];

export const DashboardPage: React.FC = () => {
  const { isSyncing, syncAllAccounts, lastSyncTime } = useSync();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = async () => {
    try {
      const res = await dashboardApi.getSummary();
      setSummary(res.data);
    } catch (err) {
      console.error('Failed to load dashboard summary', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [lastSyncTime]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
          <p className="text-sm font-medium text-slate-400">Loading your financial dashboard...</p>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="p-8 text-center glass-panel rounded-2xl max-w-lg mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-amber-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white mb-1">No Financial Data Available</h3>
        <p className="text-xs text-slate-400 mb-4">Please connect a bank account or trigger the simulator.</p>
        <button
          onClick={syncAllAccounts}
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-bold transition"
        >
          Sync Bank Data
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner / Welcome & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-6 rounded-3xl relative overflow-hidden">
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-800/40 text-[11px] font-medium text-emerald-400 mb-1">
            <Sparkles className="w-3 h-3" />
            <span>Autonomous AI Ledger & Synchronization Active</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Financial Overview</h2>
          <p className="text-xs text-slate-400">
            Real-time balance tracking, expense prediction, and automated bank sync
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <Link
            to="/simulator"
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-glow-blue transition flex items-center gap-2"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Simulate Payment</span>
          </Link>
          <Link
            to="/import"
            className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition"
          >
            Import CSV
          </Link>
        </div>
      </div>

      {/* KPI Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <MetricCard
          title="Total Balance"
          value={formatINR(summary.total_balance)}
          subtitle={`${summary.connected_demo_accounts} accounts connected`}
          icon={Wallet}
          accentColor="emerald"
        />
        <MetricCard
          title="Monthly Income"
          value={formatINR(summary.monthly_income)}
          subtitle="Total inflows"
          icon={ArrowDownLeft}
          accentColor="blue"
        />
        <MetricCard
          title="Monthly Expenses"
          value={formatINR(summary.monthly_expenses)}
          subtitle="Total outflows"
          icon={ArrowUpRight}
          accentColor="rose"
        />
        <MetricCard
          title="Net Savings"
          value={formatINR(summary.monthly_savings)}
          subtitle="Retained cash"
          icon={PiggyBank}
          accentColor="purple"
        />
        <MetricCard
          title="Savings Rate"
          value={`${summary.savings_rate}%`}
          subtitle="Of monthly income"
          icon={Percent}
          accentColor="emerald"
        />
        <MetricCard
          title="Budget Usage"
          value={`${summary.budget_usage_pct}%`}
          subtitle={`Limit: ${formatINR(summary.total_budget_limit)}`}
          icon={PieIcon}
          accentColor={summary.budget_usage_pct > 90 ? 'rose' : 'amber'}
        />
      </div>

      {/* Dynamic AI Insights Cards */}
      {summary.ai_insights && summary.ai_insights.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {summary.ai_insights.map((insight, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl border backdrop-blur-md flex items-start gap-3.5 ${
                insight.type === 'positive'
                  ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-300'
                  : insight.type === 'warning'
                  ? 'bg-amber-950/40 border-amber-800/40 text-amber-300'
                  : insight.type === 'danger'
                  ? 'bg-rose-950/40 border-rose-800/40 text-rose-300'
                  : 'bg-cyan-950/40 border-cyan-800/40 text-cyan-300'
              }`}
            >
              <div className="p-2 rounded-xl bg-slate-900/60 border border-white/5 shrink-0">
                <Sparkles className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider">{insight.title}</h4>
                <p className="text-xs leading-relaxed text-slate-300">{insight.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Visualizations: Cashflow Trend & Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Cashflow Area Chart */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Income vs Expenses Trend</h3>
              <p className="text-xs text-slate-400">Monthly historical cashflow comparison</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Income
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Expenses
              </span>
            </div>
          </div>

          <div className="h-[280px] w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.spending_trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="period" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(val) => `₹${val / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                  formatter={(val: any) => formatINR(val)}
                />
                <Area type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#incomeGrad)" />
                <Area type="monotone" dataKey="expense" stroke="#F43F5E" strokeWidth={2} fillOpacity={1} fill="url(#expenseGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Expense Donut Chart */}
        <div className="glass-panel p-6 rounded-3xl space-y-4">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Expense Distribution</h3>
            <p className="text-xs text-slate-400">Current month spending by category</p>
          </div>

          {summary.category_distribution.length > 0 ? (
            <div className="h-[280px] w-full flex flex-col items-center justify-center">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={summary.category_distribution}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {summary.category_distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                    formatter={(val: any) => formatINR(val)}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1 w-full mt-2 overflow-y-auto max-h-[85px] text-xs">
                {summary.category_distribution.slice(0, 4).map((cat, idx) => (
                  <div key={idx} className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1.5 truncate text-slate-300">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                      />
                      <span className="truncate">{cat.category}</span>
                    </span>
                    <span className="font-semibold text-slate-400">{cat.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-xs text-slate-500">
              No expenses recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Lower Row: Recent Transactions Table & Goals Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions (2 cols) */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Recent Transactions</h3>
              <p className="text-xs text-slate-400">Live ledger with AI category classification</p>
            </div>
            <Link
              to="/transactions"
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Description</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {summary.recent_transactions.map((tx) => {
                  const isDebit = tx.type === 'debit';
                  return (
                    <tr key={tx.id} className="hover:bg-slate-900/40 transition">
                      <td className="py-3 text-slate-400 font-mono text-[11px]">
                        {new Date(tx.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                      </td>
                      <td className="py-3 font-medium text-slate-200">
                        <span className="truncate block max-w-[220px]">{tx.description}</span>
                      </td>
                      <td className="py-3">
                        <CategoryBadge
                          category={tx.category}
                          confidence={tx.confidence_score}
                          showConfidence={tx.is_categorized_by_ai}
                        />
                      </td>
                      <td className={`py-3 text-right font-semibold font-mono ${isDebit ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {isDebit ? '-' : '+'}{formatINR(tx.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Savings Goals & Recurring Snapshot (1 col) */}
        <div className="space-y-6">
          {/* Savings Goals Widget */}
          <div className="glass-panel p-6 rounded-3xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">Savings Goals</h3>
                <p className="text-xs text-slate-400">Target milestones</p>
              </div>
              <Link to="/savings" className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold">
                Manage
              </Link>
            </div>

            <div className="space-y-3.5">
              {summary.savings_goals.slice(0, 3).map((goal) => (
                <div key={goal.id} className="space-y-1.5 p-3 rounded-2xl bg-slate-900/50 border border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{goal.title}</span>
                    <span className="text-emerald-400 font-mono font-semibold">{goal.progress_percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                      style={{ width: `${Math.min(100, goal.progress_percentage)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>{formatINR(goal.current_amount)}</span>
                    <span>Target: {formatINR(goal.target_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Bills Snapshot */}
          <div className="glass-panel p-6 rounded-3xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">Upcoming Bills</h3>
                <p className="text-xs text-slate-400">Recurring commitments</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {summary.recurring_payments.slice(0, 3).map((rec) => (
                <div key={rec.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/40 border border-slate-800/80 text-xs">
                  <div>
                    <p className="font-semibold text-slate-200">{rec.title}</p>
                    <p className="text-[10px] text-slate-400">Due {new Date(rec.next_due_date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <span className="font-mono font-bold text-slate-200">{formatINR(rec.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
