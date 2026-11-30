import { badge, element, formatDate, isTrue, storageUrl } from '../shared/api.js';
import { actionCell, initializeList } from '../shared/list-tools.js';

function renderShopItem(item) {
    const row = document.createElement('tr');
    const itemCell = element('td');
    const itemWrap = element('div', 'flex min-w-44 items-center gap-3');
    const image = element('img', 'h-11 w-11 shrink-0 rounded-lg object-cover');
    image.src = storageUrl(item.image);
    image.alt = '';
    itemWrap.append(image);
    const info = element('span');
    info.append(element('span', 'block font-medium', item.name || 'Unnamed item'));
    info.append(element('span', 'mt-1 block text-xs text-on-surface-variant', `Added ${formatDate(item.created_at)}`));
    itemWrap.append(info);
    itemCell.append(itemWrap);
    row.append(itemCell);

    const type = element('td');
    type.append(badge(item.type || 'Unknown'));
    row.append(type, element('td', 'font-label-mono', `${new Intl.NumberFormat().format(Number(item.price ?? 0))} ${String(item.currency || '').toUpperCase()}`));
    const availability = element('td');
    const active = isTrue(item.is_active);
    availability.append(badge(active ? 'Available' : 'Hidden', active ? 'admin-badge--accent' : ''));
    row.append(availability, actionCell('item', item));
    return row;
}

export function initializeShopItemsPage() {
    return initializeList({
        name: 'shop-items', path: 'shop-items', columns: 5,
        empty: 'No shop items yet. Add the first reward to the catalog.',
        render: renderShopItem,
    });
}
