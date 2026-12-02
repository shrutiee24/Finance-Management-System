import React, { useState, useEffect } from 'react';
import { 
  Settings, User as UserIcon, Cpu, Brain, 
  RotateCcw, CheckCircle2, ShieldCheck, Database, RefreshCw 
} from 'lucide-react';
import { aiApi, syncApi, authApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSync } from '../context/SyncContext';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { isSimulatorOnline, triggerSyncNotification } = useSync();
  const [modelMetrics, setModelMetrics] = useState<any | null>(null);
  const [simStatus, setSimStatus] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSettingsData = async () => {
      try {
        const [mRes, sRes] = await Promise.all([
          aiApi.getMetrics(),
          syncApi.getStatus(),
        ]);
        setModelMetrics(mRes.data);
        setSimStatus(sRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadSettingsData();
  }, []);

  return (
    <div className="space-y-8 pb-12 max-w-5xl">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">System Settings & Architecture Diagnostics</h2>
        <p className="text-xs text-slate-400">Profile preferences, ML model evaluation metrics, and simulator health</p>
      </div>

      {/* Profile Card */}
      <div className="glass-panel p-6 rounded-3xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <UserIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Authenticated Demonstrator Profile</h3>
            <p className="text-xs text-slate-400">User session information</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono pt-2">
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800">
            <p className="text-slate-400 text-[10px] uppercase">Account Holder</p>
            <p className="text-sm font-bold text-white mt-1">{user?.full_name}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800">
            <p className="text-slate-400 text-[10px] uppercase">Email</p>
            <p className="text-sm font-bold text-white mt-1">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* AI / ML Model Metrics Card (Feature 4 Requirement: Real Evaluation Report) */}
      <div className="glass-panel p-6 rounded-3xl space-y-5 border-purple-500/20 bg-purple-950/10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">AI Transaction Classifier Evaluation Report</h3>
            <p className="text-xs text-slate-400">
              Evaluated on holdout test split using Scikit-Learn TF-IDF + Multinomial Logistic Regression
            </p>
          </div>
        </div>

        {modelMetrics && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
                <p className="text-slate-400 text-[10px] uppercase">Test Accuracy</p>
                <p className="text-xl font-bold text-emerald-400 mt-1">
                  {(modelMetrics.accuracy * 100).toFixed(1)}%
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
                <p className="text-slate-400 text-[10px] uppercase">Weighted Precision</p>
                <p className="text-xl font-bold text-cyan-400 mt-1">
                  {(modelMetrics.precision * 100).toFixed(1)}%
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
                <p className="text-slate-400 text-[10px] uppercase">Weighted Recall</p>
                <p className="text-xl font-bold text-purple-400 mt-1">
                  {(modelMetrics.recall * 100).toFixed(1)}%
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
                <p className="text-slate-400 text-[10px] uppercase">F1-Score</p>
                <p className="text-xl font-bold text-amber-400 mt-1">
                  {(modelMetrics.f1_score * 100).toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-300">
                <span>Training Dataset Size:</span>
                <strong className="font-mono text-white">{modelMetrics.training_samples} synthetic Indian transaction records</strong>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Active Target Classes ({modelMetrics.classes?.length}):</span>
                <span className="font-mono text-slate-400 text-[11px] truncate max-w-md">
                  {modelMetrics.classes?.join(', ')}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Simulator Service Health */}
      <div className="glass-panel p-6 rounded-3xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Simulated Banking Service Status</h3>
            <p className="text-xs text-slate-400">Microservice communication verification</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${isSimulatorOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
            <span className="text-slate-200">http://localhost:8001</span>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isSimulatorOnline ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400 border border-rose-800'}`}>
            {isSimulatorOnline ? 'ONLINE & SYNC READY' : 'OFFLINE'}
          </span>
        </div>
      </div>
    </div>
  );
};
