import axios from 'axios';

const apiMeta = document.querySelector('meta[name="admin-api-base"]');
const apiOrigin = import.meta.env.VITE_API_URL || window.location.origin;
const apiBase = new URL(apiMeta?.content || '/api/admin', apiOrigin);
const userBase = new URL('/api/user', apiOrigin);
const tokenKey = 'smartcoach.admin.token';

if (!apiBase.pathname.endsWith('/')) apiBase.pathname += '/';

const apiClient = axios.create({
  baseURL: apiBase.toString(),
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

const userClient = axios.create({
  baseURL: userBase.toString().replace(/\/$/, ''),
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

export function getAdminToken() {
  return sessionStorage.getItem(tokenKey) || '';
}

export function setAdminToken(token) {
  sessionStorage.setItem(tokenKey, token);
}

export function clearAdminToken() {
  sessionStorage.removeItem(tokenKey);
}

function readCookie(name) {
  const cookie = document.cookie.split('; ').find((item) => item.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : '';
}

let csrfRequest;

async function ensureCsrfCookie() {
  if (readCookie('XSRF-TOKEN')) return;
  if (!csrfRequest) {
    csrfRequest = axios.get(new URL('/sanctum/csrf-cookie', apiBase.origin).toString(), {
      withCredentials: true,
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).catch(() => null).finally(() => {
      csrfRequest = null;
    });
  }
  await csrfRequest;
}

export async function userApi(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) await ensureCsrfCookie();
  try {
    const response = await userClient.request({
      url: String(path).replace(/^\/+/, ''),
      method,
      data: options.data,
      headers: options.headers,
      responseType: options.responseType,
    });
    return response.data ?? {};
  } catch (error) {
    if ([401, 403].includes(error?.response?.status)) {
      window.dispatchEvent(new Event('user:unauthorized'));
    }
    throw error;
  }
}

function handleRequestError(error, isLoginRequest = false) {
  if (!isLoginRequest && [401, 403].includes(error?.response?.status)) {
    clearAdminToken();
    window.dispatchEvent(new Event('admin:unauthorized'));
  }
  throw error;
}

export function apiMessage(error) {
  const payload = error?.response?.data ?? {};
  const validationMessages = Object.values(payload.errors ?? {}).flat();

  if ([401, 403].includes(error?.response?.status)) {
    return payload.message || 'Your session may have expired. Sign in again, then retry.';
  }

  return [payload.message, ...validationMessages].filter(Boolean).join(' ')
    || (error?.response
      ? `The request failed (${error.response.status}). Please try again.`
      : 'The request could not reach the server. Check your connection and try again.');
}

export async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const apiPath = String(path).replace(/^\/+/, '');
  const isLoginRequest = apiPath === 'login';

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) await ensureCsrfCookie();

  const headers = { ...options.headers };
  const token = getAdminToken();
  if (token && !isLoginRequest) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await apiClient.request({
      url: apiPath,
      method,
      data: options.data,
      headers,
      responseType: options.responseType,
    });
    return options.rawResponse ? response : response.data ?? {};
  } catch (error) {
    return handleRequestError(error, isLoginRequest);
  }
}

export async function downloadApiFile(path, fallbackName = 'download.csv') {
  const response = await api(path, {
    method: 'GET',
    responseType: 'blob',
    rawResponse: true,
    headers: { Accept: 'text/csv, application/json' },
  });
  const fileName = response.headers['content-disposition']
    ?.match(/filename="?([^";]+)"?/i)?.[1] || fallbackName;
  const objectUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');

  link.href = objectUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export async function fetchAll(path) {
  const firstPage = await api(`${path}?per_page=100&page=1`);
  const rows = Array.isArray(firstPage.data) ? firstPage.data : [];
  const lastPage = Number(firstPage.last_page || 1);

  for (let page = 2; page <= lastPage; page += 1) {
    const nextPage = await api(`${path}?per_page=100&page=${page}`);
    if (Array.isArray(nextPage.data)) rows.push(...nextPage.data);
  }

  return rows;
}

export function storageUrl(value) {
  if (!value) return '';
  if (/^(?:https?:|data:|blob:)/i.test(value)) return value;
  return new URL(`/storage/${String(value).replace(/^\/+/, '')}`, apiBase.origin).toString();
}

export function responseData(response) {
  return response?.data ?? {};
}

export function responseRows(response) {
  return Array.isArray(response?.data) ? response.data : [];
}

export function isTrue(value) {
  return value === true || value === 1 || value === '1' || value === 'true';
}

export function initials(name) {
  return String(name || 'U').trim().split(/\s+/).slice(0, 2)
    .map((part) => part[0] || '').join('').toUpperCase() || 'U';
}
