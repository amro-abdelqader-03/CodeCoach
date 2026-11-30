import { api, pageQuery, responseData } from '../shared/api.js';
import { fetchAll, initializeAdminForm, localDateTime, populateSelect, setField, showFormError } from '../shared/form-tools.js';

export async function initializeAppointmentFormPage() {
    const form = document.querySelector('[data-admin-form="appointment"]');
    if (!form) return;
    initializeAdminForm(form, 'appointment');
    const dateInput = form.elements.namedItem('date');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.min = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;

    try {
        const people = await fetchAll('users');
        populateSelect(form.elements.namedItem('evaluator_id'), people, 'Select evaluator', (user) => `${user.name} · ${String(user.role || '').toUpperCase()}`);
        populateSelect(form.elements.namedItem('user_id'), people.filter((user) => user.role === 'user'), 'Select learner');
        const id = pageQuery.get('id');
        if (!id) return;
        const response = await api(`appointments/${encodeURIComponent(id)}`);
        const appointment = responseData(response);
        form.dataset.recordId = appointment.id;
        initializeAdminForm(form, 'appointment');
        const start = localDateTime(appointment.start_date ? new Date(appointment.start_date) : null);
        const end = localDateTime(appointment.end_date ? new Date(appointment.end_date) : null);
        setField(form, 'date', start.date);
        setField(form, 'start_time', start.time);
        setField(form, 'end_time', end.time);
        setField(form, 'evaluator_id', appointment.evaluator_id);
        setField(form, 'user_id', appointment.user_id);
    } catch (error) {
        showFormError(form, error);
    }
}
