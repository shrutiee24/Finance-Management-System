import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SyncProvider } from './context/SyncContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { SyncNotificationToasts } from './components/SyncNotificationToasts';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { AccountsPage } from './pages/AccountsPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ImportStatementPage } from './pages/ImportStatementPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { SavingsGoalsPage } from './pages/SavingsGoalsPage';
import { SpendingAnalyticsPage } from './pages/SpendingAnalyticsPage';
import { AIPredictionsPage } from './pages/AIPredictionsPage';
import { AIChatbotPage } from './pages/AIChatbotPage';
import { SettingsPage } from './pages/SettingsPage';

// Protected App Layout
const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const getPageTitle = (pathname: string) => {
    switch (pathname) {
      case '/dashboard': return 'Financial Overview';
      case '/accounts': return 'My Accounts';
      case '/simulator': return 'Simulated Banking Engine';
      case '/transactions': return 'Transactions Ledger';
      case '/import': return 'Statement CSV Import';
      case '/budgets': return 'Monthly Budgets';
      case '/savings': return 'Savings Goals';
      case '/analytics': return 'Spending Analytics';
      case '/predictions': return 'AI Predictions & Forecasting';
      case '/assistant': return 'FinMate Assistant';
      case '/settings': return 'System Settings';
      default: return 'FinMate AI';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Navbar 
          onMenuClick={() => setSidebarOpen(true)} 
          pageTitle={getPageTitle(location.pathname)} 
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <SyncNotificationToasts />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <SyncProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected Routes */}
            <Route path="/dashboard" element={<AppLayout><DashboardPage /></AppLayout>} />
            <Route path="/accounts" element={<AppLayout><AccountsPage /></AppLayout>} />
            <Route path="/simulator" element={<AppLayout><SimulatorPage /></AppLayout>} />
            <Route path="/transactions" element={<AppLayout><TransactionsPage /></AppLayout>} />
            <Route path="/import" element={<AppLayout><ImportStatementPage /></AppLayout>} />
            <Route path="/budgets" element={<AppLayout><BudgetsPage /></AppLayout>} />
            <Route path="/savings" element={<AppLayout><SavingsGoalsPage /></AppLayout>} />
            <Route path="/analytics" element={<AppLayout><SpendingAnalyticsPage /></AppLayout>} />
            <Route path="/predictions" element={<AppLayout><AIPredictionsPage /></AppLayout>} />
            <Route path="/assistant" element={<AppLayout><AIChatbotPage /></AppLayout>} />
            <Route path="/settings" element={<AppLayout><SettingsPage /></AppLayout>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SyncProvider>
    </AuthProvider>
  );
}

export default App;
