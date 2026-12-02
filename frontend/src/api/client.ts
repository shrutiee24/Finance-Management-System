import axios from 'axios';
import { 
  AuthResponse, Account, Transaction, Budget, SavingsGoal, 
  RecurringPayment, DashboardSummary, SpendForecast, 
  SpendTrendItem, WhatIfResponse, AnomalyItem, ChatMessage,
  BankAccountSim, BankTransactionSim 
} from '../types';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000/api/v1';
const SIMULATOR_URL = import.meta.env.VITE_SIMULATOR_URL || 'http://localhost:8001';

// FinMate Backend Client
export const api = axios.create({
  baseURL: BACKEND_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('finmate_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('finmate_token');
      localStorage.removeItem('finmate_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Banking Simulator Client
export const simApi = axios.create({
  baseURL: SIMULATOR_URL,
});

// Format Indian Rupee currency: e.g. ₹12,500.00
export const formatINR = (amount: number | string | undefined | null): string => {
  if (amount === undefined || amount === null || isNaN(Number(amount))) return '₹0.00';
  const num = Number(amount);
  return '₹' + num.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
};

// API Services
export const authApi = {
  register: (data: any) => api.post<AuthResponse>('/auth/register', data),
  login: (data: any) => api.post<AuthResponse>('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

export const accountsApi = {
  getAccounts: () => api.get<Account[]>('/accounts'),
  createAccount: (data: any) => api.post<Account>('/accounts', data),
  updateAccount: (id: number, data: any) => api.put<Account>(`/accounts/${id}`, data),
  deleteAccount: (id: number) => api.delete(`/accounts/${id}`),
};

export const transactionsApi = {
  getTransactions: (params?: any) => api.get<Transaction[]>('/transactions', { params }),
  createTransaction: (data: any) => api.post<Transaction>('/transactions', data),
  updateCategory: (id: number, category: string) => api.patch<Transaction>(`/transactions/${id}/category`, { category }),
  deleteTransaction: (id: number) => api.delete(`/transactions/${id}`),
};

export const budgetsApi = {
  getBudgets: (month_year?: string) => api.get<Budget[]>('/budgets', { params: { month_year } }),
  createOrUpdate: (data: any) => api.post<Budget>('/budgets', data),
  deleteBudget: (id: number) => api.delete(`/budgets/${id}`),
};

export const savingsApi = {
  getGoals: () => api.get<SavingsGoal[]>('/savings'),
  createGoal: (data: any) => api.post<SavingsGoal>('/savings', data),
  deposit: (id: number, data: { amount: number; account_id?: number }) => api.post<SavingsGoal>(`/savings/${id}/deposit`, data),
  updateGoal: (id: number, data: any) => api.put<SavingsGoal>(`/savings/${id}`, data),
  deleteGoal: (id: number) => api.delete(`/savings/${id}`),
};

export const recurringApi = {
  getRecurring: () => api.get<RecurringPayment[]>('/recurring'),
  createRecurring: (data: any) => api.post<RecurringPayment>('/recurring', data),
  deleteRecurring: (id: number) => api.delete(`/recurring/${id}`),
};

export const syncApi = {
  pollAccount: (accountId: number) => api.post(`/sync/account/${accountId}`),
  getStatus: () => api.get('/sync/status'),
  getHistory: () => api.get('/sync/history'),
};

export const aiApi = {
  categorize: (description: string) => api.post('/ai/categorize', { description }),
  getMetrics: () => api.get('/ai/model-metrics'),
  getForecast: () => api.get<SpendForecast>('/ai/forecast'),
  getTrends: (months: number = 6) => api.get<SpendTrendItem[]>('/ai/trends', { params: { months } }),
  getBudgetRecommendations: () => api.get<any[]>('/ai/budget-recommendations'),
  whatIf: (data: { item_name: string; amount: number; category: string }) => api.post<WhatIfResponse>('/ai/what-if', data),
  getAnomalies: () => api.get<AnomalyItem[]>('/ai/anomalies'),
};

export const csvApi = {
  getSampleUrl: () => `${BACKEND_URL}/csv/sample`,
  preview: (formData: FormData) => api.post('/csv/preview', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  confirm: (data: { account_id: number; filename: string; approved_rows: any[] }) => api.post('/csv/confirm', data),
};

export const chatApi = {
  sendMessage: (message: string) => api.post<{ reply: string; executed_tools: any[] }>('/chat/message', { message }),
  getHistory: () => api.get<ChatMessage[]>('/chat/history'),
  clearHistory: () => api.delete('/chat/history'),
};

export const dashboardApi = {
  getSummary: (month_year?: string) => api.get<DashboardSummary>('/dashboard/summary', { params: { month_year } }),
};

export const simulatorApi = {
  getAccounts: () => simApi.get<BankAccountSim[]>('/api/v1/accounts'),
  getBalance: (id: string) => simApi.get<{ account_id: string; balance: number; currency: string }>(`/api/v1/accounts/${id}/balance`),
  getTransactions: (id: string, params?: any) => simApi.get<BankTransactionSim[]>(`/api/v1/accounts/${id}/transactions`, { params }),
  simulateTransaction: (data: { bank_account_id: string; amount: number; type: string; description: string; payment_mode?: string }) => 
    simApi.post('/api/v1/demo/transactions', data),
  generateTransactions: (data: { bank_account_id: string; count: number }) => 
    simApi.post('/api/v1/demo/generate-transactions', data),
  reset: () => simApi.post('/api/v1/demo/reset'),
};
