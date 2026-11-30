import { initializeShell, mountSharedLayout } from './shared/shell.js';
import { api, apiMessage, getAdminToken, redirectToAdminLogin, responseData, showGlobalMessage } from './shared/api.js';

const pageModules = {
    dashboard: () => import('./pages/dashboard.js').then((module) => module.initializeDashboardPage),
    users: () => import('./pages/users.js').then((module) => module.initializeUsersPage),
    'user-form': () => import('./pages/user-form.js').then((module) => module.initializeUserFormPage),
    challenges: () => import('./pages/challenges.js').then((module) => module.initializeChallengesPage),
    'challenge-form': () => import('./pages/challenge-form.js').then((module) => module.initializeChallengeFormPage),
    'challenge-show': () => import('./pages/challenge-show.js').then((module) => module.initializeChallengeShowPage),
    appointments: () => import('./pages/appointments.js').then((module) => module.initializeAppointmentsPage),
    'appointment-form': () => import('./pages/appointment-form.js').then((module) => module.initializeAppointmentFormPage),
    'shop-items': () => import('./pages/shop-items.js').then((module) => module.initializeShopItemsPage),
    'item-form': () => import('./pages/item-form.js').then((module) => module.initializeItemFormPage),
    record: () => import('./pages/record.js').then((module) => module.initializeRecordPage),
    evaluations: () => import('./pages/evaluations.js').then((module) => module.initializeEvaluationsPage),
    reports: () => import('./pages/reports.js').then((module) => module.initializeReportsPage),
    settings: () => import('./pages/settings.js').then((module) => module.initializeSettingsPage),
};

async function startAdminPage() {
    if (!getAdminToken()) {
        redirectToAdminLogin();
        return;
    }

    let admin;
    try {
        admin = responseData(await api('me'));
    } catch (error) {
        if (!error?.response) {
            await mountSharedLayout();
            initializeShell();
            showGlobalMessage(apiMessage(error));
        }
        return;
    }

    await mountSharedLayout();
    initializeShell(admin);
    const loadPage = pageModules[document.body.dataset.adminPage];
    if (!loadPage) return;
    try {
        const initializePage = await loadPage();
        await initializePage();
    } catch (error) {
        console.error('Admin page failed to initialize:', error);
        showGlobalMessage(error?.message || 'This admin page could not be loaded.');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAdminPage, { once: true });
} else {
    startAdminPage();
}
