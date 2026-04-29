import { api } from './base';
import { Supplier } from './suppliers';
import { Product } from './products';

export type PurchaseOrderStatus =
  | 'pending'
  | 'partially_received'
  | 'received'
  | 'cancelled';

export interface PurchaseOrderItem {
  id: number;
  productId: number;
  product: Product;
  orderedQuantity: number;
  receivedQuantity: number;
  unitCost: number;
  subtotal: number;
}

export interface PurchaseOrder {
  id: number;
  supplierId: number;
  supplier: Supplier;
  status: PurchaseOrderStatus;
  totalAmount: number;
  notes: string;
  expectedDate: string | null;
  receivedAt: string | null;
  createdAt: string;
  items: PurchaseOrderItem[];
}

export const fetchPurchases = async () => {
  const response = await api.get<PurchaseOrder[]>('/purchases');
  return response.data;
};

export const createPurchase = async (payload: {
  supplierId: number;
  notes?: string;
  expectedDate?: string;
  items: Array<{ productId: number; quantity: number; unitCost: number }>;
}) => {
  const response = await api.post<PurchaseOrder>('/purchases', payload);
  return response.data;
};

export const receivePurchase = async (
  id: number,
  payload?: { items?: Array<{ itemId: number; quantity: number }> },
) => {
  const response = await api.post<PurchaseOrder>(`/purchases/${id}/receive`, payload || {});
  return response.data;
};
