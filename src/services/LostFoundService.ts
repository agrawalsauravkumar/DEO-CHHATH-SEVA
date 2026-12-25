/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  LostFoundReport,
  LostFoundType,
  LostFoundStatus,
  LostFoundMatch,
  LostFoundHandover,
} from '../types';
import { apiRequest } from './apiClient';
import { OfflineDataService } from './OfflineDataService';

const STORAGE_KEYS = {
  REPORTS: 'deo_lost_found_reports',
  MATCHES: 'deo_lost_found_matches',
  HANDOVERS: 'deo_lost_found_handovers',
  USER_ID: 'deo_lf_user_id',
};

const getStorage = (): Storage | null => {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage as Storage;
  }
  return null;
};

class LostFoundServiceManager {
  private currentUserId: string;
  private adminReports: LostFoundReport[] = [];

  constructor() {
    this.currentUserId = this.initUserId();
    this.initSeedData();
  }

  private initUserId(): string {
    const storage = getStorage();
    if (!storage) return 'lf_usr_offline';
    const existing = storage.getItem(STORAGE_KEYS.USER_ID);
    if (existing) return existing;
    const newId = 'lf_usr_' + Math.random().toString(36).substring(2, 9);
    storage.setItem(STORAGE_KEYS.USER_ID, newId);
    return newId;
  }

  private initSeedData(): void {
    const savedReports = this.getAllReports();
    const demoReportIds = new Set(['rep_1', 'rep_2', 'rep_3']);
    const actualReports = savedReports.filter((report) => !demoReportIds.has(report.id));
    if (actualReports.length !== savedReports.length) {
      this.saveReports(actualReports);
    }
  }

  public getUserId(): string {
    return this.currentUserId;
  }

  // ============================================================
  // REPORT CREATION & MANAGEMENT
  // ============================================================
  public createReport(data: {
    type: LostFoundType;
    category: string;
    title: string;
    description: string;
    location: string;
    latitude?: number;
    longitude?: number;
    contactName?: string;
    contactPhone?: string;
    identifyingFeatures?: string;
    photoUrl?: string;
  }): LostFoundReport {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000).toString();
    const reportId = `LF-${new Date().getUTCFullYear()}-${randomSuffix}`;

    const newReport: LostFoundReport = {
      id: 'rep_' + Date.now(),
      reportId,
      type: data.type,
      category: data.category,
      title: data.title.trim(),
      description: data.description.trim(),
      location: data.location.trim(),
      latitude: data.latitude,
      longitude: data.longitude,
      createdBy: this.currentUserId,
      contactName: data.contactName?.trim(),
      contactPhone: data.contactPhone?.trim(),
      identifyingFeatures: data.identifyingFeatures?.trim(),
      photoUrl: data.photoUrl,
      createdAt: new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
      updatedAt: new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
      status: 'SUBMITTED',
      verificationStatus: 'PENDING',
    };

    const reports = this.getAllReports();
    reports.unshift(newReport);
    this.saveReports(reports);

    // Auto trigger matching logic
    this.checkMatchesForReport(newReport);

