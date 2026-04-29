import { api } from './base';

export interface SaleItemPayload {
  productId: number;
  quantity: number;
  price?: number;
}

export interface CreateSalePayload {
  items: SaleItemPayload[];
}

export interface SaleItem {
  id: number;
  productId: number;
  product: {
    id: number;
    name: string;
  };
  quantity: number;
  price: number;
  subtotal: number;
}

export interface Sale {
  id: number;
  items: SaleItem[];
  totalAmount: number;
  createdAt: string;
}

export interface SalesSummary {
  totalAmount: number;
  totalTransactions: number;
  sales: Sale[];
}

export const createSale = async (payload: CreateSalePayload): Promise<Sale> => {
  const response = await api.post<Sale>('/sales', payload);
  return response.data;
};

export const fetchSales = async (): Promise<Sale[]> => {
  const response = await api.get<Sale[]>('/sales');
  return response.data;
};

export const fetchDailySales = async (): Promise<SalesSummary> => {
  const response = await api.get<SalesSummary>('/sales/daily');
  return response.data;
};

export const fetchMonthlySales = async (): Promise<SalesSummary> => {
  const response = await api.get<SalesSummary>('/sales/monthly');
  return response.data;
};

export const fetchYearlySales = async (): Promise<SalesSummary> => {
  const response = await api.get<SalesSummary>('/sales/yearly');
  return response.data;
};
