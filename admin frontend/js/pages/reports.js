import { api, apiMessage, badge, downloadApiFile, element, endpoint, responseData, showGlobalMessage } from '../shared/api.js';

function renderReview(review) {
    const row = document.createElement('tr');
    const score = Number(review.human_score ?? 0);
    const scoreCell = element('td');
    scoreCell.append(badge(`${score}/100`, score >= 80 ? 'admin-badge--accent' : ''));
    row.append(element('td', '', review.challenge?.title || 'General evaluation'));
    row.append(element('td', '', review.user?.name || 'Deleted user'), element('td', '', review.evaluator?.name || 'Deleted evaluator'));
    row.append(scoreCell, element('td', '', dateText(review.completed_at)));
    return row;
}

function dateText(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}

function renderCharts(report) {
    const growth = document.querySelector('[data-user-growth]');
    const buckets = Array.isArray(report.user_growth) ? report.user_growth : [];
    growth.replaceChildren();
    if (!buckets.length) growth.append(element('p', 'pb-4 text-sm text-on-surface-variant', 'No registration activity in this range.'));
    const maxGrowth = Math.max(1, ...buckets.map((bucket) => Number(bucket.count || 0)));
    buckets.forEach((bucket) => {
        const group = element('div', 'flex min-w-0 flex-1 flex-col items-center justify-end gap-2');
        group.title = `${bucket.label}: ${bucket.count} users`;
        group.append(element('span', 'text-xs text-on-surface-variant', bucket.count));
        const bar = element('div', 'w-full rounded-t bg-gradient-to-t from-primary-container to-secondary');
        bar.style.height = `${bucket.count === 0 ? 0 : Math.max(8, Math.round(Number(bucket.count) / maxGrowth * 150))}px`;
        group.append(bar, element('span', 'max-w-full truncate text-[10px] text-outline sm:text-xs', bucket.label));
        growth.append(group);
    });

    const difficultyContainer = document.querySelector('[data-challenge-difficulty]');
    const difficulty = Array.isArray(report.challenge_difficulty) ? report.challenge_difficulty : [];
    const maxDifficulty = Math.max(1, ...difficulty.map((entry) => Number(entry.count || 0)));
    difficultyContainer.replaceChildren();
    difficulty.forEach((entry) => {
        const wrapper = element('div');
        const header = element('div', 'mb-2 flex justify-between text-sm');
        header.append(element('span', '', entry.label), element('span', 'font-label-mono text-secondary', entry.count));
        const track = element('div', 'h-2 rounded-full bg-surface-container-high');
        const bar = element('div', 'h-full rounded-full bg-gradient-to-r from-primary-container to-secondary');
        bar.style.width = `${entry.count === 0 ? 0 : Math.max(6, Math.round(Number(entry.count) / maxDifficulty * 100))}%`;
        track.append(bar);
        wrapper.append(header, track);
        difficultyContainer.append(wrapper);
    });
    const statuses = document.querySelector('[data-appointment-statuses]');
    statuses.replaceChildren();
    (Array.isArray(report.appointment_statuses) ? report.appointment_statuses : []).forEach((entry) => statuses.append(badge(`${entry.label}: ${entry.count}`)));
}

export async function initializeReportsPage() {
    const rangeSelect = document.getElementById('report-range');
    if (!rangeSelect) return;
    const query = new URLSearchParams(window.location.search);
    rangeSelect.value = ['7', '30', '365'].includes(query.get('range')) ? query.get('range') : '30';
    const exportLink = document.querySelector('[data-report-export]');
    const update = async () => {
        const range = rangeSelect.value;
        if (exportLink) exportLink.href = endpoint(`reports/export?range=${encodeURIComponent(range)}`);
        try {
            const response = await api(`reports?range=${encodeURIComponent(range)}`);
            const report = responseData(response);
            document.querySelector('[data-report-start]').textContent = report.start_date || '—';
            document.querySelector('[data-report-range-label]').textContent = String(report.range_label || '').toLowerCase();
            document.querySelectorAll('[data-metric]').forEach((node) => {
                const value = report.metrics?.[node.dataset.metric] ?? 0;
                const formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(Number(value));
                node.textContent = node.dataset.metric === 'human_pass_rate' ? `${formatted}%` : formatted;
            });
            renderCharts(report);
            const tableBody = document.querySelector('[data-list="recent-reviews"]');
            const reviews = Array.isArray(report.recent_reviews) ? report.recent_reviews : [];
            tableBody.replaceChildren();
            if (!reviews.length) {
                const row = element('tr');
                const cell = element('td', 'py-8 text-center text-on-surface-variant', 'No completed human evaluations in this range.');
                cell.colSpan = 5;
                row.append(cell);
                tableBody.append(row);
            } else reviews.forEach((review) => tableBody.append(renderReview(review)));
        } catch (error) {
            showGlobalMessage(apiMessage(error));
        }
    };
    exportLink?.addEventListener('click', async (event) => {
        event.preventDefault();
        exportLink.setAttribute('aria-disabled', 'true');
        try {
            await downloadApiFile(`reports/export?range=${encodeURIComponent(rangeSelect.value)}`, 'smart-coach-report.csv');
        } catch (error) {
            showGlobalMessage(apiMessage(error));
        } finally {
            exportLink.removeAttribute('aria-disabled');
        }
    });
    document.querySelector('[data-report-update]')?.addEventListener('click', update);
    rangeSelect.addEventListener('change', update);
    await update();
}
