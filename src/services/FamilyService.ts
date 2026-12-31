/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  FamilyGroup,
  FamilyGroupMember,
  FamilyLocationShare,
  FamilyAlertItem,
} from '../types';

const STORAGE_KEYS = {
  GROUP: 'deo_family_group',
  MEMBERS: 'deo_family_members',
  CURRENT_USER_ID: 'deo_family_user_id',
  CURRENT_USER_NAME: 'deo_family_user_name',
  SHARING_STATE: 'deo_family_sharing_state',
  ALERTS: 'deo_family_alerts',
  CARD_MEMBERS: 'deo_family_safety_members',
  MEETING_POINT: 'deo_family_meeting_point',
  BACKUP_CONTACT: 'deo_family_backup_contact',
};

export interface FamilyMeetingPoint {
  id: string;
  nameHi: string;
  nameEn: string;
  latitude: number;
  longitude: number;
  note?: string;
}

export interface FamilyEmergencyBackup {
  name: string;
  phone: string;
}

export interface FamilyCardMemberInput {
  id?: string;
  name: string;
  relationship?: string;
  age?: number;
  phone?: string;
  clothing?: string;
  medicalNote?: string;
  photoDataUrl?: string;
}

const inMemoryStore = new Map<string, string>();

const safeStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const val = window.localStorage.getItem(key);
        if (val !== null) {
          inMemoryStore.set(key, val);
          return val;
        }
      }
    } catch {
      // Ignore security errors in restricted environments / private mode
    }
    return inMemoryStore.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    inMemoryStore.set(key, value);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Fallback silently to in-memory store
    }
  },
  removeItem(key: string): void {
    inMemoryStore.delete(key);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Fallback silently to in-memory store
    }
  },
};

class FamilyServiceManager {
  private currentUserId: string;
  private currentUserName: string;
  private cachedGroup: FamilyGroup | null = null;
  private cachedMembers: FamilyGroupMember[] = [];

  constructor() {
    this.currentUserId = this.initUserId();
    this.currentUserName = this.initUserName();
    this.cleanExpiredSharing();
  }

