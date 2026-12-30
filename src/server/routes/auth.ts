/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { repository } from '../db/repository';
import {
  AuthConfigurationError,
  AuthenticatedRequest,
  assertAuthConfiguration,
  createAuthToken,
  getAuthenticatedUser,
  requireAuth,
} from '../middleware/auth';
import { getDatabaseStatus } from '../db/connection';
import { otpService } from '../providers/sms/OtpService';
import { verifyPassword } from '../auth/password';
import { LoginAttemptLimiter } from '../auth/loginRateLimit';
import { randomUUID } from 'node:crypto';

export const authRouter = Router();
const adminLoginLimiter = new LoginAttemptLimiter();

const getGoogleClientId = (): string => (process.env.GOOGLE_CLIENT_ID || '').trim();

// 0. Public Auth Provider Capabilities (non-secret status only)
authRouter.get('/providers', (_req, res) => {
  const diagnostic = otpService.getDiagnostic();
  const googleClientId = getGoogleClientId();
  return res.json({
    otpSmsConfigured: diagnostic.status === 'CONFIGURED' && diagnostic.isLive,
    smsProvider: diagnostic.providerId,
    devOtpEnabled: otpService.isDevelopmentMode(),
    googleEnabled: Boolean(googleClientId && !googleClientId.includes('placeholder')),
    googleClientId: googleClientId && !googleClientId.includes('placeholder') ? googleClientId : '',
  });
});

// 1. Password Login (Administrative & Officials)
authRouter.post('/login', async (req, res) => {
  const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
  const rateLimit = adminLoginLimiter.consume(clientKey);
  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', rateLimit.retryAfterSeconds.toString());
    return res.status(429).json({
      error: 'बहुत अधिक लॉगिन प्रयास हुए। कृपया कुछ देर बाद पुनः प्रयास करें।',
    });
  }

  const { username, password } = req.body ?? {};
  if (
    typeof username !== 'string' ||
    !username.trim() ||
    username.trim().length > 254 ||
    typeof password !== 'string' ||
    !password ||
    password.length > 1024
  ) {
    return res.status(400).json({ error: 'उपयोगकर्ता नाम और पासवर्ड आवश्यक हैं (Username and password required)' });
  }

  const clean = username.trim().toLowerCase();
  if (getDatabaseStatus().connectionState !== 'CONNECTED') {
    return res.status(503).json({
      error: 'डेटाबेस सेवा उपलब्ध नहीं है। कृपया कुछ देर बाद अधिकृत लॉगिन फिर से करें।',
    });
  }

  let user: Awaited<ReturnType<typeof repository.findUserByPhoneOrUsername>>;
  try {
    user = await repository.findUserByPhoneOrUsername(clean);
  } catch {
    console.error('⚠️ [Auth]: Administrator lookup failed because the database is unavailable.');
    return res.status(503).json({
      error: 'प्रशासक खाते की जाँच अभी नहीं हो सकी। कृपया डेटाबेस सेवा बहाल होने पर पुनः प्रयास करें।',
    });
  }

  const adminRoles = [
    'ADMIN',
    'SUPER_ADMIN',
    'CONTENT_ADMIN',
    'FACILITY_ADMIN',
    'HELP_ADMIN',
  ];
  if (
    !user ||
    !adminRoles.includes(user.role) ||
    user.status !== 'ACTIVE' ||
    !(await verifyPassword(password, user.passwordHash))
  ) {
    return res.status(401).json({ error: 'गलत उपयोगकर्ता नाम या पासवर्ड (Invalid credentials)' });
  }

  let token: string;
  try {
    token = createAuthToken(user.id);
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return res.status(503).json({ error: 'Authentication service is not configured' });
    }
    throw error;
  }

  await repository.logAudit({
    userId: user.id,
    userName: user.fullName,
    action: 'ADMIN_LOGIN_SUCCESS',
    entity: 'Auth',
    entityId: user.id,
    newValueSummary: `Logged in with role ${user.role}`,
    ipAddress: req.ip,
  });
  adminLoginLimiter.reset(clientKey);

  return res.json({
    success: true,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      token,
      lastLoginAt: user.lastLoginAt,
    },
    token,
  });
});

