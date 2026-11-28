function apiMessage(error) {
    const payload = error?.response?.data ?? {};
    const validationMessages = Object.values(payload.errors ?? {}).flat();

    return [payload.message, ...validationMessages].filter(Boolean).join(' ')
        || (error?.response
            ? `The request failed (${error.response.status}). Please try again.`
            : 'The request could not reach the server. Check your connection and try again.');
}

function initializeAdminForms() {
    document.querySelectorAll('form[data-api-form]').forEach((form) => {
        form.addEventListener('submit', async (event) => {
            if (event.defaultPrevented) return;

            event.preventDefault();

            const submitButton = form.querySelector('[type="submit"]');
            const previousDisabled = submitButton?.disabled ?? false;
            let errorBox = form.querySelector('[data-api-error]');

            if (!errorBox) {
                errorBox = document.createElement('div');
                errorBox.dataset.apiError = '';
                errorBox.className = 'mb-4 rounded-xl border border-error/20 bg-error-container/20 px-4 py-3 text-sm text-error';
                errorBox.setAttribute('role', 'alert');
                errorBox.hidden = true;
                form.prepend(errorBox);
            }

            errorBox.hidden = true;
            errorBox.textContent = '';
            if (submitButton) submitButton.disabled = true;

            const data = new FormData(form);
            for (const [name, value] of [...data.entries()]) {
                const skillsField = name.match(/^tasks\[(\d+)\]\[skills\]$/);
                if (!skillsField || typeof value !== 'string') continue;

                data.delete(name);
                value.split(',').map((skill) => skill.trim()).filter(Boolean).forEach((skill) => {
                    data.append(`tasks[${skillsField[1]}][skills][]`, skill);
                });
            }

            try {
                await window.axios.post(form.action, data, {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });

                if (form.dataset.successRedirect) {
                    window.location.assign(form.dataset.successRedirect);
                }
            } catch (error) {
                errorBox.textContent = apiMessage(error);
                errorBox.hidden = false;
            } finally {
                if (submitButton) submitButton.disabled = previousDisabled;
            }
        });
    });
}

function appendMessage(list, message) {
    const item = document.createElement('li');
    item.className = 'px-5 py-4 text-sm text-on-surface-variant';
    item.textContent = message;
    list.replaceChildren(item);
    list.setAttribute('aria-busy', 'false');
}

function formatDate(value) {
    if (!value) return 'Date unavailable';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Date unavailable';

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

function renderAppointments(list, appointments) {
    list.replaceChildren();
    list.setAttribute('aria-busy', 'false');

    if (!appointments.length) {
        appendMessage(list, 'No appointments have been recorded yet.');
        return;
    }

    appointments.forEach((appointment) => {
        const item = document.createElement('li');
        item.className = 'flex flex-wrap items-center justify-between gap-3 px-5 py-4';

        const details = document.createElement('div');
        details.className = 'min-w-0';

        const title = document.createElement('p');
        title.className = 'truncate text-sm font-medium';
        title.textContent = `${appointment.user?.name ?? 'Learner'} with ${appointment.evaluator?.name ?? 'Evaluator'}`;

        const date = document.createElement('p');
        date.className = 'mt-1 text-xs text-on-surface-variant';
        date.textContent = formatDate(appointment.start_date);

        const status = document.createElement('span');
        status.className = `admin-badge${appointment.status === 'completed' ? ' admin-badge--accent' : ''}`;
        status.textContent = (appointment.status ?? 'unknown').replaceAll('_', ' ');

        details.append(title, date);
        item.append(details, status);
        list.append(item);
    });
}

function renderUsers(list, users) {
    list.replaceChildren();
    list.setAttribute('aria-busy', 'false');

    if (!users.length) {
        appendMessage(list, 'No learner accounts have been created yet.');
        return;
    }

    users.forEach((user) => {
        const item = document.createElement('li');
        item.className = 'flex items-center gap-3 px-5 py-4';

        const avatar = document.createElement('span');
        avatar.className = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-xs font-semibold text-secondary';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = (user.name ?? 'U').slice(0, 2).toUpperCase();

        const details = document.createElement('div');
        details.className = 'min-w-0 flex-1';

        const name = document.createElement('p');
        name.className = 'truncate text-sm';
        name.textContent = `${user.name ?? 'Learner'} joined the platform`;

        const email = document.createElement('p');
        email.className = 'mt-0.5 truncate text-xs text-on-surface-variant';
        email.textContent = user.email ?? '';

        const time = document.createElement('time');
        time.className = 'shrink-0 text-xs text-on-surface-variant';
        time.textContent = formatDate(user.created_at);
        if (user.created_at) time.dateTime = user.created_at;

        details.append(name, email);
        item.append(avatar, details, time);
        list.append(item);
    });
}

async function initializeAdminDashboard() {
    const dashboard = document.querySelector('[data-admin-dashboard]');
    if (!dashboard) return;

    const errorBox = dashboard.querySelector('[data-dashboard-error]');
    const appointmentsList = dashboard.querySelector('[data-dashboard-appointments]');
    const usersList = dashboard.querySelector('[data-dashboard-recent-users]');

    try {
        const response = await window.axios.get(dashboard.dataset.apiUrl, {
            headers: { Accept: 'application/json' },
        });
        const data = response.data?.data ?? {};

        dashboard.querySelectorAll('[data-dashboard-value]').forEach((value) => {
            const key = value.dataset.dashboardValue;
            value.textContent = new Intl.NumberFormat().format(Number(data[key] ?? 0));
        });

        renderAppointments(appointmentsList, Array.isArray(data.appointments) ? data.appointments : []);
        renderUsers(usersList, Array.isArray(data.recent_users) ? data.recent_users : []);
    } catch (error) {
        if (errorBox) {
            errorBox.textContent = apiMessage(error);
            errorBox.hidden = false;
        }
        if (appointmentsList) appendMessage(appointmentsList, 'Appointments could not be loaded.');
        if (usersList) appendMessage(usersList, 'Recent users could not be loaded.');
    }
}

function initializeAdmin() {
    if (!window.axios) return;

    initializeAdminForms();
    initializeAdminDashboard();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAdmin, { once: true });
} else {
    initializeAdmin();
}