  private initUserId(): string {
    const existing = safeStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
    if (existing) return existing;
    const newId = 'user_' + Math.random().toString(36).substring(2, 9);
    safeStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, newId);
    return newId;
  }

  private initUserName(): string {
    const existing = safeStorage.getItem(STORAGE_KEYS.CURRENT_USER_NAME);
    if (existing) return existing;
    const defaultName = 'आप (You)';
    safeStorage.setItem(STORAGE_KEYS.CURRENT_USER_NAME, defaultName);
    return defaultName;
  }

  public getCurrentUserId(): string {
    if (!this.currentUserId) this.currentUserId = this.initUserId();
    return this.currentUserId;
  }

  public getCurrentUserName(): string {
    if (!this.currentUserName) this.currentUserName = this.initUserName();
    return this.currentUserName;
  }

  public setCurrentUserName(name: string): void {
    this.currentUserName = name.trim() || 'आप (You)';
    safeStorage.setItem(STORAGE_KEYS.CURRENT_USER_NAME, this.currentUserName);

    // Also update current user record in member list if present
    const members = this.getFamilyMembers();
    const updated = members.map((m) =>
      m.userId === this.currentUserId ? { ...m, name: this.currentUserName } : m
    );
    this.saveMembers(updated);
  }

  // ============================================================
  // FAMILY GROUP MANAGEMENT
  // ============================================================
  public getFamilyGroup(): FamilyGroup | null {
    try {
      const data = safeStorage.getItem(STORAGE_KEYS.GROUP);
      if (data) {
        const parsed = JSON.parse(data) as FamilyGroup;
        this.cachedGroup = parsed;
        return parsed;
      }
    } catch {
      // Fall through to cachedGroup
    }
    return this.cachedGroup;
  }

  public createFamilyGroup(groupName?: string): FamilyGroup {
    const now = new Date();
    // Unique 4-digit code
    const randomCode = Math.floor(1000 + Math.random() * 9000).toString();
    const inviteCode = `DEO-${randomCode}`;

    const newGroup: FamilyGroup = {
      id: 'grp_' + Date.now(),
      name: groupName?.trim() || 'हमारा Chhath परिवार',
      ownerId: this.getCurrentUserId(),
      inviteCode,
      createdAt: now.toISOString(),
      status: 'ACTIVE',
    };

    this.cachedGroup = newGroup;
    safeStorage.setItem(STORAGE_KEYS.GROUP, JSON.stringify(newGroup));

    // Add creator as owner member
    const ownerMember: FamilyGroupMember = {
      id: 'mem_' + Date.now(),
      familyGroupId: newGroup.id,
      userId: this.getCurrentUserId(),
      name: this.getCurrentUserName(),
      role: 'OWNER',
      locationSharingEnabled: false,
      joinedAt: now.toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    this.saveMembers([ownerMember]);

    this.sendFamilyAlert(
      `Family group "${newGroup.name}" बनाया गया। कोड: ${newGroup.inviteCode}`,
      'INFO'
    );

    return newGroup;
  }

  public addMemberDirectly(memberName: string, role: 'MEMBER' | 'OWNER' = 'MEMBER'): FamilyGroupMember | null {
    const group = this.getFamilyGroup();
    if (!group) return null;
    const cleanName = memberName.trim() || 'परिवार सदस्य';
    const newMember: FamilyGroupMember = {
      id: 'mem_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      familyGroupId: group.id,
      userId: 'user_rel_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      name: cleanName,
      role,
      locationSharingEnabled: false,
      joinedAt: new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    const members = this.getFamilyMembers();
    members.push(newMember);
    this.saveMembers(members);
    this.sendFamilyAlert(`${cleanName} को परिवार समूह में शामिल किया गया।`, 'INFO');
    return newMember;
  }

  public joinFamilyGroup(
    inviteCode: string,
    memberName: string
  ): { success: boolean; message: string; group?: FamilyGroup } {
    const cleanCode = inviteCode.trim().toUpperCase();
    if (!cleanCode) {
      return { success: false, message: 'कृपया वैध Family Code दर्ज करें।' };
    }

    const name = memberName.trim() || 'परिवार सदस्य';
    this.setCurrentUserName(name);

    // If joining by code, simulate group join or match existing
    const existingGroup = this.getFamilyGroup();
    let groupToJoin: FamilyGroup;
    let isSwitchingGroup = false;

    if (existingGroup && existingGroup.inviteCode.toUpperCase() === cleanCode) {
      groupToJoin = existingGroup;
    } else {
      isSwitchingGroup = Boolean(existingGroup);
      // Connect to a new family group with this code
      groupToJoin = {
        id: 'grp_' + cleanCode.replace(/[^A-Z0-9]/g, ''),
        name: 'Chhath परिवार (' + cleanCode + ')',
        ownerId: 'owner_ref',
        inviteCode: cleanCode,
        createdAt: new Date().toISOString(),
        status: 'ACTIVE',
      };
      this.cachedGroup = groupToJoin;
      safeStorage.setItem(STORAGE_KEYS.GROUP, JSON.stringify(groupToJoin));
    }

    const members = isSwitchingGroup
      ? this.getFamilyMembers().filter((m) => m.familyGroupId === groupToJoin.id)
      : this.getFamilyMembers();
    const alreadyMember = members.some((m) => m.userId === this.getCurrentUserId());

    if (!alreadyMember) {
      const newMember: FamilyGroupMember = {
        id: 'mem_' + Date.now(),
        familyGroupId: groupToJoin.id,
        userId: this.getCurrentUserId(),
        name,
        role: 'MEMBER',
        locationSharingEnabled: false,
        joinedAt: new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      members.push(newMember);
      this.saveMembers(members);
    }

    this.sendFamilyAlert(`${name} परिवार समूह में शामिल हुए।`, 'INFO');

    return {
      success: true,
      message: 'आप सफलतापूर्वक परिवार समूह में शामिल हो गए हैं।',
      group: groupToJoin,
    };
  }

  public leaveFamilyGroup(): boolean {
    const group = this.getFamilyGroup();
    if (!group) return false;

    this.sendFamilyAlert(`${this.getCurrentUserName()} ने family group छोड़ दिया है।`, 'WARNING');

    this.cachedGroup = null;
    this.cachedMembers = [];
    safeStorage.removeItem(STORAGE_KEYS.GROUP);
    safeStorage.removeItem(STORAGE_KEYS.MEMBERS);
    safeStorage.removeItem(STORAGE_KEYS.SHARING_STATE);
    return true;
  }

  public removeFamilyMember(memberId: string): boolean {
    const members = this.getFamilyMembers();
    const target = members.find((m) => m.id === memberId);
    if (!target) return false;

    const filtered = members.filter((m) => m.id !== memberId);
    this.saveMembers(filtered);

    this.sendFamilyAlert(`${target.name} को family group से हटाया गया।`, 'WARNING');
    return true;
  }

  // ============================================================
  // MEMBERS LIST & LOCATION
  // ============================================================
  public getFamilyMembers(): FamilyGroupMember[] {
    try {
      const data = safeStorage.getItem(STORAGE_KEYS.MEMBERS);
      if (data) {
        const parsed = JSON.parse(data) as FamilyGroupMember[];
        this.cachedMembers = parsed;
        return parsed;
      }
    } catch {
      // Fall through to cachedMembers
    }
    return this.cachedMembers;
  }

  private saveMembers(members: FamilyGroupMember[]): void {
    this.cachedMembers = [...members];
    safeStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  }

  // ============================================================
  // LOCATION SHARING CONTROL (Consent & Expiry)
  // ============================================================
  public updateLocationSharing(
    durationMinutes: number,
    lat?: number,
    lng?: number,
    accuracy?: number
  ): boolean {
    const group = this.getFamilyGroup();
    if (!group) return false;

    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationMinutes * 60 * 1000);

    const members = this.getFamilyMembers();
    const myIndex = members.findIndex((m) => m.userId === this.getCurrentUserId());

    const hasValidCoords =
      typeof lat === 'number' &&
      Number.isFinite(lat) &&
      typeof lng === 'number' &&
      Number.isFinite(lng) &&
      lat !== 0 &&
      lng !== 0;

    if (myIndex !== -1) {
      members[myIndex] = {
        ...members[myIndex],
        locationSharingEnabled: true,
        lastLatitude: hasValidCoords ? lat : members[myIndex].lastLatitude,
        lastLongitude: hasValidCoords ? lng : members[myIndex].lastLongitude,
        lastLocationUpdatedAt: now.toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
        sharingExpiresAt: expiresAt.toISOString(),
      };
    } else {
      members.push({
        id: 'mem_' + Date.now(),
        familyGroupId: group.id,
        userId: this.getCurrentUserId(),
        name: this.getCurrentUserName(),
        role: 'MEMBER',
        locationSharingEnabled: true,
        lastLatitude: hasValidCoords ? lat : undefined,
        lastLongitude: hasValidCoords ? lng : undefined,
        lastLocationUpdatedAt: now.toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
        sharingExpiresAt: expiresAt.toISOString(),
        joinedAt: now.toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
      });
    }

    this.saveMembers(members);

    const shareState: FamilyLocationShare = {
      id: 'share_' + Date.now(),
      familyGroupId: group.id,
      userId: this.getCurrentUserId(),
      latitude: lat || 0,
      longitude: lng || 0,
      accuracy: accuracy || 10,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };
    safeStorage.setItem(STORAGE_KEYS.SHARING_STATE, JSON.stringify(shareState));

    this.sendFamilyAlert(
      `${this.getCurrentUserName()} ने Location Sharing शुरू की (${this.formatDuration(durationMinutes)})।`,
      'SHARING_CHANGE',
      lat,
      lng
    );

    return true;
  }

  public stopLocationSharing(): boolean {
    const members = this.getFamilyMembers();
    const updated = members.map((m) => {
      if (m.userId === this.getCurrentUserId()) {
        return {
          ...m,
          locationSharingEnabled: false,
          sharingExpiresAt: undefined,
        };
      }
      return m;
    });
    this.saveMembers(updated);
    safeStorage.removeItem(STORAGE_KEYS.SHARING_STATE);

    this.sendFamilyAlert(`${this.getCurrentUserName()} ने location sharing बंद कर दी।`, 'SHARING_CHANGE');
    return true;
  }

  public isSharingActive(): boolean {
    try {
      const state = safeStorage.getItem(STORAGE_KEYS.SHARING_STATE);
      if (!state) return false;
      const parsed = JSON.parse(state) as FamilyLocationShare;
      const expiry = new Date(parsed.expiresAt).getTime();
      if (Date.now() > expiry) {
        this.stopLocationSharing();
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  public getSharingRemainingMinutes(): number {
    try {
      const state = safeStorage.getItem(STORAGE_KEYS.SHARING_STATE);
      if (!state) return 0;
      const parsed = JSON.parse(state) as FamilyLocationShare;
      const diffMs = new Date(parsed.expiresAt).getTime() - Date.now();
      return Math.max(0, Math.round(diffMs / (60 * 1000)));
    } catch {
      return 0;
    }
  }

  public getSharingExpiresTimeString(): string {
    try {
      const state = safeStorage.getItem(STORAGE_KEYS.SHARING_STATE);
      if (!state) return '';
      const parsed = JSON.parse(state) as FamilyLocationShare;
      return new Date(parsed.expiresAt).toLocaleTimeString('hi-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }

  public cleanExpiredSharing(): void {
    const members = this.getFamilyMembers();
    let hasChanges = false;
    const now = Date.now();

    const updated = members.map((m) => {
      if (m.locationSharingEnabled && m.sharingExpiresAt) {
        const expiry = new Date(m.sharingExpiresAt).getTime();
        if (now > expiry) {
          hasChanges = true;
          return {
            ...m,
            locationSharingEnabled: false,
            sharingExpiresAt: undefined,
          };
        }
      }
      return m;
    });

    if (hasChanges) {
      this.saveMembers(updated);
    }
  }

  // ============================================================
  // FAMILY MAP & FRESHNESS (Only approved members with recent data)
  // ============================================================
  public getLatestFamilyLocations(): FamilyGroupMember[] {
    this.cleanExpiredSharing();
    const members = this.getFamilyMembers();
    return members.filter(
      (m) =>
        m.locationSharingEnabled &&
        typeof m.lastLatitude === 'number' &&
        typeof m.lastLongitude === 'number' &&
        m.lastLatitude !== 0 &&
        m.lastLongitude !== 0
    );
  }

  // ============================================================
  // FAMILY ALERTS
  // ============================================================
  public sendFamilyAlert(
    message: string,
    type: 'INFO' | 'WARNING' | 'EMERGENCY' | 'SHARING_CHANGE' = 'INFO',
    lat?: number,
    lng?: number
  ): boolean {
    const group = this.getFamilyGroup();
    if (!group) return false;

    const alertItem: FamilyAlertItem = {
      id: 'alert_' + Date.now(),
      familyGroupId: group.id,
      userId: this.getCurrentUserId(),
      senderName: this.getCurrentUserName(),
      message,
      type,
      latitude: lat,
      longitude: lng,
      createdAt: new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    const alerts = this.getFamilyAlerts();
    alerts.unshift(alertItem);
    if (alerts.length > 20) alerts.pop();
    safeStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts));
    return true;
  }

  public getFamilyAlerts(): FamilyAlertItem[] {
    try {
      const data = safeStorage.getItem(STORAGE_KEYS.ALERTS);
      if (!data) return [];
      return JSON.parse(data) as FamilyAlertItem[];
    } catch {
      return [];
    }
  }

  private formatDuration(minutes: number): string {
    if (minutes === 15) return '15 मिनट';
    if (minutes === 60) return '1 घंटा';
    if (minutes === 240) return '4 घंटे';
    return 'आज तक';
  }

  // ============================================================
  // OFFLINE FAMILY SAFETY CARD (Name, Age, Phone, Relation, ID Notes)
  // Stored cleanly on this device — zero fake multi-device tracking.
  // ============================================================
  public getFamilyCardMembers(): FamilyGroupMember[] {
    try {
      const raw = safeStorage.getItem(STORAGE_KEYS.CARD_MEMBERS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as FamilyGroupMember[]) : [];
    } catch {
      return [];
    }
  }

  public saveFamilyCardMember(input: FamilyCardMemberInput): FamilyGroupMember {
    const members = this.getFamilyCardMembers();
    const cleanName = input.name.trim().slice(0, 80);
    if (cleanName.length < 2) {
      throw new Error('कृपया सदस्य का सही नाम दर्ज करें।');
    }
    const cleanAge =
      typeof input.age === 'number' && Number.isFinite(input.age) && input.age >= 1 && input.age <= 120
        ? Math.round(input.age)
        : undefined;
    const rawDigits = (input.phone || '').replace(/\D/g, '');
    const normalizedPhone =
      rawDigits.length === 12 && rawDigits.startsWith('91') ? rawDigits.slice(2) : rawDigits;
    if (normalizedPhone && !/^[6-9]\d{9}$/.test(normalizedPhone)) {
      throw new Error('कृपया वैध 10 अंकों का मोबाइल नंबर दर्ज करें या खाली छोड़ दें।');
    }

    const nowLabel = new Date().toLocaleDateString('en-IN');
    if (input.id) {
      const idx = members.findIndex((m) => m.id === input.id);
      if (idx !== -1) {
        const updated: FamilyGroupMember = {
          ...members[idx],
          name: cleanName,
          relationship: input.relationship?.trim().slice(0, 40) || undefined,
          age: cleanAge,
          phone: normalizedPhone || undefined,
          clothing: input.clothing?.trim().slice(0, 140) || undefined,
          medicalNote: input.medicalNote?.trim().slice(0, 180) || undefined,
          photoDataUrl: input.photoDataUrl,
        };
        members[idx] = updated;
        safeStorage.setItem(STORAGE_KEYS.CARD_MEMBERS, JSON.stringify(members));
        return updated;
      }
    }

    const created: FamilyGroupMember = {
      id: `fmem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      familyGroupId: 'local_safety_card',
      userId: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      relationship: input.relationship?.trim().slice(0, 40) || undefined,
      age: cleanAge,
      phone: normalizedPhone || undefined,
      clothing: input.clothing?.trim().slice(0, 140) || undefined,
      medicalNote: input.medicalNote?.trim().slice(0, 180) || undefined,
      photoDataUrl: input.photoDataUrl,
      role: 'MEMBER',
      locationSharingEnabled: false,
      joinedAt: nowLabel,
    };
    members.push(created);
    safeStorage.setItem(STORAGE_KEYS.CARD_MEMBERS, JSON.stringify(members));
    return created;
  }

  public deleteFamilyCardMember(memberId: string): boolean {
    const members = this.getFamilyCardMembers();
    const filtered = members.filter((m) => m.id !== memberId);
    if (filtered.length === members.length) return false;
    safeStorage.setItem(STORAGE_KEYS.CARD_MEMBERS, JSON.stringify(filtered));
    return true;
  }

  public getMeetingPoint(): FamilyMeetingPoint | null {
    try {
      const raw = safeStorage.getItem(STORAGE_KEYS.MEETING_POINT);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as FamilyMeetingPoint;
      if (!parsed || typeof parsed.nameHi !== 'string') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  public saveMeetingPoint(point: FamilyMeetingPoint | null): void {
    if (!point) {
      safeStorage.removeItem(STORAGE_KEYS.MEETING_POINT);
      return;
    }
    safeStorage.setItem(STORAGE_KEYS.MEETING_POINT, JSON.stringify(point));
  }

  public getEmergencyBackupContact(): FamilyEmergencyBackup | null {
    try {
      const raw = safeStorage.getItem(STORAGE_KEYS.BACKUP_CONTACT);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as FamilyEmergencyBackup;
      if (!parsed || !parsed.phone) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  public saveEmergencyBackupContact(contact: FamilyEmergencyBackup | null): void {
    if (!contact || !contact.phone.trim()) {
      safeStorage.removeItem(STORAGE_KEYS.BACKUP_CONTACT);
      return;
    }
    const digits = contact.phone.replace(/\D/g, '');
    const normalized = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
    if (!/^[6-9]\d{9}$/.test(normalized)) {
      throw new Error('कृपया बैकअप के लिए वैध 10 अंकों का मोबाइल नंबर दर्ज करें।');
    }
    safeStorage.setItem(
      STORAGE_KEYS.BACKUP_CONTACT,
      JSON.stringify({
        name: (contact.name || 'आपातकालीन संपर्क').trim().slice(0, 80),
        phone: normalized,
      })
    );
  }
}

export const FamilyService = new FamilyServiceManager();
