import { api } from './base';
import { StockMovement } from './products';
import { Sale } from './sales';
import { PurchaseOrder } from './purchases';
import { AppNotification } from './notifications';

export interface DashboardSummary {
  totals: {
    products: number;
    lowStock: number;
    outOfStock: number;
    suppliers: number;
    todaySales: number;
    monthlySales: number;
    pendingPurchases: number;
    monthlyExpenses: number;
    unreadNotifications: number;
  };
  pendingTasks: {
    lowStock: number;
    outOfStock: number;
    pendingPurchases: number;
    unreadNotifications: number;
  };
}

export interface DashboardActivity {
  recentMovements: StockMovement[];
  recentSales: Sale[];
  recentPurchases: PurchaseOrder[];
  recentNotifications: AppNotification[];
}

export const fetchDashboardSummary = async () => {
  const response = await api.get<DashboardSummary>('/dashboard/summary');
  return response.data;
};

export const fetchDashboardActivity = async () => {
  const response = await api.get<DashboardActivity>('/dashboard/activity');
  return response.data;
};
