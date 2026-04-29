import React, { useEffect, useState } from 'react';
import { FiArrowLeft } from 'react-icons/fi';
import { useNavigate, useParams } from 'react-router-dom';
import {
  createProduct,
  fetchProduct,
  updateProduct,
} from '../api/products';
import { fetchSuppliers } from '../api/suppliers';
import { PageHeader, SectionCard, renderIcon } from '../components/ui';
import { useToast } from '../contexts/ToastContext';

const categories = [
  { value: 'Tools', label: 'Tools' },
  { value: 'Plumbing', label: 'Plumbing' },
  { value: 'Electrical', label: 'Electrical' },
  { value: 'Paint', label: 'Paint' },
  { value: 'Construction Materials', label: 'Construction Materials' },
];

const ProductFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    sku: '',
    description: '',
    category: categories[0].value,
    supplier: '',
    costPrice: 0,
    sellingPrice: 0,
    quantity: 0,
    reorderLevel: 0,
  });
  const [loading, setLoading] = useState(false);
  const [supplierSuggestions, setSupplierSuggestions] = useState<string[]>([]);

  useEffect(() => {
    fetchSuppliers()
      .then((suppliers) => setSupplierSuggestions(suppliers.map((supplier) => supplier.name)))
      .catch(() => setSupplierSuggestions([]));

    if (!id) return;
    setLoading(true);
    fetchProduct(id)
      .then((product) => {
        setForm({
          name: product.name,
          sku: product.sku,
          description: product.description || '',
          category: product.category,
          supplier: product.supplier,
          costPrice: product.costPrice,
          sellingPrice: product.sellingPrice,
          quantity: product.quantity,
          reorderLevel: product.reorderLevel,
        });
      })
      .catch((err: unknown) => {
        const message = (err as any)?.response?.data?.message || 'Could not load product';
        showToast('error', message);
      })
      .finally(() => setLoading(false));
  }, [id, showToast]);

  const handleChange = (field: string, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const payload = {
      name: form.name,
      sku: form.sku,
      description: form.description,
      category: form.category,
      supplier: form.supplier,
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      quantity: Number(form.quantity),
      reorderLevel: Number(form.reorderLevel),
    };

    try {
      if (isEdit && id) {
        await updateProduct(id, payload);
        showToast('success', 'Product updated successfully.');
      } else {
        await createProduct(payload);
        showToast('success', 'Product created successfully.');
      }
      navigate('/products');
    } catch (err: unknown) {
      const message = (err as any)?.response?.data?.message || 'Could not save product';
      showToast('error', message);
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        title={isEdit ? 'Edit Product' : 'New Product'}
        subtitle="Capture pricing, supplier, category, and reorder details."
        action={
          <button className="button button--ghost" type="button" onClick={() => navigate('/products')}>
            {renderIcon(FiArrowLeft)}
            Back
          </button>
        }
      />
      <SectionCard title="Product Details" subtitle="Save a clean, searchable inventory record.">
        <form className="form-grid form-grid--two" onSubmit={handleSubmit}>
          <input id="name" value={form.name} onChange={(e) => handleChange('name', e.target.value)} placeholder="Product name" required />
          <input id="sku" value={form.sku} onChange={(e) => handleChange('sku', e.target.value)} placeholder="SKU / Barcode" required />
          <textarea
            id="description"
            className="product-form__textarea"
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={4}
            placeholder="Description"
          />
          <select id="category" value={form.category} onChange={(e) => handleChange('category', e.target.value)} required title="Select category">
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
          <input
            id="supplier"
            value={form.supplier}
            onChange={(e) => handleChange('supplier', e.target.value)}
            placeholder="Supplier"
            list="supplier-suggestions"
            required
          />
          <datalist id="supplier-suggestions">
            {supplierSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <input id="costPrice" type="number" step="0.01" value={form.costPrice} onChange={(e) => handleChange('costPrice', e.target.value)} placeholder="Cost price" required />
          <input id="sellingPrice" type="number" step="0.01" value={form.sellingPrice} onChange={(e) => handleChange('sellingPrice', e.target.value)} placeholder="Selling price" required />
          <input id="quantity" type="number" value={form.quantity} onChange={(e) => handleChange('quantity', e.target.value)} placeholder="Quantity" required />
          <input id="reorderLevel" type="number" value={form.reorderLevel} onChange={(e) => handleChange('reorderLevel', e.target.value)} placeholder="Reorder level" required />
          <div className="split-actions">
            <button className="button" type="submit" disabled={loading}>
              {isEdit ? 'Save Changes' : 'Create Product'}
            </button>
            <button className="button button--ghost" type="button" onClick={() => navigate('/products')}>
              Cancel
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
};

export default ProductFormPage;
