import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sparkles, ArrowRight, ShieldCheck, Cpu, 
  Bot, RefreshCw, BarChart3, Wallet, CheckCircle2 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { quickDemoLogin, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleDemoAccess = async () => {
    try {
      await quickDemoLogin();
      navigate('/dashboard');
    } catch {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-emerald-500 selection:text-white">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center shadow-glow-emerald">
              <Sparkles className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-emerald-400 bg-clip-text text-transparent">
                FinMate AI
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald transition flex items-center gap-2"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-300 hover:text-white transition"
                >
                  Sign In
                </Link>
                <button
                  onClick={handleDemoAccess}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald transition flex items-center gap-2"
                >
                  <span>Live Demo</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-28">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-emerald-500/20 to-cyan-500/10 blur-[120px] rounded-full pointer-events-none" />

        <div className="max-w-5xl mx-auto px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs font-medium text-emerald-400 mb-6">
            <Cpu className="w-3.5 h-3.5" />
            <span>AI-Powered Automated Personal Finance Management System</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Next-Gen Personal Finance with{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              Automated Bank Sync & AI
            </span>
          </h1>

          <p className="mt-6 text-lg text-slate-400 max-w-3xl mx-auto leading-relaxed">
            Eliminate tedious manual expense tracking. FinMate AI connects with simulated banking APIs 
            for instant transaction synchronization, auto-categorizes Indian expenses with machine learning, 
            forecasts spending trajectories, and provides a verified financial AI assistant.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={handleDemoAccess}
              className="px-6 py-3.5 rounded-xl font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 shadow-glow-emerald transition flex items-center gap-2 text-base"
            >
              <span>Launch Live Demonstrator</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <Link
              to="/simulator"
              className="px-6 py-3.5 rounded-xl font-semibold text-slate-200 bg-slate-900/80 hover:bg-slate-850 border border-slate-700/80 hover:border-slate-600 transition flex items-center gap-2 text-base"
            >
              <Cpu className="w-5 h-5 text-cyan-400" />
              <span>Explore Banking Simulator</span>
            </Link>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Simulated Real-Time UPI & Card Sync</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>TF-IDF + ML Transaction Categorizer</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Indian Bank Statement CSV Parser</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Zero Financial Hallucination AI Assistant</span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-20 border-t border-slate-800/80 bg-slate-950/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Engineered for Real-World AI & Data Science
            </h2>
            <p className="mt-3 text-slate-400 text-sm">
              An end-to-end full stack architecture combining modern frontend engineering, asynchronous backend services, and predictive statistical analytics.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-panel glass-panel-hover p-6 rounded-2xl">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
                <RefreshCw className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Automated Transaction Sync</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Transactions generated in the Banking Simulator trigger authenticated webhooks and cursor-based polling to FinMate with zero manual data entry.
              </p>
            </div>

            <div className="glass-panel glass-panel-hover p-6 rounded-2xl">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4">
                <Bot className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Hybrid AI Categorization</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Deterministic rules for top Indian merchants (Swiggy, Uber, Zomato, BESCOM) combined with trained TF-IDF Logistic Regression with real-time confidence scores.
              </p>
            </div>

            <div className="glass-panel glass-panel-hover p-6 rounded-2xl">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Predictive Analytics & Forecasting</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Velocity-based month-end expense forecasting, statistical anomaly detection, smart budget recommendations, and an interactive What-If spending simulator.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
