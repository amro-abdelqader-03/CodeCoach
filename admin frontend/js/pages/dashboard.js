import { api, apiMessage, badge, element, formatDate, responseData, setError } from '../shared/api.js';

function appendMessage(list, message) {
    if (!list) return;
    list.replaceChildren(element('li', 'px-5 py-4 text-sm text-on-surface-variant', message));
    list.setAttribute('aria-busy', 'false');
}

function renderAppointments(list, appointments) {
    if (!list) return;
    list.replaceChildren();
    list.setAttribute('aria-busy', 'false');
    if (!appointments.length) return appendMessage(list, 'No appointments have been recorded yet.');
    appointments.forEach((appointment) => {
        const item = element('li', 'flex flex-wrap items-center justify-between gap-3 px-5 py-4');
        const details = element('div', 'min-w-0');
        details.append(element('p', 'truncate text-sm font-medium', `${appointment.user?.name || 'Learner'} with ${appointment.evaluator?.name || 'Evaluator'}`));
        details.append(element('p', 'mt-1 text-xs text-on-surface-variant', formatDate(appointment.start_date, { dateStyle: 'medium', timeStyle: 'short' })));
        const status = String(appointment.status || 'unknown').replaceAll('_', ' ');
        item.append(details, badge(status, appointment.status === 'completed' ? 'admin-badge--accent' : ''));
        list.append(item);
    });
}

function renderUsers(list, users) {
    if (!list) return;
    list.replaceChildren();
    list.setAttribute('aria-busy', 'false');
    if (!users.length) return appendMessage(list, 'No learner accounts have been created yet.');
    users.forEach((user) => {
        const item = element('li', 'flex items-center gap-3 px-5 py-4');
        const avatar = element('span', 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-xs font-semibold text-secondary', String(user.name || 'U').slice(0, 2).toUpperCase());
        avatar.setAttribute('aria-hidden', 'true');
        const details = element('div', 'min-w-0 flex-1');
        details.append(element('p', 'truncate text-sm', `${user.name || 'Learner'} joined the platform`));
        details.append(element('p', 'mt-0.5 truncate text-xs text-on-surface-variant', user.email || ''));
        const time = element('time', 'shrink-0 text-xs text-on-surface-variant', formatDate(user.created_at));
        if (user.created_at) time.dateTime = user.created_at;
        item.append(avatar, details, time);
        list.append(item);
    });
}

export async function initializeDashboardPage() {
    const dashboard = document.querySelector('[data-admin-dashboard]');
    if (!dashboard) return;
    const errorBox = dashboard.querySelector('[data-dashboard-error]');
    const appointmentsList = dashboard.querySelector('[data-dashboard-appointments]');
    const usersList = dashboard.querySelector('[data-dashboard-recent-users]');
    const today = dashboard.querySelector('[data-today]');
    if (today) today.textContent = formatDate(new Date(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    try {
        const response = await api('dashboard');
        const data = responseData(response);
        dashboard.querySelectorAll('[data-dashboard-value]').forEach((value) => {
            value.textContent = new Intl.NumberFormat().format(Number(data[value.dataset.dashboardValue] ?? 0));
        });
        renderAppointments(appointmentsList, Array.isArray(data.appointments) ? data.appointments : []);
        renderUsers(usersList, Array.isArray(data.recent_users) ? data.recent_users : []);
    } catch (error) {
        setError(errorBox, apiMessage(error));
        appendMessage(appointmentsList, 'Appointments could not be loaded.');
        appendMessage(usersList, 'Recent users could not be loaded.');
    }
}
