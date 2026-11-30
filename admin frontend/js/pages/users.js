import { element, badge, initials } from '../shared/api.js';
import { actionCell, initializeList } from '../shared/list-tools.js';

function renderUser(user) {
    const row = document.createElement('tr');
    const identity = element('td');
    const identityBox = element('div', 'flex min-w-48 items-center gap-3');
    const avatar = element('span', 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container/20 text-xs font-semibold text-secondary', initials(user.name));
    const details = element('span', 'min-w-0');
    details.append(element('span', 'block truncate font-medium text-on-surface', user.name || 'Unnamed user'));
    details.append(element('span', 'mt-0.5 block truncate text-xs text-on-surface-variant', user.email || ''));
    identityBox.append(avatar, details);
    identity.append(identityBox);
    row.append(identity);

    const roleCell = element('td');
    roleCell.append(badge(user.role ? user.role[0].toUpperCase() + user.role.slice(1) : 'Unknown', user.role === 'admin' ? 'admin-badge--accent' : ''));
    row.append(roleCell, element('td', 'font-label-mono', user.level ?? '—'));
    row.append(element('td', 'font-label-mono', new Intl.NumberFormat().format(Number(user.xp ?? 0))));
    row.append(element('td', 'font-label-mono', new Intl.NumberFormat().format(Number(user.coins ?? 0))));
    row.append(element('td', '', user.plan ? user.plan[0].toUpperCase() + user.plan.slice(1) : '—'));
    row.append(actionCell('user', user));
    return row;
}

export function initializeUsersPage() {
    return initializeList({
        name: 'users', path: 'users', columns: 7,
        empty: 'No users found. Create the first account to get started.',
        render: renderUser,
    });
}
