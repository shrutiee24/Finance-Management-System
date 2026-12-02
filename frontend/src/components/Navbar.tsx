import React from 'react';
import { Menu, Bell, RefreshCw, Zap, ExternalLink } from 'lucide-react';
import { useSync } from '../context/SyncContext';
import { Link } from 'react-router-dom';

interface NavbarProps {
  onMenuClick: () => void;
  pageTitle?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onMenuClick, pageTitle = 'Dashboard' }) => {
  const { isSyncing, syncAllAccounts, lastSyncTime } = useSync();

  return (
    <header className="h-16 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight">{pageTitle}</h1>
          {lastSyncTime && (
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Last synced: {lastSyncTime.toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Quick Simulator CTA */}
        <Link
          to="/simulator"
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-950/80 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-800/50 shadow-sm transition"
        >
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span>Launch Simulator</span>
          <ExternalLink className="w-3 h-3 text-cyan-400/70" />
        </Link>

        {/* Sync Now button */}
        <button
          onClick={syncAllAccounts}
          disabled={isSyncing}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
        </button>

        {/* Currency Pill */}
        <div className="hidden sm:flex items-center px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-400">
          INR (₹)
        </div>
      </div>
    </header>
  );
};
