import axios from 'axios';

export const apiUrl = process.env.REACT_APP_API_URL ?? 'http://localhost:3001';

export const api = axios.create({
  baseURL: apiUrl,
});

export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    axios.defaults.headers.common.Authorization = `Bearer ${token}`;
    return;
  }

  delete api.defaults.headers.common.Authorization;
  delete axios.defaults.headers.common.Authorization;
};
