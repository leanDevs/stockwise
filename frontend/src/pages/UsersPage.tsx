import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createUser, fetchUsers, updateUser, UserSummary } from '../api/users';
import { ConfirmDialog, DataTable, PageHeader, Pagination, SectionCard, StatusBadge } from '../components/ui';
import { UserRole } from '../api/auth';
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

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    password: '',
    role: 'cashier' as UserRole,
  });
  const [userToToggle, setUserToToggle] = useState<UserSummary | null>(null);
  const [page, setPage] = useState(1);
  const { showToast } = useToast();

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await fetchUsers());
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to load users'));
    }
  }, [showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const pagedUsers = useMemo(
    () => paginateItems(users, clampPage(page, users.length), PAGE_SIZE),
    [page, users],
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    try {
      await createUser(form);
      await loadUsers();
      setForm({ username: '', fullName: '', password: '', role: 'cashier' });
      showToast('success', 'User created successfully.');
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to create user'));
    }
  };

  const handleToggleUser = async () => {
    if (!userToToggle) {
      return;
    }

    const currentUserToToggle = userToToggle;

    try {
      await updateUser(currentUserToToggle.id, {
        isActive: !currentUserToToggle.isActive,
      });
      setUserToToggle(null);
      showToast(
        'success',
        `User ${currentUserToToggle.isActive ? 'deactivated' : 'activated'} successfully.`,
      );
      await loadUsers();
    } catch (err: unknown) {
      showToast('error', getApiErrorMessage(err, 'Failed to update user status'));
    }
  };

  return (
    <div className="page-stack">
      <PageHeader title="Users" subtitle="Create role-based accounts for admin, cashier, and inventory staff." />
      <div className="two-column-grid">
        <SectionCard title="Create User" subtitle="Provision a new account.">
          <form className="form-grid" onSubmit={handleSubmit}>
            <input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            <input placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            <input placeholder="Temporary password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })} title="Role">
              <option value="admin">Admin</option>
              <option value="cashier">Cashier</option>
              <option value="inventory_staff">Inventory Staff</option>
            </select>
            <button className="button" type="submit">Create Account</button>
          </form>
        </SectionCard>

        <SectionCard title="Team Access" subtitle="Current users and active status.">
          <DataTable headers={['Name', 'Username', 'Role', 'Status', 'Actions']}>
            {pagedUsers.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}</td>
                <td>{user.username}</td>
                <td>{user.role}</td>
                <td>
                  <StatusBadge tone={user.isActive ? 'success' : 'warning'}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </StatusBadge>
                </td>
                <td className="table-actions">
                  <button className="button button--ghost" onClick={() => setUserToToggle(user)}>
                    Toggle
                  </button>
                </td>
              </tr>
            ))}
          </DataTable>
          <Pagination
            page={clampPage(page, users.length)}
            pageSize={PAGE_SIZE}
            totalItems={users.length}
            onPageChange={setPage}
            label="users"
          />
        </SectionCard>
      </div>
      <ConfirmDialog
        isOpen={Boolean(userToToggle)}
        title={`${userToToggle?.isActive ? 'Deactivate' : 'Activate'} user`}
        description={`${userToToggle?.isActive ? 'Deactivate' : 'Activate'} ${userToToggle?.fullName || 'this user'}?`}
        confirmLabel={userToToggle?.isActive ? 'Deactivate User' : 'Activate User'}
        onCancel={() => setUserToToggle(null)}
        onConfirm={handleToggleUser}
      />
    </div>
  );
};

export default UsersPage;
