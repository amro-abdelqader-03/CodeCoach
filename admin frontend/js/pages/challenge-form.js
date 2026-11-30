import { api, apiMessage, apiOrigin, ensureCsrfCookie, pageQuery, readCookie, responseData, setError, storageUrl } from '../shared/api.js';
import { fetchAll, initializeAdminForm, populateSelect, setCurrentImage, setField, showFormError } from '../shared/form-tools.js';

export async function initializeChallengeFormPage() {
    const form = document.querySelector('[data-admin-form="challenge"]');
    if (!form) return;
    initializeAdminForm(form, 'challenge');
    try {
        const users = await fetchAll('users');
        populateSelect(form.querySelector('[data-owner-options]'), users, 'Unassigned');
        const id = pageQuery.get('id');
        if (id) {
            const response = await api(`challenges/${encodeURIComponent(id)}`);
            const challenge = responseData(response);
            form.dataset.recordId = challenge.id;
            initializeAdminForm(form, 'challenge');
            for (const field of ['title', 'description', 'difficulty', 'status']) setField(form, field, challenge[field]);
            setField(form, 'user_id', challenge.user_id ?? '');
            setCurrentImage(form, challenge.image, storageUrl);
            const tasks = Array.isArray(challenge.tasks) ? challenge.tasks : [];
            for (let index = 0; index < 3; index += 1) {
                const task = tasks[index] || {};
                setField(form, `tasks[${index}][description]`, task.description || '');
                setField(form, `tasks[${index}][skills]`, Array.isArray(task.skills) ? task.skills.join(', ') : '');
                setField(form, `tasks[${index}][status]`, task.status || 'incomplete');
            }
        }
    } catch (error) {
        showFormError(form, error);
    }
    initializeChallengeGenerator();
}

function initializeChallengeGenerator() {
    const form = document.getElementById('admin-generation-form');
    if (!form) return;
    const urlInput = document.getElementById('admin-generation-url');
    const screenshotInput = document.getElementById('admin-generation-screenshots');
    const button = document.getElementById('admin-generate-button');
    const message = document.getElementById('admin-generation-message');
    const errorBox = form.querySelector('[data-generation-error]');
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const websiteUrl = urlInput.value.trim();
        const screenshots = Array.from(screenshotInput.files || []);
        if (!websiteUrl && screenshots.length === 0) {
            setError(errorBox, 'Add a public website URL, upload screenshots, or use both.');
            urlInput.focus();
            return;
        }
        if (screenshots.length > 3 || screenshots.some((file) => !allowedTypes.includes(file.type) || file.size > 2 * 1024 * 1024)) {
            setError(errorBox, 'Choose up to three PNG, JPG, or WEBP screenshots, 2 MB each.');
            return;
        }

        setError(errorBox, '');
        const payload = new FormData();
        payload.append('website_url', websiteUrl);
        screenshots.forEach((file) => payload.append('screenshots[]', file, file.name));
        button.disabled = true;
        button.innerHTML = '<span class="material-symbols-outlined animate-spin text-lg" aria-hidden="true">progress_activity</span>Generating draft…';
        message.classList.add('hidden');

        try {
            await ensureCsrfCookie();
            const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
            const token = readCookie('XSRF-TOKEN');
            if (token) headers['X-XSRF-TOKEN'] = token;
            const response = await fetch(new URL(form.dataset.endpoint, apiOrigin), {
                method: 'POST', credentials: 'include', headers, body: payload,
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                const error = new Error(apiMessage({ response: { status: response.status, data: result } }));
                error.response = { status: response.status, data: result };
                throw error;
            }
            const challenge = result.challenge || {};
            if (challenge.cover_image) {
                const preview = document.getElementById('admin-generated-cover-preview');
                preview.querySelector('img').src = challenge.cover_image;
                preview.classList.remove('hidden');
            }
            document.getElementById('admin-challenge-title').value = challenge.title || '';
            document.getElementById('admin-challenge-description').value = challenge.description || '';
            document.getElementById('admin-challenge-difficulty').value = challenge.difficulty || 'medium';
            for (let index = 0; index < 3; index += 1) {
                const task = challenge.tasks?.[index] || {};
                document.getElementById(`admin-task-${index}-description`).value = task.description || '';
                document.getElementById(`admin-task-${index}-skills`).value = Array.isArray(task.skills) ? task.skills.join(', ') : (task.skills || '');
            }
            message.textContent = result.notice || 'Draft added to the challenge form. Review and edit it before saving.';
            message.classList.remove('hidden', 'text-error');
            message.classList.add('text-secondary');
            document.getElementById('admin-challenge-title').focus({ preventScroll: true });
        } catch (error) {
            message.textContent = apiMessage(error);
            message.classList.remove('hidden', 'text-secondary');
            message.classList.add('text-error');
        } finally {
            button.disabled = false;
            button.innerHTML = '<span class="material-symbols-outlined text-lg" aria-hidden="true">auto_awesome</span>Generate draft';
        }
    });
}
