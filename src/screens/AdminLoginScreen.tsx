/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AdminService } from '../services/AdminService';
import { DeoChhathSevaLogo } from '../components/DeoChhathSevaLogo';
import {
  Lock,
  Mail,
  ArrowLeft,
  KeyRound,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react';

export const AdminLoginScreen: React.FC = () => {
  const { navigate, goBack, language } = useApp();
  const isEnglish = language === 'en';

  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!username.trim() || !password) {
      setErrorMessage(
        isEnglish
          ? 'Please enter username/email and password.'
          : 'कृपया उपयोगकर्ता नाम/ईमेल और पासवर्ड दर्ज करें।'
      );
      return;
    }

    setIsLoading(true);
    try {
      await AdminService.login(username, password);
      navigate('admin-dashboard');
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          (isEnglish
            ? 'Login failed. Please verify your credentials.'
            : 'लॉगिन असफल। कृपया क्रेडेंशियल जांचें।')
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{ background: 'var(--theme-hero-bg)' }}
      className="min-h-screen text-stone-100 flex flex-col justify-between p-4 sm:p-6"
    >
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <button
          onClick={goBack}
          className="flex items-center gap-1.5 text-xs font-bold text-[#F3DC9B] hover:text-white bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-xl border border-white/10 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isEnglish ? 'Back to Public App' : 'पब्लिक ऐप पर वापस जाएं'}</span>
        </button>

        <span className="text-[11px] font-bold text-[#F3DC9B] bg-[#E7C266]/15 px-3 py-1 rounded-full border border-[#E7C266]/45">
          {isEnglish ? 'Authorized Access' : 'अधिकृत प्रवेश'}
        </span>
      </div>

      <div className="max-w-md w-full mx-auto my-auto py-6">
        <div className="bg-[#FFFDF9] backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-2xl text-stone-900 border border-[#E7C266]/70 space-y-5">
          <div className="text-center space-y-1.5">
            <DeoChhathSevaLogo size={68} className="mx-auto drop-shadow-md" />
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
              DEO CHHATH SEVA
            </h1>
            <p className="text-xs font-bold uppercase tracking-wider text-[#C85518]">
              {isEnglish ? 'Admin Portal' : 'व्यवस्थापक पोर्टल'}
            </p>
            <p className="text-[11px] text-stone-500 font-bold">
              {isEnglish
                ? 'NEXTGEN DEVBHOOMI FOUNDATION — Navigation • Assistance • Service'
                : 'NEXTGEN DEVBHOOMI FOUNDATION — “रास्ता भी • सहायता भी • सेवा भी”'}
            </p>
          </div>

          {errorMessage && (
            <div className="bg-rose-50 border border-rose-300 rounded-2xl p-3 text-xs text-rose-800 font-bold flex items-start gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700 block">
                {isEnglish ? 'Email / Username' : 'ईमेल या यूज़रनेम'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={isEnglish ? 'Authorized email / username' : 'अधिकृत ईमेल / यूज़रनेम'}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl py-2.5 pl-10 pr-3 text-xs font-bold text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-[#C85518] focus:bg-white transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700 block">
                {isEnglish ? 'Password' : 'पासवर्ड'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl py-2.5 pl-10 pr-10 text-xs font-bold text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-[#C85518] focus:bg-white transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
              className="w-full min-h-[52px] border hover:brightness-110 text-[#FFFDF9] font-bold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isEnglish ? 'Verifying…' : 'प्रमाणीकरण हो रहा है…'}</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>{isEnglish ? 'Sign In' : 'प्रवेश करें'}</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-3 border-t border-stone-200/80 text-center">
            <p className="text-xs leading-relaxed text-stone-600">
              {isEnglish
                ? 'This portal is strictly for authorized administrator accounts provisioned in the database.'
                : 'यह क्षेत्र अधिकृत व्यवस्थापक खातों के लिए है। लॉगिन विवरण संस्था के अधिकृत प्रशासक से प्राप्त करें।'}
            </p>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-stone-300 select-none py-2">
        <p className="font-bold">
          {isEnglish
            ? 'NEXTGEN DEVBHOOMI FOUNDATION • Authorized Admin Portal'
            : 'NEXTGEN DEVBHOOMI FOUNDATION • अधिकृत प्रशासक पोर्टल'}
        </p>
        <p className="text-[11px] text-stone-400">
          {isEnglish
            ? 'Deo Surya Mandir & Surya Kund, Aurangabad (Bihar)'
            : 'देव सूर्य मंदिर एवं सूर्य कुंड मेला परिसर, औरंगाबाद (बिहार)'}
        </p>
      </footer>
    </div>
  );
};
