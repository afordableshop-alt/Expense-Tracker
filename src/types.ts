export type ExpenseCategory = 
  | 'Food & Dining'
  | 'Transportation'
  | 'Utilities & Bills'
  | 'Shopping & Retail'
  | 'Entertainment'
  | 'Healthcare & Medical'
  | 'Other';

export interface LineItem {
  name: string;
  amount: number;
  quantity?: number;
}

export interface Expense {
  id: string;
  title: string; // e.g. Merchant name
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  type: 'receipt' | 'bill' | 'manual' | 'voice' | 'text-command';
  notes?: string;
  receiptImage?: string; // Base64 data URL of scanned receipt
  lineItems?: LineItem[];
  tags?: string[];
  createdAt: string;
}

export interface RecurringBill {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  frequency: 'monthly' | 'yearly' | 'weekly';
  dueDay: number; // Day of month 1-31
  isActive: boolean;
  notes?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string; // YYYY-MM-DD
  color?: string;
}

export type CategoryBudgets = Record<ExpenseCategory, number>;

export interface SpendingInsightResponse {
  summary: string;
  spendingHabits: string[];
  moneySavingTips: string[];
  topSpendingCategory: string;
  financialHealthScore: number; // e.g. 85 / 100
}

export interface MonthlySummaryResponse {
  narrativeSummary: string;
  spendingVelocity: string;
  weeklyBreakdown: {
    weekLabel: string;
    totalSpent: number;
    keyInsight: string;
  }[];
  largestPurchase?: {
    title: string;
    amount: number;
    category?: string;
  };
  topMerchants?: string[];
  monthlyActionableAdvice: string;
}

export interface ExpenseSummary {
  totalSpent: number;
  categoryBreakdown: { name: ExpenseCategory; value: number }[];
  dailyTrend: { date: string; amount: number }[];
}
