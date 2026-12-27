/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  APP_THEME_OPTIONS,
  AppThemeId,
  DEFAULT_FESTIVAL_CONFIG,
  FestivalConfig,
  isValidAppTheme,
  isValidFestivalConfig,
  resolvePraharTheme,
} from '../config/festivalConfig';
import { apiRequest } from './apiClient';

const STORAGE_KEY = 'deo_festival_config_v1';
export const FESTIVAL_CONFIG_UPDATED_EVENT = 'deo:festival-config-updated';

export function applyAppTheme(themeId?: string, autoByTime?: boolean): AppThemeId {
  const safeTheme: AppThemeId = autoByTime
    ? resolvePraharTheme()
    : isValidAppTheme(themeId)
      ? themeId
      : 'sandstone-dawn';
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', safeTheme);
    const meta = document.querySelector('meta[name="theme-color"]');
    const option = APP_THEME_OPTIONS.find((t) => t.id === safeTheme);
    if (meta && option) {
      meta.setAttribute('content', option.primary);
    }
  }
  return safeTheme;
}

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
        this.cached = {
          ...DEFAULT_FESTIVAL_CONFIG,
          ...parsed,
          activeTheme: isValidAppTheme(parsed.activeTheme) ? parsed.activeTheme : 'sandstone-dawn',
        };
      }
    } catch {
      // Keep default 2027 config
    }
  }

  private saveLocal(config: FestivalConfig): void {
    const merged: FestivalConfig = {
      ...DEFAULT_FESTIVAL_CONFIG,
      ...config,
      activeTheme: isValidAppTheme(config.activeTheme) ? config.activeTheme : 'sandstone-dawn',
    };
    this.cached = merged;
    applyAppTheme(merged.activeTheme, merged.autoThemeByTime);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // Ignore storage quota issues
      }
      window.dispatchEvent(new CustomEvent(FESTIVAL_CONFIG_UPDATED_EVENT, { detail: merged }));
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
