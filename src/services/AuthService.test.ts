/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

class TestStorage {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  clear(): void {
    this.values.clear();
  }
}

const storage = new TestStorage();
let online = false;
let fetchCalls = 0;
let fetchResponse: Response | null = null;

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: storage,
});
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  get: () => ({ onLine: online }),
});
globalThis.fetch = async () => {
  fetchCalls += 1;
  if (fetchResponse) return fetchResponse;
  throw new Error('Network requests are not expected in this test.');
};

const { AuthService } = await import('./AuthService');

test('requesting an OTP while offline does not generate a fake SMS code', async () => {
  storage.clear();
  AuthService.logout();
  fetchCalls = 0;
  fetchResponse = null;
  online = false;

  const requested = await AuthService.requestOtp('9876543210');
  assert.equal(requested.success, false);
  assert.equal(requested.challenge, undefined);
  assert.match(requested.error ?? '', /कोई SMS OTP जारी नहीं हुआ|SMS OTP नहीं भेजा जा सकता/);
  assert.equal(fetchCalls, 0);
});

test('a previously server-verified user can continue offline with their saved session', async () => {
  storage.clear();
  AuthService.logout();
  fetchCalls = 0;
  online = true;
  fetchResponse = new Response(JSON.stringify({
    success: true,
    maskedMobile: 'XXXXX-3210',
    expiresInSeconds: 300,
    isDevelopmentMode: false,
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
  const requested = await AuthService.requestOtp('9876543210');
  assert.equal(requested.success, true);

  fetchResponse = new Response(JSON.stringify({
    success: true,
    user: {
      id: 'verified-user',
      phone: '9876543210',
      fullName: 'Verified User',
      role: 'USER',
      status: 'ACTIVE',
      token: 'verified-server-token',
    },
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
  const verified = await AuthService.verifyOtp('9876543210', '123456');
  assert.equal(verified.success, true);
  online = false;
  const offlineStatus = AuthService.getOfflineAccessStatus();
  assert.equal(offlineStatus.available, true);
  if (offlineStatus.available) assert.equal(offlineStatus.user.authMode, 'online');
  fetchResponse = null;
});

test('local guest login requires a mobile number and creates an unverified local-only user', () => {
  storage.clear();
  AuthService.logout();
  const invalid = AuthService.loginAsLocalGuest('12345');
  assert.equal(invalid.success, false);

  const result = AuthService.loginAsLocalGuest('9876543210');
  assert.equal(result.success, true);
  if (!result.success) return;
  assert.equal(result.user.mobileNumber, '9876543210');
  assert.equal(result.user.fullName, 'अतिथि (Guest)');
  assert.equal(result.user.role, 'USER');
  assert.equal(result.user.authMode, 'offline');
  assert.equal(result.user.token, undefined);
  const offlineStatus = AuthService.getOfflineAccessStatus();
  assert.equal(offlineStatus.available, false);
  if (!offlineStatus.available) assert.equal(offlineStatus.reason, 'INVALID_SESSION');
});

test('offline OTP expires and cannot be verified after its expiry', async () => {
  storage.clear();
  AuthService.logout();
  fetchCalls = 0;
  fetchResponse = null;
  online = false;

  storage.setItem('deo_auth_active_challenge_v1', JSON.stringify({
    mobileNumber: '9876543210',
    code: '987654',
    expiresAt: Date.now() - 1,
    canResendAt: Date.now(),
    attemptsCount: 0,
    maxAttempts: 5,
    offlineOnly: true,
  }));
  const verified = await AuthService.verifyOtp('9876543210', '123456');
  assert.equal(verified.success, false);
  assert.equal(storage.getItem('deo_auth_active_challenge_v1'), null);
});

test('offline OTP is invalidated after the maximum number of incorrect attempts', async () => {
  storage.clear();
  AuthService.logout();
  fetchCalls = 0;
  fetchResponse = null;
  online = false;

  storage.setItem('deo_auth_active_challenge_v1', JSON.stringify({
    mobileNumber: '9876543210',
    code: '123789',
    expiresAt: Date.now() + 300_000,
    canResendAt: Date.now(),
    attemptsCount: 0,
    maxAttempts: 5,
    offlineOnly: true,
  }));

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const result = await AuthService.verifyOtp('9876543210', '000000');
    assert.equal(result.success, false);
  }
  assert.equal(storage.getItem('deo_auth_active_challenge_v1'), null);

  assert.equal(fetchCalls, 0);
});

test('unavailable OTP service does not present a local code as a delivered OTP', async () => {
  storage.clear();
  AuthService.logout();
  fetchCalls = 0;
  online = true;
  fetchResponse = new Response(JSON.stringify({ error: 'OTP सेवा अभी उपलब्ध नहीं है।' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  });

  const requested = await AuthService.requestOtp('9876543210');
  assert.equal(fetchCalls, 1);
  assert.equal(requested.success, false);
  assert.match(requested.error ?? '', /OTP सेवा अभी उपलब्ध नहीं है/);
  assert.equal(requested.challenge, undefined);
  assert.equal(storage.getItem('deo_auth_active_challenge_v1'), null);
  fetchResponse = null;
});

test('successful SMS request stores a server challenge without exposing an OTP', async () => {
  storage.clear();
  AuthService.logout();
  fetchCalls = 0;
  online = true;
  fetchResponse = new Response(JSON.stringify({
    success: true,
    maskedMobile: 'XXXXX-3210',
    expiresInSeconds: 300,
    isDevelopmentMode: false,
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

  const requested = await AuthService.requestOtp('9876543210');
  const storedChallenge = JSON.parse(
    storage.getItem('deo_auth_active_challenge_v1') || '{}'
  ) as { mobileNumber?: string; code?: string; offlineOnly?: boolean };
  assert.equal(requested.success, true);
  assert.equal(requested.challenge?.isOfflineMode, undefined);
  assert.equal(requested.challenge?.devOtpHint, undefined);
  assert.equal(storedChallenge.mobileNumber, '9876543210');
  assert.equal(storedChallenge.code, undefined);
  assert.equal(storedChallenge.offlineOnly, false);
  fetchResponse = null;
});

test('server OTP verification works when client challenge storage is missing', async () => {
  storage.clear();
  AuthService.logout();
  fetchCalls = 0;
  online = true;
  fetchResponse = new Response(JSON.stringify({
    success: true,
    user: {
      id: 'user-1',
      phone: '9876543210',
      fullName: 'Devotee',
      role: 'USER',
      status: 'ACTIVE',
      token: 'server-token',
    },
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

  const verified = await AuthService.verifyOtp('9876543210', '123456');
  assert.equal(fetchCalls, 1);
  assert.equal(verified.success, true);
  assert.equal(verified.user?.authMode, 'online');
  assert.equal(verified.user?.token, 'server-token');
  fetchResponse = null;
});

test('offline OTP can be verified from the active screen if local storage is cleared', async () => {
  storage.clear();
  AuthService.logout();
  fetchResponse = null;
  online = false;

  const legacyChallenge = {
    mobileNumber: '9876543210',
    maskedMobile: 'XXXXX-3210',
    canResendAt: Date.now(),
    expiresAt: Date.now() + 300_000,
    remainingAttempts: 5,
    isDevelopmentMode: true,
    isOfflineMode: true,
    devOtpHint: '246810',
  };
  storage.removeItem('deo_auth_active_challenge_v1');

  const verified = await AuthService.verifyOtp(
    '9876543210',
    legacyChallenge.devOtpHint,
    legacyChallenge
  );
  assert.equal(verified.success, true);
  assert.equal(verified.user?.authMode, 'offline');
});

test('active offline OTP takes precedence over a stale stored challenge', async () => {
  storage.clear();
  AuthService.logout();
  fetchResponse = null;
  online = false;

  const legacyChallenge = {
    mobileNumber: '9876543210',
    maskedMobile: 'XXXXX-3210',
    canResendAt: Date.now(),
    expiresAt: Date.now() + 300_000,
    remainingAttempts: 5,
    isDevelopmentMode: true,
    isOfflineMode: true,
    devOtpHint: '135790',
  };
  storage.setItem('deo_auth_active_challenge_v1', JSON.stringify({
    mobileNumber: '9123456789',
    code: '654321',
    expiresAt: Date.now() + 300_000,
    canResendAt: Date.now(),
    attemptsCount: 0,
    maxAttempts: 5,
    offlineOnly: true,
  }));

  const verified = await AuthService.verifyOtp(
    '9876543210',
    legacyChallenge.devOtpHint,
    legacyChallenge
  );
  assert.equal(verified.success, true);
  assert.equal(verified.user?.authMode, 'offline');
});

test('rate-limited OTP requests do not create a local offline challenge', async () => {
  storage.clear();
  AuthService.logout();
  fetchCalls = 0;
  online = true;
  fetchResponse = new Response(JSON.stringify({ error: 'कृपया बाद में पुनः प्रयास करें।' }), {
    status: 429,
    headers: { 'Content-Type': 'application/json' },
  });

  const requested = await AuthService.requestOtp('9876543210');
  assert.equal(fetchCalls, 1);
  assert.equal(requested.success, false);
  assert.equal(requested.challenge, undefined);
  assert.equal(storage.getItem('deo_auth_active_challenge_v1'), null);
  fetchResponse = null;
});
