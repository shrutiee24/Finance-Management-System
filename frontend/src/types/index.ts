export interface User {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Account {
  id: number;
  user_id: number;
  account_name: string;
  bank_name: string;
  account_number_masked: string;
  account_type: string;
  balance: number;
  currency: string;
  is_synced: boolean;
  sync_source: string;
  bank_account_id?: string;
  last_synced_at?: string;
  created_at: string;
}

export interface Transaction {
  id: number;
  user_id: number;
  account_id: number;
  bank_transaction_id?: string;
  reference_number?: string;
  date: string;
  description: string;
  raw_description?: string;
  amount: number;
  type: 'debit' | 'credit';
  category: string;
  is_categorized_by_ai: boolean;
  confidence_score: number;
  user_confirmed_category: boolean;
  is_anomaly: boolean;
  anomaly_reason?: string;
  notes?: string;
  is_recurring: boolean;
  created_at: string;
}

export interface Budget {
  id: number;
  user_id: number;
  category: string;
  monthly_limit: number;
  month_year: string;
  alert_threshold: number;
  spent_amount: number;
  remaining_amount: number;
  percentage_used: number;
  status: 'normal' | 'warning' | 'exceeded';
  created_at: string;
}

export interface SavingsGoal {
  id: number;
  user_id: number;
  title: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  category: string;
  icon: string;
  color: string;
  status: string;
  progress_percentage: number;
  monthly_required_savings: number;
  months_remaining: number;
  is_on_track: boolean;
  created_at: string;
}

export interface RecurringPayment {
  id: number;
  user_id: number;
  title: string;
  category: string;
  amount: number;
  frequency: string;
  next_due_date: string;
  is_active: boolean;
  created_at: string;
}

export interface AIInsight {
  type: 'positive' | 'warning' | 'info' | 'danger';
  icon: string;
  title: string;
  message: string;
}

export interface SpendTrendItem {
  period: string;
  income: number;
  expense: number;
  savings: number;
}

export interface CategoryDistribution {
  category: string;
  amount: number;
  percentage: number;
}

export interface DashboardSummary {
  period: string;
  total_balance: number;
  monthly_income: number;
  monthly_expenses: number;
  monthly_savings: number;
  savings_rate: number;
  total_budget_limit: number;
  budget_usage_pct: number;
  connected_demo_accounts: number;
  category_distribution: CategoryDistribution[];
  recent_transactions: Transaction[];
  spending_trends: SpendTrendItem[];
  savings_goals: SavingsGoal[];
  recurring_payments: RecurringPayment[];
  ai_insights: AIInsight[];
}

export interface SpendForecast {
  current_spent: number;
  predicted_month_end_total: number;
  projected_daily_average: number;
  days_elapsed: number;
  days_in_month: number;
  confidence_interval: {
    lower: number;
    upper: number;
  };
  warning_flag: boolean;
  message: string;
}

export interface WhatIfResponse {
  item_name: string;
  amount: number;
  current_balance: number;
  balance_after_purchase: number;
  monthly_budget_remaining: number;
  budget_after_purchase: number;
  can_afford: boolean;
  impact_level: 'low' | 'medium' | 'high' | 'critical';
  impact_description: string;
  savings_goal_impact: Array<{
    title: string;
    target_amount: number;
    current_amount: number;
    impact_status: string;
  }>;
  recommendation: string;
}

export interface AnomalyItem {
  transaction_id: number;
  date: string;
  description: string;
  amount: number;
  category: string;
  reason: string;
  deviation_factor: number;
}

export interface ChatMessage {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  tool_calls_json?: string;
  executed_tools?: Array<{
    name: string;
    result: any;
  }>;
  created_at?: string;
}

export interface BankAccountSim {
  id: string;
  account_holder_name: string;
  bank_name: string;
  account_number_masked: string;
  account_type: string;
  balance: number;
  currency: string;
  overdraft_allowed: boolean;
  overdraft_limit: number;
}

export interface BankTransactionSim {
  id: number;
  bank_account_id: string;
  reference_number: string;
  timestamp: string;
  description: string;
  amount: number;
  type: string;
  balance_after: number;
  status: string;
  synced_to_finmate: boolean;
}
