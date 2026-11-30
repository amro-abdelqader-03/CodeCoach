import { api, apiMessage, responseData, showGlobalMessage } from '../shared/api.js';

export async function initializeSettingsPage() {
    if (!document.querySelector('[data-setting]')) return;
    try {
        const response = await api('settings');
        const settings = responseData(response);
        document.querySelectorAll('[data-setting]').forEach((input) => {
            input.value = settings[input.dataset.setting] || '';
        });
    } catch (error) {
        showGlobalMessage(apiMessage(error));
    }
}
