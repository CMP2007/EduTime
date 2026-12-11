import { assertSettings } from 'domain-contracts';
import { request } from '../api/client.js';

export const settingsApi = {
  async get({ signal } = {}) {
    const data = signal ? await request('/settings', { signal }) : await request('/settings');
    return assertSettings(data);
  },

  async save(settings) {
    const data = await request('/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    return assertSettings(data);
  },
};
