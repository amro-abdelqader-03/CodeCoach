import { api, apiMessage, clearAdminToken, getAdminToken, responseData, setAdminToken, setError } from './shared/api.js';

const form = document.querySelector('[data-admin-login-form]');

async function redirectIfAlreadySignedIn() {
    if (!getAdminToken()) return;
    try {
        const admin = await responseData(api('me', { method: 'GET' }));
        if (admin?.role === 'admin') {
            window.location.replace('/admin/dashboard.html');
            return;
        }
        clearAdminToken();
    } catch (error) {
        if (!error?.response) {
            document.querySelector('[data-login-status]').textContent = apiMessage(error);
        }
    }
}

form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorBox = form.querySelector('[data-login-error]');
    const status = form.querySelector('[data-login-status]');
    const button = form.querySelector('[data-login-submit]');
    const label = form.querySelector('[data-login-label]');
    const email = String(form.elements.namedItem('email')?.value || '').trim();
    const password = String(form.elements.namedItem('password')?.value || '');

    setError(errorBox, '');
    status.textContent = '';
    if (!email || !password) {
        setError(errorBox, 'Enter your admin email and password.');
        return;
    }

    button.disabled = true;
    label.textContent = 'Signing in…';
    clearAdminToken();
    try {
        try {
            await fetch(api('sanctum/csrf-cookie'), {
                credentials: 'include',
                headers: { 'X-Requested-With': 'XMLHttpRequest' },
            });
        } catch (error) {
            setError(errorBox, apiMessage(error));
            return;
        }
        const result = await api('login', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, device_name: 'smart-coach-admin-web' }),
        });
        if (!result.token) {
            setError(errorBox, 'The server did not return an admin access token.');
            return;
        }
        setAdminToken(result.token);
        status.textContent = 'Signed in. Opening the admin dashboard…';
        window.location.assign('/admin/dashboard.html');
    } catch (error) {
        setError(errorBox, apiMessage(error));
    } finally {
        button.disabled = false;
        label.textContent = 'Sign in';
    }
});

redirectIfAlreadySignedIn();
