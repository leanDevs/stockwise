import React, { useEffect, useMemo, useState } from 'react';
import { FiPlus, FiSearch } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { deleteProduct, fetchProducts, Product, updateProductStatus } from '../api/products';
import { ConfirmDialog, DataTable, FilterBar, formatCurrency, PageHeader, Pagination, SectionCard, StatusBadge, renderIcon } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { clampPage, PAGE_SIZE, paginateItems } from '../utils/pagination';

const categories = [
  { value: '', label: 'All categories' },
  { value: 'Tools', label: 'Tools' },
  { value: 'Plumbing', label: 'Plumbing' },
  { value: 'Electrical', label: 'Electrical' },
  { value: 'Paint', label: 'Paint' },
  { value: 'Construction Materials', label: 'Construction Materials' },
];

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

const ProductListPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    product: Product;
    mode: 'delete' | 'archive';
  } | null>(null);
  const [page, setPage] = useState(1);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await fetchProducts({ search, category });
      setProducts(data);
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Could not load products'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category]);

  useEffect(() => {
    setPage(1);
  }, [search, category]);

  const pagedProducts = useMemo(
    () => paginateItems(products, clampPage(page, products.length), PAGE_SIZE),
    [page, products],
  );

  const handleConfirm = async () => {
    if (!confirmState) return;

    const currentConfirmState = confirmState;

    try {
      if (currentConfirmState.mode === 'delete') {
        await deleteProduct(currentConfirmState.product.id);
      } else {
        await updateProductStatus(currentConfirmState.product.id, false);
      }

      setProducts((prev) => prev.filter((product) => product.id !== currentConfirmState.product.id));
      setConfirmState(null);
      showToast(
        'success',
        currentConfirmState.mode === 'delete'
          ? 'Product deleted successfully.'
          : 'Product archived successfully.',
      );
    } catch (err: unknown) {
      showToast(
        'error',
        getApiErrorMessage(
          err,
          currentConfirmState.mode === 'delete'
            ? 'Failed to delete product'
            : 'Failed to archive product',
        ),
      );
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        title="Product Catalog"
        subtitle="Manage SKUs, suppliers, pricing, and stock thresholds."
        action={
          <button className="button" onClick={() => navigate('/products/new')}>
            {renderIcon(FiPlus)}
            Add Product
          </button>
        }
      />

      <SectionCard title="Inventory Items" subtitle="Search and filter your current product catalog.">
        <FilterBar>
          <div className="field-with-icon">
            {renderIcon(FiSearch)}
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, SKU or supplier"
              aria-label="Search products"
            />
          </div>
          <select
            id="category-filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            title="Filter by category"
          >
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </FilterBar>

        <DataTable headers={['Name', 'SKU', 'Category', 'Supplier', 'Qty', 'Status', 'Price', 'Actions']}>
          {loading ? (
            <tr>
              <td colSpan={8}>Loading...</td>
            </tr>
          ) : products.length === 0 ? (
            <tr>
              <td colSpan={8}>No products found.</td>
            </tr>
          ) : (
            pagedProducts.map((product) => {
              const isOut = product.quantity <= 0;
              const isLow = product.quantity > 0 && product.quantity <= product.reorderLevel;
              return (
                <tr key={product.id}>
                  <td>
                    <strong>{product.name}</strong>
                    <div className="table-subtext">{product.description || 'No description'}</div>
                  </td>
                  <td>{product.sku}</td>
                  <td>{product.category}</td>
                  <td>{product.supplier}</td>
                  <td>{product.quantity}</td>
                  <td>
                    <StatusBadge tone={isOut ? 'danger' : isLow ? 'warning' : 'success'}>
                      {isOut ? 'Out of stock' : isLow ? 'Low stock' : 'Healthy'}
                    </StatusBadge>
                  </td>
                  <td>{formatCurrency(product.sellingPrice)}</td>
                  <td className="table-actions">
                    <button className="button button--ghost" onClick={() => navigate(`/products/${product.id}/edit`)}>
                      Edit
                    </button>
                    <button className="button button--ghost" onClick={() => setConfirmState({ product, mode: 'archive' })}>
                      Archive
                    </button>
                    <button className="button button--ghost-danger" onClick={() => setConfirmState({ product, mode: 'delete' })}>
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </DataTable>
        <Pagination
          page={clampPage(page, products.length)}
          pageSize={PAGE_SIZE}
          totalItems={products.length}
          onPageChange={setPage}
          label="products"
        />
      </SectionCard>
      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={confirmState?.mode === 'delete' ? 'Delete product' : 'Archive product'}
        description={
          confirmState?.mode === 'delete'
            ? `Remove ${confirmState?.product.name || 'this product'} from the catalog? This cannot be undone.`
            : `Archive ${confirmState?.product.name || 'this product'} so it is hidden from active product lists?`
        }
        confirmLabel={confirmState?.mode === 'delete' ? 'Delete Product' : 'Archive Product'}
        onCancel={() => setConfirmState(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
};

export default ProductListPage;
