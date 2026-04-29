import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createExpense,
  deleteExpense,
  Expense,
  ExpenseCategory,
  fetchExpenses,
  fetchMonthlyExpenses,
  fetchYearlyExpenses,
} from '../api/expenses';
import { ConfirmDialog, DataTable, formatCurrency, PageHeader, Pagination, SectionCard, StatCard } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { FaPesoSign } from 'react-icons/fa6';
import { FiCalendar } from 'react-icons/fi';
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

const ExpensesPage: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [yearlyTotal, setYearlyTotal] = useState(0);
  const [form, setForm] = useState({
    category: 'utilities' as ExpenseCategory,
    title: '',
    description: '',
    amount: 0,
    expenseDate: new Date().toISOString().slice(0, 10),
  });
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [page, setPage] = useState(1);
  const { showToast } = useToast();

  const loadData = useCallback(async () => {
    try {
      const [expenseData, monthly, yearly] = await Promise.all([
        fetchExpenses(),
        fetchMonthlyExpenses(),
        fetchYearlyExpenses(),
      ]);
      setExpenses(expenseData);
      setMonthlyTotal(monthly.totalAmount);
      setYearlyTotal(yearly.totalAmount);
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to load expenses'));
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pagedExpenses = useMemo(
    () => paginateItems(expenses, clampPage(page, expenses.length), PAGE_SIZE),
    [expenses, page],
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    try {
      await createExpense(form);
      setForm({
        category: 'utilities' as ExpenseCategory,
        title: '',
        description: '',
        amount: 0,
        expenseDate: new Date().toISOString().slice(0, 10),
      });
      showToast('success', 'Expense saved successfully.');
      await loadData();
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to save expense'));
    }
  };

  const handleDeleteExpense = async () => {
    if (!expenseToDelete) {
      return;
    }

    const currentExpenseToDelete = expenseToDelete;

    try {
      await deleteExpense(currentExpenseToDelete.id);
      setExpenseToDelete(null);
      showToast('success', 'Expense deleted successfully.');
      await loadData();
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to delete expense'));
    }
  };

  return (
    <div className="page-stack">
      <PageHeader title="Expenses" subtitle="Track operating costs for a clearer monthly and yearly financial picture." />
      <div className="stats-grid stats-grid--compact">
        <StatCard icon={FaPesoSign} title="Monthly Expenses" value={formatCurrency(monthlyTotal)} tone="danger" />
        <StatCard icon={FiCalendar} title="Yearly Expenses" value={formatCurrency(yearlyTotal)} tone="warning" />
      </div>
      <div className="two-column-grid">
        <SectionCard title="Record Expense" subtitle="Capture the latest operating expense.">
          <form className="form-grid" onSubmit={handleSubmit}>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })} title="Category">
              <option value="restocking">Restocking</option>
              <option value="utilities">Utilities</option>
              <option value="rent">Rent</option>
              <option value="salaries">Salaries</option>
              <option value="other">Other</option>
            </select>
            <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            <input type="number" min={0.01} step="0.01" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} required />
            <input type="date" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} />
            <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <button className="button" type="submit">Save Expense</button>
          </form>
        </SectionCard>

        <SectionCard title="Expense Ledger" subtitle="Recent expense entries.">
          <DataTable headers={['Date', 'Title', 'Category', 'Amount', 'Actions']}>
            {pagedExpenses.map((expense) => (
              <tr key={expense.id}>
                <td>{expense.expenseDate}</td>
                <td>{expense.title}</td>
                <td>{expense.category}</td>
                <td>{formatCurrency(expense.amount)}</td>
                <td className="table-actions">
                  <button className="button button--ghost-danger" onClick={() => setExpenseToDelete(expense)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </DataTable>
          <Pagination
            page={clampPage(page, expenses.length)}
            pageSize={PAGE_SIZE}
            totalItems={expenses.length}
            onPageChange={setPage}
            label="expenses"
          />
        </SectionCard>
      </div>
      <ConfirmDialog
        isOpen={Boolean(expenseToDelete)}
        title="Delete expense"
        description={`Delete ${expenseToDelete?.title || 'this expense entry'} from the ledger?`}
        confirmLabel="Delete Expense"
        onCancel={() => setExpenseToDelete(null)}
        onConfirm={handleDeleteExpense}
      />
    </div>
  );
};

export default ExpensesPage;
