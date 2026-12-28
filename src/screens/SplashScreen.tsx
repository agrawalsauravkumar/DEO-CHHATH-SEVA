/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { DeoChhathSevaLogo } from '../components/DeoChhathSevaLogo';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import {
  Compass,
  ShieldCheck,
  HeartHandshake,
  ArrowRight,
  Smartphone,
  Shield,
  Sparkles,
  MapPin,
  CheckCircle2,
} from 'lucide-react';

const SPLASH_BACKDROPS = [
  '/images/chhath/deo-surya-mandir-golden.jpg',
  '/images/chhath/surya-kund-arghya.jpg',
  '/images/chhath/chhath-ghat-diyas-night.jpg',
] as const;

export const SplashScreen: React.FC = () => {
  const { navigate, language } = useApp();
  const isEnglish = language === 'en';
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % SPLASH_BACKDROPS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const pillars = [
    {
      icon: Compass,
      title: isEnglish ? 'Easy Routes' : 'सरल रास्ता',
      sub: isEnglish ? 'Ghat & temple guide' : 'घाट व मंदिर मार्ग',
    },
    {
      icon: ShieldCheck,
      title: isEnglish ? 'Quick Help' : 'त्वरित मदद',
      sub: isEnglish ? 'SOS 112 / 108' : 'आपात 112 / 108',
    },
    {
      icon: HeartHandshake,
      title: isEnglish ? 'Free Seva' : 'निःशुल्क सेवा',
      sub: isEnglish ? 'Prasad & water camps' : 'प्रसाद व जल शिविर',
    },
  ];

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#060B1A] text-white flex flex-col lg:flex-row select-none font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      {/* ================================================================= */}
      {/* DESKTOP WEBSITE LEFT SHOWCASE (lg+) — Grand Heritage Split Panel  */}
      {/* ================================================================= */}
      <aside className="hidden lg:flex relative w-[56%] xl:w-[58%] h-full overflow-hidden flex-col justify-between p-10 xl:p-14 border-r border-[#F3DC9B]/20">
        {/* Auto-crossfading real Deo Surya Mandir & Chhath photography */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {SPLASH_BACKDROPS.map((src, idx) => (
            <img
              key={src}
              src={src}
              alt=""
              loading="eager"
              onError={(e) => {
                e.currentTarget.src = '/images/chhath/surya-kund-arghya.jpg';
              }}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-[1400ms] ease-in-out ${
                idx === bgIndex ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
              }`}
            />
          ))}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(6,11,26,0.78) 0%, rgba(10,16,36,0.45) 45%, rgba(6,11,26,0.92) 100%)',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050916]/95 via-transparent to-[#050916]/55" />
        </div>

        {/* Top Invocation */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F3DC9B]/45 bg-black/45 px-4 py-1.5 text-xs font-bold tracking-wider text-[#F3DC9B] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span>{isEnglish ? 'Om Suryaya Namah • Jai Chhathi Maiya' : 'ॐ सूर्याय नमः • जय छठी मइया'}</span>
          </div>

          <div className="flex items-center gap-1.5" aria-hidden="true">
            {SPLASH_BACKDROPS.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  idx === bgIndex ? 'w-6 bg-[#F3DC9B]' : 'w-1.5 bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Center-Bottom Editorial Showcase */}
        <div className="relative z-10 max-w-xl space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/40 px-3.5 py-1 text-xs font-semibold text-amber-100 backdrop-blur-md">
            <MapPin className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span>{isEnglish ? 'Deo Surya Mandir • Aurangabad • Bihar' : 'देव सूर्य मंदिर • औरंगाबाद • बिहार'}</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-4xl xl:text-5xl font-black tracking-tight text-white drop-shadow-lg leading-[1.12]">
              DEO CHHATH SEVA
            </h1>
            <p className="text-xl xl:text-2xl font-bold bg-gradient-to-r from-[#FDE68A] via-[#FFFDF2] to-[#F3DC9B] bg-clip-text text-transparent">
              {isEnglish ? 'Navigation • Assistance • Service' : '“रास्ता भी • सहायता भी • सेवा भी”'}
            </p>
            <p className="text-sm xl:text-base text-slate-100/90 leading-relaxed max-w-lg drop-shadow-sm">
              {isEnglish
                ? 'Official digital companion for pilgrims visiting the historic west-facing Deo Sun Temple and Surya Kund — routes, live help, lost & found, and selfless seva camps.'
                : 'ऐतिहासिक पश्चिमाभिमुख देव सूर्य मंदिर व सूर्य कुंड आने वाले लाखों श्रद्धालुओं के लिए सरल मार्ग, त्वरित सहायता, खोया-पाया केंद्र और निःशुल्क सेवा शिविर की डिजिटल पहल।'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1">
            {pillars.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#F3DC9B]/25 bg-black/45 p-3.5 backdrop-blur-md space-y-1.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-[#F59E0B]/25 text-[#F3DC9B] flex items-center justify-center">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="text-xs font-bold text-white leading-tight">{item.title}</div>
                  <div className="text-[11px] text-[#F3DC9B]/85 leading-tight">{item.sub}</div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* MOBILE / ANDROID APP FULL-SCREEN + DESKTOP RIGHT WELCOME PANEL    */}
      {/* ================================================================= */}
      <section className="relative flex-1 h-full w-full flex flex-col justify-between overflow-hidden bg-[#060B1A] lg:bg-[radial-gradient(circle_at_top_right,rgba(231,194,102,0.16),transparent_48%),linear-gradient(180deg,#0A1024_0%,#060B1A_100%)]">
        {/* Mobile-only ambient photo backdrop */}
        <div className="lg:hidden absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {SPLASH_BACKDROPS.map((src, idx) => (
            <img
              key={src}
              src={src}
              alt=""
              loading="eager"
              onError={(e) => {
                e.currentTarget.src = '/images/chhath/surya-kund-arghya.jpg';
              }}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-[1200ms] ease-in-out ${
                idx === bgIndex ? 'opacity-[0.24]' : 'opacity-0'
              }`}
            />
          ))}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 24%, rgba(231,194,102,0.22) 0%, rgba(10,16,36,0.78) 44%, rgba(5,9,22,0.97) 100%)',
            }}
          />
          <div className="absolute top-[28%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full border border-[#F3DC9B]/10" />
          <div className="absolute top-[28%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[470px] h-[470px] rounded-full border border-[#F3DC9B]/[0.06]" />
        </div>

        {/* Top Bar: Invocation (mobile) + Language Switcher (all) */}
        <header className="relative z-10 w-full px-5 sm:px-8 pt-4 sm:pt-5 flex items-center justify-between gap-2 shrink-0">
          <div className="lg:hidden inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#F3DC9B] min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isEnglish ? 'Om Suryaya Namah • Jai Chhathi Maiya' : 'ॐ सूर्याय नमः • जय छठी मइया'}
            </span>
          </div>
          <div className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300/90">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEnglish ? '100% Free Public Service' : 'पूर्णतः निःशुल्क जनसेवा पहल'}</span>
          </div>

          <div className="shrink-0">
            <LanguageSwitcher compact />
          </div>
        </header>

        {/* Center Identity & Logo Medallion */}
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center px-5 sm:px-8 lg:px-10 w-full max-w-md mx-auto gap-3 sm:gap-4">
          {/* Original Uncropped Logo in Soft Squircle Golden Frame */}
          <div className="relative flex items-center justify-center">
            <div
              className="absolute -inset-3 rounded-[2.2rem] blur-2xl opacity-45 animate-pulse"
              style={{
                background:
                  'radial-gradient(circle, rgba(245,158,11,0.5) 0%, rgba(231,194,102,0.25) 50%, transparent 72%)',
                animationDuration: '4s',
              }}
              aria-hidden="true"
            />
            <div className="relative rounded-[1.9rem] p-[3px] bg-gradient-to-tr from-[#C99A2E] via-[#FBE69A] to-[#D96B16] shadow-[0_14px_48px_rgba(245,158,11,0.38)]">
              <div
                className="rounded-[1.7rem] bg-white p-2 sm:p-2.5 shadow-inner flex items-center justify-center overflow-hidden"
                data-theme-preserve-light="true"
              >
                <DeoChhathSevaLogo
                  size={140}
                  className="rounded-2xl sm:w-[164px] sm:h-[164px] drop-shadow-none"
                />
              </div>
            </div>
          </div>

          {/* Organization Title */}
          <div className="space-y-1">
            <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#F3DC9B]">
              NEXTGEN DEVBHOOMI FOUNDATION
            </p>
            <p className="lg:hidden inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-100/85">
              <MapPin className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <span>{isEnglish ? 'Deo Surya Mandir • Aurangabad • Bihar' : 'देव सूर्य मंदिर • औरंगाबाद • बिहार'}</span>
            </p>
            <h2 className="hidden lg:block text-2xl font-black text-white pt-1">
              {isEnglish ? 'Welcome to Deo Chhath Seva' : 'देव छठ सेवा में आपका स्वागत है'}
            </h2>
            <p className="hidden lg:block text-xs text-slate-300/90 leading-relaxed max-w-xs mx-auto">
              {isEnglish
                ? 'Sign in for family safety & volunteer services, or continue directly to darshan and maps.'
                : 'परिवार सुरक्षा व सेवा दल हेतु लॉगिन करें, या सीधे दर्शन व नक्शे में प्रवेश करें।'}
            </p>
          </div>

          {/* Mobile-only Borderless Tagline */}
          <div className="lg:hidden space-y-1">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-[#FDE68A] via-[#FFFDF2] to-[#F3DC9B] bg-clip-text text-transparent">
              {isEnglish ? 'Navigation • Assistance • Service' : '“रास्ता भी • सहायता भी • सेवा भी”'}
            </h1>
            <p className="text-xs font-medium text-slate-200/85">
              {isEnglish
                ? 'Free public service for pilgrim safety & seamless arghya'
                : 'श्रद्धालुओं की सुरक्षा, सुगम अर्घ्य एवं निःशुल्क जनसेवा पहल'}
            </p>
          </div>

          {/* Mobile-only 3 Frosted Pillars */}
          <div className="lg:hidden grid grid-cols-3 gap-2 w-full pt-0.5">
            {pillars.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-[#F3DC9B]/20 px-2 py-2.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-[#F59E0B]/20 text-[#F3DC9B] flex items-center justify-center">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="font-bold text-xs text-white leading-tight">{item.title}</span>
                  <span className="text-[10px] text-[#F3DC9B]/85 font-medium leading-tight">{item.sub}</span>
                </div>
              );
            })}
          </div>

          {/* Action Buttons (Centered neatly on Desktop, Thumb-Zone on Mobile) */}
          <div className="hidden lg:flex flex-col gap-3 w-full pt-2">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#E86D1A] via-[#D45812] to-[#B6410A] hover:brightness-110 active:scale-[0.98] text-white font-bold text-base shadow-[0_12px_32px_rgba(212,88,18,0.45)] border border-[#FBE69A]/45 flex items-center justify-center gap-2.5 transition-all"
            >
              <Smartphone className="h-5 w-5 shrink-0 text-[#FDE68A]" aria-hidden="true" />
              <span>{isEnglish ? 'Login with Mobile OTP / Google' : 'मोबाइल OTP / Google से लॉगिन करें'}</span>
              <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full min-h-[48px] rounded-2xl border border-white/25 bg-white/[0.08] hover:bg-white/[0.15] active:scale-[0.98] backdrop-blur-md px-4 text-sm font-bold text-white/95 transition-all flex items-center justify-center gap-2"
            >
              <span>{isEnglish ? 'Explore Website Without Login' : 'बिना लॉगिन सीधे दर्शन व सेवा में प्रवेश करें'}</span>
              <ArrowRight className="w-4 h-4 text-[#F3DC9B]" aria-hidden="true" />
            </button>
          </div>
        </main>

        {/* Mobile Thumb-Zone CTA Footer */}
        <footer className="lg:hidden relative z-10 w-full max-w-md mx-auto px-5 sm:px-6 pb-5 pt-2 space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('login')}
            className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#E86D1A] via-[#D45812] to-[#B6410A] hover:brightness-110 active:scale-[0.98] text-white font-bold text-sm sm:text-base shadow-[0_12px_32px_rgba(212,88,18,0.45)] border border-[#FBE69A]/45 flex items-center justify-center gap-2.5 transition-all"
          >
            <Smartphone className="h-4 w-4 shrink-0 text-[#FDE68A]" aria-hidden="true" />
            <span>{isEnglish ? 'Login with Mobile OTP / Google' : 'मोबाइल OTP / Google से लॉगिन करें'}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full min-h-[44px] rounded-2xl border border-white/25 bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.98] backdrop-blur-md px-4 text-xs sm:text-sm font-bold text-white/95 transition-all flex items-center justify-center gap-2"
          >
            <span>{isEnglish ? 'Continue as Pilgrim without Login' : 'बिना लॉगिन सीधे दर्शन व सेवा में प्रवेश करें'}</span>
            <ArrowRight className="w-4 h-4 text-[#F3DC9B]" aria-hidden="true" />
          </button>

          <div className="pt-0.5 text-center">
            <button
              type="button"
              onClick={() => navigate('admin-login')}
              className="inline-flex min-h-[32px] items-center justify-center gap-1.5 px-3 text-[11px] font-semibold text-[#F3DC9B]/85 hover:text-white transition-colors"
            >
              <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="underline decoration-[#F3DC9B]/35 underline-offset-4">
                {isEnglish ? 'Authorized staff / admin login' : 'व्यवस्थापक एवं अधिकृत कर्मचारी लॉगिन'}
              </span>
            </button>
          </div>
        </footer>

        {/* Desktop Subtle Bottom Bar */}
        <footer className="hidden lg:flex relative z-10 w-full px-8 py-4 border-t border-white/10 items-center justify-between text-xs text-slate-300/80 shrink-0">
          <button
            type="button"
            onClick={() => navigate('admin-login')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#F3DC9B]/90 hover:text-white transition-colors"
          >
            <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="underline decoration-[#F3DC9B]/35 underline-offset-4">
              {isEnglish ? 'Authorized staff / admin login' : 'व्यवस्थापक एवं अधिकृत कर्मचारी लॉगिन'}
            </span>
          </button>
          <span className="text-[11px] text-slate-400">
            {isEnglish ? '© 2027 Deo Chhath Seva' : '© २०२७ देव छठ सेवा'}
          </span>
        </footer>
      </section>
    </div>
  );
};
