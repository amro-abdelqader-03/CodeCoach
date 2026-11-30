import { api, apiMessage, isTrue, resourcePaths, setError } from './api.js';

export async function fetchAll(path) {
    const first = await api(`${path}?per_page=100&page=1`);
    const rows = Array.isArray(first.data) ? first.data : [];
    const lastPage = Number(first.last_page || 1);
    for (let page = 2; page <= lastPage; page += 1) {
        const next = await api(`${path}?per_page=100&page=${page}`);
        rows.push(...(Array.isArray(next.data) ? next.data : []));
    }
    return rows;
}

export function setField(form, name, value) {
    const field = form.elements.namedItem(name);
    if (!field) return;
    if (field instanceof RadioNodeList) {
        [...field].forEach((input) => { input.checked = String(input.value) === String(value); });
        return;
    }
    if (field.type === 'checkbox') field.checked = isTrue(value);
    else if (field.type !== 'file') field.value = value ?? '';
}

export function setCurrentImage(form, path, storageUrl) {
    if (!path) return;
    const wrapper = form.querySelector('[data-current-image-wrap]');
    const image = form.querySelector('[data-current-image]');
    if (!wrapper || !image) return;
    image.src = storageUrl(path);
    wrapper.hidden = false;
}

function setFormMode(form, kind, record = null) {
    const editing = Boolean(record);
    const title = form.closest('.admin-page')?.querySelector('[data-form-title]');
    const description = form.closest('.admin-page')?.querySelector('[data-form-description]');
    const submitLabel = form.querySelector('[data-submit-label]');
    const labels = {
        user: editing ? 'Edit user' : 'Create user',
        challenge: editing ? 'Edit challenge' : 'Create challenge',
        appointment: editing ? 'Edit appointment' : 'Schedule appointment',
        'shop-item': editing ? 'Edit shop item' : 'Create shop item',
    };
    if (title) title.textContent = labels[kind];
    const breadcrumb = document.getElementById('admin-page-heading');
    if (breadcrumb) breadcrumb.textContent = labels[kind];
    document.title = `${labels[kind]} · Smart Coach`;
    if (submitLabel) submitLabel.textContent = editing ? 'Save changes' : (kind === 'appointment' ? 'Schedule appointment' : labels[kind]);
    if (description && kind === 'user') description.textContent = editing ? 'Update account access and learning progress.' : 'Set up a new learner or administrator account.';
    if (description && kind === 'challenge') description.textContent = editing ? 'Update the challenge brief, owner, and tasks.' : 'Add a clear frontend project and three guided tasks.';
    if (description && kind === 'appointment') description.textContent = 'Choose a time and the two participants for the evaluation.';
    if (description && kind === 'shop-item') description.textContent = 'Set the item type, price, and visibility in the learner store.';
    form.dataset.recordId = record?.id ?? '';

    form.querySelector('[name="password"]')?.toggleAttribute('required', !editing);
    const passwordOptional = form.querySelector('[data-password-optional]');
    if (passwordOptional) passwordOptional.textContent = editing ? '(optional)' : '';
    const passwordHelp = form.querySelector('[data-password-help]');
    if (passwordHelp) passwordHelp.textContent = editing ? 'Leave blank to keep the current password.' : 'Use at least 8 characters.';

    form.querySelector('[name="image"]')?.toggleAttribute('required', !editing);
    const imageOptional = form.querySelector('[data-image-optional]');
    if (imageOptional) imageOptional.textContent = editing ? '(optional)' : '';
    const imageHelp = form.querySelector('[data-image-help]');
    if (imageHelp) imageHelp.textContent = editing ? 'Leave empty to keep the current image.' : '';
}

function normalizeTaskSkills(formData) {
    for (const [name, value] of [...formData.entries()]) {
        const match = name.match(/^tasks\[(\d+)\]\[skills\]$/);
        if (!match || typeof value !== 'string') continue;
        formData.delete(name);
        value.split(',').map((skill) => skill.trim()).filter(Boolean).forEach((skill) => {
            formData.append(`tasks[${match[1]}][skills][]`, skill);
        });
    }
    return formData;
}

export function initializeAdminForm(form, kind) {
    setFormMode(form, kind);
    if (form.dataset.adminSubmitBound) return;
    form.dataset.adminSubmitBound = 'true';
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const path = resourcePaths[kind];
        const id = form.dataset.recordId;
        const errorBox = form.querySelector('[data-form-error]');
        const button = form.querySelector('[type="submit"]');
        const wasDisabled = button?.disabled ?? false;
        setError(errorBox, '');
        if (button) button.disabled = true;

        const data = normalizeTaskSkills(new FormData(form));
        let requestPath = path;
        if (id) {
            data.append('_method', 'PUT');
            requestPath = `${path}/${encodeURIComponent(id)}`;
        }
        try {
            await api(requestPath, { method: 'POST', body: data });
            const destination = kind === 'user' ? 'users.html'
                : kind === 'challenge' ? 'challenges.html'
                    : kind === 'appointment' ? 'appointments.html' : 'shop-items.html';
            window.location.assign(new URL(destination, window.location.href));
        } catch (error) {
            setError(errorBox, apiMessage(error));
            errorBox?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } finally {
            if (button) button.disabled = wasDisabled;
        }
    });
}

export function showFormError(form, error) {
    setError(form.querySelector('[data-form-error]'), apiMessage(error));
}

export function localDateTime(date) {
    if (!date || Number.isNaN(date.getTime())) return { date: '', time: '' };
    return {
        date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
        time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
    };
}

export function populateSelect(select, rows, placeholder, label = (row) => row.name) {
    if (!select) return;
    select.replaceChildren(new Option(placeholder, ''));
    rows.forEach((row) => select.add(new Option(label(row), row.id)));
}
