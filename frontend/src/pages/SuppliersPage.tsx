import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import {
  createSupplier,
  deleteSupplier,
  fetchSuppliers,
  Supplier,
  updateSupplier,
} from '../api/suppliers';
import {
  ConfirmDialog,
  DataTable,
  formatCurrency,
  PageHeader,
  Pagination,
  SectionCard,
  StatusBadge,
  renderIcon,
} from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { clampPage, PAGE_SIZE, paginateItems } from '../utils/pagination';

const emptyForm = {
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  paymentTermsDays: 30,
  outstandingBalance: 0,
};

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

const SuppliersPage: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [page, setPage] = useState(1);
  const [confirmState, setConfirmState] = useState<{
    supplier: Supplier;
    mode: 'delete' | 'toggle';
  } | null>(null);
  const { showToast } = useToast();

  const loadSuppliers = useCallback(async () => {
    try {
      const data = await fetchSuppliers();
      setSuppliers(data);
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to load suppliers'));
    }
  }, [showToast]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const pagedSuppliers = useMemo(
    () => paginateItems(suppliers, clampPage(page, suppliers.length), PAGE_SIZE),
    [page, suppliers],
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    try {
      await createSupplier({
        ...form,
        paymentTermsDays: Number(form.paymentTermsDays),
        outstandingBalance: Number(form.outstandingBalance),
      });
      setForm(emptyForm);
      showToast('success', 'Supplier added successfully.');
      await loadSuppliers();
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to save supplier'));
    }
  };

  const handleConfirm = async () => {
    if (!confirmState) return;

    const currentConfirmState = confirmState;

    try {
      if (currentConfirmState.mode === 'delete') {
        await deleteSupplier(currentConfirmState.supplier.id);
      } else {
        await updateSupplier(currentConfirmState.supplier.id, {
          isActive: !currentConfirmState.supplier.isActive,
        });
      }

      setConfirmState(null);
      showToast(
        'success',
        currentConfirmState.mode === 'delete'
          ? 'Supplier deleted successfully.'
          : `Supplier ${currentConfirmState.supplier.isActive ? 'paused' : 'activated'} successfully.`,
      );
      await loadSuppliers();
    } catch (err: unknown) {
      showToast(
        'error',
        getApiErrorMessage(
          err,
          currentConfirmState.mode === 'delete'
            ? 'Failed to delete supplier'
            : 'Failed to update supplier status',
        ),
      );
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        title="Suppliers"
        subtitle="Maintain supplier contacts, payment terms, and current balances."
      />

      <div className="two-column-grid">
        <SectionCard
          title="New Supplier"
          subtitle="Register a supplier for restocking workflows."
        >
          <form className="form-grid" onSubmit={handleSubmit}>
            <input
              placeholder="Supplier name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <input
              placeholder="Contact person"
              value={form.contactPerson}
              onChange={(e) =>
                setForm({ ...form, contactPerson: e.target.value })
              }
            />
            <input
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <input
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              placeholder="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <input
              type="number"
              min={0}
              placeholder="Payment terms (days)"
              value={form.paymentTermsDays}
              onChange={(e) =>
                setForm({ ...form, paymentTermsDays: Number(e.target.value) })
              }
            />
            <button className="button" type="submit">
              {renderIcon(FiPlus)} Add Supplier
            </button>
          </form>
        </SectionCard>

        <SectionCard
          title="Supplier Directory"
          subtitle="Track vendor readiness and balances."
        >
          <DataTable
            headers={['Name', 'Contact', 'Terms', 'Balance', 'Status', 'Actions']}
          >
            {pagedSuppliers.map((supplier) => (
              <tr key={supplier.id}>
                <td>
                  <strong>{supplier.name}</strong>
                  <div className="table-subtext">
                    {supplier.address || 'No address'}
                  </div>
                </td>
                <td>
                  {supplier.contactPerson ||
                    supplier.phone ||
                    supplier.email ||
                    '-'}
                </td>
                <td>{supplier.paymentTermsDays} days</td>
                <td>{formatCurrency(supplier.outstandingBalance)}</td>
                <td>
                  <StatusBadge tone={supplier.isActive ? 'success' : 'warning'}>
                    {supplier.isActive ? 'Active' : 'Paused'}
                  </StatusBadge>
                </td>
                <td className="table-actions">
                  <button
                    className="button button--ghost"
                    onClick={() => setConfirmState({ supplier, mode: 'toggle' })}
                  >
                    {supplier.isActive ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    className="button button--ghost-danger"
                    onClick={() => setConfirmState({ supplier, mode: 'delete' })}
                  >
                    {renderIcon(FiTrash2)}
                  </button>
                </td>
              </tr>
            ))}
          </DataTable>
          <Pagination
            page={clampPage(page, suppliers.length)}
            pageSize={PAGE_SIZE}
            totalItems={suppliers.length}
            onPageChange={setPage}
            label="suppliers"
          />
        </SectionCard>
      </div>
      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={
          confirmState?.mode === 'delete'
            ? 'Delete supplier'
            : `${confirmState?.supplier.isActive ? 'Pause' : 'Activate'} supplier`
        }
        description={
          confirmState?.mode === 'delete'
            ? `Remove ${confirmState?.supplier.name || 'this supplier'} from the supplier directory?`
            : `${confirmState?.supplier.isActive ? 'Pause' : 'Activate'} ${confirmState?.supplier.name || 'this supplier'} for purchasing workflows?`
        }
        confirmLabel={
          confirmState?.mode === 'delete'
            ? 'Delete Supplier'
            : confirmState?.supplier.isActive
              ? 'Pause Supplier'
              : 'Activate Supplier'
        }
        onCancel={() => setConfirmState(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
};

export default SuppliersPage;
