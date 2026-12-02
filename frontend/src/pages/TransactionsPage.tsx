import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Plus, ArrowDownLeft, ArrowUpRight, 
  Trash2, RefreshCw, CheckCircle2, AlertCircle, Edit2 
} from 'lucide-react';
import { transactionsApi, accountsApi, formatINR } from '../api/client';
import { Transaction, Account } from '../types';
import { CategoryBadge } from '../components/CategoryBadge';
import { useSync } from '../context/SyncContext';

const CATEGORIES = [
  'Food & Dining', 'Groceries', 'Transportation', 'Shopping',
  'Bills & Utilities', 'Entertainment', 'Education', 'Healthcare',
  'Rent', 'Income', 'Savings & Investments', 'Subscriptions', 'Other'
];

export const TransactionsPage: React.FC = () => {
  const { lastSyncTime } = useSync();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedAccount, setSelectedAccount] = useState('');

  // Manual Tx Modal
  const [showModal, setShowModal] = useState(false);
  const [accId, setAccId] = useState<number | ''>('');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('debit');
  const [manualCat, setManualCat] = useState('');

  // Inline Category Editing
  const [editingTxId, setEditingTxId] = useState<number | null>(null);
  const [newCatVal, setNewCatVal] = useState('');

  const fetchTransactions = async () => {
    try {
      const res = await transactionsApi.getTransactions({
        search: search || undefined,
        category: selectedCategory || undefined,
        type: selectedType || undefined,
        account_id: selectedAccount ? parseInt(selectedAccount) : undefined,
      });
      setTransactions(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const res = await accountsApi.getAccounts();
      setAccounts(res.data);
      if (res.data.length > 0 && !accId) {
        setAccId(res.data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTransactions();
    fetchAccounts();
  }, [search, selectedCategory, selectedType, selectedAccount, lastSyncTime]);

  const handleCreateTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accId || !desc || !amount) return;

    try {
      await transactionsApi.createTransaction({
        account_id: accId,
        description: desc,
        amount: parseFloat(amount),
        type: type,
        category: manualCat || undefined, // auto-classified if empty!
      });
      setShowModal(false);
      setDesc('');
      setAmount('');
      setManualCat('');
      fetchTransactions();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateCategory = async (txId: number, category: string) => {
    try {
      await transactionsApi.updateCategory(txId, category);
      setEditingTxId(null);
      fetchTransactions();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this transaction and restore account balance?')) return;
    try {
      await transactionsApi.deleteTransaction(id);
      fetchTransactions();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Transactions Ledger</h2>
          <p className="text-xs text-slate-400">All synchronized bank debits, credits, and AI classifications</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald transition flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Manual Expense</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-panel p-4 rounded-2xl flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by merchant, note, or narration..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl glass-input text-xs text-white"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 rounded-xl glass-input text-xs text-white bg-slate-900"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="px-3 py-2 rounded-xl glass-input text-xs text-white bg-slate-900"
        >
          <option value="">All Types</option>
          <option value="debit">Debit (Expenses)</option>
          <option value="credit">Credit (Incomes)</option>
        </select>

        <select
          value={selectedAccount}
          onChange={(e) => setSelectedAccount(e.target.value)}
          className="px-3 py-2 rounded-xl glass-input text-xs text-white bg-slate-900"
        >
          <option value="">All Accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id.toString()}>{a.bank_name} ({a.account_number_masked})</option>
          ))}
        </select>

        {(search || selectedCategory || selectedType || selectedAccount) && (
          <button
            onClick={() => {
              setSearch('');
              setSelectedCategory('');
              setSelectedType('');
              setSelectedAccount('');
            }}
            className="text-xs text-slate-400 hover:text-white px-2 py-1"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Transactions Table */}
      <div className="glass-panel rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/40">
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-4 font-semibold">Description</th>
                <th className="py-3.5 px-4 font-semibold">Category (AI / Verified)</th>
                <th className="py-3.5 px-4 font-semibold">Account</th>
                <th className="py-3.5 px-4 font-semibold text-right">Amount</th>
                <th className="py-3.5 px-4 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No transactions match your query.
                  </td>
                </tr>
              ) : (
                transactions.map((t) => {
                  const isDebit = t.type === 'debit';
                  const isEditing = editingTxId === t.id;
                  const acc = accounts.find((a) => a.id === t.account_id);

                  return (
                    <tr key={t.id} className="hover:bg-slate-900/40 transition">
                      <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                        {new Date(t.date).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>

                      <td className="py-3 px-4 text-slate-200">
                        <span className="font-semibold">{t.description}</span>
                        {t.bank_transaction_id && (
                          <span className="block text-[10px] font-mono text-cyan-400/80">
                            Sim Ref: {t.bank_transaction_id}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={newCatVal}
                              onChange={(e) => setNewCatVal(e.target.value)}
                              className="px-2 py-1 rounded-lg glass-input text-xs text-white bg-slate-900"
                            >
                              {CATEGORIES.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </select>
                            <button
                              onClick={() => handleUpdateCategory(t.id, newCatVal)}
                              className="p-1 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
                              title="Save Correction"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingTxId(null)}
                              className="p-1 rounded text-slate-400 hover:text-white"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <CategoryBadge
                              category={t.category}
                              confidence={t.confidence_score}
                              showConfidence={t.is_categorized_by_ai}
                            />
                            <button
                              onClick={() => {
                                setEditingTxId(t.id);
                                setNewCatVal(t.category);
                              }}
                              title="Correct Category (Teaches AI Model)"
                              className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-cyan-400 transition"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-400 text-[11px]">
                        {acc ? `${acc.bank_name} (${acc.account_number_masked})` : 'Primary'}
                      </td>

                      <td className={`py-3 px-4 text-right font-mono font-bold ${isDebit ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {isDebit ? '-' : '+'}{formatINR(t.amount)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleDelete(t.id)}
                          title="Delete transaction"
                          className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-950/20 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Transaction Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-slate-800 shadow-2xl space-y-5 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">Record Manual Transaction</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateTx} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Account</label>
                <select
                  value={accId}
                  onChange={(e) => setAccId(parseInt(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.bank_name} - {a.account_name} ({formatINR(a.balance)})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Description / Merchant</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Star Supermarket or Swiggy"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="450.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                  >
                    <option value="debit">Debit (Expense)</option>
                    <option value="credit">Credit (Income)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Category (Leave blank for Automatic AI Categorization)
                </label>
                <select
                  value={manualCat}
                  onChange={(e) => setManualCat(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                >
                  <option value="">🤖 Auto-Detect using FinMate AI Model</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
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
                  Save Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
