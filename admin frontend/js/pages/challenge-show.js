import { api, apiMessage, badge, element, pageQuery, responseData, setError, showGlobalMessage, storageUrl } from '../shared/api.js';

function taskCard(task, index) {
    const article = element('article', 'generator-task');
    const row = element('div', 'flex items-start gap-3');
    row.append(element('span', 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container/20 text-sm font-semibold text-secondary', index + 1));
    const details = element('div', 'min-w-0 flex-1');
    details.append(element('p', 'font-medium leading-6', task.description || ''));
    const skills = element('div', 'mt-3 flex flex-wrap gap-2');
    const tags = Array.isArray(task.skills) ? task.skills : [];
    if (tags.length) tags.forEach((skill) => skills.append(badge(skill)));
    else skills.append(element('span', 'text-xs text-on-surface-variant', 'No skill tags'));
    details.append(skills);
    row.append(details, badge(task.status || 'incomplete', task.status === 'complete' ? 'admin-badge--accent' : ''));
    article.append(row);
    return article;
}

export async function initializeChallengeShowPage() {
    const title = document.querySelector('[data-challenge-title]');
    if (!title) return;
    const id = pageQuery.get('id');
    if (!id) return showGlobalMessage('Choose a challenge from the challenge list first.');
    try {
        const response = await api(`challenges/${encodeURIComponent(id)}`);
        const challenge = responseData(response);
        title.textContent = challenge.title || 'Challenge details';
        document.title = `${challenge.title || 'Challenge'} · Smart Coach`;
        document.getElementById('admin-page-heading').textContent = 'Challenge details';
        document.querySelector('[data-edit-challenge]').href = `challenge-form.html?id=${encodeURIComponent(id)}`;
        const image = document.querySelector('[data-challenge-image]');
        if (challenge.image) {
            image.src = storageUrl(challenge.image);
            image.alt = challenge.title || '';
            image.hidden = false;
        }
        const difficulty = document.querySelector('[data-challenge-difficulty]');
        difficulty.textContent = `${challenge.difficulty || 'Unknown'} difficulty`;
        difficulty.classList.add(challenge.difficulty === 'hard' ? 'admin-badge--danger' : 'admin-badge--accent');
        const tasks = Array.isArray(challenge.tasks) ? challenge.tasks : [];
        document.querySelector('[data-challenge-task-count]').textContent = `${tasks.length} tasks`;
        document.querySelector('[data-challenge-description]').textContent = challenge.description || '';
        document.querySelector('[data-challenge-owner]').textContent = challenge.user?.name || 'Unassigned';
        const taskList = document.querySelector('[data-challenge-tasks]');
        taskList.replaceChildren();
        if (!tasks.length) taskList.append(element('p', 'text-sm text-on-surface-variant', 'No tasks have been added yet.'));
        else tasks.forEach((task, index) => taskList.append(taskCard(task, index + 1)));
    } catch (error) {
        setError(document.getElementById('admin-global-message'), apiMessage(error));
        title.textContent = 'Challenge unavailable';
    }
}
