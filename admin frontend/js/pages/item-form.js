import { api, pageQuery, responseData, storageUrl } from '../shared/api.js';
import { initializeAdminForm, setCurrentImage, setField, showFormError } from '../shared/form-tools.js';

export async function initializeItemFormPage() {
    const form = document.querySelector('[data-admin-form="shop-item"]');
    if (!form) return;
    initializeAdminForm(form, 'shop-item');
    const id = pageQuery.get('id');
    if (!id) return;
    try {
        const response = await api(`shop-items/${encodeURIComponent(id)}`);
        const item = responseData(response);
        form.dataset.recordId = item.id;
        for (const field of ['name', 'type', 'currency', 'price', 'is_active']) setField(form, field, item[field]);
        setCurrentImage(form, item.image, storageUrl);
        initializeAdminForm(form, 'shop-item');
    } catch (error) {
        showFormError(form, error);
    }
}
