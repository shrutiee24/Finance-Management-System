import React, { useState, useEffect } from 'react';
import { 
  BarChart3, TrendingUp, TrendingDown, Calendar, 
  PieChart as PieIcon, ArrowRight, ShieldCheck 
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, 
  Tooltip, Legend, CartesianGrid 
} from 'recharts';
import { aiApi, dashboardApi, formatINR } from '../api/client';
import { SpendTrendItem, CategoryDistribution } from '../types';

export const SpendingAnalyticsPage: React.FC = () => {
  const [trends, setTrends] = useState<SpendTrendItem[]>([]);
  const [categories, setCategories] = useState<CategoryDistribution[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tRes, dRes] = await Promise.all([
          aiApi.getTrends(6),
          dashboardApi.getSummary(),
        ]);
        setTrends(tRes.data);
        setCategories(dRes.data.category_distribution);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Spending Analytics & Cashflow Dynamics</h2>
        <p className="text-xs text-slate-400">Statistical examination of your income, expense velocity, and capital retention</p>
      </div>

      {/* Main Bar Chart: Income vs Expense vs Net Savings */}
      <div className="glass-panel p-6 rounded-3xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Monthly Inflows & Outflows</h3>
            <p className="text-xs text-slate-400">Comparative breakdown over the past 6 billing cycles</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded bg-emerald-400" /> Income
            </span>
            <span className="flex items-center gap-1.5 text-rose-400">
              <span className="w-2.5 h-2.5 rounded bg-rose-400" /> Expenses
            </span>
            <span className="flex items-center gap-1.5 text-cyan-400">
              <span className="w-2.5 h-2.5 rounded bg-cyan-400" /> Savings
            </span>
          </div>
        </div>

        <div className="h-[320px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trends} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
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
              <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="savings" fill="#06B6D4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Breakdown Table */}
      <div className="glass-panel p-6 rounded-3xl space-y-4">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight">Category Expenditure Breakdown</h3>
          <p className="text-xs text-slate-400">Proportional spending distribution across active categories</p>
        </div>

        <div className="space-y-3 pt-2">
          {categories.map((c, idx) => (
            <div key={idx} className="space-y-1.5 p-3.5 rounded-2xl bg-slate-900/50 border border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">{c.category}</span>
                <div className="flex items-center gap-3 font-mono">
                  <span className="text-slate-200 font-bold">{formatINR(c.amount)}</span>
                  <span className="text-slate-400 font-semibold w-10 text-right">{c.percentage}%</span>
                </div>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                  style={{ width: `${Math.min(100, c.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
