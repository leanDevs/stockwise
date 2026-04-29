import { api } from './base';

export interface Supplier {
  id: number;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  paymentTermsDays: number;
  outstandingBalance: number;
  isActive: boolean;
}

export const fetchSuppliers = async () => {
  const response = await api.get<Supplier[]>('/suppliers');
  return response.data;
};

export const createSupplier = async (payload: Partial<Supplier>) => {
  const response = await api.post<Supplier>('/suppliers', payload);
  return response.data;
};

export const updateSupplier = async (id: number, payload: Partial<Supplier>) => {
  const response = await api.patch<Supplier>(`/suppliers/${id}`, payload);
  return response.data;
};

export const deleteSupplier = async (id: number) => {
  await api.delete(`/suppliers/${id}`);
};
