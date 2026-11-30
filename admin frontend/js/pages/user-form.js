import { api, pageQuery, responseData, storageUrl } from '../shared/api.js';
import { initializeAdminForm, setCurrentImage, setField, showFormError } from '../shared/form-tools.js';

export async function initializeUserFormPage() {
    const form = document.querySelector('[data-admin-form="user"]');
    if (!form) return;
    initializeAdminForm(form, 'user');
    const id = pageQuery.get('id');
    if (!id) return;
    try {
        const response = await api(`users/${encodeURIComponent(id)}`);
        const user = responseData(response);
        form.dataset.recordId = user.id;
        for (const field of ['name', 'email', 'role', 'level', 'xp', 'coins', 'plan']) setField(form, field, user[field]);
        setField(form, 'evaluation_points', user.evaluation_points ?? user.reserved_evaluation_points ?? 5);
        const evaluationInput = form.elements.namedItem('evaluation_points');
        if (evaluationInput && user.reserved_evaluation_points !== undefined) evaluationInput.min = String(user.reserved_evaluation_points);
        setCurrentImage(form, user.profile_pic, storageUrl);
        initializeAdminForm(form, 'user');
    } catch (error) {
        showFormError(form, error);
    }
}
