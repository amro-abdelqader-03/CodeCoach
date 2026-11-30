import { badge, element, formatDate } from '../shared/api.js';
import { actionCell, initializeList } from '../shared/list-tools.js';

function renderAppointment(appointment) {
    const row = document.createElement('tr');
    const dateCell = element('td');
    const start = new Date(appointment.start_date);
    const end = new Date(appointment.end_date);
    dateCell.append(element('span', 'block font-medium', formatDate(appointment.start_date)));
    dateCell.append(element('span', 'mt-1 block text-xs text-on-surface-variant', `${formatDate(appointment.start_date, { hour: '2-digit', minute: '2-digit' })} – ${formatDate(appointment.end_date, { hour: '2-digit', minute: '2-digit' })}`));
    row.append(dateCell, element('td', '', appointment.evaluator?.name || '—'), element('td', '', appointment.user?.name || '—'));
    const duration = Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) ? '—' : `${Math.round((end - start) / 60000)} min`;
    const durationCell = element('td');
    durationCell.append(badge(duration));
    row.append(durationCell, actionCell('appointment', appointment));
    return row;
}

export function initializeAppointmentsPage() {
    return initializeList({
        name: 'appointments', path: 'appointments', columns: 5,
        empty: 'No appointments yet. Schedule an evaluation session to get started.',
        render: renderAppointment,
    });
}
