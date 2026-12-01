const apiMeta = document.querySelector('meta[name="admin-api-base"]');
const apiOriginFallback = window.location.port === '5500'
    ? 'http://127.0.0.1:8000'
    : window.location.origin;
export const apiBase = new URL(apiMeta?.content || '/api/admin', apiOriginFallback);
if (!apiBase.pathname.endsWith('/')) apiBase.pathname += '/';
export const apiOrigin = apiBase.origin;
export const pageQuery = new URLSearchParams(window.location.search);
const adminTokenKey = 'smartcoach.admin.token';

export function getAdminToken() {
    return sessionStorage.getItem(adminTokenKey) || '';
}

export function setAdminToken(token) {
    sessionStorage.setItem(adminTokenKey, token);
}

export function clearAdminToken() {
    sessionStorage.removeItem(adminTokenKey);
}

export function redirectToAdminLogin() {
    if (/\/admin\/login\/?$|\/login\.html$/i.test(window.location.pathname)) return;
    window.location.replace('/login.html');
}

export const resourcePaths = {
    user: 'users',
    challenge: 'challenges',
    appointment: 'appointments',
    'shop-item': 'shop-items',
};

export function endpoint(path) {
    return new URL(String(path).replace(/^\/+/, ''), apiBase).toString();
}

export function readCookie(name) {
    const prefix = `${name}=`;
    const cookie = document.cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix));
    return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : '';
}

let csrfRequest = null;
export async function ensureCsrfCookie() {
    if (readCookie('XSRF-TOKEN')) return;
    if (!csrfRequest) {
        csrfRequest = fetch(new URL('/sanctum/csrf-cookie', apiOrigin), {
            credentials: 'include',
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
        }).catch(() => null).finally(() => { csrfRequest = null; });
    }
    await csrfRequest;
}

export function apiMessage(error) {
    const payload = error?.response?.data ?? {};
    const validationMessages = Object.values(payload.errors ?? {}).flat();
    if ([401, 403].includes(error?.response?.status)) {
        return payload.message || 'Your admin session may have expired. Sign in again, then retry.';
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

    const headers = new Headers(options.headers || {});
    headers.set('Accept', 'application/json');
    headers.set('X-Requested-With', 'XMLHttpRequest');
    const token = getAdminToken();
    if (token && !isLoginRequest) headers.set('Authorization', `Bearer ${token}`);
    const xsrfToken = readCookie('XSRF-TOKEN');
    if (xsrfToken && !headers.has('X-XSRF-TOKEN')) headers.set('X-XSRF-TOKEN', xsrfToken);
    console.log('API Request:', method, endpoint(path));
    const response = await fetch(endpoint(path), {
        method,
        credentials: 'include',
        headers,
        body: options.body,
    });
    const responseText = await response.text();
    let data = null;
    if (responseText) {
        try { data = JSON.parse(responseText); } catch { data = { message: responseText }; }
    }
    if (!response.ok) {
        if ([401, 403].includes(response.status) && !isLoginRequest) {
            clearAdminToken();
            redirectToAdminLogin();
        }
        const error = new Error(apiMessage({ response: { status: response.status, data } }));
        error.response = { status: response.status, data };
        throw error;
    }
    return data ?? {};
}

export async function downloadApiFile(path, fallbackName = 'download.csv') {
    const headers = new Headers({
        Accept: 'text/csv, application/json',
        'X-Requested-With': 'XMLHttpRequest',
    });
    const token = getAdminToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);

    const response = await fetch(endpoint(path), {
        method: 'GET',
        credentials: 'include',
        headers,
    });

    if (!response.ok) {
        const responseText = await response.text();
        let data = null;
        try { data = responseText ? JSON.parse(responseText) : null; } catch { data = { message: responseText }; }
        if ([401, 403].includes(response.status)) {
            clearAdminToken();
            redirectToAdminLogin();
        }
        const error = new Error(apiMessage({ response: { status: response.status, data } }));
        error.response = { status: response.status, data };
        throw error;
    }

    const filename = response.headers.get('Content-Disposition')?.match(/filename="?([^";]+)"?/i)?.[1] || fallbackName;
    const objectUrl = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function element(tag, className = '', text = '') {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
}

export function badge(text, modifier = '') {
    return element('span', `admin-badge${modifier ? ` ${modifier}` : ''}`, text);
}

export function setError(target, message) {
    if (!target) return;
    target.textContent = message;
    target.hidden = !message;
}

export function showGlobalMessage(message) {
    const box = document.getElementById('admin-global-message');
    if (!box) return;
    box.textContent = message;
    box.hidden = !message;
}

export function formatDate(value, options = { dateStyle: 'medium' }) {
    if (!value) return 'Date unavailable';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Date unavailable';
    return new Intl.DateTimeFormat(undefined, options).format(date);
}

export function storageUrl(value) {
    if (!value) return '';
    if (/^(?:https?:|data:|blob:)/i.test(value)) return value;
    return new URL(`/storage/${String(value).replace(/^\/+/, '')}`, apiOrigin).toString();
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
    return String(name || 'U').trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase() || 'U';
}
