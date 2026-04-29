import { api } from './base';
import { ReportFilters } from './reports';

export interface ChartSeries {
  name: string;
  data: number[];
}

export interface TrendChartResponse {
  labels: string[];
  series: ChartSeries[];
  comparison: {
    currentTotal: number;
    previousTotal: number;
    delta: number;
    deltaPercent: number | null;
  };
}

export interface PiePoint {
  name: string;
  y: number;
}

export interface ProductMoverRow {
  name: string;
  quantitySold: number;
}

export interface ProductMoversResponse {
  fastMoving: ProductMoverRow[];
  slowMoving: ProductMoverRow[];
}

const withParams = (
  filters?: ReportFilters & { granularity?: 'daily' | 'weekly' | 'monthly' },
) => ({
  params: filters,
});

export const fetchSalesTrend = async (
  filters?: ReportFilters & { granularity?: 'daily' | 'weekly' | 'monthly' },
) => (await api.get<TrendChartResponse>('/analytics/sales-trend', withParams(filters))).data;

export const fetchExpenseTrend = async (
  filters?: ReportFilters & { granularity?: 'daily' | 'weekly' | 'monthly' },
) => (await api.get<TrendChartResponse>('/analytics/expense-trend', withParams(filters))).data;

export const fetchProfitTrend = async (
  filters?: ReportFilters & { granularity?: 'daily' | 'weekly' | 'monthly' },
) => (await api.get<TrendChartResponse>('/analytics/profit-trend', withParams(filters))).data;

export const fetchInventoryCategoryMix = async (filters?: ReportFilters) =>
  (await api.get<PiePoint[]>('/analytics/inventory-category-mix', withParams(filters))).data;

export const fetchProductMovers = async (filters?: ReportFilters) =>
  (await api.get<ProductMoversResponse>('/analytics/product-movers', withParams(filters))).data;

export const fetchPurchaseStatusBreakdown = async (filters?: ReportFilters) =>
  (await api.get<PiePoint[]>('/analytics/purchase-status-breakdown', withParams(filters))).data;