// 2. Request Mobile OTP (Devotees, Volunteers & Public)
authRouter.post('/otp/send', async (req, res) => {
  const { mobileNumber } = req.body;
  if (!mobileNumber || typeof mobileNumber !== 'string') {
    return res.status(400).json({ error: 'वैध मोबाइल नंबर आवश्यक है (Valid mobile number required)' });
  }

  const clean = mobileNumber.replace(/\D/g, '');
  if (clean.length !== 10) {
    return res.status(400).json({ error: 'कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।' });
  }

  const otpResult = await otpService.requestOtp(clean);
  if (!otpResult.success) {
    const status = otpResult.code === 'INVALID'
      ? 400
      : otpResult.code === 'RATE_LIMITED'
        ? 429
        : 503;
    return res.status(status).json({
      code: otpResult.code || 'UNAVAILABLE',
      error: otpResult.code === 'UNAVAILABLE'
        ? 'OTP सेवा अभी उपलब्ध नहीं है। कृपया Google खाते से लॉगिन करें या स्थानीय अतिथि विकल्प चुनें।'
        : otpResult.error,
    });
  }

  return res.json({
    success: true,
    message: 'OTP आपके मोबाइल नंबर पर सफलतापूर्वक भेजा गया।',
    maskedMobile: otpResult.maskedMobile,
    expiresInSeconds: otpResult.expiresInSeconds,
    isDevelopmentMode: otpResult.isDevelopmentMode,
    ...(otpResult.isDevelopmentMode && otpResult.devOtpHint
      ? { devOtpHint: otpResult.devOtpHint }
      : {}),
  });
});

// 3. Verify Mobile OTP
authRouter.post('/otp/verify', async (req, res) => {
  const { mobileNumber, otp } = req.body;
  if (!mobileNumber || !otp) {
    return res.status(400).json({ error: 'मोबाइल नंबर और OTP आवश्यक हैं।' });
  }

  if (typeof mobileNumber !== 'string' || typeof otp !== 'string') {
    return res.status(400).json({ error: 'मोबाइल नंबर और OTP आवश्यक हैं।' });
  }
  const cleanMobile = mobileNumber.replace(/\D/g, '');
  if (cleanMobile.length !== 10) {
    return res.status(400).json({ error: 'कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।' });
  }

  try {
    assertAuthConfiguration();
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return res.status(503).json({ error: 'Authentication service is not configured' });
    }
    throw error;
  }

  const otpResult = otpService.verifyOtp(cleanMobile, otp);
  if (!otpResult.success) {
    return res.status(otpResult.code === 'BRUTE_FORCE' ? 429 : 400).json({
      error: otpResult.error,
      remainingAttempts: otpResult.remainingAttempts,
    });
  }

  // Verified!
  const clean = otpResult.mobileNumber!;

  // Check if existing user or create user
  let user = await repository.findUserByPhoneOrUsername(clean);
  if (user && !['USER', 'VOLUNTEER'].includes(user.role)) {
    return res.status(403).json({
      error: 'इस खाते के लिए मोबाइल OTP लॉगिन उपलब्ध नहीं है। कृपया अधिकृत व्यवस्थापक लॉगिन का उपयोग करें।',
    });
  }
  if (user && user.status !== 'ACTIVE') {
    return res.status(403).json({ error: 'यह खाता सक्रिय नहीं है। सहायता टीम से संपर्क करें।' });
  }
  if (!user) {
    user = await repository.saveUser({
      id: randomUUID(),
      phone: clean,
      fullName: 'देव दर्शनार्थी (Devotee)',
      role: 'USER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
});
  } else {
    user.lastLoginAt = new Date().toISOString();
    await repository.saveUser(user);
  }

  let token: string;
  try {
    token = createAuthToken(user.id);
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return res.status(503).json({ error: 'Authentication service is not configured' });
    }
    throw error;
  }

  return res.json({
    success: true,
    message: 'प्रमाणीकरण सफल (Authentication Successful)',
    user: {
      id: user.id,
      phone: user.phone,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt,
      token,
    },
    token,
  });
});