    // Dispatch to central server or enqueue offline
    const payload = {
      type: data.type,
      category: data.category,
      title: data.title.trim(),
      description: data.description.trim(),
      locationName: data.location.trim(),
      latitude: data.latitude,
      longitude: data.longitude,
      contactName: data.contactName?.trim(),
      contactPhone: data.contactPhone?.trim(),
      identifyingFeatures: data.identifyingFeatures?.trim(),
    };

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      apiRequest<{ success: boolean; report?: { reportId: string } }>('/api/lost-found', {
        method: 'POST',
        body: JSON.stringify(payload),
      }).catch(() => {
        if (typeof indexedDB !== 'undefined') {
          void OfflineDataService.enqueueAction({
            id: newReport.id,
            type: 'SUBMIT_LOST_FOUND',
            payload,
          }).catch(() => {});
        }
      });
    } else if (typeof indexedDB !== 'undefined') {
      void OfflineDataService.enqueueAction({
        id: newReport.id,
        type: 'SUBMIT_LOST_FOUND',
        payload,
      }).catch(() => {});
    }

    return newReport;
  }

  public async syncReportsWithServer(): Promise<void> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const res = await apiRequest<{ reports: Array<{ reportId: string; type: LostFoundType; category: string; status: LostFoundStatus; createdAt: string }> }>('/api/lost-found');
      if (res && Array.isArray(res.reports)) {
        const local = this.getAllReports();
        const existingIds = new Set(local.map((r) => r.reportId));
        for (const r of res.reports) {
          if (!existingIds.has(r.reportId)) {
            local.push({
              id: 'srv_' + r.reportId,
              reportId: r.reportId,
              type: r.type,
              category: r.category,
              title: `${r.type === 'LOST_PERSON' || r.type === 'FOUND_PERSON' ? 'व्यक्ति' : 'सामान'} रिपोर्ट (${r.category})`,
              description: 'अधिकृत खोया-पाया नियंत्रण कक्ष द्वारा सत्यापित विवरण।',
              location: 'देव सूर्य मंदिर मेला परिसर',
              createdBy: 'system_official',
              createdAt: new Date(r.createdAt).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
              updatedAt: new Date(r.createdAt).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
              status: r.status,
              verificationStatus: 'VERIFIED',
            });
          }
        }
        this.saveReports(local);
      }
    } catch {
      // Offline fallback
    }
  }

  public getAllReports(): LostFoundReport[] {
    const storage = getStorage();
    if (!storage) return [];
    try {
      const data = storage.getItem(STORAGE_KEYS.REPORTS);
      if (!data) return [];
      return JSON.parse(data) as LostFoundReport[];
    } catch {
      return [];
    }
  }

  private saveReports(reports: LostFoundReport[]): void {
    const storage = getStorage();
    if (storage) {
      storage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));
    }
  }

  public getMyReports(): LostFoundReport[] {
    return this.getAllReports().filter((r) => r.createdBy === this.currentUserId);
  }

  public getReportById(idOrReportId: string): LostFoundReport | undefined {
    return this.getAllReports().find(
      (r) => r.id === idOrReportId || r.reportId === idOrReportId
    );
  }

  public getPublicReports(): LostFoundReport[] {
    // Privacy-protected: Never expose private phone numbers or full home addresses
    return this.getAllReports().map((r) => ({
      ...r,
      contactPhone: undefined, // Stripped for privacy protection
    }));
  }

  public getAllPublicReports(): LostFoundReport[] {
    return this.getPublicReports();
  }

  public getAdminReports(): LostFoundReport[] {
    return [...this.adminReports];
  }

  public async syncAdminReports(): Promise<LostFoundReport[]> {
    const res = await apiRequest<{
      reports: Array<{
        id: string;
        reportId: string;
        type: LostFoundType;
        category: string;
        title: string;
        description: string;
        locationName: string;
        latitude?: number;
        longitude?: number;
        contactName?: string;
        contactPhone?: string;
        identifyingFeatures?: string;
        photoUrl?: string;
        status: LostFoundStatus;
        createdAt: string;
        updatedAt: string;
      }>;
    }>('/api/lost-found/admin', {}, true, 'admin');

    this.adminReports = (res.reports || []).map((r) => ({
      id: r.id,
      reportId: r.reportId,
      type: r.type,
      category: r.category,
      title: r.title,
      description: r.description,
      location: r.locationName || 'देव मेला क्षेत्र',
      latitude: r.latitude,
      longitude: r.longitude,
      createdBy: 'server',
      contactName: r.contactName,
      contactPhone: r.contactPhone,
      identifyingFeatures: r.identifyingFeatures,
      photoUrl: r.photoUrl,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      status: r.status,
      verificationStatus: r.status === 'RESOLVED' || r.status === 'MATCH_FOUND' ? 'VERIFIED' : 'PENDING',
    }));
    return this.getAdminReports();
  }

  public async updateReportStatusOnServer(
    id: string,
    status: LostFoundStatus
  ): Promise<LostFoundReport> {
    const updated = await apiRequest<{
      id: string;
      reportId: string;
      status: LostFoundStatus;
      updatedAt: string;
    }>(
      `/api/lost-found/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      true,
      'admin'
    );
    this.adminReports = this.adminReports.map((r) =>
      r.id === id ? { ...r, status: updated.status, updatedAt: updated.updatedAt } : r
    );
    this.updateReportStatus(id, updated.status);
    return this.adminReports.find((r) => r.id === id) as LostFoundReport;
  }

  public updateReportStatus(reportId: string, status: LostFoundStatus): boolean {
    const reports = this.getAllReports();
    const index = reports.findIndex((r) => r.id === reportId || r.reportId === reportId);
    if (index === -1) return false;

    reports[index].status = status;
    reports[index].updatedAt = new Date().toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    this.saveReports(reports);
    return true;
  }

  public assignVolunteer(reportId: string, volunteerId: string): boolean {
    const reports = this.getAllReports();
    const index = reports.findIndex((r) => r.id === reportId || r.reportId === reportId);
    if (index === -1) return false;

    reports[index].assignedVolunteerId = volunteerId;
    reports[index].status = 'UNDER_REVIEW';
    reports[index].updatedAt = new Date().toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    this.saveReports(reports);
    return true;
  }

  public closeReport(reportId: string): boolean {
    return this.updateReportStatus(reportId, 'CLOSED');
  }

  // ============================================================
  // MATCHING ENGINE (Privacy-protected with confidence score)
  // ============================================================
  private checkMatchesForReport(newRep: LostFoundReport): void {
    const reports = this.getAllReports();
    // Match LOST with FOUND of same category or reverse
    const targetType: LostFoundType | null =
      newRep.type === 'LOST_PERSON'
        ? 'FOUND_PERSON'
        : newRep.type === 'FOUND_PERSON'
        ? 'LOST_PERSON'
        : newRep.type === 'LOST_ITEM'
        ? 'FOUND_ITEM'
        : newRep.type === 'FOUND_ITEM'
        ? 'LOST_ITEM'
        : null;

    if (!targetType) return;

    const candidates = reports.filter(
      (r) => r.id !== newRep.id && r.type === targetType && r.status !== 'RESOLVED'
    );

    for (const cand of candidates) {
      // Calculate match confidence based on category keywords
      const sameCategory =
        newRep.category.toLowerCase().includes(cand.category.toLowerCase()) ||
        cand.category.toLowerCase().includes(newRep.category.toLowerCase());

      if (sameCategory) {
        const matchItem: LostFoundMatch = {
          id: 'match_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          reportId: newRep.id,
          possibleMatchId: cand.id,
          matchReason: `श्रेणी समानता (${newRep.category})`,
          confidence: 0.85,
          createdAt: new Date().toLocaleTimeString('hi-IN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          reviewStatus: 'PENDING',
        };

        this.addMatch(matchItem);
        this.updateReportStatus(newRep.id, 'MATCH_FOUND');
        this.updateReportStatus(cand.id, 'MATCH_FOUND');
      }
    }
  }

  public getMatchesForReport(reportId: string): LostFoundMatch[] {
    const storage = getStorage();
    if (!storage) return [];
    try {
      const data = storage.getItem(STORAGE_KEYS.MATCHES);
      if (!data) return [];
      const matches = JSON.parse(data) as LostFoundMatch[];
      return matches.filter(
        (m) => m.reportId === reportId || m.possibleMatchId === reportId
      );
    } catch {
      return [];
    }
  }

  private addMatch(match: LostFoundMatch): void {
    const storage = getStorage();
    if (!storage) return;
    try {
      const data = storage.getItem(STORAGE_KEYS.MATCHES);
      const matches = data ? (JSON.parse(data) as LostFoundMatch[]) : [];
      matches.unshift(match);
      storage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(matches));
    } catch {
      // Ignore
    }
  }

  // ============================================================
  // HELP POINT HANDOVER
  // ============================================================
  public recordHandover(handover: LostFoundHandover): boolean {
    const storage = getStorage();
    if (!storage) return false;
    try {
      const data = storage.getItem(STORAGE_KEYS.HANDOVERS);
      const handovers = data ? (JSON.parse(data) as LostFoundHandover[]) : [];
      handovers.unshift(handover);
      storage.setItem(STORAGE_KEYS.HANDOVERS, JSON.stringify(handovers));

      // Update parent report status
      this.updateReportStatus(handover.reportId, 'TRANSFERRED_TO_HELP_POINT');
      return true;
    } catch {
      return false;
    }
  }

  public getHandoversForReport(reportId: string): LostFoundHandover[] {
    const storage = getStorage();
    if (!storage) return [];
    try {
      const data = storage.getItem(STORAGE_KEYS.HANDOVERS);
      if (!data) return [];
      const handovers = JSON.parse(data) as LostFoundHandover[];
      return handovers.filter((h) => h.reportId === reportId);
    } catch {
      return [];
    }
  }
}

export const LostFoundService = new LostFoundServiceManager();
