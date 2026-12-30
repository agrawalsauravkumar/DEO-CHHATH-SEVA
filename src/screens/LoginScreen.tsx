/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import { DeoChhathSevaLogo } from '../components/DeoChhathSevaLogo';
import { AuthService } from '../services/AuthService';
import { OtpChallenge } from '../types';
import {
  Smartphone,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Shield,
  WifiOff,
} from 'lucide-react';

interface GoogleCredentialResponse {
  credential?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              width?: number;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

export const LoginScreen: React.FC = () => {
  const { navigate, goBack, setCurrentUser, seniorMode, isOnline, language } = useApp();
  const isEnglish = language === 'en';

  const [mobileNumber, setMobileNumber] = useState<string>('');
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [otpValue, setOtpValue] = useState<string>('');
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [authProviders, setAuthProviders] = useState<{
    loaded: boolean;
    otpSmsConfigured: boolean;
    devOtpEnabled: boolean;
    googleEnabled: boolean;
    googleClientId: string;
  }>({
    loaded: false,
    otpSmsConfigured: true,
    devOtpEnabled: false,
    googleEnabled: false,
    googleClientId: '',
  });
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const offlineAccessStatus = !isOnline ? AuthService.getOfflineAccessStatus() : null;

  // Load non-secret auth provider capabilities (Google Client ID & SMS OTP readiness)
  useEffect(() => {
    if (!isOnline) {
      setAuthProviders((prev) => ({ ...prev, loaded: true, googleEnabled: false, otpSmsConfigured: false }));
      return;
    }
    let mounted = true;
    AuthService.getAuthProviders().then((data) => {
      if (!mounted) return;
      setAuthProviders({
        loaded: true,
        otpSmsConfigured: data.otpSmsConfigured,
        devOtpEnabled: data.devOtpEnabled,
        googleEnabled: data.googleEnabled,
        googleClientId: data.googleClientId,
      });
    });
    return () => {
      mounted = false;
    };
  }, [isOnline]);

  // Render official Google Identity Services sign-in button when configured
  useEffect(() => {
    if (!isOnline || step !== 'PHONE' || !authProviders.googleEnabled || !authProviders.googleClientId) {
      return;
    }

    let cancelled = false;
    const initGoogleButton = () => {
      if (cancelled || !googleButtonRef.current || !window.google?.accounts?.id) return;
      try {
        window.google.accounts.id.initialize({
          client_id: authProviders.googleClientId,
          callback: async (response: GoogleCredentialResponse) => {
            if (!response.credential) {
              setErrorMessage(
                isEnglish
                  ? 'Google sign-in did not return a credential.'
                  : 'Google लॉगिन से सत्यापन टोकन प्राप्त नहीं हुआ।'
              );
              return;
            }
            setIsLoading(true);
            setErrorMessage(null);
            setSuccessMessage(null);
            try {
              const res = await AuthService.loginWithGoogle(response.credential);
              if (res.success && res.user) {
                setCurrentUser(res.user);
                setSuccessMessage(
                  isEnglish
                    ? 'Google account verified! Redirecting to profile…'
                    : 'Google खाता सफलतापूर्वक सत्यापित हो गया! प्रोफ़ाइल खुल रही है…'
                );
                window.setTimeout(() => navigate('profile'), 700);
              } else {
                setErrorMessage(
                  res.error ||
                    (isEnglish ? 'Google sign-in failed.' : 'Google लॉगिन असफल रहा।')
                );
              }
            } finally {
              setIsLoading(false);
            }
          },
        });
        googleButtonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: Math.min(320, Math.max(220, googleButtonRef.current.clientWidth || 280)),
          locale: isEnglish ? 'en' : 'hi',
        });
      } catch {
        // Ignore script init edge cases cleanly
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (window.google?.accounts?.id) {
      initGoogleButton();
    } else if (existingScript) {
      existingScript.addEventListener('load', initGoogleButton);
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.addEventListener('load', initGoogleButton);
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [isOnline, step, authProviders.googleEnabled, authProviders.googleClientId, isEnglish, navigate, setCurrentUser]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanNum = mobileNumber.replace(/\D/g, '');
    if (cleanNum.length !== 10) {
      setErrorMessage(
        isEnglish
          ? 'Please enter a valid 10-digit mobile number.'
          : 'कृपया वैध 10 अंकों का मोबाइल नंबर दर्ज करें।'
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await AuthService.requestOtp(cleanNum);
      if (res.success && res.challenge) {
        setChallenge(res.challenge);
        setStep('OTP');
        setOtpValue('');
        const wait = Math.max(0, Math.ceil((res.challenge.canResendAt - Date.now()) / 1000));
        setResendCooldown(wait);
        setSuccessMessage(
          res.challenge.isOfflineMode
            ? isEnglish
              ? 'Local offline OTP generated below.'
              : 'स्थानीय ऑफ़लाइन OTP नीचे बनाया गया है।'
            : res.challenge.isDevelopmentMode
              ? isEnglish
                ? 'Test OTP shown below (development mode).'
                : 'परीक्षण OTP नीचे दिख रहा है (डेवलपमेंट मोड)।'
              : isEnglish
                ? 'OTP sent to your mobile number.'
                : 'OTP आपके मोबाइल नंबर पर भेज दिया गया है।'
        );
      } else {
        const rawErr = res.error || '';
        const isUnavailable = /उपलब्ध नहीं|unavailable|not configured/i.test(rawErr);
        setErrorMessage(
          isUnavailable
            ? isEnglish
              ? 'SMS OTP is temporarily unavailable. Please use Guest login below.'
              : 'SMS OTP सेवा अभी अस्थायी रूप से उपलब्ध नहीं है। कृपया नीचे बिना OTP आगे बढ़ें।'
            : rawErr ||
                (isEnglish ? 'Could not send OTP. Please try again.' : 'OTP भेजने में त्रुटि हुई। कृपया पुनः प्रयास करें।')
        );
      }
    } catch {
      setErrorMessage(
        isEnglish
          ? 'Could not contact the server. Please try again.'
          : 'सर्वर से संपर्क करने में समस्या हुई। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (otpValue.trim().length !== 6) {
      setErrorMessage(isEnglish ? 'Please enter the 6-digit OTP.' : 'कृपया 6 अंकों का OTP दर्ज करें।');
      return;
    }

    setIsLoading(true);
    try {
      const cleanNum = mobileNumber.replace(/\D/g, '');
      const res = await AuthService.verifyOtp(cleanNum, otpValue, challenge);
      if (res.success && res.user) {
        setCurrentUser(res.user);
        const isOfflineSession = res.user.authMode === 'offline';
        setSuccessMessage(
          isOfflineSession
            ? isEnglish
              ? 'Offline login is active on this device only. Use the app navigation below; server/admin services still require online verification.'
              : 'ऑफ़लाइन लॉगिन केवल इस डिवाइस पर सक्रिय है। नीचे ऐप नेविगेशन इस्तेमाल करें; सर्वर/प्रशासक सेवाओं के लिए ऑनलाइन सत्यापन जरूरी है।'
            : isEnglish ? 'Login successful!' : 'सफलतापूर्वक लॉगिन हो गया!'
        );
        if (!isOfflineSession) {
          window.setTimeout(() => navigate('profile'), 800);
        }
      } else {
        setErrorMessage(res.error || (isEnglish ? 'OTP verification failed.' : 'OTP सत्यापन असफल।'));
      }
    } catch {
      setErrorMessage(isEnglish ? 'An error occurred during verification.' : 'सत्यापन के दौरान त्रुटि हुई।');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocalGuestLogin = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const result = AuthService.loginAsLocalGuest(mobileNumber);
    if (!result.success) {
      setErrorMessage(result.error);
      return;
    }

    setCurrentUser(result.user);
    setSuccessMessage(
      isEnglish
        ? 'Guest access is active on this device only. This mobile number is unverified; server and admin services are unavailable.'
        : 'अतिथि प्रवेश केवल इस डिवाइस पर चालू है। मोबाइल नंबर सत्यापित नहीं है; server और admin सेवाएँ उपलब्ध नहीं हैं।'
    );
    window.setTimeout(() => navigate('home'), 500);
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    await handleSendOtp();
  };

  const handleOfflineAccess = () => {
    const result = AuthService.getOfflineAccessStatus();
    if (!result.available) {
      const messages = {
        NO_SESSION: isEnglish
          ? 'Offline OTP is unavailable. Verify an OTP online first, or continue without an account.'
          : 'ऑफ़लाइन OTP उपलब्ध नहीं है। पहले इंटरनेट से OTP सत्यापित करें, या बिना खाते के ऐप खोलें।',
        EXPIRED: isEnglish
          ? 'Your login session has expired. Connect to the internet to verify an OTP again.'
          : 'आपका लॉगिन सत्र समाप्त हो गया है। फिर से OTP सत्यापित करने के लिए इंटरनेट से जुड़ें।',
        PRIVILEGED: isEnglish
          ? 'For security, administrator and privileged accounts cannot log in offline. Connect to the internet.'
          : 'सुरक्षा के लिए प्रशासक/विशेषाधिकार वाले खाते ऑफलाइन लॉगिन नहीं कर सकते। इंटरनेट से जुड़ें।',
        INVALID_SESSION: isEnglish
          ? 'The previous login session is invalid. Please verify an OTP online.'
          : 'पहले का लॉगिन सत्र मान्य नहीं है। कृपया इंटरनेट से OTP सत्यापित करें।',
      };
      setErrorMessage(messages[result.reason]);
      setSuccessMessage(null);
      return;
    }

    setCurrentUser(result.user);
    setErrorMessage(null);
    setSuccessMessage(
      isEnglish
        ? 'The 24-hour session for your previously verified account is active; no new OTP was issued.'
        : 'पहले से सत्यापित खाते का 24 घंटे वाला सत्र जारी है; नया OTP जारी नहीं किया गया।'
    );
    window.setTimeout(() => navigate('profile'), 500);
  };

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] pb-32 flex flex-col font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      <TopBar
        title={
          step === 'PHONE'
            ? isEnglish ? 'Login' : 'लॉगिन / प्रवेश'
            : isEnglish ? 'OTP verification' : 'OTP सत्यापन'
        }
        showBack
        onBack={() => {
          if (step === 'OTP') {
            setStep('PHONE');
            setErrorMessage(null);
          } else {
            goBack();
          }
        }}
      />

      <main className="flex-1 max-w-md mx-auto w-full px-4 py-3 sm:py-5 space-y-3">
        {/* Compact Brand Header */}
        <div
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="relative overflow-hidden text-white rounded-3xl px-4 py-3.5 border shadow-lg flex items-center gap-3.5"
        >
          <div className="w-12 h-12 rounded-2xl bg-white p-1 border border-[#E7C266]/70 shadow-sm shrink-0 flex items-center justify-center">
            <DeoChhathSevaLogo size={40} className="rounded-xl" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black tracking-tight text-white leading-tight">
              DEO CHHATH SEVA
            </h2>
            <p className="text-[11px] font-bold text-[#F3DC9B] truncate">
              {isEnglish
                ? 'Navigation • Assistance • Service'
                : 'रास्ता भी • सहायता भी • सेवा भी'}
            </p>
            <p className="text-[10px] text-white/75 truncate">
              NEXTGEN DEVBHOOMI FOUNDATION
            </p>
          </div>
        </div>

        {/* Error / Success Toast Messages */}
        {errorMessage && (
          <div className="bg-rose-50 border border-rose-300 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-rose-900 flex items-start gap-2 shadow-2xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="bg-emerald-50 border border-emerald-300 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-emerald-900 flex items-center gap-2 shadow-2xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* STEP 1: UNIFIED COMPACT LOGIN CARD (Google Primary) */}
        {step === 'PHONE' && (
          <div className="bg-white border border-[var(--theme-border-accent)] rounded-3xl p-4 sm:p-5 shadow-md space-y-4">
            {/* Primary: Google Sign-In (1-Tap, No OTP, Free Verified) */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-50 border border-stone-200">
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.49 12.27c0-.8-.07-1.57-.2-2.3H12v4.36h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.68z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.29v3.1A12 12 0 0 0 12 24z"/>
                    <path fill="#FBBC05" d="M5.3 14.32A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.58.38-2.32v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.42l4.01-3.1z"/>
                    <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.6 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.58l4.01 3.1C6.24 6.86 8.88 4.75 12 4.75z"/>
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`font-black text-[var(--chhath-royal-blue)] leading-tight ${seniorMode ? 'text-base' : 'text-sm'}`}>
                      {isEnglish ? 'Google Account Login' : 'Google खाते से लॉगिन'}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {isEnglish ? 'Recommended • No OTP' : 'सुझाया गया • बिना OTP'}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    {isEnglish
                      ? 'Instant verified sign-in using your Gmail account'
                      : 'अपने Gmail खाते से 1-टैप में तुरंत सुरक्षित लॉगिन करें'}
                  </p>
                </div>
              </div>

              {isOnline && authProviders.googleEnabled && authProviders.googleClientId ? (
                <div ref={googleButtonRef} className="w-full flex justify-center min-h-[44px]" />
              ) : (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[44px] rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-xs sm:text-sm font-bold text-stone-500 flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.49 12.27c0-.8-.07-1.57-.2-2.3H12v4.36h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.68z"/>
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.29v3.1A12 12 0 0 0 12 24z"/>
                      <path fill="#FBBC05" d="M5.3 14.32A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.58.38-2.32v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.42l4.01-3.1z"/>
                      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.6 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.58l4.01 3.1C6.24 6.86 8.88 4.75 12 4.75z"/>
                    </svg>
                    <span>
                      {isEnglish
                        ? authProviders.loaded ? 'Continue with Google (Setup Pending)' : 'Loading Google Login…'
                        : authProviders.loaded ? 'Google से लॉगिन करें (सेटअप लंबित)' : 'Google लॉगिन लोड हो रहा है…'}
                    </span>
                  </button>
                  {authProviders.loaded && isOnline && !authProviders.googleEnabled && (
                    <p className="text-center text-[10px] text-amber-800 font-semibold leading-snug">
                      {isEnglish
                        ? 'Admin needs to add GOOGLE_CLIENT_ID in server .env to enable Google Sign-In.'
                        : 'Google लॉगिन चालू करने के लिए सर्वर .env में GOOGLE_CLIENT_ID जोड़ना बाकी है।'}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-stone-200" />
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                {isEnglish ? 'or use mobile number' : 'या मोबाइल नंबर से'}
              </span>
              <div className="h-px flex-1 bg-stone-200" />
            </div>

            {/* Secondary: Mobile Number OTP / Guest Access */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--chhath-royal-blue)] text-[#F3DC9B]">
                  <Smartphone className="h-4 w-4" />
                </span>
                <label className={`block font-bold text-[var(--chhath-royal-blue)] leading-tight ${seniorMode ? 'text-base' : 'text-xs sm:text-sm'}`}>
                  {isEnglish ? 'Mobile Number (OTP / Guest)' : 'मोबाइल नंबर (OTP / अतिथि प्रवेश)'}
                </label>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-2.5">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-500 font-bold text-sm">
                    <span>+91</span>
                  </div>
                  <input
                    type="tel"
                    maxLength={10}
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="98XXXXXXXX"
                    aria-label={isEnglish ? '10-digit mobile number' : '10 अंकों का मोबाइल नंबर'}
                    className={`w-full pl-12 pr-4 py-2.5 rounded-xl border border-stone-300 focus:border-[var(--chhath-royal-blue)] focus:ring-2 focus:ring-[#E7C266]/50 outline-none font-bold text-stone-900 tracking-wider bg-stone-50/70 ${
                      seniorMode ? 'text-xl min-h-[50px]' : 'text-lg min-h-[46px]'
                    }`}
                    required
                  />
                </div>

                {/* Show primary Send OTP button whenever SMS gateway or local dev OTP is enabled */}
                {(authProviders.otpSmsConfigured || authProviders.devOtpEnabled) && (
                  <button
                    type="submit"
                    disabled={isLoading || mobileNumber.length !== 10}
                    className={`w-full border border-[#E7C266] bg-[var(--chhath-royal-blue)] hover:brightness-110 active:scale-[0.99] disabled:opacity-50 text-white font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 ${
                      seniorMode ? 'min-h-[50px] text-base' : 'min-h-[44px] text-sm'
                    }`}
                  >
                    {isLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>{isEnglish ? 'Send OTP' : 'OTP भेजें'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </form>

              {authProviders.loaded && isOnline && !authProviders.otpSmsConfigured && !authProviders.devOtpEnabled && (
                <p className="text-center text-[11px] text-stone-500 font-semibold leading-snug">
                  {isEnglish
                    ? 'SMS OTP is currently off. Use Google above or Guest access below.'
                    : 'SMS OTP अभी बंद है। ऊपर Google से या नीचे अतिथि के रूप में आगे बढ़ें।'}
                </p>
              )}

              {/* Local Guest Access */}
              <button
                type="button"
                onClick={handleLocalGuestLogin}
                disabled={isLoading || mobileNumber.replace(/\D/g, '').length !== 10}
                className="w-full min-h-[42px] rounded-xl border border-[var(--chhath-royal-blue)]/25 bg-white px-4 text-xs sm:text-sm font-bold text-[var(--chhath-royal-blue)] transition-colors hover:bg-stone-50 disabled:opacity-50"
              >
                {isEnglish ? 'Continue as Guest (No OTP)' : 'बिना OTP अतिथि के रूप में आगे बढ़ें'}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1.5 border-t border-stone-100 pt-2.5 text-center text-[10px] text-stone-500 leading-snug">
              <Shield className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
              <span>
                {isEnglish
                  ? 'Google login is verified securely. Guest login stays on this device only.'
                  : 'Google लॉगिन सुरक्षित रूप से सत्यापित है। अतिथि प्रवेश केवल इसी डिवाइस पर रहता है।'}
              </span>
            </p>
          </div>
        )}

        {/* STEP 2: OTP VERIFICATION */}
        {step === 'OTP' && (
          <div className="bg-white border-2 border-[var(--chhath-royal-blue)]/20 rounded-3xl p-5 shadow-lg shadow-[var(--chhath-royal-blue)]/10 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className={`block font-black text-[var(--chhath-royal-blue)] ${seniorMode ? 'text-lg' : 'text-base'}`}>
                  {isEnglish ? 'Enter OTP' : 'OTP दर्ज करें'}
                </label>
                <p className="text-xs text-stone-500">
                  {challenge?.isOfflineMode
                    ? isEnglish
                      ? 'A local code was generated; it was not sent by SMS.'
                      : 'स्थानीय कोड बनाया गया है; यह SMS से नहीं भेजा गया।'
                    : isEnglish
                      ? `A 6-digit code was sent to ${challenge?.maskedMobile || mobileNumber}.`
                      : `${challenge?.maskedMobile || mobileNumber} पर 6 अंकों का कोड भेजा गया है।`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('PHONE')}
                className="text-xs text-amber-800 font-bold underline hover:text-amber-900"
              >
                {isEnglish ? 'Change number' : 'नंबर बदलें'}
              </button>
            </div>

            {/* Local offline and development OTPs are explicitly distinguished from SMS OTPs. */}
            {challenge?.isDevelopmentMode && challenge.devOtpHint && (
              <div className="bg-amber-50 border-2 border-dashed border-amber-400 rounded-2xl p-3 text-center space-y-1">
                <span className="text-[11px] font-black text-amber-800 uppercase tracking-wider block">
                  {challenge.isOfflineMode
                    ? isEnglish ? 'LOCAL OFFLINE OTP' : 'स्थानीय ऑफ़लाइन OTP'
                    : isEnglish ? 'DEVELOPMENT MODE OTP' : 'विकास/परीक्षण OTP'}
                </span>
                <span className="text-2xl font-black text-stone-900 tracking-widest font-mono select-all">
                  {challenge.devOtpHint}
                </span>
                <p className="text-[10px] text-amber-700">
                  {challenge.isOfflineMode
                    ? isEnglish
                      ? 'This code stays on this device. Login is local-only; phone ownership and server access are not verified.'
                      : 'यह कोड इसी डिवाइस पर रहता है। लॉगिन केवल स्थानीय है; फोन नंबर और सर्वर पहुँच सत्यापित नहीं होते।'
                    : isEnglish
                      ? '(This code is shown only in development/testing mode.)'
                      : '(यह कोड केवल विकास/परीक्षण मोड में दिख रहा है)'}
                </p>
                <button
                  type="button"
                  onClick={() => setOtpValue(challenge.devOtpHint!)}
                  className="text-xs font-black text-amber-900 bg-amber-200 hover:bg-amber-300 px-3 py-1 rounded-xl mt-1 inline-block"
                >
                  {isEnglish ? 'Auto-fill code' : 'स्वचालित दर्ज करें (Auto Fill)'}
                </button>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpValue}
                onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, ''))}
                placeholder="• • • • • •"
                className={`w-full py-3.5 px-4 rounded-2xl border-2 border-[var(--chhath-royal-blue)]/30 focus:border-[var(--chhath-royal-blue)] focus:ring-4 focus:ring-[#FFB52E]/40 outline-none font-bold text-center text-stone-900 tracking-widest font-mono ${
                  seniorMode ? 'text-3xl min-h-[56px]' : 'text-2xl'
                }`}
                autoFocus
                required
              />

              <button
                type="submit"
                disabled={isLoading || otpValue.trim().length !== 6}
                className={`w-full border-2 border-[#FFB52E] bg-[#2E7D32] hover:bg-[#256629] active:scale-[0.99] disabled:opacity-50 text-white font-black rounded-2xl shadow-lg shadow-[#2E7D32]/20 transition-all flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#F47B20] ${
                  seniorMode ? 'min-h-[56px] text-lg' : 'min-h-[48px] text-base'
                }`}
              >
                {isLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{isEnglish ? 'Verify OTP and log in' : 'OTP सत्यापित करें (लॉगिन करें)'}</span>
                  </>
                )}
              </button>
            </form>

            {/* Resend OTP Section */}
            <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
              <span className="text-stone-500 font-semibold">
                {isEnglish ? "Didn't receive the OTP?" : 'OTP प्राप्त नहीं हुआ?'}
              </span>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || isLoading}
                className={`font-black ${
                  resendCooldown > 0
                    ? 'text-stone-400 cursor-not-allowed'
                    : 'text-amber-800 hover:text-amber-900 underline'
                }`}
              >
                {resendCooldown > 0
                  ? isEnglish
                    ? `Resend OTP (${resendCooldown}s)`
                    : `दोबारा OTP भेजें (${resendCooldown}s)`
                  : isEnglish ? 'Resend OTP' : 'दोबारा OTP भेजें'}
              </button>
            </div>
          </div>
        )}

        {!isOnline && (
          <section className="rounded-2xl border-2 border-[#F47B20]/50 bg-gradient-to-br from-[var(--theme-canvas)] to-[var(--chhath-card-bg)] p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F47B20]/15 text-[#8D4A1F]">
                <WifiOff className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-black text-[var(--chhath-royal-blue)]">
                  {isEnglish ? 'Offline login is available' : 'ऑफ़लाइन लॉगिन उपलब्ध है'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  {isEnglish
                    ? 'Previously verified standard users can continue with their saved session. No SMS or new OTP can be issued without internet; otherwise use local guest access.'
                    : 'पहले से OTP-सत्यापित सामान्य उपयोगकर्ता अपने सहेजे सत्र से आगे बढ़ सकते हैं। इंटरनेट के बिना SMS या नया OTP जारी नहीं होगा; अन्यथा स्थानीय अतिथि प्रवेश चुनें।'}
                </p>
                {offlineAccessStatus?.available && (
                  <p className="mt-2 text-[11px] leading-relaxed text-stone-600">
                    {isEnglish
                      ? `Last online verification: ${new Date(offlineAccessStatus.user.lastLoginAt).toLocaleString('en-IN')}. Offline session expires: ${new Date(offlineAccessStatus.user.sessionExpiresAt || 0).toLocaleString('en-IN')}.`
                      : `अंतिम ऑनलाइन सत्यापन: ${new Date(offlineAccessStatus.user.lastLoginAt).toLocaleString('hi-IN')}। ऑफ़लाइन सत्र समाप्ति: ${new Date(offlineAccessStatus.user.sessionExpiresAt || 0).toLocaleString('hi-IN')}।`}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleOfflineAccess}
              className="mt-3 min-h-[48px] w-full rounded-xl border-2 border-[#FFB52E] bg-[var(--chhath-royal-blue)] px-4 font-black text-white shadow-sm transition-colors hover:bg-[var(--chhath-royal-blue)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#F47B20]"
            >
              {isEnglish ? 'Continue with previously verified account' : 'पहले से सत्यापित खाते से आगे बढ़ें'}
            </button>
            <p className="mt-2 text-center text-[11px] text-stone-600">
              {isEnglish
                ? 'No SMS is sent while offline. Server-verified login and online services require internet.'
                : 'ऑफ़लाइन होने पर SMS नहीं भेजा जाता। सर्वर द्वारा सत्यापित लॉगिन और ऑनलाइन सेवाओं के लिए इंटरनेट चाहिए।'}
            </p>
          </section>
        )}

        {/* Dedicated Admin Portal Access */}
        <div className="pt-1 pb-2 text-center">
          <button
            type="button"
            onClick={() => navigate('admin-login')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[var(--chhath-royal-blue)] hover:bg-amber-500/10 text-xs font-bold transition-all"
          >
            <Shield className="w-3.5 h-3.5 text-[var(--theme-secondary)]" />
            <span>
              {isEnglish ? 'Admin Portal Login' : 'व्यवस्थापक पोर्टल लॉगिन'}
            </span>
          </button>
        </div>
      </main>
    </div>
  );
};
