/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  DEFAULT_FESTIVAL_CONFIG,
  FestivalConfig,
  isValidFestivalConfig,
} from '../config/festivalConfig';
import { apiRequest } from './apiClient';

const STORAGE_KEY = 'deo_festival_config_v1';

class FestivalConfigServiceManager {
  private cached: FestivalConfig = DEFAULT_FESTIVAL_CONFIG;

  constructor() {
    this.loadLocal();
  }

  private loadLocal(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (isValidFestivalConfig(parsed)) {
        this.cached = parsed;
      }
    } catch {
      // Keep default 2027 config
    }
  }

  private saveLocal(config: FestivalConfig): void {
    this.cached = config;
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota issues
    }
  }

  public getConfig(): FestivalConfig {
    return this.cached;
  }

  public async fetchPublicConfig(): Promise<FestivalConfig> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return this.cached;
    }
    try {
      const res = await apiRequest<{ config: FestivalConfig }>('/api/festival-config');
      if (res && isValidFestivalConfig(res.config)) {
        this.saveLocal(res.config);
        return res.config;
      }
    } catch {
      // Fallback to cached/default 2027 config
    }
    return this.cached;
  }

  public async fetchAdminConfig(): Promise<{ config: FestivalConfig; isDefault: boolean }> {
    const res = await apiRequest<{ config: FestivalConfig; isDefault: boolean }>(
      '/api/admin/festival-config',
      {},
      true
    );
    if (res && isValidFestivalConfig(res.config)) {
      this.saveLocal(res.config);
    }
    return res;
  }

  public async saveAdminConfig(config: FestivalConfig): Promise<FestivalConfig> {
    const res = await apiRequest<{ success: boolean; config: FestivalConfig }>(
      '/api/admin/festival-config',
      {
        method: 'PUT',
        body: JSON.stringify({ config }),
      },
      true
    );
    if (res?.config && isValidFestivalConfig(res.config)) {
      this.saveLocal(res.config);
      return res.config;
    }
    throw new Error('महोत्सव कॉन्फ़िगरेशन सहेजा नहीं जा सका।');
  }
}

export const FestivalConfigService = new FestivalConfigServiceManager();
