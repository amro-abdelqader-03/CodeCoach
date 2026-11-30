import { api, apiMessage, element, isTrue, pageQuery, responseData, setError, showGlobalMessage, storageUrl } from '../shared/api.js';

export async function initializeRecordPage() {
    const title = document.querySelector('[data-record-title]');
    if (!title) return;
    const type = pageQuery.get('type') || 'appointment';
    const id = pageQuery.get('id');
    const config = type === 'user' ? { path: 'users', label: 'User', edit: 'user-form.html' }
        : type === 'item' ? { path: 'shop-items', label: 'Shop item', edit: 'item-form.html' }
            : { path: 'appointments', label: 'Appointment', edit: 'appointment-form.html' };
    if (!id) return showGlobalMessage('Choose a record from its list first.');
    try {
        const response = await api(`${config.path}/${encodeURIComponent(id)}`);
        const record = responseData(response);
        title.textContent = record.name || record.title || `${config.label} #${id}`;
        document.getElementById('admin-page-heading').textContent = `${config.label} details`;
        document.title = `${config.label} details · Smart Coach`;
        const edit = document.querySelector('[data-record-edit]');
        edit.href = `${config.edit}?id=${encodeURIComponent(id)}`;
        edit.hidden = false;

        if (type === 'item') {
            document.querySelector('[data-item-summary]').hidden = false;
            const image = document.querySelector('[data-record-image]');
            image.src = storageUrl(record.image);
            image.alt = record.name || '';
            document.querySelector('[data-record-type]').textContent = String(record.type || '').toUpperCase();
            document.querySelector('[data-record-name]').textContent = record.name || 'Shop item';
            document.querySelector('[data-record-price]').textContent = `${new Intl.NumberFormat().format(Number(record.price || 0))} ${String(record.currency || '').toUpperCase()}`;
            const availability = document.querySelector('[data-record-availability]');
            availability.textContent = isTrue(record.is_active) ? 'Available in shop' : 'Hidden from shop';
            if (isTrue(record.is_active)) availability.classList.add('admin-badge--accent');
        }

        const fields = document.querySelector('[data-record-fields]');
        fields.replaceChildren();
        const excluded = new Set(['password', 'remember_token', 'image']);
        Object.entries(record).forEach(([key, value]) => {
            if (excluded.has(key) || ['user', 'evaluator', 'challenge', 'tasks'].includes(key)) return;
            const item = element('div', 'admin-record-item');
            item.append(element('dt', 'admin-record-label', key.replaceAll('_', ' ')));
            item.append(element('dd', 'admin-record-value', value === null || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value)));
            fields.append(item);
        });
        if (type === 'appointment') {
            for (const [label, value] of [['Evaluator', record.evaluator?.name], ['Learner', record.user?.name]]) {
                const item = element('div', 'admin-record-item');
                item.append(element('dt', 'admin-record-label', label), element('dd', 'admin-record-value', value || '—'));
                fields.append(item);
            }
        }
    } catch (error) {
        setError(document.getElementById('admin-global-message'), apiMessage(error));
        title.textContent = 'Record unavailable';
    }
}
