import { api, apiMessage, badge, element, formatDate, pageQuery, resourcePaths, responseRows, showGlobalMessage, storageUrl } from './api.js';

let reloadCurrentList = null;

function linkButton(text, href) {
    const link = element('a', 'admin-link-button admin-link-button--secondary admin-link-button--small', text);
    link.href = href;
    return link;
}

function deleteButton(type, row) {
    const form = element('form', 'admin-inline-form');
    form.addEventListener('submit', (event) => event.preventDefault());
    const button = element('button', 'admin-button admin-button--danger admin-button--small', 'Delete');
    button.type = 'button';
    button.dataset.deleteType = type === 'item' ? 'shop-item' : type;
    button.dataset.deleteId = row.id;
    button.dataset.deleteLabel = row.name || row.title || 'this record';
    form.append(button);
    return form;
}

export function actionCell(type, row) {
    const cell = element('td');
    const actions = element('div', 'admin-actions');
    if (type === 'user') {
        actions.append(linkButton('View', `record.html?type=user&id=${encodeURIComponent(row.id)}`));
        actions.append(linkButton('Edit', `user-form.html?id=${encodeURIComponent(row.id)}`));
    } else if (type === 'challenge') {
        actions.append(linkButton('View', `challenge-show.html?id=${encodeURIComponent(row.id)}`));
        actions.append(linkButton('Edit', `challenge-form.html?id=${encodeURIComponent(row.id)}`));
    } else if (type === 'appointment') {
        actions.append(linkButton('View', `record.html?type=appointment&id=${encodeURIComponent(row.id)}`));
        actions.append(linkButton('Edit', `appointment-form.html?id=${encodeURIComponent(row.id)}`));
    } else {
        actions.append(linkButton('View', `record.html?type=item&id=${encodeURIComponent(row.id)}`));
        actions.append(linkButton('Edit', `item-form.html?id=${encodeURIComponent(row.id)}`));
    }
    actions.append(deleteButton(type, row));
    cell.append(actions);
    return cell;
}

export function renderPagination(nav, meta, loadPage) {
    if (!nav) return;
    nav.replaceChildren();
    if (!meta || Number(meta.last_page) <= 1) return;
    nav.className = 'flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4';
    const current = Number(meta.current_page || 1);
    const total = Number(meta.last_page || 1);
    const previous = element('button', 'admin-button admin-button--secondary admin-button--small', 'Previous');
    previous.type = 'button';
    previous.disabled = current <= 1;
    previous.addEventListener('click', () => loadPage(current - 1));
    const next = element('button', 'admin-button admin-button--secondary admin-button--small', 'Next');
    next.type = 'button';
    next.disabled = current >= total;
    next.addEventListener('click', () => loadPage(current + 1));
    nav.append(previous, element('span', 'text-sm text-on-surface-variant', `Page ${current} of ${total}`), next);
}

export async function initializeList({ name, path, empty, columns, render }) {
    const tableBody = document.querySelector(`[data-list="${name}"]`);
    const totalLabel = document.querySelector('[data-total]');
    const pagination = document.querySelector('[data-pagination]');
    let currentPage = Math.max(1, Number(pageQuery.get('page') || 1));

    const loadPage = async (page = currentPage) => {
        currentPage = page;
        if (tableBody) {
            const row = element('tr');
            const cell = element('td', 'admin-empty', 'Loading…');
            cell.colSpan = columns;
            row.append(cell);
            tableBody.replaceChildren(row);
        }
        try {
            const response = await api(`${path}?page=${page}`);
            const rows = responseRows(response);
            if (totalLabel) totalLabel.textContent = new Intl.NumberFormat().format(Number(response.total ?? rows.length));
            tableBody?.replaceChildren();
            if (!rows.length) {
                const row = element('tr');
                const cell = element('td', 'admin-empty', empty);
                cell.colSpan = columns;
                row.append(cell);
                tableBody?.append(row);
            } else rows.forEach((item) => tableBody?.append(render(item)));
            renderPagination(pagination, response, loadPage);
        } catch (error) {
            const row = element('tr');
            const cell = element('td', 'admin-empty', apiMessage(error));
            cell.colSpan = columns;
            row.append(cell);
            tableBody?.replaceChildren(row);
        }
    };

    reloadCurrentList = () => loadPage(currentPage);
    if (!document.body.dataset.deleteHandlerBound) {
        document.body.dataset.deleteHandlerBound = 'true';
        document.body.addEventListener('click', async (event) => {
            const button = event.target.closest('[data-delete-type]');
            if (!button) return;
            const pathForType = resourcePaths[button.dataset.deleteType];
            if (!pathForType || !window.confirm(`Delete ${button.dataset.deleteLabel || 'this record'}?`)) return;
            button.disabled = true;
            try {
                await api(`${pathForType}/${encodeURIComponent(button.dataset.deleteId)}`, { method: 'DELETE' });
                await reloadCurrentList?.();
            } catch (error) {
                showGlobalMessage(apiMessage(error));
                button.disabled = false;
            }
        });
    }
    await loadPage(currentPage);
}

export { formatDate, storageUrl, element, badge };
