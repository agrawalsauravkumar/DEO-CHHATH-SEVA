/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { DeoChhathSevaLogo } from '../components/DeoChhathSevaLogo';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { FestivalConfigService } from '../services/FestivalConfigService';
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
  CalendarClock,
  Camera,
} from 'lucide-react';

interface SplashBackdrop {
  src: string;
  captionEn: string;
  captionHi: string;
}

const SPLASH_BACKDROPS: readonly SplashBackdrop[] = [
  {
    src: '/images/chhath/deo-surya-mandir-golden.jpg',
    captionEn: 'Deo Surya Mandir • Golden Hour',
    captionHi: 'देव सूर्य मंदिर • स्वर्णिम आभा',
  },
  {
    src: '/images/chhath/surya-kund-arghya.jpg',
    captionEn: 'Surya Kund • Arghya Darshan',
    captionHi: 'सूर्य कुंड • अर्घ्य दर्शन',
  },
  {
    src: '/images/chhath/chhath-ghat-diyas-night.jpg',
    captionEn: 'Surya Kund • Deepotsav Ghat',
    captionHi: 'सूर्य कुंड • दीपोत्सव घाट',
  },
];

const SEAM_EMBERS = [
  { bottom: '8%', left: '14%', size: 4, duration: '8s', delay: '0s' },
  { bottom: '18%', left: '84%', size: 3, duration: '9.5s', delay: '2.2s' },
  { bottom: '10%', left: '52%', size: 3.5, duration: '7.6s', delay: '4.1s' },
  { bottom: '28%', left: '9%', size: 2.5, duration: '10.2s', delay: '1.4s' },
  { bottom: '14%', left: '91%', size: 4, duration: '8.8s', delay: '5.3s' },
] as const;

const SuryaMandalaWatermark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 400 400"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <circle cx="200" cy="200" r="190" stroke="#F3DC9B" strokeWidth="0.7" strokeDasharray="3 7" />
    <circle cx="200" cy="200" r="154" stroke="#F3DC9B" strokeWidth="0.8" />
    <circle cx="200" cy="200" r="118" stroke="#F3DC9B" strokeWidth="0.6" strokeDasharray="2 5" />
    <circle cx="200" cy="200" r="82" stroke="#F3DC9B" strokeWidth="0.8" />
    <circle cx="200" cy="200" r="46" stroke="#F3DC9B" strokeWidth="0.7" />
    {Array.from({ length: 24 }).map((_, index) => {
      const angle = (index * 360) / 24;
      const isMajor = index % 2 === 0;
      return (
        <g key={index} transform={`rotate(${angle} 200 200)`}>
          <line
            x1="200"
            y1={isMajor ? 14 : 32}
            x2="200"
            y2={isMajor ? 78 : 66}
            stroke="#F3DC9B"
            strokeWidth={isMajor ? '0.9' : '0.5'}
          />
          {isMajor && (
            <path
              d="M200 84 C209 102 209 112 200 124 C191 112 191 102 200 84 Z"
              stroke="#F3DC9B"
              strokeWidth="0.7"
            />
          )}
        </g>
      );
    })}
  </svg>
);

