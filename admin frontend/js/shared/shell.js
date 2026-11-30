import { api, apiMessage, apiOrigin, showGlobalMessage } from './api.js';

export async function mountSharedLayout() {
    if (document.body.hasAttribute('data-admin-shell')) return;
    const pageRoot = document.getElementById('admin-page-content');
    if (!pageRoot) return;

    const pageMarkup = pageRoot.innerHTML;
    const pageName = document.body.dataset.adminPage || 'dashboard';
    const pageHeading = pageRoot.dataset.pageHeading || document.title.replace(/\s*[·|].*$/, '');
    const pageTitle = document.title;

    try {
        const shellUrl = new URL('../layout/admin.html', window.location.href);
        const response = await fetch(shellUrl, { credentials: 'same-origin' });
        if (!response.ok) throw new Error(`Unable to load the admin layout (${response.status}).`);
        const shellDocument = new DOMParser().parseFromString(await response.text(), 'text/html');
        shellDocument.body.querySelectorAll('script').forEach((script) => script.remove());
        document.body.innerHTML = shellDocument.body.innerHTML;
        document.body.dataset.adminPage = pageName;
        document.body.classList.add('min-h-screen', 'bg-background', 'font-body-md', 'text-on-surface', 'antialiased');
        const content = document.getElementById('admin-content');
        if (content) content.innerHTML = pageMarkup;
        document.title = pageTitle;
        const heading = document.getElementById('admin-page-heading');
        if (heading) heading.textContent = pageHeading;
    } catch (error) {
        showGlobalMessage(error.message || 'The shared admin layout could not be loaded.');
    }
}

export function initializeShell() {
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('admin-sidebar-backdrop');
    const menuToggle = document.getElementById('admin-menu-toggle');
    const pageName = document.body.dataset.adminPage || 'dashboard';
    const activeSection = pageName === 'user-form' ? 'users'
        : pageName === 'challenge-form' || pageName === 'challenge-show' ? 'challenges'
            : pageName === 'appointment-form' ? 'appointments'
                : pageName === 'item-form' ? 'shop-items' : pageName;

    document.querySelectorAll('[data-nav]').forEach((link) => {
        if (link.dataset.nav === activeSection) {
            link.classList.remove('text-on-surface-variant', 'hover:bg-surface-container', 'hover:text-on-surface');
            link.classList.add('bg-surface-container-high', 'font-medium', 'text-on-surface', 'shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]');
            link.setAttribute('aria-current', 'page');
        }
    });

    const setSidebarOpen = (open) => {
        sidebar?.classList.toggle('-translate-x-full', !open);
        backdrop?.classList.toggle('hidden', !open);
        document.body.classList.toggle('overflow-hidden', open);
        menuToggle?.setAttribute('aria-expanded', String(open));
    };
    menuToggle?.addEventListener('click', () => setSidebarOpen(sidebar?.classList.contains('-translate-x-full')));
    backdrop?.addEventListener('click', () => setSidebarOpen(false));
    sidebar?.querySelectorAll('nav a').forEach((link) => link.addEventListener('click', () => setSidebarOpen(false)));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setSidebarOpen(false); });

    document.getElementById('admin-search')?.addEventListener('input', (event) => {
        const search = event.currentTarget.value.trim().toLocaleLowerCase();
        document.querySelectorAll('[data-list] tr').forEach((row) => {
            row.hidden = Boolean(search) && !row.textContent.toLocaleLowerCase().includes(search);
        });
    });
    document.getElementById('admin-notifications')?.addEventListener('click', () => {
        document.getElementById('admin-notifications')?.setAttribute('aria-label', 'No new notifications');
    });
    document.getElementById('admin-logout')?.addEventListener('click', async (event) => {
        const button = event.currentTarget;
        button.disabled = true;
        try {
            await api('logout', { method: 'POST' });
        } catch (error) {
            if (error?.response?.status !== 401) showGlobalMessage(apiMessage(error));
        } finally {
            window.location.assign(new URL('/admin/login', apiOrigin));
        }
    });

    api('me').then((result) => {
        const name = result?.data?.name;
        if (name) document.getElementById('admin-user-name').textContent = name;
    }).catch(() => {});
}
