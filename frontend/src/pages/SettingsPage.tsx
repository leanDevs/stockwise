import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { createBackup, downloadBackup, fetchBackups, restoreBackup, BackupEntry } from '../api/maintenance';
import { ConfirmDialog, DataTable, PageHeader, SectionCard } from '../components/ui';
import { useToast } from '../contexts/ToastContext';

const SettingsPage: React.FC = () => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [backupToRestore, setBackupToRestore] = useState<BackupEntry | null>(null);
  const { changePassword, user } = useAuth();
  const { showToast } = useToast();

  const loadBackups = useCallback(async () => {
    if (user?.role !== 'admin') {
      return;
    }

    try {
      setBackups(await fetchBackups());
    } catch (err) {
      showToast('error', 'Failed to load backups');
    }
  }, [showToast, user?.role]);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('error', 'Passwords do not match');
      return;
    }

    try {
      await changePassword(newPassword);
      showToast('success', 'Password changed successfully.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      showToast('error', 'Failed to change password');
    }
  };

  const handleCreateBackup = async () => {
    try {
      await createBackup();
      showToast('success', 'Backup created successfully.');
      await loadBackups();
    } catch {
      showToast('error', 'Failed to create backup');
    }
  };

  const handleDownloadBackup = async (filename: string) => {
    try {
      const blob = await downloadBackup(filename);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      window.URL.revokeObjectURL(url);
      showToast('success', 'Backup downloaded successfully.');
    } catch {
      showToast('error', 'Failed to download backup');
    }
  };

  const handleRestoreBackup = async () => {
    if (!backupToRestore) {
      return;
    }

    const currentBackupToRestore = backupToRestore;

    try {
      await restoreBackup(currentBackupToRestore.filename);
      setBackupToRestore(null);
      showToast('success', 'Backup restored successfully.');
      await loadBackups();
    } catch {
      showToast('error', 'Failed to restore backup');
    }
  };

  return (
    <div className="page-stack">
      <PageHeader title="Settings" subtitle="Update your account security and maintain strong credentials." />
      <SectionCard title="Change Password" subtitle="Use a unique password with at least 6 characters.">
        <form className="form-grid form-grid--narrow" onSubmit={handleSubmit}>
          <input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" required />
          <input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm password" required />
          <button className="button" type="submit">Update Password</button>
        </form>
      </SectionCard>
      {user?.role === 'admin' ? (
        <SectionCard title="Backup & Recovery" subtitle="Create manual backups, download them, and restore the system state when needed.">
          <div className="split-actions">
            <button className="button" type="button" onClick={handleCreateBackup}>
              Create Backup
            </button>
          </div>
          <DataTable headers={['Filename', 'Created', 'Size', 'Actions']}>
            {backups.map((backup) => (
              <tr key={backup.filename}>
                <td>{backup.filename}</td>
                <td>{new Date(backup.createdAt).toLocaleString()}</td>
                <td>{(backup.size / 1024).toFixed(1)} KB</td>
                <td className="table-actions">
                  <button
                    className="button button--ghost"
                    type="button"
                    onClick={() => handleDownloadBackup(backup.filename)}
                  >
                    Download
                  </button>
                  <button className="button button--ghost-danger" type="button" onClick={() => setBackupToRestore(backup)}>
                    Restore
                  </button>
                </td>
              </tr>
            ))}
          </DataTable>
        </SectionCard>
      ) : null}
      <ConfirmDialog
        isOpen={Boolean(backupToRestore)}
        title="Restore backup"
        description={`Restore ${backupToRestore?.filename || 'this backup'}? This will replace current database records.`}
        confirmLabel="Restore Backup"
        onCancel={() => setBackupToRestore(null)}
        onConfirm={handleRestoreBackup}
      />
    </div>
  );
};

export default SettingsPage;
