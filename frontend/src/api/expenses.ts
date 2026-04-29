import { api } from './base';

export type ExpenseCategory =
  | 'restocking'
  | 'utilities'
  | 'rent'
  | 'salaries'
  | 'other';

export interface Expense {
  id: number;
  category: ExpenseCategory;
  title: string;
  description: string;
  amount: number;
  expenseDate: string;
  createdAt: string;
}

export interface ExpenseSummary {
  totalAmount: number;
  totalCount: number;
  expenses: Expense[];
}

export const fetchExpenses = async () => {
  const response = await api.get<Expense[]>('/expenses');
  return response.data;
};

export const createExpense = async (payload: Partial<Expense>) => {
  const response = await api.post<Expense>('/expenses', payload);
  return response.data;
};

export const updateExpense = async (id: number, payload: Partial<Expense>) => {
  const response = await api.patch<Expense>(`/expenses/${id}`, payload);
  return response.data;
};

export const deleteExpense = async (id: number) => {
  await api.delete(`/expenses/${id}`);
};

export const fetchMonthlyExpenses = async () => {
  const response = await api.get<ExpenseSummary>('/expenses/summary/monthly');
  return response.data;
};

export const fetchYearlyExpenses = async () => {
  const response = await api.get<ExpenseSummary>('/expenses/summary/yearly');
  return response.data;
};