export const SplashScreen: React.FC = () => {
  const { navigate, language } = useApp();
  const isEnglish = language === 'en';
  const [bgIndex, setBgIndex] = useState(0);
  const isNativeApp = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    return Boolean(cap?.isNativePlatform?.());
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlBg = html.style.backgroundColor;
    const prevBodyBg = body.style.backgroundColor;
    const prevHtmlOverscroll = html.style.overscrollBehaviorY;
    const prevBodyOverscroll = body.style.overscrollBehaviorY;

    html.style.backgroundColor = '#060B1A';
    body.style.backgroundColor = '#060B1A';
    html.style.overscrollBehaviorY = 'none';
    body.style.overscrollBehaviorY = 'none';

    return () => {
      html.style.backgroundColor = prevHtmlBg;
      body.style.backgroundColor = prevBodyBg;
      html.style.overscrollBehaviorY = prevHtmlOverscroll;
      body.style.overscrollBehaviorY = prevBodyOverscroll;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % SPLASH_BACKDROPS.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, []);

  const currentBackdrop = SPLASH_BACKDROPS[bgIndex];

  const festivalCountdown = useMemo(() => {
    const cfg = FestivalConfigService.getConfig();
    const now = Date.now();
    const next = [...cfg.days]
      .map((d) => ({ ...d, ms: Date.parse(d.isoTimestamp) }))
      .filter((d) => Number.isFinite(d.ms) && d.ms > now)
      .sort((a, b) => a.ms - b.ms)[0];
    if (!next) return null;
    const daysLeft = Math.max(0, Math.ceil((next.ms - now) / 86_400_000));
    return {
      year: cfg.year,
      daysLeft,
      labelHi: next.shortLabelHi || next.nameHi,
      labelEn: next.nameEn,
    };
  }, []);

  const pillars = [
    {
      icon: Compass,
      screen: 'map' as const,
      title: isEnglish ? 'Easy Routes' : 'सरल रास्ता',
      sub: isEnglish ? 'Ghat & temple guide' : 'घाट व मंदिर मार्ग',
    },
    {
      icon: ShieldCheck,
      screen: 'emergency' as const,
      title: isEnglish ? 'Quick Help' : 'त्वरित मदद',
      sub: isEnglish ? 'SOS 112 / 108' : 'आपात 112 / 108',
    },
    {
      icon: HeartHandshake,
      screen: 'prasad-camps' as const,
      title: isEnglish ? 'Free Seva' : 'निःशुल्क सेवा',
      sub: isEnglish ? 'Prasad & water camps' : 'प्रसाद व जल शिविर',
    },
  ];

  const handleNextBackdrop = () => {
    setBgIndex((prev) => (prev + 1) % SPLASH_BACKDROPS.length);
  };

  return (
    <div className="relative min-h-[100dvh] lg:h-[100dvh] w-full overflow-x-clip lg:overflow-hidden overscroll-y-none bg-[#060B1A] text-white flex flex-col lg:flex-row select-none font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      {/* ================================================================= */}
      {/* DESKTOP WEBSITE LEFT SHOWCASE (lg+) — Grand Heritage Split Panel  */}
      {/* ================================================================= */}
      <aside className="hidden lg:flex relative w-[56%] xl:w-[58%] h-full overflow-hidden flex-col justify-between p-9 xl:p-14">
        {/* Soft golden gradient vertical divider seam + subtle edge glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 right-0 z-20 w-px bg-gradient-to-b from-transparent via-[#F3DC9B]/65 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -right-6 z-10 h-[72%] w-12 -translate-y-1/2 bg-[#E7C266]/12 blur-2xl"
        />

        {/* Auto-crossfading real Deo Surya Mandir & Chhath photography */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {SPLASH_BACKDROPS.map((item, idx) => (
            <img
              key={item.src}
              src={item.src}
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
          {/* Clear glowing center/top; rich warm-dark scrim behind bottom text */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(6,11,26,0.34) 0%, rgba(6,11,26,0.06) 38%, rgba(6,11,26,0.62) 70%, rgba(5,9,22,0.95) 100%)',
            }}
          />
          {/* Targeted bottom-left reading scrim so right-side diyas & temple glow vividly */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 14% 88%, rgba(5,9,22,0.82) 0%, rgba(5,9,22,0.44) 36%, transparent 66%)',
            }}
          />
        </div>

        {/* Top Invocation + Interactive Photo Caption & Slide Controls */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F3DC9B]/50 bg-black/45 px-4 py-1.5 text-xs font-bold tracking-wider text-[#F3DC9B] backdrop-blur-md shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span>{isEnglish ? 'Om Suryaya Namah • Jai Chhathi Maiya' : 'ॐ सूर्याय नमः • जय छठी मइया'}</span>
          </div>

          <button
            type="button"
            onClick={handleNextBackdrop}
            title={isEnglish ? 'Switch heritage photograph' : 'अगला चित्र देखें'}
            aria-label={isEnglish ? 'Switch heritage photograph' : 'अगला चित्र देखें'}
            className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/20 bg-black/45 hover:bg-black/65 hover:border-[#F3DC9B]/50 px-3 py-1.5 backdrop-blur-md transition-all"
          >
            <Camera className="h-3 w-3 text-[#F3DC9B]/90 shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-medium text-amber-50/90 whitespace-nowrap">
              {isEnglish ? currentBackdrop.captionEn : currentBackdrop.captionHi}
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-white/25 shrink-0" />
            <span className="flex items-center gap-1" aria-hidden="true">
              {SPLASH_BACKDROPS.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    idx === bgIndex ? 'w-5 bg-[#F3DC9B]' : 'w-1.5 bg-white/40 group-hover:bg-white/65'
                  }`}
                />
              ))}
            </span>
          </button>
        </div>

        {/* Center-Bottom Editorial Showcase */}
        <div className="relative z-10 max-w-xl space-y-4 xl:space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/50 px-3.5 py-1 text-xs font-semibold text-amber-100 backdrop-blur-md">
              <MapPin className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>{isEnglish ? 'Deo Surya Mandir • Aurangabad • Bihar' : 'देव सूर्य मंदिर • औरंगाबाद • बिहार'}</span>
            </div>
            {festivalCountdown && (
              <button
                type="button"
                onClick={() => navigate('announcements')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F3DC9B]/60 bg-black/55 hover:bg-black/75 px-3.5 py-1 text-xs font-bold text-[#FDE68A] backdrop-blur-md transition-all"
              >
                <CalendarClock className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>
                  {isEnglish
                    ? `Chhath ${festivalCountdown.year} • ${festivalCountdown.daysLeft} days left`
                    : `छठ महापर्व ${festivalCountdown.year} • ${festivalCountdown.daysLeft} दिन शेष`}
                </span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-4xl xl:text-5xl font-black tracking-tight bg-gradient-to-b from-white via-white to-[#FDE68A] bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] leading-[1.12]">
              DEO CHHATH SEVA
            </h1>
            <div
              aria-hidden="true"
              className="h-[2px] w-20 rounded-full bg-gradient-to-r from-[#F3DC9B] via-[#F59E0B] to-transparent"
            />
            <p className="text-xl xl:text-2xl font-bold bg-gradient-to-r from-[#FDE68A] via-[#FFFDF2] to-[#F3DC9B] bg-clip-text text-transparent pt-0.5">
              {isEnglish ? 'Navigation • Assistance • Service' : '“रास्ता भी • सहायता भी • सेवा भी”'}
            </p>
            <p className="text-sm xl:text-[15px] text-slate-100/95 leading-relaxed max-w-lg drop-shadow-sm">
              {isEnglish
                ? 'Official pilgrim guide for Deo Sun Temple & Surya Kund — routes, live help, lost & found, and free seva camps.'
                : 'देव सूर्य मंदिर व सूर्य कुंड हेतु सरल मार्ग, सहायता केंद्र और निःशुल्क सेवा शिविर।'}
            </p>
          </div>

          {/* Enhanced Clickable Heritage Pillar Cards */}
          <div className="grid grid-cols-3 gap-3 pt-1">
            {pillars.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => navigate(item.screen)}
                  className="relative overflow-hidden cursor-pointer text-left rounded-2xl border border-[#F3DC9B]/35 bg-[#090F22]/74 hover:bg-[#090F22]/88 hover:border-[#F3DC9B]/75 hover:-translate-y-0.5 active:scale-[0.98] p-3.5 backdrop-blur-md space-y-1.5 transition-all duration-200 group shadow-[0_12px_30px_rgba(0,0,0,0.38)]"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[#F3DC9B]/70 to-transparent"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#F59E0B]/30 to-[#C85518]/20 border border-[#F3DC9B]/35 text-[#FDE68A] group-hover:scale-105 transition-transform flex items-center justify-center">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[#F3DC9B]/55 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[#FDE68A]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="text-xs font-bold text-white leading-tight pt-0.5">{item.title}</div>
                  <div className="text-[11px] text-[#F3DC9B]/85 leading-tight">{item.sub}</div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* MOBILE / ANDROID APP FULL-SCREEN + DESKTOP RIGHT WELCOME PANEL    */}
      {/* ================================================================= */}
      <section className="relative flex-1 min-h-[100dvh] lg:min-h-0 lg:h-full w-full flex flex-col justify-between overflow-x-clip lg:overflow-hidden bg-[#060B1A] lg:bg-[radial-gradient(ellipse_at_50%_42%,rgba(231,194,102,0.14)_0%,rgba(200,85,24,0.06)_36%,transparent_66%),linear-gradient(180deg,#0B1126_0%,#060B1A_100%)]">
        {/* Desktop subtle sacred Surya Mandala watermark + floating diya embers */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] xl:w-[640px] xl:h-[640px] opacity-[0.06]">
            <SuryaMandalaWatermark className="w-full h-full splash-mandala-spin" />
          </div>
          {SEAM_EMBERS.map((ember, idx) => (
            <span
              key={idx}
              className="splash-ember"
              style={
                {
                  bottom: ember.bottom,
                  left: ember.left,
                  width: `${ember.size}px`,
                  height: `${ember.size}px`,
                  '--ember-duration': ember.duration,
                  '--ember-delay': ember.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* Mobile-only ambient photo backdrop */}
        <div className="lg:hidden absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {SPLASH_BACKDROPS.map((item, idx) => (
            <img
              key={item.src}
              src={item.src}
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
          <div className="absolute top-[28%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] opacity-[0.09]">
            <SuryaMandalaWatermark className="w-full h-full splash-mandala-spin" />
          </div>
        </div>

        {/* Top Bar: Invocation (mobile) + Language Switcher (all) */}
        <header className="relative z-10 w-full px-5 sm:px-8 pt-3.5 sm:pt-4 flex items-center justify-between gap-2 shrink-0">
          <div className="lg:hidden inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#F3DC9B] min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isEnglish ? 'Om Suryaya Namah • Jai Chhathi Maiya' : 'ॐ सूर्याय नमः • जय छठी मइया'}
            </span>
          </div>
          <div className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur-sm">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEnglish ? '100% Free Public Service' : 'पूर्णतः निःशुल्क जनसेवा पहल'}</span>
          </div>

          <div className="shrink-0">
            <LanguageSwitcher compact />
          </div>
        </header>

        {/* Center Identity & Royal Glass Sanctum Card */}
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center px-5 sm:px-8 lg:px-8 w-full max-w-md lg:max-w-[492px] mx-auto">
          {/* Desktop wraps in double-bordered royal glass card; Mobile stays open & native */}
          <div className="relative w-full flex flex-col items-center justify-center gap-2.5 sm:gap-3 lg:gap-2.5 xl:gap-3.5 py-2 lg:rounded-[2rem] lg:border lg:border-[#F3DC9B]/25 lg:bg-white/[0.035] lg:px-7 xl:px-8 lg:py-5 xl:py-7 lg:backdrop-blur-xl lg:shadow-[0_24px_80px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.14)]">
            {/* Inner delicate hairline frame & top gold bar (desktop card only) */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-2 rounded-[1.55rem] border border-[#F3DC9B]/10"
            />
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-x-14 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#F3DC9B]/80 to-transparent"
            />

            {/* Original Uncropped Logo in Double Metallic-Gold Halo Crest */}
            <div className="relative flex items-center justify-center">
              {/* Outer concentric delicate ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-[2.2rem] border border-[#F3DC9B]/30"
              />
              {/* Soft warm golden diya aura */}
              <div
                className="pointer-events-none absolute -inset-4 rounded-[2.5rem] blur-2xl opacity-50 animate-pulse"
                style={{
                  background:
                    'radial-gradient(circle, rgba(245,158,11,0.48) 0%, rgba(231,194,102,0.22) 52%, transparent 74%)',
                  animationDuration: '4.5s',
                }}
                aria-hidden="true"
              />
              {/* Metallic gold bezel + thin dark separator + original uncropped white logo */}
              <div className="relative rounded-[1.9rem] p-[2.5px] bg-gradient-to-tr from-[#B6821E] via-[#FFF0B8] to-[#D96B16] shadow-[0_16px_44px_rgba(231,194,102,0.28),0_10px_28px_rgba(0,0,0,0.48)]">
                <div className="rounded-[1.72rem] bg-[#0B1024] p-[3px]">
                  <div
                    className="rounded-[1.52rem] bg-white p-2 sm:p-2.5 flex items-center justify-center overflow-hidden shadow-inner"
                    data-theme-preserve-light="true"
                  >
                    <DeoChhathSevaLogo
                      size={108}
                      className="rounded-2xl sm:w-[136px] sm:h-[136px] lg:w-[116px] lg:h-[116px] xl:w-[132px] xl:h-[132px] drop-shadow-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Organization Title */}
            <div className="space-y-1">
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#F3DC9B]">
                NEXTGEN DEVBHOOMI FOUNDATION
              </p>
              <p className="lg:hidden inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-100/85">
                <MapPin className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
                <span>{isEnglish ? 'Deo Surya Mandir • Aurangabad • Bihar' : 'देव सूर्य मंदिर • औरंगाबाद • बिहार'}</span>
              </p>
              <h2 className="hidden lg:block text-[1.22rem] xl:text-[1.34rem] whitespace-nowrap font-black bg-gradient-to-b from-white to-[#FDE68A]/95 bg-clip-text text-transparent pt-0.5 leading-tight">
                {isEnglish ? 'Welcome to Deo Chhath Seva' : 'देव छठ सेवा में आपका स्वागत है'}
              </h2>
              <div
                aria-hidden="true"
                className="hidden lg:block mx-auto h-[1.5px] w-14 rounded-full bg-gradient-to-r from-transparent via-[#E7C266]/75 to-transparent"
              />
              <p className="hidden lg:block text-xs text-slate-300/90 leading-relaxed max-w-[19rem] mx-auto pt-0.5">
                {isEnglish
                  ? 'Sign in for family safety & volunteer services, or continue directly to darshan and maps.'
                  : 'सुरक्षा व सेवा दल हेतु लॉगिन करें, या सीधे दर्शन देखें।'}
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

            {/* Mobile-only 3 Frosted Clickable Pillars */}
            <div className="lg:hidden grid grid-cols-3 gap-2 w-full pt-0.5">
              {pillars.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => navigate(item.screen)}
                    className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 backdrop-blur-md border border-[#F3DC9B]/30 px-2 py-2.5 transition-all"
                  >
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#F59E0B]/28 to-[#C85518]/18 border border-[#F3DC9B]/30 text-[#FDE68A] flex items-center justify-center">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <span className="font-bold text-xs text-white leading-tight">{item.title}</span>
                    <span className="text-[10px] text-[#F3DC9B]/85 font-medium leading-tight">{item.sub}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Action Buttons Inside Sanctum Card */}
            <div className="hidden lg:flex flex-col gap-2.5 w-full pt-1.5">
              <button
                type="button"
                onClick={() => navigate('login')}
                className="w-full min-h-[48px] xl:min-h-[52px] cursor-pointer rounded-2xl bg-gradient-to-r from-[#EA711D] via-[#D45812] to-[#B6410A] hover:brightness-110 active:scale-[0.98] text-white font-bold text-sm xl:text-[15px] shadow-[0_12px_34px_rgba(212,88,18,0.48),inset_0_1px_0_rgba(255,255,255,0.28)] border border-[#FBE69A]/55 flex items-center justify-center gap-2.5 transition-all"
              >
                <Smartphone className="h-4.5 w-4.5 shrink-0 text-[#FDE68A]" aria-hidden="true" />
                <span>{isEnglish ? 'Login with Mobile OTP / Google' : 'मोबाइल OTP / Google से लॉगिन करें'}</span>
                <ArrowRight className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => navigate('home')}
                className="w-full min-h-[44px] xl:min-h-[46px] cursor-pointer rounded-2xl border border-white/25 bg-white/[0.07] hover:bg-white/[0.14] hover:border-[#F3DC9B]/45 active:scale-[0.98] backdrop-blur-md px-4 text-xs xl:text-sm font-bold text-white/95 transition-all flex items-center justify-center gap-2"
              >
                <span>{isEnglish ? 'Explore Website Without Login' : 'बिना लॉगिन सीधे दर्शन व सेवा में प्रवेश करें'}</span>
                <ArrowRight className="w-4 h-4 text-[#F3DC9B]" aria-hidden="true" />
              </button>

              {/* Subtle Donate Action + Mini Trust Strip */}
              <div className="flex flex-col items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('donation')}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#F3DC9B]/95 hover:text-[#FDE68A] transition-colors"
                >
                  <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="underline decoration-[#F3DC9B]/40 underline-offset-4">
                    {isEnglish ? 'Support Seva / Donate' : 'सेवा सहयोग / दान करें'}
                  </span>
                </button>

                <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 border-t border-white/10 pt-2 w-full text-[10px] font-medium text-slate-300/80">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                    {isEnglish ? 'No Ads' : 'विज्ञापन मुक्त'}
                  </span>
                  <span aria-hidden="true" className="text-[#F3DC9B]/40">•</span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3 text-[#F3DC9B]" aria-hidden="true" />
                    {isEnglish ? 'Verified Portal' : 'सत्यापित पोर्टल'}
                  </span>
                  <span aria-hidden="true" className="text-[#F3DC9B]/40">•</span>
                  <span>{isEnglish ? '24×7 Seva Help' : '24×7 सेवा सहायता'}</span>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Mobile Thumb-Zone CTA Footer — matches clean stacked desktop sanctum hierarchy */}
        <footer className="lg:hidden relative z-30 w-full max-w-md mx-auto px-5 sm:px-6 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('login')}
            className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#EA711D] via-[#D45812] to-[#B6410A] hover:brightness-110 active:scale-[0.98] text-white font-bold text-sm sm:text-base shadow-[0_12px_32px_rgba(212,88,18,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] border border-[#FBE69A]/55 flex items-center justify-center gap-2.5 transition-all"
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
            <span>
              {isEnglish
                ? isNativeApp
                  ? 'Explore App Without Login'
                  : 'Explore Website Without Login'
                : 'बिना लॉगिन सीधे दर्शन व सेवा में प्रवेश करें'}
            </span>
            <ArrowRight className="w-4 h-4 text-[#F3DC9B]" aria-hidden="true" />
          </button>

          <div className="flex flex-col items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => navigate('donation')}
              className="inline-flex min-h-[28px] items-center justify-center gap-1.5 text-xs font-semibold text-[#F3DC9B]/95 hover:text-[#FDE68A] transition-colors"
            >
              <HeartHandshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="underline decoration-[#F3DC9B]/40 underline-offset-4">
                {isEnglish ? 'Support Seva / Donate' : 'सेवा सहयोग / दान करें'}
              </span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 border-t border-white/10 pt-2 w-full text-[10px] font-medium text-slate-300/80">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                {isEnglish ? 'No Ads' : 'विज्ञापन मुक्त'}
              </span>
              <span aria-hidden="true" className="text-[#F3DC9B]/40">•</span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-[#F3DC9B]" aria-hidden="true" />
                {isEnglish ? 'Verified Portal' : 'सत्यापित पोर्टल'}
              </span>
              <span aria-hidden="true" className="text-[#F3DC9B]/40">•</span>
              <span>{isEnglish ? '24×7 Seva Help' : '24×7 सेवा सहायता'}</span>
            </div>

            <button
              type="button"
              onClick={() => navigate('admin-login')}
              className="inline-flex min-h-[24px] items-center justify-center gap-1 text-[10px] font-medium text-slate-400/85 hover:text-[#F3DC9B] transition-colors"
            >
              <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="underline decoration-white/20 underline-offset-4">
                {isEnglish ? 'Authorized staff / admin login' : 'एडमिन लॉगिन'}
              </span>
            </button>
          </div>
        </footer>

        {/* Desktop Subtle Bottom Bar */}
        <footer className="hidden lg:flex relative z-10 w-full px-8 py-3 border-t border-white/10 items-center justify-between text-xs text-slate-300/80 shrink-0 bg-black/15 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => navigate('admin-login')}
            className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#F3DC9B]/90 hover:text-white transition-colors"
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
