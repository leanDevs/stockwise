import { api } from './base';
import { Product } from './products';
import { Sale } from './sales';
import { PurchaseOrder } from './purchases';
import { Expense } from './expenses';

export interface ReportFilters {
  from?: string;
  to?: string;
  category?: string;
  limit?: number;
}

export interface InventoryReport {
  totalProducts: number;
  totalUnits: number;
  inventoryValue: number;
  products: Product[];
}

export interface SimpleCountReport<T> {
  count?: number;
  products?: T[];
}

export interface SalesReport {
  totalSales: number;
  totalTransactions: number;
  sales: Sale[];
}

export interface PurchasesReport {
  totalPurchases: number;
  totalOrders: number;
  purchases: PurchaseOrder[];
}

export interface ExpensesReport {
  totalExpenses: number;
  totalEntries: number;
  expenses: Expense[];
}

export interface ProfitSummary {
  totalSales: number;
  totalExpenses: number;
  profit: number;
}

export interface MovementReportRow {
  productId: number;
  name: string;
  quantitySold: number;
}

const withParams = (filters?: ReportFilters) => ({ params: filters });

export const fetchInventoryReport = async (filters?: ReportFilters) => (await api.get<InventoryReport>('/reports/inventory', withParams(filters))).data;
export const fetchLowStockReport = async (filters?: ReportFilters) => (await api.get<SimpleCountReport<Product>>('/reports/low-stock', withParams(filters))).data;
export const fetchSalesReport = async (filters?: ReportFilters) => (await api.get<SalesReport>('/reports/sales', withParams(filters))).data;
export const fetchPurchasesReport = async (filters?: ReportFilters) => (await api.get<PurchasesReport>('/reports/purchases', withParams(filters))).data;
export const fetchExpensesReport = async (filters?: ReportFilters) => (await api.get<ExpensesReport>('/reports/expenses', withParams(filters))).data;
export const fetchProfitSummary = async (filters?: ReportFilters) => (await api.get<ProfitSummary>('/reports/profit-summary', withParams(filters))).data;
export const fetchFastMovingReport = async (filters?: ReportFilters) => (await api.get<MovementReportRow[]>('/reports/fast-moving', withParams(filters))).data;
export const fetchSlowMovingReport = async (filters?: ReportFilters) => (await api.get<MovementReportRow[]>('/reports/slow-moving', withParams(filters))).data;
