import React, { useState, useEffect } from 'react';
import { 
  Target, Plus, PiggyBank, Calendar, 
  CheckCircle2, AlertCircle, ArrowUpRight, Trash2, Coins 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { savingsApi, accountsApi, formatINR } from '../api/client';
import { SavingsGoal, Account } from '../types';
import { useSync } from '../context/SyncContext';

export const SavingsGoalsPage: React.FC = () => {
  const { triggerSyncNotification } = useSync();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('2027-04-30');
  const [category, setCategory] = useState('Emergency Fund');

  // Deposit Modal
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositAccountId, setDepositAccountId] = useState<number | ''>('');

  const fetchGoals = async () => {
    try {
      const [gRes, aRes] = await Promise.all([
        savingsApi.getGoals(),
        accountsApi.getAccounts(),
      ]);
      setGoals(gRes.data);
      setAccounts(aRes.data);
      if (aRes.data.length > 0 && !depositAccountId) {
        setDepositAccountId(aRes.data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !targetAmount) return;

    try {
      await savingsApi.createGoal({
        title,
        target_amount: parseFloat(targetAmount),
        current_amount: parseFloat(currentAmount) || 0,
        target_date: targetDate,
        category,
      });
      setShowCreateModal(false);
      setTitle('');
      setTargetAmount('');
      setCurrentAmount('0');
      fetchGoals();
      triggerSyncNotification(`Savings goal "${title}" established!`, 'success');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal || !depositAmount) return;

    try {
      const amt = parseFloat(depositAmount);
      const res = await savingsApi.deposit(selectedGoal.id, {
        amount: amt,
        account_id: depositAccountId ? Number(depositAccountId) : undefined,
      });

      setShowDepositModal(false);
      setDepositAmount('');
      fetchGoals();

      // Check if newly achieved -> launch confetti!
      if (res.data.status === 'achieved') {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 },
        });
        triggerSyncNotification(`🎉 Congratulations! You achieved your savings goal: "${selectedGoal.title}"!`, 'success');
      } else {
        triggerSyncNotification(`Deposited ${formatINR(amt)} towards ${selectedGoal.title}!`, 'success');
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Deposit failed');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Remove this savings goal?')) return;
    try {
      await savingsApi.deleteGoal(id);
      fetchGoals();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Savings Goals</h2>
          <p className="text-xs text-slate-400">Track milestones, required monthly savings pace, and feasibility</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald transition flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals.map((goal) => {
          const isAchieved = goal.status === 'achieved';

          return (
            <div
              key={goal.id}
              className={`p-6 rounded-3xl glass-panel relative overflow-hidden transition group ${
                isAchieved ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-400">
                    {goal.category}
                  </span>
                  <h3 className="text-lg font-bold text-white pt-1">{goal.title}</h3>
                </div>
                <button
                  onClick={() => handleDelete(goal.id)}
                  title="Remove Goal"
                  className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-950/20 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Progress Circle & Metrics */}
              <div className="my-6 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-white font-bold">{formatINR(goal.current_amount)} saved</span>
                  <span className="text-emerald-400 font-bold">{goal.progress_percentage}%</span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, goal.progress_percentage)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Target: {formatINR(goal.target_amount)}</span>
                  <span>Due: {goal.target_date}</span>
                </div>
              </div>

              {/* Calculated Monthly Requirement */}
              <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs mb-5">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Required Monthly Pace</p>
                  <p className="font-mono font-bold text-cyan-300">
                    {formatINR(goal.monthly_required_savings)}/mo
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {goal.months_remaining} mo remaining
                </span>
              </div>

              {/* Action Button */}
              <button
                onClick={() => {
                  setSelectedGoal(goal);
                  setShowDepositModal(true);
                }}
                disabled={isAchieved}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-950 bg-emerald-500 hover:bg-emerald-400 shadow-glow-emerald transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Coins className="w-4 h-4" />
                <span>{isAchieved ? 'Goal Fully Achieved! 🎉' : 'Deposit Funds'}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-slate-800 shadow-2xl space-y-5 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">Create Savings Goal</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Goal Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., MacBook Pro or Emergency Fund"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Target Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="100000.00"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Initial Saved (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Target Date</label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                  >
                    <option value="Emergency Fund">Emergency Fund</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Travel">Travel & Vacation</option>
                    <option value="Education">Education</option>
                    <option value="Investment">Investment</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition shadow-glow-emerald"
                >
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deposit Funds Modal */}
      {showDepositModal && selectedGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-slate-800 shadow-2xl space-y-5 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">Deposit to {selectedGoal.title}</h3>
              <button onClick={() => setShowDepositModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Deposit Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="5000.00"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Deduct from Account</label>
                <select
                  value={depositAccountId}
                  onChange={(e) => setDepositAccountId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.bank_name} ({formatINR(a.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowDepositModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition shadow-glow-emerald"
                >
                  Confirm Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
