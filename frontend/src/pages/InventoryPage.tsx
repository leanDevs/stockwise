import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchInventoryCategoryMix, fetchPurchaseStatusBreakdown, PiePoint } from '../api/analytics';
import { fetchProducts, fetchLowStockProducts, fetchOutOfStockProducts, fetchStockMovements, adjustProductStock, Product, StockMovement } from '../api/products';
import { buildPieChartOptions, ChartCard } from '../components/charts';
import { DataTable, PageHeader, Pagination, SectionCard, StatCard, StatusBadge, renderIcon } from '../components/ui';
import { FiAlertTriangle, FiPackage, FiRefreshCcw, FiXOctagon } from 'react-icons/fi';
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

const movementTypes = [
  { value: 'damaged', label: 'Damaged' },
  { value: 'returned', label: 'Returned' },
  { value: 'expired', label: 'Expired' },
  { value: 'adjustment', label: 'Adjustment' },
  { value: 'purchase', label: 'Purchase' },
];

const InventoryPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [outOfStock, setOutOfStock] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [quantityChange, setQuantityChange] = useState<number>(0);
  const [type, setType] = useState('adjustment');
  const [reason, setReason] = useState('');
  const [categoryMix, setCategoryMix] = useState<PiePoint[]>([]);
  const [purchaseStatus, setPurchaseStatus] = useState<PiePoint[]>([]);
  const [productsPage, setProductsPage] = useState(1);
  const [movementsPage, setMovementsPage] = useState(1);
  const { showToast } = useToast();

  const loadAllData = useCallback(async () => {
    try {
      const [allProducts, low, out, allMovements, categoryMixData, purchaseStatusData] = await Promise.all([
        fetchProducts(),
        fetchLowStockProducts(),
        fetchOutOfStockProducts(),
        fetchStockMovements(),
        fetchInventoryCategoryMix(),
        fetchPurchaseStatusBreakdown(),
      ]);
      setProducts(allProducts);
      setLowStock(low);
      setOutOfStock(out);
      setMovements(allMovements);
      setCategoryMix(categoryMixData);
      setPurchaseStatus(purchaseStatusData);
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to load inventory data'));
    }
  }, [showToast]);

  useEffect(() => {
    loadAllData();
    const interval = setInterval(() => {
      loadAllData();
    }, 5000);
    return () => clearInterval(interval);
  }, [loadAllData]);

  const pagedProducts = useMemo(
    () => paginateItems(products, clampPage(productsPage, products.length), PAGE_SIZE),
    [products, productsPage],
  );
  const pagedMovements = useMemo(
    () => paginateItems(movements, clampPage(movementsPage, movements.length), PAGE_SIZE),
    [movements, movementsPage],
  );

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      showToast('error', 'Select a product to adjust');
      return;
    }

    try {
      await adjustProductStock(selectedProduct, quantityChange, type as any, reason);
      showToast('success', 'Stock updated successfully.');
      setReason('');
      setQuantityChange(0);
      await loadAllData();
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Could not adjust stock'));
    }
  };

  return (
    <div className="page-stack">
      <PageHeader title="Inventory Monitoring" subtitle="Watch live stock levels, reorder risk, and movement history." />
      <div className="stats-grid stats-grid--compact">
        <StatCard icon={FiPackage} title="Tracked Products" value={String(products.length)} />
        <StatCard icon={FiAlertTriangle} title="Low Stock" value={String(lowStock.length)} tone="warning" />
        <StatCard icon={FiXOctagon} title="Out of Stock" value={String(outOfStock.length)} tone="danger" />
      </div>

      <div className="analytics-grid">
        <ChartCard
          title="Inventory Mix"
          subtitle="Category distribution across tracked stock."
          insights={[
            `${products.length} products currently tracked`,
            `${lowStock.length} items near reorder`,
          ]}
          options={
            categoryMix.length
              ? buildPieChartOptions('Inventory Mix', 'Products', categoryMix)
              : undefined
          }
        />
        <ChartCard
          title="Purchase Flow"
          subtitle="Purchase order status view for stock-facing roles."
          insights={[
            `${purchaseStatus.reduce((sum, item) => sum + item.y, 0)} purchase orders in scope`,
            `${outOfStock.length} items are already out of stock`,
          ]}
          options={
            purchaseStatus.length
              ? buildPieChartOptions('Purchase Flow', 'Orders', purchaseStatus)
              : undefined
          }
        />
      </div>

      <SectionCard title="Stock Adjustment" subtitle="Record damage, returns, purchases, or manual corrections.">
        <form onSubmit={handleAdjust} className="form-grid form-grid--two">
          <select id="product-select" value={selectedProduct ?? ''} onChange={(e) => setSelectedProduct(Number(e.target.value))} required title="Select product">
            <option value="">Select product</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Qty {p.quantity})
              </option>
            ))}
          </select>
          <select id="type" value={type} onChange={(e) => setType(e.target.value)} required title="Select adjustment type">
            {movementTypes.map((item) => (
              <option value={item.value} key={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <input id="quantity-change" type="number" value={quantityChange} onChange={(e) => setQuantityChange(Number(e.target.value))} required placeholder="Quantity change" />
          <input id="reason" type="text" placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button type="submit" className="button">{renderIcon(FiRefreshCcw)} Apply Adjustment</button>
        </form>
      </SectionCard>

      <SectionCard title="Current Stock" subtitle="Live inventory status across all catalog items.">
        <DataTable headers={['Product', 'SKU', 'Category', 'Qty', 'Reorder', 'Status']}>
          {pagedProducts.map((product) => {
            const isLow = product.quantity <= product.reorderLevel && product.quantity > 0;
            const isOut = product.quantity <= 0;
            return (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>{product.sku}</td>
                <td>{product.category}</td>
                <td>{product.quantity}</td>
                <td>{product.reorderLevel}</td>
                <td>
                  <StatusBadge tone={isOut ? 'danger' : isLow ? 'warning' : 'success'}>
                    {isOut ? 'Out of stock' : isLow ? 'Low stock' : 'Normal'}
                  </StatusBadge>
                </td>
              </tr>
            );
          })}
        </DataTable>
        <Pagination
          page={clampPage(productsPage, products.length)}
          pageSize={PAGE_SIZE}
          totalItems={products.length}
          onPageChange={setProductsPage}
          label="products"
        />
      </SectionCard>

      <SectionCard title="Stock Movement History" subtitle="Audit recent inventory changes.">
        <DataTable headers={['Date', 'Product', 'Type', 'Qty Change', 'Reason']}>
          {movements.length === 0 ? (
            <tr>
              <td colSpan={5}>No movement history.</td>
            </tr>
          ) : (
            pagedMovements.map((movement) => (
              <tr key={movement.id}>
                <td>{new Date(movement.createdAt).toLocaleString()}</td>
                <td>{movement.product?.name || 'Unknown'}</td>
                <td>{movement.type}</td>
                <td>{movement.quantityChange}</td>
                <td>{movement.reason || '-'}</td>
              </tr>
            ))
          )}
        </DataTable>
        <Pagination
          page={clampPage(movementsPage, movements.length)}
          pageSize={PAGE_SIZE}
          totalItems={movements.length}
          onPageChange={setMovementsPage}
          label="movements"
        />
      </SectionCard>
    </div>
  );
};

export default InventoryPage;