// 3b. Google Account Sign-In (Real Google ID Token Verification)
authRouter.post('/google', async (req, res) => {
  const googleClientId = getGoogleClientId();
  if (!googleClientId || googleClientId.includes('placeholder')) {
    return res.status(503).json({
      code: 'GOOGLE_NOT_CONFIGURED',
      error: 'Google लॉगिन अभी कॉन्फ़िगर नहीं है। कृपया सर्वर में GOOGLE_CLIENT_ID जोड़ें।',
    });
  }

  const { credential } = req.body ?? {};
  if (typeof credential !== 'string' || !credential.trim() || credential.length > 8192) {
    return res.status(400).json({ error: 'वैध Google प्रमाण-पत्र (ID token) आवश्यक है।' });
  }

  if (
    process.env.NODE_ENV === 'production' &&
    getDatabaseStatus().connectionState !== 'CONNECTED'
  ) {
    return res.status(503).json({
      error: 'डेटाबेस सेवा अभी उपलब्ध नहीं है। कृपया कुछ देर बाद पुनः प्रयास करें।',
    });
  }

  try {
    assertAuthConfiguration();
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return res.status(503).json({ error: 'Authentication service is not configured' });
    }
    throw error;
  }

  let tokenInfo: {
    aud?: string;
    iss?: string;
    exp?: string;
    email?: string;
    email_verified?: string | boolean;
    name?: string;
    picture?: string;
  };
  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential.trim())}`,
      { method: 'GET' }
    );
    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Google खाता सत्यापित नहीं हो सका। कृपया पुनः प्रयास करें।' });
    }
    tokenInfo = (await verifyRes.json()) as typeof tokenInfo;
  } catch {
    return res.status(502).json({ error: 'Google सत्यापन सेवा से संपर्क नहीं हो सका।' });
  }

  const validIssuers = new Set(['https://accounts.google.com', 'accounts.google.com']);
  const isVerifiedEmail =
    tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';
  const expMs = Number(tokenInfo.exp || 0) * 1000;
  const email = typeof tokenInfo.email === 'string' ? tokenInfo.email.trim().toLowerCase() : '';

  if (
    tokenInfo.aud !== googleClientId ||
    !validIssuers.has(tokenInfo.iss || '') ||
    !Number.isFinite(expMs) ||
    expMs <= Date.now() ||
    !isVerifiedEmail ||
    !email
  ) {
    return res.status(401).json({ error: 'Google टोकन अमान्य या असत्यापित ईमेल है।' });
  }

  let user = await repository.findUserByPhoneOrUsername(email);
  if (user && !['USER', 'VOLUNTEER'].includes(user.role)) {
    return res.status(403).json({
      error: 'इस प्रशासक खाते के लिए कृपया व्यवस्थापक पोर्टल (पासवर्ड लॉगिन) का उपयोग करें।',
    });
  }
  if (user && user.status !== 'ACTIVE') {
    return res.status(403).json({ error: 'यह खाता सक्रिय नहीं है। सहायता टीम से संपर्क करें।' });
  }

  const nowIso = new Date().toISOString();
  const displayName = (tokenInfo.name || '').trim().slice(0, 120) || email.split('@')[0];
  const avatarUrl =
    typeof tokenInfo.picture === 'string' && tokenInfo.picture.startsWith('https://')
      ? tokenInfo.picture.slice(0, 500)
      : undefined;

  if (!user) {
    user = await repository.saveUser({
      id: randomUUID(),
      email,
      fullName: displayName,
      avatarUrl,
      role: 'USER',
      status: 'ACTIVE',
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
    });
  } else {
    user.lastLoginAt = nowIso;
    user.updatedAt = nowIso;
    if (!user.avatarUrl && avatarUrl) user.avatarUrl = avatarUrl;
    if (!user.fullName || user.fullName === 'देव दर्शनार्थी (Devotee)') user.fullName = displayName;
    await repository.saveUser(user);
  }

  let token: string;
  try {
    token = createAuthToken(user.id);
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return res.status(503).json({ error: 'Authentication service is not configured' });
    }
    throw error;
  }

  await repository.logAudit({
    userId: user.id,
    userName: user.fullName,
    action: 'GOOGLE_LOGIN_SUCCESS',
    entity: 'Auth',
    entityId: user.id,
    newValueSummary: `Verified Google login (${email})`,
    ipAddress: req.ip,
  });

  return res.json({
    success: true,
    message: 'Google खाता सफलतापूर्वक सत्यापित हो गया।',
    user: {
      id: user.id,
      phone: user.phone,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt,
      token,
    },
    token,
  });
});

// 4. Session Validation
authRouter.get('/session', async (req, res) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!bearerToken) {
    return res.json({ authenticated: false, user: null });
  }

  try {
    const user = await getAuthenticatedUser(bearerToken);
    if (!user) {
      return res.json({ authenticated: false, user: null });
    }
    return res.json({
      authenticated: true,
      user: {
        id: user.id,
        phone: user.phone,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        status: user.status,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return res.status(503).json({ error: 'Authentication service is not configured' });
    }
    throw error;
  }
});

// 4b. Update Authenticated User Profile (Self-Service)
// Security: Only mutable display fields (fullName) may be changed here.
// Login identifiers (phone, email, username) and privileges (role, status)
// are strictly immutable on this endpoint to prevent pre-account takeover.
authRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (
    process.env.NODE_ENV === 'production' &&
    getDatabaseStatus().connectionState !== 'CONNECTED'
  ) {
    return res.status(503).json({
      error: 'डेटाबेस सेवा अभी उपलब्ध नहीं है। कृपया कुछ देर बाद पुनः प्रयास करें।',
    });
  }

  const rawFullName = req.body?.fullName;
  if (typeof rawFullName !== 'string') {
    return res.status(400).json({ error: 'कृपया वैध पूरा नाम दर्ज करें।' });
  }
  const fullName = rawFullName.trim().replace(/\s+/g, ' ');
  if (fullName.length < 2 || fullName.length > 120) {
    return res.status(400).json({
      error: 'नाम 2 से 120 अक्षरों के बीच होना चाहिए।',
    });
  }

  const user = await repository.getUserById(req.user!.id);
  if (!user) {
    return res.status(404).json({ error: 'उपयोगकर्ता खाता नहीं मिला।' });
  }
  if (user.status !== 'ACTIVE') {
    return res.status(403).json({ error: 'यह खाता सक्रिय नहीं है।' });
  }

  const oldName = user.fullName;
  user.fullName = fullName;
  user.updatedAt = new Date().toISOString();
  const saved = await repository.saveUser(user);

  await repository.logAudit({
    userId: saved.id,
    userName: saved.fullName,
    action: 'USER_PROFILE_UPDATED',
    entity: 'User',
    entityId: saved.id,
    oldValueSummary: `fullName: ${oldName}`,
    newValueSummary: `fullName: ${saved.fullName}`,
    ipAddress: req.ip,
  });

  return res.json({
    success: true,
    message: 'प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।',
    user: {
      id: saved.id,
      phone: saved.phone,
      username: saved.username,
      email: saved.email,
      fullName: saved.fullName,
      avatarUrl: saved.avatarUrl,
      role: saved.role,
      status: saved.status,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
      lastLoginAt: saved.lastLoginAt,
    },
  });
});

// 5. Logout
authRouter.post('/logout', (req, res) => {
  return res.json({ success: true, message: 'सफलतापूर्वक लॉगआउट किया गया।' });
});
