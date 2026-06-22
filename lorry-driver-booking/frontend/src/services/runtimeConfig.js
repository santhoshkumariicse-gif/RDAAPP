const API_BASE_URL_STORAGE_KEY = 'lorrybook_api_base_url';
const SOCKET_URL_STORAGE_KEY = 'lorrybook_socket_url';

const readStorage = (key) => {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(key);
};

const writeStorage = (key, value) => {
  if (typeof window === 'undefined') return;

  if (value) {
    window.localStorage.setItem(key, value);
  } else {
    window.localStorage.removeItem(key);
  }
};

const trimTrailingSlash = (value) => value.replace(/\/+$/, '');

export const deriveSocketUrlFromApiUrl = (apiUrl) => {
  if (!apiUrl) return 'http://localhost:5002';

  if (apiUrl.startsWith('http://') || apiUrl.startsWith('https://')) {
    try {
      const url = new URL(apiUrl);
      return url.origin;
    } catch {
      return trimTrailingSlash(apiUrl.replace(/\/api\/?$/i, ''));
    }
  }

  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  return 'http://localhost:5002';
};

export const getApiBaseUrl = () => {
  const stored = readStorage(API_BASE_URL_STORAGE_KEY);
  return stored || import.meta.env.VITE_API_BASE_URL || '/api';
};

export const getSocketUrl = () => {
  const stored = readStorage(SOCKET_URL_STORAGE_KEY);
  if (stored) return stored;

  const envSocket = import.meta.env.VITE_API_URL;
  if (envSocket) return envSocket;

  return deriveSocketUrlFromApiUrl(getApiBaseUrl());
};

export const getBackendConfig = () => ({
  apiBaseUrl: getApiBaseUrl(),
  socketUrl: getSocketUrl(),
});

export const setBackendConfig = ({ apiBaseUrl, socketUrl }) => {
  writeStorage(API_BASE_URL_STORAGE_KEY, apiBaseUrl?.trim() || '');
  writeStorage(SOCKET_URL_STORAGE_KEY, socketUrl?.trim() || '');
};

export const clearBackendConfig = () => {
  writeStorage(API_BASE_URL_STORAGE_KEY, '');
  writeStorage(SOCKET_URL_STORAGE_KEY, '');
};

export const isPrivateBackendUrl = (value) => /localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\./i.test(value || '');