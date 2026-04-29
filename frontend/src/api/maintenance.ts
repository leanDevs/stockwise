import { api } from './base';

export interface BackupEntry {
  filename: string;
  size: number;
  createdAt: string;
}

export const fetchBackups = async () => {
  const response = await api.get<BackupEntry[]>('/maintenance/backups');
  return response.data;
};

export const createBackup = async () => {
  const response = await api.post('/maintenance/backup');
  return response.data;
};

export const restoreBackup = async (filename: string) => {
  const response = await api.post('/maintenance/restore', { filename });
  return response.data;
};

export const downloadBackup = async (filename: string) => {
  const response = await api.get(`/maintenance/backups/${filename}`, {
    responseType: 'blob',
  });
  return response.data as Blob;
};
