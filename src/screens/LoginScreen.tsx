/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
  Lock,
  Shield,
  WifiOff,
} from 'lucide-react';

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
  const offlineAccessStatus = !isOnline ? AuthService.getOfflineAccessStatus() : null;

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
              ? 'A local offline OTP was generated and is shown below. It does not verify your phone or a server account.'
              : 'स्थानीय ऑफ़लाइन OTP बनाया गया है और नीचे दिखेगा। यह आपके फोन नंबर या सर्वर खाते का सत्यापन नहीं करता।'
            : res.challenge.isDevelopmentMode
              ? isEnglish
                ? 'Development/test OTP is shown on this screen; this does not verify a server account.'
                : 'विकास/परीक्षण OTP इसी स्क्रीन पर दिखेगा; इससे सर्वर खाते का सत्यापन नहीं होता।'
              : isEnglish
                ? 'OTP sent successfully.'
                : 'OTP आपके मोबाइल पर भेज दिया गया है।'
        );
      } else {
        setErrorMessage(
          res.error ||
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
    <div className="min-h-screen bg-[#FFF7E5] pb-32 flex flex-col font-['Noto_Sans_Devanagari','Inter',sans-serif]">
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

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 space-y-4">
        {/* Brand & Organization Title Card */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[var(--chhath-royal-blue)] via-[var(--chhath-royal-blue)] to-[var(--chhath-royal-blue-dark)] text-white rounded-3xl p-5 border-2 border-[#FFB52E]/70 shadow-xl space-y-2 text-center">
          <div aria-hidden="true" className="absolute -top-12 -right-10 h-36 w-36 rounded-full border border-[#FFB52E]/25 bg-[radial-gradient(circle,#FFB52E55,transparent_68%)]" />
          <DeoChhathSevaLogo
            size={84}
            variant="emblem"
            className="mx-auto drop-shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
          />
          <h2 className="text-xl font-black tracking-tight text-white">DEO CHHATH SEVA</h2>
          <p className="text-xs font-black text-[#FFB52E]">
            {isEnglish
              ? 'NEXTGEN DEVBHOOMI FOUNDATION — Navigation • Assistance • Service'
              : 'NEXTGEN DEVBHOOMI FOUNDATION — “रास्ता भी • सहायता भी • सेवा भी”'}
          </p>
          <p className="text-[12px] text-[#FFF7E5] pt-1">
            {isEnglish
              ? 'Log in for safe festival services, volunteer identification, and family coordination.'
              : 'छठ महापर्व में सुरक्षित सेवा, स्वयंसेवक पहचान एवं परिवार समन्वय हेतु लॉगिन करें।'}
          </p>
        </div>

        {/* Error / Success Toast Messages */}
        {errorMessage && (
          <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-3.5 text-xs font-bold text-rose-900 flex items-start gap-2 shadow-xs animate-shake">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3 text-xs font-bold text-emerald-900 flex items-center gap-2 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* STEP 1: PHONE NUMBER INPUT */}
        {step === 'PHONE' && (
          <div className="bg-white border-2 border-[var(--chhath-royal-blue)]/20 rounded-3xl p-5 shadow-lg shadow-[var(--chhath-royal-blue)]/10 space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--chhath-royal-blue)] text-[#FFB52E]">
                <Smartphone className="h-5 w-5" />
              </span>
              <div className="space-y-1">
                <label className={`block font-black text-[var(--chhath-royal-blue)] ${seniorMode ? 'text-lg' : 'text-base'}`}>
                  {isEnglish ? 'Log in with your mobile number' : 'मोबाइल नंबर से लॉगिन करें'}
                </label>
                <p className="text-xs text-stone-600">
                  {isEnglish
                    ? 'Enter your 10-digit Indian mobile number to receive an OTP.'
                    : 'OTP पाने के लिए अपना 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें।'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSendOtp} className="space-y-4">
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
                  className={`w-full pl-13 pr-4 py-3.5 rounded-2xl border-2 border-[var(--chhath-royal-blue)]/30 focus:border-[var(--chhath-royal-blue)] focus:ring-4 focus:ring-[#FFB52E]/40 outline-none font-bold text-stone-900 tracking-wider ${
                    seniorMode ? 'text-2xl min-h-[56px]' : 'text-xl'
                  }`}
                  autoFocus
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || mobileNumber.length !== 10}
                className={`w-full border-2 border-[#FFB52E] bg-gradient-to-r from-[var(--chhath-royal-blue)] to-[var(--chhath-royal-blue)] hover:from-[#084B72] hover:to-[#042E46] active:scale-[0.99] disabled:opacity-50 text-white font-black rounded-2xl shadow-lg shadow-[var(--chhath-royal-blue)]/25 transition-all flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#F47B20] ${
                  seniorMode ? 'min-h-[56px] text-lg' : 'min-h-[48px] text-base'
                }`}
              >
                {isLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>{isEnglish ? 'Send OTP' : 'OTP भेजें'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>

            <button
              type="button"
              onClick={handleLocalGuestLogin}
              disabled={isLoading || mobileNumber.replace(/\D/g, '').length !== 10}
              className="w-full rounded-2xl border-2 border-[var(--chhath-royal-blue)]/30 bg-white px-4 py-3 text-sm font-black text-[var(--chhath-royal-blue)] transition-colors hover:bg-[var(--chhath-royal-blue)]/5 disabled:opacity-50"
            >
              {isEnglish ? 'Continue as local guest (no OTP)' : 'बिना OTP स्थानीय अतिथि के रूप में आगे बढ़ें'}
            </button>
            <p className="text-center text-[11px] leading-relaxed text-stone-600">
              {isEnglish
                ? 'Guest access stays on this device. Your number is not verified and cannot access server or admin services.'
                : 'अतिथि प्रवेश इसी डिवाइस तक सीमित है। नंबर सत्यापित नहीं होगा और server/admin सेवाओं में उपयोग नहीं होगा।'}
            </p>

            <p className="flex items-center justify-center gap-2 border-t border-stone-100 pt-3 text-center text-xs font-semibold text-stone-600">
              <Shield className="h-4 w-4 shrink-0 text-[#2E7D32]" />
              {isEnglish
                ? 'The verification code will only be sent to your mobile number.'
                : 'सत्यापन कोड केवल आपके मोबाइल नंबर पर भेजा जाएगा।'}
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
          <section className="rounded-2xl border-2 border-[#F47B20]/50 bg-gradient-to-br from-[#FFF7E5] to-white p-4 shadow-sm">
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

        {/* Security & Privacy Commitment */}
        <div className="bg-[var(--chhath-royal-blue)]/[0.06] rounded-2xl p-4 border border-[var(--chhath-royal-blue)]/15 text-xs text-stone-700 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-[var(--chhath-royal-blue)]">
            <Lock className="w-3.5 h-3.5 text-[#2E7D32]" />
            <span>{isEnglish ? 'Your privacy and security' : 'आपकी गोपनीयता और सुरक्षा'}</span>
          </div>
          <p className="text-[11px] leading-relaxed text-stone-600">
            {isEnglish
              ? 'Your mobile number is retained only to provide necessary assistance and safety services during Chhath. Private data is not shared for commercial purposes.'
              : 'आपका मोबाइल नंबर केवल छठ महापर्व में आवश्यक सहायता व सुरक्षा हेतु सुरक्षित रखा जाता है। कोई भी निजी डेटा व्यावसायिक उद्देश्यों के लिए साझा नहीं किया जाता।'}
          </p>
        </div>

        {/* Dedicated Admin Portal Access */}
        <div className="pt-2 pb-4 text-center">
          <button
            type="button"
            onClick={() => navigate('admin-login')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-[var(--chhath-royal-blue)] text-xs font-black border border-amber-400/50 transition-all active:scale-95 shadow-2xs"
          >
            <Shield className="w-4 h-4 text-[var(--chhath-royal-blue)]" />
            <span>
              {isEnglish
                ? 'Authorized Organizer? Administrator Login'
                : 'अधिकृत संस्था व्यवस्थापक? प्रशासक लॉगिन यहाँ से करें'}
            </span>
          </button>
        </div>
      </main>
    </div>
  );
};
