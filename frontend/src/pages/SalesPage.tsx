import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FiPrinter, FiShoppingCart, FiTrash2 } from 'react-icons/fi';
import { fetchProductMovers, fetchSalesTrend, ProductMoversResponse, TrendChartResponse } from '../api/analytics';
import { fetchProducts, Product } from '../api/products';
import {
  createSale,
  fetchDailySales,
  fetchMonthlySales,
  fetchYearlySales,
  Sale,
  SaleItemPayload,
  SalesSummary,
} from '../api/sales';
import { buildColumnChartOptions, buildLineChartOptions, ChartCard } from '../components/charts';
import { DataTable, formatCurrency, PageHeader, renderIcon, SectionCard, StatCard } from '../components/ui';
import { useToast } from '../contexts/ToastContext';

interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  available: number;
  subtotal: number;
}

const SalesPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | ''>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const [dailySummary, setDailySummary] = useState<SalesSummary | null>(null);
  const [monthlySummary, setMonthlySummary] = useState<SalesSummary | null>(null);
  const [yearlySummary, setYearlySummary] = useState<SalesSummary | null>(null);
  const [salesTrend, setSalesTrend] = useState<TrendChartResponse | null>(null);
  const [productMovers, setProductMovers] = useState<ProductMoversResponse | null>(null);
  const { showToast } = useToast();

  const saleTotal = useMemo(() => cart.reduce((sum, item) => sum + item.subtotal, 0), [cart]);

  const loadData = useCallback(async () => {
    try {
      const [productData, daily, monthly, yearly, salesTrendData, moversData] = await Promise.all([
        fetchProducts(),
        fetchDailySales(),
        fetchMonthlySales(),
        fetchYearlySales(),
        fetchSalesTrend({ granularity: 'daily' }),
        fetchProductMovers({ limit: 5 }),
      ]);
      setProducts(productData);
      setDailySummary(daily);
      setMonthlySummary(monthly);
      setYearlySummary(yearly);
      setSalesTrend(salesTrendData);
      setProductMovers(moversData);
    } catch (err: unknown) {
      showToast(
        'error',
        (err as any)?.response?.data?.message || 'Failed to load sales data',
      );
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddToCart = () => {
    if (!selectedProductId) {
      showToast('error', 'Please select a product.');
      return;
    }

    const product = products.find((item) => item.id === selectedProductId);
    if (!product) {
      showToast('error', 'The selected product could not be found.');
      return;
    }

    if (quantity < 1) {
      showToast('error', 'Quantity must be at least 1.');
      return;
    }

    const existingQuantity = cart.find((item) => item.productId === product.id)?.quantity ?? 0;
    if (existingQuantity + quantity > product.quantity) {
      showToast(
        'error',
        `Only ${product.quantity - existingQuantity} units are available for ${product.name}.`,
      );
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                quantity: item.quantity + quantity,
                subtotal: Number(((item.quantity + quantity) * item.price).toFixed(2)),
              }
            : item,
        );
      }

      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.sellingPrice,
          available: product.quantity,
          quantity,
          subtotal: Number((product.sellingPrice * quantity).toFixed(2)),
        },
      ];
    });

    setQuantity(1);
    setSelectedProductId('');
  };

  const handleRemoveCartItem = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleSubmitSale = async (event: React.FormEvent) => {
    event.preventDefault();

    if (cart.length === 0) {
      showToast('error', 'Add at least one product to the sale.');
      return;
    }

    const payload: { items: SaleItemPayload[] } = {
      items: cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
      })),
    };

    try {
      const sale = await createSale(payload);
      setReceipt(sale);
      setCart([]);
      showToast('success', 'Sale completed successfully. Receipt is ready.');
      await loadData();
    } catch (err: unknown) {
      showToast(
        'error',
        (err as any)?.response?.data?.message || 'Failed to complete sale',
      );
    }
  };

  const productOptions = products.map((product) => (
    <option key={product.id} value={product.id}>
      {product.name} — {product.sku} (Qty {product.quantity})
    </option>
  ));

  return (
    <div className="page-stack">
      <PageHeader title="Sales Console" subtitle="Process transactions quickly and track sales performance in real time." />

      <div className="stats-grid stats-grid--compact">
        <StatCard icon={FiShoppingCart} title="Today" value={formatCurrency(dailySummary?.totalAmount ?? 0)} tone="success" hint={`${dailySummary?.totalTransactions ?? 0} sales`} />
        <StatCard icon={FiShoppingCart} title="This Month" value={formatCurrency(monthlySummary?.totalAmount ?? 0)} tone="warning" hint={`${monthlySummary?.totalTransactions ?? 0} sales`} />
        <StatCard icon={FiShoppingCart} title="This Year" value={formatCurrency(yearlySummary?.totalAmount ?? 0)} tone="neutral" hint={`${yearlySummary?.totalTransactions ?? 0} sales`} />
      </div>

      <div className="analytics-grid">
        <ChartCard
          title="Cashier Sales Trend"
          subtitle="Daily sales pacing for the current window."
          insights={[
            `${salesTrend?.comparison.deltaPercent ?? 0}% vs previous period`,
            `${dailySummary?.totalTransactions ?? 0} sales today`,
          ]}
          options={
            salesTrend?.labels.length
              ? buildLineChartOptions('Cashier Sales Trend', salesTrend.labels, salesTrend.series, 'currency')
              : undefined
          }
        />
        <ChartCard
          title="Counter Movers"
          subtitle="Fast-moving products helping the current sales mix."
          insights={[
            `${productMovers?.fastMoving[0]?.name || 'No leader yet'} leads the current window`,
            'Use this to prioritize quick-pick inventory near the counter',
          ]}
          options={
            productMovers?.fastMoving.length
              ? buildColumnChartOptions(
                  'Counter Movers',
                  productMovers.fastMoving.map((item) => item.name),
                  [
                    {
                      name: 'Units Sold',
                      data: productMovers.fastMoving.map((item) => item.quantitySold),
                    },
                  ],
                  'count',
                )
              : undefined
          }
        />
      </div>

      <div className="two-column-grid">
        <SectionCard title="New Sale" subtitle="Select products and build the current sale cart.">
          <form onSubmit={handleSubmitSale} className="form-grid">
            <select
              id="product-select"
              name="product"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(Number(e.target.value) || '')}
              required
              aria-label="Product"
              title="Product"
            >
              <option value="">Select a product</option>
              {productOptions}
            </select>
            <input id="quantity" type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} required />
            <button type="button" className="button" onClick={handleAddToCart}>Add to Cart</button>
          </form>
        </SectionCard>

        <SectionCard title="Sale Cart" subtitle="Review items before completing the transaction.">
          <DataTable headers={['Product', 'Qty', 'Price', 'Subtotal', '']}>
            {cart.length === 0 ? (
              <tr>
                <td colSpan={5}>Cart is empty. Add products to start a sale.</td>
              </tr>
            ) : (
              cart.map((item) => (
                <tr key={item.productId}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{formatCurrency(item.subtotal)}</td>
                  <td>
                    <button className="button button--ghost-danger" onClick={() => handleRemoveCartItem(item.productId)}>
                      {renderIcon(FiTrash2)}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </DataTable>
          {cart.length > 0 && (
            <div className="split-actions">
              <strong>Total: {formatCurrency(saleTotal)}</strong>
              <button className="button" onClick={handleSubmitSale}>Complete Sale</button>
            </div>
          )}
        </SectionCard>
      </div>

      {receipt && (
        <SectionCard
          title={`Receipt #${receipt.id}`}
          subtitle={new Date(receipt.createdAt).toLocaleString()}
          action={<button className="button button--ghost" onClick={() => window.print()}>{renderIcon(FiPrinter)} Print</button>}
        >
          <DataTable headers={['Product', 'Qty', 'Price', 'Subtotal']}>
            {receipt.items.map((item) => (
              <tr key={item.id}>
                <td>{item.product.name}</td>
                <td>{item.quantity}</td>
                <td>{formatCurrency(item.price)}</td>
                <td>{formatCurrency(item.subtotal)}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={3}><strong>Total</strong></td>
              <td><strong>{formatCurrency(receipt.totalAmount)}</strong></td>
            </tr>
          </DataTable>
        </SectionCard>
      )}
    </div>
  );
};

export default SalesPage;
