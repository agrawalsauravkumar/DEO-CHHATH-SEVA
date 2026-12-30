/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppUserProfile, AppUserRole, AccountStatus, OtpChallenge, LanguageCode } from '../types';
import { apiUrl } from './apiUrl';

const STORAGE_KEYS = {
  CURRENT_USER: 'deo_auth_current_user_v1',
  ACTIVE_CHALLENGE: 'deo_auth_active_challenge_v1',
  SESSION_EXPIRY: 'deo_auth_session_expiry_v1',
};

const OTP_EXPIRY_SECONDS = 300; // 5 minutes
const RESEND_COOLDOWN_SECONDS = 30; // 30 seconds
const MAX_OTP_ATTEMPTS = 5; // Brute force protection

interface StoredOtpData {
  mobileNumber: string;
  code?: string;
  expiresAt: number;
  canResendAt: number;
  attemptsCount: number;
  maxAttempts: number;
  offlineOnly?: boolean;
}

class AuthServiceManager {
  private currentUser: AppUserProfile | null = null;
  private expiredSessionOnInit = false;
  private invalidatedOfflineCodes = new Set<string>();

  constructor() {
    this.init();
  }

  private init() {
    try {
      // Check existing session
      const savedUserStr = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (savedUserStr) {
        const parsed: AppUserProfile = JSON.parse(savedUserStr);
        const expiry = localStorage.getItem(STORAGE_KEYS.SESSION_EXPIRY);
        if (!expiry || !Number.isFinite(Number(expiry)) || Number(expiry) <= Date.now()) {
          this.logout();
          this.expiredSessionOnInit = true;
        } else {
          parsed.sessionExpiresAt = Number(expiry);
          parsed.authMode ||= parsed.token && !parsed.token.startsWith('offline-')
            ? 'online'
            : 'offline';
          if (parsed.authMode === 'offline') delete parsed.token;
          this.currentUser = parsed;
        }
      }
    } catch {
      // Fallback
      this.currentUser = null;
    }
  }

  public getCurrentUser(): AppUserProfile | null {
    return this.currentUser;
  }

  public getOfflineAccessStatus():
    | { available: true; user: AppUserProfile }
    | { available: false; reason: 'NO_SESSION' | 'EXPIRED' | 'PRIVILEGED' | 'INVALID_SESSION' } {
    const user = this.currentUser;
    if (!user) {
      return {
        available: false,
        reason: this.expiredSessionOnInit ? 'EXPIRED' : 'NO_SESSION',
      };
    }

    const expiry = Number(localStorage.getItem(STORAGE_KEYS.SESSION_EXPIRY));
    if (!Number.isFinite(expiry) || expiry <= Date.now()) {
      return { available: false, reason: 'EXPIRED' };
    }
    if (user.status !== 'ACTIVE' || user.authMode !== 'online' || !user.token) {
      return { available: false, reason: 'INVALID_SESSION' };
    }
    if (user.role !== 'USER') {
      return { available: false, reason: 'PRIVILEGED' };
    }

    return { available: true, user };
  }

  public isAuthenticated(): boolean {
    const expiry = Number(localStorage.getItem(STORAGE_KEYS.SESSION_EXPIRY));
    return !!this.currentUser &&
      this.currentUser.status === 'ACTIVE' &&
      Number.isFinite(expiry) &&
      expiry > Date.now();
  }

  public getUserRole(): AppUserRole {
    return this.currentUser?.role || 'USER';
  }

