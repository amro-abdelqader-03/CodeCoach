import { api, apiMessage, badge, element, formatDate, responseRows } from '../shared/api.js';
import { renderPagination } from '../shared/list-tools.js';

function renderSubmission(submission) {
    const row = document.createElement('tr');
    const challenge = element('td');
    challenge.append(element('span', 'font-medium', submission.challenge?.title || 'Deleted challenge'));
    challenge.append(element('span', 'mt-1 block text-xs text-on-surface-variant', `${submission.task?.description || submission.submission_file_name || 'Submission'} · #${submission.id}`));
    const aiScore = submission.ai_score === null || submission.ai_score === undefined ? '—' : `${submission.ai_score}/100`;
    const peerScore = submission.appointment?.human_score === null || submission.appointment?.human_score === undefined ? '—' : `${submission.appointment.human_score}/100`;
    row.append(challenge, element('td', '', submission.user?.name || 'Deleted learner'));
    row.append(element('td', 'font-label-mono text-secondary', aiScore), element('td', 'font-label-mono text-secondary', peerScore));
    const statusCell = element('td');
    const status = String(submission.status || 'unknown').replaceAll('_', ' ');
    statusCell.append(badge(status, ['peer_review', 'completed'].includes(submission.status) ? 'admin-badge--accent' : ''));
    row.append(statusCell, element('td', 'text-on-surface-variant', formatDate(submission.created_at, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })));
    return row;
}

export async function initializeEvaluationsPage() {
    const tableBody = document.querySelector('[data-list="evaluations"]');
    if (!tableBody) return;
    const pagination = document.querySelector('[data-pagination]');
    let page = Math.max(1, Number(new URLSearchParams(window.location.search).get('page') || 1));
    const loadPage = async (nextPage = page) => {
        page = nextPage;
        try {
            const response = await api(`evaluations?page=${page}`);
            const submissions = responseRows(response);
            const scores = submissions.map((entry) => Number(entry.ai_score)).filter(Number.isFinite);
            const stats = {
                total: submissions.length,
                pending: submissions.filter((entry) => !['peer_review', 'completed'].includes(entry.status)).length,
                peer: submissions.filter((entry) => ['peer_review', 'completed'].includes(entry.status)).length,
                average: scores.length ? `${(scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1)}%` : '—',
            };
            document.querySelectorAll('[data-stat]').forEach((node) => { node.textContent = stats[node.dataset.stat]; });
            tableBody.replaceChildren();
            if (!submissions.length) {
                const row = element('tr');
                const cell = element('td', 'admin-empty', 'No challenge submissions yet.');
                cell.colSpan = 6;
                row.append(cell);
                tableBody.append(row);
            } else submissions.forEach((submission) => tableBody.append(renderSubmission(submission)));
            renderPagination(pagination, response, loadPage);
        } catch (error) {
            const row = element('tr');
            const cell = element('td', 'admin-empty', apiMessage(error));
            cell.colSpan = 6;
            row.append(cell);
            tableBody.replaceChildren(row);
        }
    };
    await loadPage(page);
}
