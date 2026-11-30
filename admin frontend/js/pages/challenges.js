import { badge, element, storageUrl } from '../shared/api.js';
import { actionCell, initializeList } from '../shared/list-tools.js';

function renderChallenge(challenge) {
    const row = document.createElement('tr');
    const titleCell = element('td');
    const titleWrap = element('div', 'flex min-w-52 items-center gap-3');
    if (challenge.image) {
        const image = element('img', 'h-11 w-14 shrink-0 rounded-lg object-cover');
        image.src = storageUrl(challenge.image);
        image.alt = '';
        titleWrap.append(image);
    } else {
        const placeholder = element('span', 'flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-secondary');
        placeholder.append(element('span', 'material-symbols-outlined', 'code_blocks'));
        titleWrap.append(placeholder);
    }
    const title = element('span', 'min-w-0');
    title.append(element('span', 'block max-w-xs truncate font-medium', challenge.title || 'Untitled challenge'));
    title.append(element('span', 'mt-1 block max-w-sm truncate text-xs text-on-surface-variant', challenge.description || ''));
    titleWrap.append(title);
    titleCell.append(titleWrap);
    row.append(titleCell);

    const difficulty = element('td');
    const difficultyClass = challenge.difficulty === 'hard' ? 'admin-badge--danger' : challenge.difficulty === 'easy' ? 'admin-badge--accent' : '';
    difficulty.append(badge(challenge.difficulty || 'Unknown', difficultyClass));
    const status = element('td');
    status.append(badge(challenge.status || 'Unknown', challenge.status === 'published' ? 'admin-badge--accent' : ''));
    row.append(difficulty, status, element('td', '', challenge.user?.name || 'Unassigned'));
    const taskCount = Array.isArray(challenge.tasks) ? challenge.tasks.length : 0;
    const taskCell = element('td');
    taskCell.append(badge(`${taskCount} tasks`));
    row.append(taskCell, actionCell('challenge', challenge));
    return row;
}

export function initializeChallengesPage() {
    return initializeList({
        name: 'challenges', path: 'challenges', columns: 6,
        empty: 'No challenges yet. Add one to build the learning library.',
        render: renderChallenge,
    });
}
