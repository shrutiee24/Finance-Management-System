import React, { useState, useEffect } from 'react';
import { 
  Wallet, Plus, RefreshCw, Radio, 
  Trash2, Building, ShieldCheck, CheckCircle2 
} from 'lucide-react';
import { accountsApi, syncApi, formatINR } from '../api/client';
import { Account } from '../types';
import { useSync } from '../context/SyncContext';

export const AccountsPage: React.FC = () => {
  const { syncAllAccounts, isSyncing } = useSync();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [accountName, setAccountName] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountType, setAccountType] = useState('Savings');
  const [balance, setBalance] = useState('');
  const [bankAccountId, setBankAccountId] = useState('SIM-HDFC-202');

  const fetchAccounts = async () => {
    try {
      const res = await accountsApi.getAccounts();
      setAccounts(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await accountsApi.createAccount({
        account_name: accountName,
        bank_name: bankName,
        account_number_masked: `•••• ${Math.floor(1000 + Math.random() * 9000)}`,
        account_type: accountType,
        balance: parseFloat(balance) || 0,
        currency: 'INR',
        is_synced: true,
        sync_source: 'simulated',
        bank_account_id: bankAccountId,
      });
      setShowModal(false);
      setAccountName('');
      setBalance('');
      fetchAccounts();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to disconnect this account?')) return;
    try {
      await accountsApi.deleteAccount(id);
      fetchAccounts();
    } catch (err) {
      console.error(err);
    }
  };

  const getBankGradient = (bank: string) => {
    if (bank.includes('HDFC')) {
      return 'from-blue-900 via-indigo-900 to-slate-900 border-blue-500/30';
    } else if (bank.includes('SBI')) {
      return 'from-cyan-900 via-teal-900 to-slate-900 border-cyan-500/30';
    } else if (bank.includes('ICICI')) {
      return 'from-rose-900 via-orange-950 to-slate-900 border-rose-500/30';
    }
    return 'from-slate-900 to-slate-950 border-slate-700';
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Connected Accounts</h2>
          <p className="text-xs text-slate-400">Manage your synced bank accounts and debit/credit cards</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={syncAllAccounts}
            disabled={isSyncing}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Sync All</span>
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Connect Account</span>
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className={`p-6 rounded-3xl bg-gradient-to-br ${getBankGradient(acc.bank_name)} border shadow-xl relative overflow-hidden group`}
          >
            {/* Holographic Chip & Bank Name */}
            <div className="flex items-start justify-between relative z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center">
                  <Building className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white tracking-wide">{acc.bank_name}</h4>
                  <p className="text-[10px] text-slate-300 uppercase tracking-widest">{acc.account_type}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-[10px] font-medium text-emerald-400">
                <Radio className="w-2.5 h-2.5 animate-pulse" />
                <span>Sim Synced</span>
              </div>
            </div>

            {/* Sim Chip Icon */}
            <div className="my-6 w-11 h-8 rounded-lg bg-gradient-to-r from-amber-400 to-amber-200 shadow-inner flex items-center justify-center opacity-85">
              <div className="w-8 h-5 border border-amber-800/40 rounded grid grid-cols-2 gap-0.5" />
            </div>

            {/* Masked Card Number */}
            <div className="font-mono text-base tracking-widest text-slate-200 mb-4">
              {acc.account_number_masked}
            </div>

            {/* Balance & Actions */}
            <div className="flex items-end justify-between border-t border-white/10 pt-4">
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Live Available Balance</p>
                <p className="text-xl font-bold font-mono text-white">{formatINR(acc.balance)}</p>
              </div>
              <button
                onClick={() => handleDelete(acc.id)}
                title="Disconnect Account"
                className="text-slate-400 hover:text-rose-400 p-2 rounded-xl hover:bg-white/10 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Connect Account Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-slate-800 shadow-2xl space-y-5 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">Connect Financial Account</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Account Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Primary Salary Account"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Bank Name</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm text-white bg-slate-900"
                  >
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="State Bank of India">State Bank of India</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Kotak Mahindra">Kotak Mahindra</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Account Type</label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm text-white bg-slate-900"
                  >
                    <option value="Savings">Savings</option>
                    <option value="Checking">Checking / Current</option>
                    <option value="Credit Card">Credit Card</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Starting Balance (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="50000.00"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Link to Simulated Bank Account ID
                </label>
                <select
                  value={bankAccountId}
                  onChange={(e) => setBankAccountId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm text-white bg-slate-900 font-mono"
                >
                  <option value="SIM-HDFC-202">SIM-HDFC-202 (Salary Demo)</option>
                  <option value="SIM-SBI-101">SIM-SBI-101 (Student Savings)</option>
                  <option value="SIM-ICICI-303">SIM-ICICI-303 (Amazon Pay Card)</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Transactions triggered in the Banking Simulator for this ID will auto-sync here.
                </p>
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
                  Add Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