  public loginAsLocalGuest(mobileNumber: string):
    | { success: true; user: AppUserProfile }
    | { success: false; error: string } {
    const cleanNumber = mobileNumber.replace(/\D/g, '');
    if (cleanNumber.length !== 10) {
      return { success: false, error: 'कृपया वैध 10 अंकों का मोबाइल नंबर दर्ज करें।' };
    }

    localStorage.removeItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
    const nowIso = new Date().toISOString();
    const sessionExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
    const user: AppUserProfile = {
      id: `offline-guest-${crypto.randomUUID()}`,
      mobileNumber: cleanNumber,
      fullName: 'अतिथि (Guest)',
      preferredLanguage: 'hi',
      role: 'USER',
      status: 'ACTIVE',
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
      authMode: 'offline',
      sessionExpiresAt,
    };

    this.currentUser = user;
    this.expiredSessionOnInit = false;
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.SESSION_EXPIRY, sessionExpiresAt.toString());
    return { success: true, user };
  }

  /**
   * Request OTP for Mobile Number
   * Step 18 Requirement 1 & 2
   */
  public async requestOtp(mobileNumber: string): Promise<{ success: boolean; challenge?: OtpChallenge; error?: string }> {
    const cleanNumber = mobileNumber.replace(/\D/g, '');
    if (cleanNumber.length !== 10) {
      return { success: false, error: 'कृपया वैध 10 अंकों का मोबाइल नंबर दर्ज करें।' };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        success: false,
        error: 'इंटरनेट के बिना SMS OTP नहीं भेजा जा सकता। पहले से सत्यापित खाते से ऑफ़लाइन प्रवेश करें या स्थानीय अतिथि विकल्प चुनें।',
      };
    }

    try {
      const response = await fetch(apiUrl('/api/auth/otp/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber: cleanNumber }),
      });
      const data = await response.json() as {
        success?: boolean;
        error?: string;
        maskedMobile?: string;
        expiresInSeconds?: number;
        isDevelopmentMode?: boolean;
        devOtpHint?: string;
        cooldownSeconds?: number;
      };
      if (!response.ok || !data.success) {
        return {
          success: false,
          error: data.error || 'OTP भेजने में समस्या हुई। कृपया बाद में पुनः प्रयास करें।',
        };
      }

      const now = Date.now();
      const challenge: OtpChallenge = {
        mobileNumber: cleanNumber,
        maskedMobile: data.maskedMobile || `XXXXX-${cleanNumber.slice(5)}`,
        canResendAt: now + Math.max(data.cooldownSeconds || RESEND_COOLDOWN_SECONDS, 0) * 1000,
        expiresAt: now + (data.expiresInSeconds || OTP_EXPIRY_SECONDS) * 1000,
        remainingAttempts: MAX_OTP_ATTEMPTS,
        isDevelopmentMode: data.isDevelopmentMode === true,
        devOtpHint: data.isDevelopmentMode === true ? data.devOtpHint : undefined,
      };
      localStorage.setItem(STORAGE_KEYS.ACTIVE_CHALLENGE, JSON.stringify({
        mobileNumber: cleanNumber,
        ...(data.isDevelopmentMode === true && data.devOtpHint
          ? { code: data.devOtpHint, attemptsCount: 0, maxAttempts: MAX_OTP_ATTEMPTS }
          : {}),
        expiresAt: challenge.expiresAt,
        canResendAt: challenge.canResendAt,
        offlineOnly: false,
      }));
      return { success: true, challenge };
    } catch (error) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return {
          success: false,
          error: 'इंटरनेट कनेक्शन उपलब्ध नहीं है; कोई SMS OTP जारी नहीं हुआ। पहले से सत्यापित खाते से ऑफ़लाइन प्रवेश करें या स्थानीय अतिथि विकल्प चुनें।',
        };
      }
      console.error('OTP request failed while the device is online:', error);
      return {
        success: false,
        error: 'OTP सेवा से संपर्क नहीं हो सका। इंटरनेट और API सेटिंग जाँचें; कोई SMS OTP जारी नहीं हुआ।',
      };
    }
  }

  /**
   * Verify OTP
   * Step 18 Requirement 1 & 2
   */
  public async verifyOtp(
    mobileNumber: string,
    enteredOtp: string,
    fallbackChallenge?: OtpChallenge | null
  ): Promise<{ success: boolean; user?: AppUserProfile; error?: string }> {
    const cleanNumber = mobileNumber.replace(/\D/g, '');
    const cleanOtp = enteredOtp.trim();

    if (cleanOtp.length !== 6) {
      return { success: false, error: 'कृपया 6 अंकों का OTP दर्ज करें।' };
    }

    const rawChallenge = localStorage.getItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
    let stored: StoredOtpData | null = null;
    const hasOfflineScreenChallenge =
      fallbackChallenge?.isOfflineMode === true &&
      fallbackChallenge.mobileNumber === cleanNumber &&
      !!fallbackChallenge.devOtpHint;
    if (
      hasOfflineScreenChallenge &&
      fallbackChallenge.devOtpHint &&
      this.invalidatedOfflineCodes.has(fallbackChallenge.devOtpHint)
    ) {
      return { success: false, error: 'अधिकतम गलत प्रयास हो चुके हैं। नया OTP मंगाएँ।' };
    }
    if (hasOfflineScreenChallenge) {
      if (rawChallenge) {
        try {
          const savedChallenge = JSON.parse(rawChallenge) as StoredOtpData;
          if (
            savedChallenge.mobileNumber === cleanNumber &&
            savedChallenge.code === fallbackChallenge.devOtpHint &&
            savedChallenge.offlineOnly
          ) {
            stored = savedChallenge;
          }
        } catch {
          // Use the active screen challenge when browser storage is unavailable or stale.
        }
      }
      stored ||= {
        mobileNumber: cleanNumber,
        code: fallbackChallenge.devOtpHint,
        expiresAt: fallbackChallenge.expiresAt,
        canResendAt: fallbackChallenge.canResendAt,
        attemptsCount: 0,
        maxAttempts: MAX_OTP_ATTEMPTS,
        offlineOnly: true,
      };
    } else if (rawChallenge) {
      try {
        stored = JSON.parse(rawChallenge);
      } catch {
        return { success: false, error: 'अमान्य सत्र। कृपया दोबारा OTP भेजें।' };
      }
    }

    if (stored && stored.mobileNumber !== cleanNumber) {
      return { success: false, error: 'मोबाइल नंबर मेल नहीं खाता।' };
    }

    const now = Date.now();
    if (stored && now > stored.expiresAt) {
      if (stored.offlineOnly && stored.code) this.invalidatedOfflineCodes.add(stored.code);
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
      return { success: false, error: 'OTP की समय सीमा समाप्त (Expired) हो चुकी है। कृपया दोबारा OTP भेजें।' };
    }

    const tryOfflineVerify = () => {
      if (!stored) {
        return {
          success: false,
          error: 'ऑफ़लाइन OTP सत्र उपलब्ध नहीं है। इंटरनेट से जुड़ें या नया OTP मंगाएँ।',
        };
      }
      if (!stored.code) {
        return {
          success: false,
          error: 'इस OTP को ऑफलाइन सत्यापित नहीं किया जा सकता। इंटरनेट से जुड़ें या ऑफलाइन OTP नया मंगाएँ।',
        };
      }
      if ((stored.attemptsCount || 0) >= (stored.maxAttempts || MAX_OTP_ATTEMPTS)) {
        this.invalidatedOfflineCodes.add(stored.code);
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
        return { success: false, error: 'अधिकतम गलत प्रयास हो चुके हैं। नया OTP मंगाएँ।' };
      }
      if (cleanOtp === stored.code) {
        this.invalidatedOfflineCodes.add(stored.code);
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
        const nowIso = new Date().toISOString();
        const sessionExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
        const user: AppUserProfile = {
          id: `offline-user-${cleanNumber}`,
          mobileNumber: cleanNumber,
          fullName: 'देव दर्शनार्थी (Devotee)',
          preferredLanguage: 'hi',
          role: 'USER',
          status: 'ACTIVE',
          createdAt: nowIso,
          updatedAt: nowIso,
          lastLoginAt: nowIso,
          authMode: 'offline',
          sessionExpiresAt,
        };
        this.currentUser = user;
        this.expiredSessionOnInit = false;
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        localStorage.setItem(STORAGE_KEYS.SESSION_EXPIRY, sessionExpiresAt.toString());
        return { success: true, user };
      }
      stored.attemptsCount = (stored.attemptsCount || 0) + 1;
      if (stored.attemptsCount >= (stored.maxAttempts || MAX_OTP_ATTEMPTS)) {
        this.invalidatedOfflineCodes.add(stored.code);
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
      } else {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_CHALLENGE, JSON.stringify(stored));
      }
      return { success: false, error: 'गलत OTP कोड दर्ज किया गया।' };
    };

    if (stored?.offlineOnly) {
      return tryOfflineVerify();
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return tryOfflineVerify();
    }

    let response: Response;
    let data: {
      success?: boolean;
      error?: string;
      remainingAttempts?: number;
      user?: {
        id: string;
        phone?: string;
        mobileNumber?: string;
        fullName: string;
        email?: string;
        role: AppUserRole;
        status: AccountStatus;
        createdAt?: string;
        updatedAt?: string;
        lastLoginAt?: string;
        token?: string;
      };
    };
    try {
      response = await fetch(apiUrl('/api/auth/otp/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber: cleanNumber, otp: cleanOtp }),
      });
      data = await response.json();
    } catch {
      return tryOfflineVerify();
    }

    if (!response.ok || !data.success || !data.user) {
      return {
        success: false,
        error: data.error || 'OTP सत्यापन असफल। कृपया पुनः प्रयास करें।',
      };
    }

    localStorage.removeItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
    const nowIso = new Date().toISOString();
    const user: AppUserProfile = {
      id: data.user.id,
      mobileNumber: data.user.mobileNumber || data.user.phone || cleanNumber,
      email: data.user.email,
      fullName: data.user.fullName,
      preferredLanguage: 'hi',
      role: data.user.role,
      status: data.user.status,
      createdAt: data.user.createdAt || nowIso,
      updatedAt: data.user.updatedAt || nowIso,
      lastLoginAt: data.user.lastLoginAt || nowIso,
      token: data.user.token,
      authMode: 'online',
    };
    this.currentUser = user;
    this.expiredSessionOnInit = false;

    // Set 24 hour session
    const sessionExpiry = Date.now() + 24 * 60 * 60 * 1000;
    user.sessionExpiresAt = sessionExpiry;
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.SESSION_EXPIRY, sessionExpiry.toString());

    return { success: true, user };
  }

  public async getAuthProviders(): Promise<{
    otpSmsConfigured: boolean;
    smsProvider: string;
    devOtpEnabled: boolean;
    googleEnabled: boolean;
    googleClientId: string;
  }> {
    try {
      const response = await fetch(apiUrl('/api/auth/providers'), {
        method: 'GET',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!response.ok) {
        throw new Error('Failed to load auth providers');
      }
      const data = (await response.json()) as {
        otpSmsConfigured?: boolean;
        smsProvider?: string;
        devOtpEnabled?: boolean;
        googleEnabled?: boolean;
        googleClientId?: string;
      };
      return {
        otpSmsConfigured: data.otpSmsConfigured === true,
        smsProvider: data.smsProvider || 'UNCONFIGURED',
        devOtpEnabled: data.devOtpEnabled === true,
        googleEnabled: data.googleEnabled === true,
        googleClientId: data.googleClientId || '',
      };
    } catch {
      return {
        otpSmsConfigured: false,
        smsProvider: 'UNCONFIGURED',
        devOtpEnabled: false,
        googleEnabled: false,
        googleClientId: '',
      };
    }
  }

  public async loginWithGoogle(
    credential: string
  ): Promise<{ success: boolean; user?: AppUserProfile; error?: string }> {
    if (!credential || !credential.trim()) {
      return { success: false, error: 'Google प्रमाण-पत्र प्राप्त नहीं हुआ।' };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        success: false,
        error: 'Google खाते से लॉगिन के लिए इंटरनेट कनेक्शन आवश्यक है।',
      };
    }

    let response: Response;
    let data: {
      success?: boolean;
      error?: string;
      user?: {
        id: string;
        phone?: string;
        email?: string;
        fullName: string;
        avatarUrl?: string;
        role: AppUserRole;
        status: AccountStatus;
        createdAt?: string;
        updatedAt?: string;
        lastLoginAt?: string;
        token?: string;
      };
    };
    try {
      response = await fetch(apiUrl('/api/auth/google'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: credential.trim() }),
      });
      data = await response.json();
    } catch {
      return {
        success: false,
        error: 'सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।',
      };
    }

    if (!response.ok || !data.success || !data.user) {
      return {
        success: false,
        error: data.error || 'Google खाता सत्यापन असफल रहा।',
      };
    }

    localStorage.removeItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
    const nowIso = new Date().toISOString();
    const sessionExpiry = Date.now() + 24 * 60 * 60 * 1000;
    const user: AppUserProfile = {
      id: data.user.id,
      mobileNumber: data.user.phone || '',
      email: data.user.email,
      fullName: data.user.fullName,
      preferredLanguage: 'hi',
      profilePhoto: data.user.avatarUrl,
      role: data.user.role,
      status: data.user.status,
      createdAt: data.user.createdAt || nowIso,
      updatedAt: data.user.updatedAt || nowIso,
      lastLoginAt: data.user.lastLoginAt || nowIso,
      token: data.user.token,
      authMode: 'online',
      sessionExpiresAt: sessionExpiry,
    };

    this.currentUser = user;
    this.expiredSessionOnInit = false;
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.SESSION_EXPIRY, sessionExpiry.toString());
    return { success: true, user };
  }

  public updateUserProfile(updated: Partial<AppUserProfile>): AppUserProfile | null {
    if (!this.currentUser) return null;

    const newProfile: AppUserProfile = {
      ...this.currentUser,
      ...updated,
      updatedAt: new Date().toISOString(),
    };

    this.currentUser = newProfile;
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(newProfile));

    return newProfile;
  }

  public async saveProfileChanges(updates: {
    fullName: string;
    email?: string;
    preferredLanguage?: LanguageCode;
  }): Promise<{
    success: boolean;
    user?: AppUserProfile;
    syncedToServer?: boolean;
    error?: string;
  }> {
    if (!this.currentUser) {
      return { success: false, error: 'कृपया पहले लॉगिन करें।' };
    }

    const cleanName = updates.fullName.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2 || cleanName.length > 120) {
      return {
        success: false,
        error: 'नाम 2 से 120 अक्षरों के बीच होना चाहिए।',
      };
    }

    // Verified online sessions persist display name to PostgreSQL.
    if (this.currentUser.authMode === 'online' && this.currentUser.token) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return {
          success: false,
          error: 'प्रोफ़ाइल सर्वर पर सहेजने के लिए इंटरनेट कनेक्शन आवश्यक है।',
        };
      }

      try {
        const response = await fetch(apiUrl('/api/auth/profile'), {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.currentUser.token}`,
          },
          body: JSON.stringify({ fullName: cleanName }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          success?: boolean;
          error?: string;
          user?: {
            id: string;
            phone?: string;
            email?: string;
            fullName: string;
            avatarUrl?: string;
            role: AppUserRole;
            status: AccountStatus;
            createdAt?: string;
            updatedAt?: string;
            lastLoginAt?: string;
          };
        };

        if (!response.ok || !data.success || !data.user) {
          return {
            success: false,
            error:
              response.status === 401
                ? 'आपका लॉगिन सत्र समाप्त हो गया है। कृपया दोबारा लॉगिन करें।'
                : data.error || 'प्रोफ़ाइल अपडेट नहीं हो सकी। कृपया पुनः प्रयास करें।',
          };
        }

        const merged = this.updateUserProfile({
          fullName: data.user.fullName,
          mobileNumber: data.user.phone || this.currentUser.mobileNumber,
          email: data.user.email ?? this.currentUser.email,
          profilePhoto: data.user.avatarUrl ?? this.currentUser.profilePhoto,
          preferredLanguage: updates.preferredLanguage ?? this.currentUser.preferredLanguage,
          updatedAt: data.user.updatedAt || new Date().toISOString(),
        });
        return { success: true, user: merged || undefined, syncedToServer: true };
      } catch {
        return {
          success: false,
          error: 'सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।',
        };
      }
    }

    // Local / guest sessions store profile edits strictly on this device.
    const cleanEmail = (updates.email || '').trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'कृपया वैध ईमेल पता दर्ज करें।' };
    }
    const updated = this.updateUserProfile({
      fullName: cleanName,
      email: cleanEmail || undefined,
      preferredLanguage: updates.preferredLanguage ?? this.currentUser.preferredLanguage,
    });
    return { success: true, user: updated || undefined, syncedToServer: false };
  }

  public logout(): void {
    this.currentUser = null;
    this.expiredSessionOnInit = false;
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.SESSION_EXPIRY);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_CHALLENGE);
  }
}

export const AuthService = new AuthServiceManager();
