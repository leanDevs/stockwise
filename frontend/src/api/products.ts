import { api } from './base';

export enum ProductCategory {
  TOOLS = 'Tools',
  PLUMBING = 'Plumbing',
  ELECTRICAL = 'Electrical',
  PAINT = 'Paint',
  CONSTRUCTION_MATERIALS = 'Construction Materials',
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  description?: string;
  category: string;
  supplier: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  reorderLevel: number;
  isActive: boolean;
}

export interface ProductCreatePayload {
  name: string;
  sku: string;
  description?: string;
  category: string;
  supplier: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  reorderLevel: number;
}

export const fetchProducts = async (options?: {
  search?: string;
  category?: string;
}): Promise<Product[]> => {
  const params: any = {};
  if (options?.search) params.search = options.search;
  if (options?.category) params.category = options.category;
  const response = await api.get<Product[]>('/products', { params });
  return response.data;
};

export const fetchProduct = async (id: string): Promise<Product> => {
  const response = await api.get<Product>(`/products/${id}`);
  return response.data;
};

export const createProduct = async (payload: ProductCreatePayload): Promise<Product> => {
  const response = await api.post<Product>('/products', payload);
  return response.data;
};

export const updateProduct = async (id: string, payload: Partial<ProductCreatePayload>): Promise<Product> => {
  const response = await api.patch<Product>(`/products/${id}`, payload);
  return response.data;
};

export const updateProductStatus = async (id: number, isActive: boolean): Promise<Product> => {
  const response = await api.patch<Product>(`/products/${id}/status`, { isActive });
  return response.data;
};

export const deleteProduct = async (id: number): Promise<void> => {
  await api.delete(`/products/${id}`);
};

export const fetchLowStockProducts = async (): Promise<Product[]> => {
  const response = await api.get<Product[]>('/products/low-stock');
  return response.data;
};

export const fetchOutOfStockProducts = async (): Promise<Product[]> => {
  const response = await api.get<Product[]>('/products/out-of-stock');
  return response.data;
};

export interface StockMovement {
  id: number;
  productId: number;
  product?: {
    id: number;
    name: string;
  };
  type: string;
  quantityChange: number;
  reason?: string;
  createdAt: string;
}

export const fetchStockMovements = async (productId?: number): Promise<StockMovement[]> => {
  const url = productId ? `/products/${productId}/movements` : '/products/movements';
  const response = await api.get<StockMovement[]>(url);
  return response.data;
};

export const adjustProductStock = async (
  productId: number,
  quantityChange: number,
  type: 'damaged' | 'returned' | 'expired' | 'adjustment' | 'purchase',
  reason?: string,
): Promise<Product> => {
  const response = await api.post<Product>(`/products/${productId}/adjust-stock`, {
    quantityChange,
    type,
    reason,
  });
  return response.data;
};
