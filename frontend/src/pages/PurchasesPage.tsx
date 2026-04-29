import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPurchase, fetchPurchases, PurchaseOrder, receivePurchase } from '../api/purchases';
import { fetchProducts, Product } from '../api/products';
import { fetchSuppliers, Supplier } from '../api/suppliers';
import { ConfirmDialog, DataTable, formatCurrency, PageHeader, Pagination, SectionCard, StatusBadge } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { clampPage, PAGE_SIZE, paginateItems } from '../utils/pagination';

const getApiErrorMessage = (err: unknown, fallback: string) => {
  const message = (err as any)?.response?.data?.message;

  if (Array.isArray(message)) {
    return message.join(', ');
  }

  if (typeof message === 'string' && message.trim().length > 0) {
    return message;
  }

  return fallback;
};

const PurchasesPage: React.FC = () => {
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [form, setForm] = useState({
    supplierId: '',
    productId: '',
    quantity: 1,
    unitCost: 1,
    expectedDate: '',
    notes: '',
  });
  const [purchaseToReceive, setPurchaseToReceive] = useState<PurchaseOrder | null>(null);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const { showToast } = useToast();

  const loadData = useCallback(async () => {
    try {
      const [purchaseData, productData, supplierData] = await Promise.all([
        fetchPurchases(),
        fetchProducts(),
        fetchSuppliers(),
      ]);
      setPurchases(purchaseData);
      setProducts(productData);
      setSuppliers(supplierData);
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to load purchases'));
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedPurchase = purchases.find((purchase) => purchase.id === selectedPurchaseId) || null;
  const pagedPurchases = useMemo(
    () => paginateItems(purchases, clampPage(page, purchases.length), PAGE_SIZE),
    [page, purchases],
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await createPurchase({
        supplierId: Number(form.supplierId),
        expectedDate: form.expectedDate || undefined,
        notes: form.notes,
        items: [
          {
            productId: Number(form.productId),
            quantity: Number(form.quantity),
            unitCost: Number(form.unitCost),
          },
        ],
      });
      setForm({ supplierId: '', productId: '', quantity: 1, unitCost: 1, expectedDate: '', notes: '' });
      showToast('success', 'Purchase order created successfully.');
      await loadData();
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to create purchase order'));
    }
  };

  const handleReceivePurchase = async () => {
    if (!purchaseToReceive) {
      return;
    }

    const currentPurchaseToReceive = purchaseToReceive;

    try {
      await receivePurchase(currentPurchaseToReceive.id);
      setPurchaseToReceive(null);
      showToast('success', 'Purchase order received successfully.');
      await loadData();
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to receive purchase order'));
    }
  };

  return (
    <div className="page-stack">
      <PageHeader title="Purchases" subtitle="Create and receive purchase orders tied to suppliers and live stock updates." />

      <div className="two-column-grid">
        <SectionCard title="Create Purchase Order" subtitle="Start a new replenishment request.">
          <form className="form-grid" onSubmit={handleSubmit}>
            <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })} required title="Supplier">
              <option value="">Select supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
              ))}
            </select>
            <select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required title="Product">
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </select>
            <input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
            <input type="number" min={0.01} step="0.01" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: Number(e.target.value) })} />
            <input type="date" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} />
            <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <button className="button" type="submit">Create PO</button>
          </form>
        </SectionCard>

        <SectionCard title="Purchase Orders" subtitle="Receive deliveries and review procurement status.">
          <DataTable headers={['PO', 'Supplier', 'Status', 'Expected', 'Total', 'Actions']}>
            {pagedPurchases.map((purchase) => (
              <tr key={purchase.id}>
                <td>#{purchase.id}</td>
                <td>{purchase.supplier?.name}</td>
                <td>
                  <StatusBadge tone={purchase.status === 'received' ? 'success' : purchase.status === 'partially_received' ? 'warning' : 'info'}>
                    {purchase.status.replace('_', ' ')}
                  </StatusBadge>
                </td>
                <td>{purchase.expectedDate || '-'}</td>
                <td>{formatCurrency(purchase.totalAmount)}</td>
                <td className="table-actions">
                  <button className="button button--ghost" onClick={() => setSelectedPurchaseId(purchase.id)}>
                    View
                  </button>
                  <button
                    className="button button--ghost"
                    disabled={purchase.status === 'received'}
                    onClick={() => setPurchaseToReceive(purchase)}
                  >
                    Receive
                  </button>
                </td>
              </tr>
            ))}
          </DataTable>
          <Pagination
            page={clampPage(page, purchases.length)}
            pageSize={PAGE_SIZE}
            totalItems={purchases.length}
            onPageChange={setPage}
            label="purchase orders"
          />
        </SectionCard>
      </div>
      {selectedPurchase ? (
        <SectionCard
          title={`Purchase Order #${selectedPurchase.id}`}
          subtitle={`Supplier: ${selectedPurchase.supplier?.name || 'Unknown supplier'}`}
        >
          <div className="mini-stack">
            <div className="info-row">
              <div>
                <strong>Status</strong>
                <p>{selectedPurchase.status.replace('_', ' ')}</p>
              </div>
              <div>
                <strong>Expected</strong>
                <p>{selectedPurchase.expectedDate || 'Not set'}</p>
              </div>
              <div>
                <strong>Received</strong>
                <p>{selectedPurchase.receivedAt ? new Date(selectedPurchase.receivedAt).toLocaleString() : 'Pending'}</p>
              </div>
            </div>
            <div>
              <strong>Notes</strong>
              <p>{selectedPurchase.notes || 'No notes recorded.'}</p>
            </div>
          </div>
          <DataTable headers={['Product', 'Ordered', 'Received', 'Unit Cost', 'Subtotal']}>
            {selectedPurchase.items.map((item) => (
              <tr key={item.id}>
                <td>{item.product?.name || `Product #${item.productId}`}</td>
                <td>{item.orderedQuantity}</td>
                <td>{item.receivedQuantity}</td>
                <td>{formatCurrency(item.unitCost)}</td>
                <td>{formatCurrency(item.subtotal)}</td>
              </tr>
            ))}
          </DataTable>
        </SectionCard>
      ) : null}
      <ConfirmDialog
        isOpen={Boolean(purchaseToReceive)}
        title="Receive purchase order"
        description={`Receive stock for purchase order #${purchaseToReceive?.id || ''}? This will increase on-hand inventory and record stock movement.`}
        confirmLabel="Receive Order"
        tone="neutral"
        onCancel={() => setPurchaseToReceive(null)}
        onConfirm={handleReceivePurchase}
      />
    </div>
  );
};

export default PurchasesPage;
