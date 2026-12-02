import React, { useState, useEffect } from 'react';
import { 
  Cpu, Zap, Send, ArrowDownLeft, ArrowUpRight, 
  RotateCcw, CheckCircle2, ShieldCheck, AlertCircle, RefreshCw 
} from 'lucide-react';
import { simulatorApi, formatINR } from '../api/client';
import { BankAccountSim, BankTransactionSim } from '../types';
import { useSync } from '../context/SyncContext';

const PRESET_TRANSACTIONS = [
  { name: 'Swiggy Dinner', desc: 'UPI-Swiggy-Bangalore-981', amount: 480, type: 'debit', mode: 'UPI' },
  { name: 'Uber Ride', desc: 'UBER TRIP INDIRANAGAR', amount: 340, type: 'debit', mode: 'UPI' },
  { name: 'Blinkit Mart', desc: 'BLINKIT 10MIN GROCERY', amount: 920, type: 'debit', mode: 'UPI' },
  { name: 'BESCOM Electricity', desc: 'BESCOM ELECTRICITY BILL', amount: 1850, type: 'debit', mode: 'NetBanking' },
  { name: 'College Canteen', desc: 'COLLEGE CANTEEN LUNCH', amount: 160, type: 'debit', mode: 'UPI' },
  { name: 'Infosys Salary', desc: 'INFOSYS MONTHLY PAYROLL', amount: 72000, type: 'credit', mode: 'NEFT' },
];

