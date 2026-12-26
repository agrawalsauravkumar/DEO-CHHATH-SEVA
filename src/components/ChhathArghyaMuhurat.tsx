/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Compass, Clock, Sparkles, ChevronRight, BookOpen, Calendar, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FestivalConfig, DEFAULT_FESTIVAL_CONFIG } from '../config/festivalConfig';
import {
  FESTIVAL_CONFIG_UPDATED_EVENT,
  FestivalConfigService,
} from '../services/FestivalConfigService';

export const ChhathArghyaMuhurat: React.FC<{
  language?: string;
  onOpenCompass?: () => void;
}> = ({ language = 'hi', onOpenCompass }) => {
  const { navigate } = useApp();
  const [showMantra, setShowMantra] = useState<boolean>(false);
  const [festivalConfig, setFestivalConfig] = useState<FestivalConfig>(
    () => FestivalConfigService.getConfig() || DEFAULT_FESTIVAL_CONFIG
  );
  const isEnglish = language === 'en';

  useEffect(() => {
    let active = true;
    FestivalConfigService.fetchPublicConfig()
      .then((cfg) => {
        if (active) setFestivalConfig(cfg);
      })
      .catch(() => {
        // Keep cached/default 2027 config
      });
    const onUpdate = (event: Event) => {
      const cfg = (event as CustomEvent<FestivalConfig>).detail;
      if (active && cfg) setFestivalConfig(cfg);
    };
    window.addEventListener(FESTIVAL_CONFIG_UPDATED_EVENT, onUpdate);
    return () => {
      active = false;
      window.removeEventListener(FESTIVAL_CONFIG_UPDATED_EVENT, onUpdate);
    };
  }, []);

  const festivalDays = festivalConfig.days;
  const [activeDayIndex, setActiveDayIndex] = useState<number>(2); // Default to Sandhya Arghya
  const currentDay = festivalDays[activeDayIndex] || festivalDays[0];
  const targetTimestamp = Date.parse(currentDay.isoTimestamp);

  const [countdown, setCountdown] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isPast: boolean;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false });

  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      const diff = targetTimestamp - now;
      if (!Number.isFinite(diff) || diff <= 0) {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setCountdown({ days, hours, minutes, seconds, isPast: false });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [targetTimestamp]);

  const shortLabelEn: Record<string, string> = {
    'nahay-khay': 'Nahay-Khay',
    kharna: 'Kharna',
    'sandhya-arghya': 'Sandhya Arghya',
    'usha-arghya': 'Usha Arghya',
  };
  const dateLabelEn: Record<string, string> = {
    'nahay-khay': `2 Nov ${festivalConfig.year}`,
    kharna: `3 Nov ${festivalConfig.year}`,
    'sandhya-arghya': `4 Nov ${festivalConfig.year}`,
    'usha-arghya': `5 Nov ${festivalConfig.year}`,
  };
  const descEn: Record<string, string> = {
    'nahay-khay': 'Sacred bathing followed by satvik prasad of rice, chana dal, and bottle gourd.',
    kharna: 'After a day-long fast, jaggery kheer (rasiyaw) and roti are offered, starting the 36-hour nirjala fast.',
    'sandhya-arghya': 'First Arghya offered to the setting Sun God while standing in the holy waters of Surya Kund and Rudra Kund.',
    'usha-arghya': 'Morning Arghya offered to the rising Sun God with raw milk and holy water to conclude the 36-hour fast.',
  };

  return (
    <section
      aria-label={isEnglish ? 'Chhath Arghya Timings' : 'छठ अर्घ्य मुहूर्त व समय'}
      className="relative"
    >
      <div
        style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
        className="text-[#FFFDF9] rounded-3xl p-4 sm:p-5 border shadow-[0_14px_38px_rgba(23,29,56,0.28)] relative overflow-hidden"
      >
        {/* Divine Sunrise Aura Backdrop */}
        <div className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-[#FF8C42]/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-10 -bottom-10 w-40 h-40 rounded-full bg-[#FFD54F]/20 blur-2xl" />

        {/* Header & Tagline */}
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#FF8C42] to-[#FFD54F] text-stone-950 flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
              ☀️
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black tracking-widest uppercase bg-[#FF8C42]/30 text-[#FFD54F] border border-[#FFD54F]/40 px-2 py-0.5 rounded-full">
                  {isEnglish
                    ? `Deo Panchang • Chhath ${festivalConfig.year}`
                    : `देव पंचांग • छठ ${festivalConfig.year}`}
                </span>
                <span
                  className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${
                    festivalConfig.isTimingsVerified
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                      : 'bg-amber-500/20 text-amber-200 border-amber-300/40'
                  }`}
                >
                  {festivalConfig.isTimingsVerified
                    ? isEnglish ? '✓ Verified' : '✓ सत्यापित समय'
                    : isEnglish ? 'Estimated Panchang' : 'अनुमानित पंचांग'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white leading-tight mt-0.5">
                {isEnglish
                  ? `Deo Surya Arghya Timings ${festivalConfig.year}`
                  : `भगवान भास्कर अर्घ्य मुहूर्त — देव (${festivalConfig.year})`}
              </h3>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[11px] font-black text-amber-200 block">
              {isEnglish ? 'Deo Sun Temple' : 'देव सूर्य मंदिर'}
            </span>
            <span className="text-[10px] text-stone-300">24.65°N • 84.43°E</span>
          </div>
        </div>

        {/* 4-Day Selector Tabs */}
        <div className="relative z-10 grid grid-cols-4 gap-1.5 mt-3.5 pt-3 border-t border-white/15">
          {festivalDays.map((d, idx) => {
            const isSelected = activeDayIndex === idx;
            return (
              <button
                key={d.dayNumber}
                type="button"
                onClick={() => setActiveDayIndex(idx)}
                className={`py-2 px-1 rounded-xl text-center transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#FF8C42] to-[#FFB52E] text-stone-950 font-black shadow-md scale-102 ring-2 ring-white/50'
                    : 'bg-white/10 hover:bg-white/15 text-stone-200 font-bold'
                }`}
              >
                <span className="text-[10px] block opacity-85">
                  {isEnglish ? `Day ${d.dayNumber}` : `दिन ${d.dayNumber}`}
                </span>
                <span className="text-xs truncate block font-black leading-tight">
                  {isEnglish ? shortLabelEn[d.key] || d.shortLabelHi : d.shortLabelHi}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Day Info Card */}
        <div className="relative z-10 mt-3.5 bg-black/30 backdrop-blur-md rounded-2xl p-3.5 border border-white/15">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span className="text-[11px] font-black text-[#FFD54F] inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {isEnglish
                  ? dateLabelEn[currentDay.key] || currentDay.dateLabelHi
                  : `${currentDay.dateLabelHi} • ${currentDay.tithiHi}`}
              </span>
              <h4 className="text-base font-black text-white">
                {isEnglish ? currentDay.nameEn : currentDay.nameHi}
              </h4>
              {!isEnglish && (
                <p className="text-xs text-amber-100/90 font-medium">{currentDay.taglineHi}</p>
              )}
            </div>

            {currentDay.arghyaTime && (
              <div className="text-right bg-[#FF8C42]/20 border border-[#FF8C42]/50 px-3 py-1.5 rounded-xl shrink-0">
                <span className="text-[10px] font-bold text-amber-200 block">
                  {festivalConfig.isTimingsVerified
                    ? isEnglish ? 'Arghya Time' : 'अर्घ्य का समय'
                    : isEnglish ? 'Estimated Time' : 'अनुमानित समय'}
                </span>
                <span className="text-lg font-black text-[#FFD54F]">{currentDay.arghyaTime}</span>
              </div>
            )}
          </div>

          {/* Honest Countdown & Direction Tip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-white/10">
            <div className="flex items-center gap-2 bg-white/5 rounded-xl p-2 border border-white/10">
              <Clock className="w-4 h-4 text-[#FFD54F] shrink-0" />
              <div>
                <span className="text-[10px] text-stone-300 block font-semibold">
                  {countdown.isPast
                    ? isEnglish ? 'Status' : 'तिथि स्थिति'
                    : isEnglish ? 'Time Remaining' : 'महोत्सव में शेष समय'}
                </span>
                <span className="text-xs font-black text-white font-mono">
                  {countdown.isPast
                    ? isEnglish ? 'This day has concluded' : 'यह दिवस संपन्न हो चुका है'
                    : isEnglish
                      ? `${countdown.days}d : ${String(countdown.hours).padStart(2, '0')}h : ${String(countdown.minutes).padStart(2, '0')}m : ${String(countdown.seconds).padStart(2, '0')}s`
                      : `${countdown.days} दिन : ${String(countdown.hours).padStart(2, '0')}घं : ${String(countdown.minutes).padStart(2, '0')}मि : ${String(countdown.seconds).padStart(2, '0')}से`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white/5 rounded-xl p-2 border border-white/10">
              <Compass className="w-4 h-4 text-[#FF8C42] shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] text-stone-300 block font-semibold">
                  {isEnglish ? 'Arghya Direction' : 'अर्घ्य अर्पण दिशा'}
                </span>
                <span className="text-xs font-black text-[#FFD54F]">
                  {currentDay.direction === 'WEST'
                    ? isEnglish ? 'West — Setting Sun' : 'पश्चिम — अस्ताचल सूर्य'
                    : currentDay.direction === 'EAST'
                    ? isEnglish ? 'East — Rising Sun' : 'पूर्व — उदीयमान सूर्य'
                    : isEnglish ? 'Surya Kund Parikrama' : 'सूर्य कुंड परिक्रमा'}
                </span>
              </div>
              {onOpenCompass && (
                <button
                  type="button"
                  onClick={onOpenCompass}
                  className="shrink-0 rounded-lg bg-[#FFD54F]/20 hover:bg-[#FFD54F]/30 border border-[#FFD54F]/50 px-2 py-1 text-[10px] font-black text-[#FFD54F]"
                >
                  {isEnglish ? 'Compass' : 'कम्पास'}
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-snug mt-2.5">
            {isEnglish ? descEn[currentDay.key] || currentDay.descriptionHi : currentDay.descriptionHi}
          </p>

          {!festivalConfig.isTimingsVerified && festivalConfig.verificationNoteHi && (
            <div className="mt-2.5 p-2 rounded-xl bg-amber-500/15 border border-amber-300/30 text-[10px] text-amber-100 flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
              <span>
                {isEnglish
                  ? `Estimated Panchang dates (2–5 Nov ${festivalConfig.year}). Exact timings will be updated once officially confirmed.`
                  : festivalConfig.verificationNoteHi}
              </span>
            </div>
          )}

          {/* Arghya Vedic Mantra Quick Expander */}
          <div className="mt-3 pt-2.5 border-t border-white/10 space-y-2">
            <button
              type="button"
              onClick={() => setShowMantra(!showMantra)}
              className="w-full flex items-center justify-between text-left p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-black text-[#FFD54F] transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF8C42]" />
                <span>{isEnglish ? 'Vedic Arghya Mantra' : 'अर्घ्य अर्पण मन्त्र'}</span>
              </span>
              <span className="text-[10px] text-stone-300 underline">
                {showMantra
                  ? isEnglish ? 'Hide ▲' : 'छुपाएं ▲'
                  : isEnglish ? 'View ▼' : 'देखें ▼'}
              </span>
            </button>

            {showMantra && (
              <div className="p-3 bg-amber-500/15 border border-[#FFD54F]/40 rounded-xl space-y-1.5 animate-fade-in">
                <p className="text-xs sm:text-sm font-black text-[#FFD54F] font-serif leading-relaxed text-center">
                  ॐ एहि सूर्य सहस्त्रांशो तेजोराशे जगत्पते।<br />
                  अनुकम्पय मां भक्त्या गृहाणार्घ्यं दिवाकर॥
                </p>
                <p className="text-[10px] text-stone-200 text-center">
                  {isEnglish
                    ? '(Offer water facing the Sun while holding the sacred soop with both hands)'
                    : '(दोनों हाथों में सूप-पात्र लेकर सूर्य देव की ओर मुख करके धारा प्रवाहित करें)'}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('chhath-katha')}
              className="w-full mt-1 py-2 px-3 bg-gradient-to-r from-[#FF8C42]/20 to-[#FFB52E]/20 hover:from-[#FF8C42]/30 hover:to-[#FFB52E]/30 border border-[#FFD54F]/50 rounded-xl flex items-center justify-between text-xs font-black text-white transition-all active:scale-98"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#FFD54F]" />
                <span>
                  {isEnglish
                    ? 'Full Chhath Katha, Songs & Surya Chalisa'
                    : 'संपूर्ण छठ व्रत कथा, गीत व सूर्य चालीसा'}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#FFD54F]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