export const SimulatorPage: React.FC = () => {
  const { triggerSyncNotification, syncAllAccounts } = useSync();
  const [accounts, setAccounts] = useState<BankAccountSim[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('SIM-HDFC-202');
  const [transactions, setTransactions] = useState<BankTransactionSim[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Custom Form
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [txType, setTxType] = useState<'debit' | 'credit'>('debit');
  const [paymentMode, setPaymentMode] = useState('UPI');

  const fetchSimulatorData = async () => {
    try {
      const accRes = await simulatorApi.getAccounts();
      setAccounts(accRes.data);
      if (accRes.data.length > 0 && !selectedAccount) {
        setSelectedAccount(accRes.data[0].id);
      }
      if (selectedAccount) {
        const txRes = await simulatorApi.getTransactions(selectedAccount);
        setTransactions(txRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSimulatorData();
  }, [selectedAccount]);

  const handleSimulate = async (desc: string, amt: number, type: 'debit' | 'credit', mode: string) => {
    if (!selectedAccount || amt <= 0) return;
    setIsSimulating(true);
    setStatusMessage(null);

    try {
      const res = await simulatorApi.simulateTransaction({
        bank_account_id: selectedAccount,
        amount: amt,
        type: type,
        description: desc,
        payment_mode: mode,
      });

      const tx = res.data.transaction;
      setStatusMessage(`Transaction simulated! ID: ${tx.id} | Ref: ${tx.reference_number}`);
      
      // Auto-trigger FinMate sync & notify
      await syncAllAccounts();
      triggerSyncNotification(
        `⚡ Simulated ${type === 'debit' ? 'payment' : 'deposit'} of ${formatINR(amt)} at "${desc}" synced to FinMate AI!`,
        'success'
      );

      // Refresh bank transactions & accounts
      fetchSimulatorData();
    } catch (err: any) {
      setStatusMessage(err.response?.data?.detail || 'Simulation failed');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !amount) return;
    handleSimulate(description.trim(), parseFloat(amount), txType, paymentMode);
    setDescription('');
    setAmount('');
  };

  const handleReset = async () => {
    if (!confirm('Reset simulated bank accounts to original balances?')) return;
    try {
      await simulatorApi.reset();
      fetchSimulatorData();
      triggerSyncNotification('Simulated bank accounts reset successfully.', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const currentAcc = accounts.find((a) => a.id === selectedAccount);

  return (
    <div className="space-y-8 pb-12">
      {/* Banner */}
      <div className="glass-panel p-6 rounded-3xl border border-cyan-500/20 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/80 border border-cyan-800/60 text-[11px] font-semibold text-cyan-300">
              <Cpu className="w-3.5 h-3.5" />
              <span>Simulated Core Banking Service (Port 8001)</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Banking Simulator & Webhook Dispatcher</h2>
            <p className="text-xs text-slate-400 max-w-2xl">
              Fictional banking backend generating synthetic transactions. Simulated debits/credits trigger instant webhook synchronization and incremental polling into FinMate.
            </p>
          </div>
          <button
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition flex items-center gap-2 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Bank</span>
          </button>
        </div>
      </div>

      {/* Account Selector & Live Bank Balance Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-3xl space-y-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
            Select Fictional Account
          </label>
          <div className="space-y-2">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => setSelectedAccount(acc.id)}
                className={`w-full p-3.5 rounded-2xl border text-left transition flex items-center justify-between ${
                  selectedAccount === acc.id
                    ? 'bg-cyan-950/60 border-cyan-500/50 text-white shadow-glow-blue'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <div>
                  <p className="text-xs font-bold">{acc.bank_name}</p>
                  <p className="text-[10px] font-mono opacity-80">{acc.account_number_masked} ({acc.id})</p>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-400">{formatINR(acc.balance)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Bank Balance Display */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl flex flex-col justify-between border-cyan-800/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">
                Fictional Bank Balance ({currentAcc?.bank_name || 'Bank'})
              </p>
              <h3 className="text-3xl font-extrabold font-mono text-white mt-1">
                {formatINR(currentAcc?.balance || 0)}
              </h3>
            </div>
            <div className="p-3 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-6 p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Account Holder: <strong className="text-slate-200">{currentAcc?.account_holder_name}</strong></span>
            <span>Overdraft: <strong className="text-slate-200">{currentAcc?.overdraft_allowed ? `Allowed (₹${currentAcc.overdraft_limit})` : 'Disallowed'}</strong></span>
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> Webhook Connected
            </span>
          </div>
        </div>
      </div>

      {/* Preset Buttons & Custom Simulation Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Demo Presets */}
        <div className="glass-panel p-6 rounded-3xl space-y-4">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">1-Click Demonstration Presets</h3>
            <p className="text-xs text-slate-400">Trigger standard Indian payments to demonstrate auto-categorization</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {PRESET_TRANSACTIONS.map((p, idx) => (
              <button
                key={idx}
                disabled={isSimulating}
                onClick={() => handleSimulate(p.desc, p.amount, p.type as any, p.mode)}
                className="p-3 rounded-2xl bg-slate-900/70 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 transition text-left space-y-1 group disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200 group-hover:text-cyan-400 transition">
                    {p.name}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${p.type === 'debit' ? 'bg-rose-950 text-rose-400' : 'bg-emerald-950 text-emerald-400'}`}>
                    {p.type}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>{formatINR(p.amount)}</span>
                  <span>{p.mode}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Transaction Simulation Form */}
        <div className="glass-panel p-6 rounded-3xl space-y-4">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Custom Transaction Simulator</h3>
            <p className="text-xs text-slate-400">Enter custom merchant and amount to test real-time classification</p>
          </div>

          <form onSubmit={handleCustomSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Payment Narration / Merchant</label>
              <input
                type="text"
                required
                placeholder="e.g., UPI-ZEPTO-GROCERY-MUMBAI"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="350.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Type</label>
                <select
                  value={txType}
                  onChange={(e: any) => setTxType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                >
                  <option value="debit">Debit (Payment)</option>
                  <option value="credit">Credit (Deposit)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
                >
                  <option value="UPI">UPI</option>
                  <option value="POS">Card POS</option>
                  <option value="IMPS">IMPS</option>
                  <option value="NEFT">NEFT</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSimulating}
              className="w-full mt-2 py-3 px-4 rounded-xl font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 shadow-glow-blue transition flex items-center justify-center gap-2 text-xs disabled:opacity-50"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{isSimulating ? 'Processing Transaction & Webhook...' : 'Simulate & Auto-Sync'}</span>
            </button>
          </form>

          {statusMessage && (
            <p className="text-xs text-emerald-400 font-mono text-center">{statusMessage}</p>
          )}
        </div>
      </div>

      {/* Simulator Bank Ledger */}
      <div className="glass-panel p-6 rounded-3xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Simulated Bank Transactions Ledger</h3>
            <p className="text-xs text-slate-400">Raw records stored in the independent banking database</p>
          </div>
          <button
            onClick={fetchSimulatorData}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-3 font-semibold">Tx ID</th>
                <th className="pb-3 font-semibold">Reference</th>
                <th className="pb-3 font-semibold">Timestamp</th>
                <th className="pb-3 font-semibold">Description</th>
                <th className="pb-3 font-semibold text-right">Amount</th>
                <th className="pb-3 font-semibold text-right">Balance After</th>
                <th className="pb-3 font-semibold text-center">Sync State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {transactions.slice(0, 10).map((t) => (
                <tr key={t.id} className="hover:bg-slate-900/40 transition">
                  <td className="py-2.5 text-slate-400">#{t.id}</td>
                  <td className="py-2.5 text-slate-300 text-[11px]">{t.reference_number}</td>
                  <td className="py-2.5 text-slate-400 text-[11px]">
                    {new Date(t.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-2.5 font-sans font-medium text-slate-200">{t.description}</td>
                  <td className={`py-2.5 text-right font-bold ${t.type === 'debit' ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {t.type === 'debit' ? '-' : '+'}{formatINR(t.amount)}
                  </td>
                  <td className="py-2.5 text-right text-slate-300">{formatINR(t.balance_after)}</td>
                  <td className="py-2.5 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950/70 border border-emerald-800/60 text-emerald-400">
                      Webhook Sent
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
