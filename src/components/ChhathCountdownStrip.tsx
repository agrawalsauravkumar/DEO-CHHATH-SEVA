/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, ChevronRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { FestivalConfig } from '../config/festivalConfig';

interface Props {
  config: FestivalConfig;
  language: string;
  onOpenSchedule: () => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  activeLabelHi: string;
  activeLabelEn: string;
  dateLabelHi: string;
  dateLabelEn: string;
  isOngoing: boolean;
}

function formatEnglishDate(isoTimestamp: string, fallback: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return fallback;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return fallback;
  }
}

function computeCountdown(config: FestivalConfig, nowMs: number): CountdownParts {
  const sorted = [...config.days]
    .map((d) => ({ ...d, ms: Date.parse(d.isoTimestamp) }))
    .filter((d) => Number.isFinite(d.ms))
    .sort((a, b) => a.ms - b.ms);

  const nextDay = sorted.find((d) => d.ms > nowMs);
  if (!nextDay) {
    const last = sorted[sorted.length - 1];
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      activeLabelHi: last?.shortLabelHi || 'छठ महापर्व',
      activeLabelEn: last?.nameEn || 'Chhath Mahaparv',
      dateLabelHi: last?.dateLabelHi || `${config.year}`,
      dateLabelEn: last?.isoTimestamp ? formatEnglishDate(last.isoTimestamp, `${config.year}`) : `${config.year}`,
      isOngoing: true,
    };
  }

  const diff = Math.max(0, nextDay.ms - nowMs);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);

  return {
    days,
    hours,
    minutes,
    seconds,
    activeLabelHi: nextDay.shortLabelHi || nextDay.nameHi,
    activeLabelEn: nextDay.nameEn,
    dateLabelHi: nextDay.dateLabelHi,
    dateLabelEn: formatEnglishDate(nextDay.isoTimestamp, nextDay.dateLabelHi),
    isOngoing: false,
  };
}

export const ChhathCountdownStrip: React.FC<Props> = ({
  config,
  language,
  onOpenSchedule,
}) => {
  const isEnglish = language === 'en';
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cd = useMemo(() => computeCountdown(config, nowMs), [config, nowMs]);

  const units = [
    { value: cd.days, label: isEnglish ? 'Days' : 'दिन' },
    { value: cd.hours, label: isEnglish ? 'Hrs' : 'घंटे' },
    { value: cd.minutes, label: isEnglish ? 'Min' : 'मिनट' },
    { value: cd.seconds, label: isEnglish ? 'Sec' : 'सेकंड' },
  ];

  return (
    <button
      type="button"
      onClick={onOpenSchedule}
      style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
      className="w-full text-left rounded-3xl border p-4 sm:p-5 text-[#FFFDF9] shadow-[0_12px_32px_rgba(12,16,32,0.22)] hover:brightness-[1.04] active:scale-[0.99] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
    >
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F3DC9B]">
            <CalendarClock className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span>
              {isEnglish ? `Chhath Mahaparv ${config.year}` : `छठ महापर्व ${config.year}`}
            </span>
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
              config.isTimingsVerified
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
            }`}
          >
            {config.isTimingsVerified ? (
              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-3 h-3" aria-hidden="true" />
            )}
            <span>
              {config.isTimingsVerified
                ? isEnglish ? 'Verified Dates' : 'सत्यापित तिथि'
                : isEnglish ? 'Tentative Panchang' : 'अनुमानित पंचांग'}
            </span>
          </span>
        </div>

        <p className="text-sm sm:text-base font-bold text-white leading-snug">
          {cd.isOngoing
            ? isEnglish
              ? 'Festival edition schedule completed — view updates'
              : 'महोत्सव अनुसूची देखें व नए अपडेट जानें'
            : isEnglish
              ? `Next: ${cd.activeLabelEn} • ${cd.dateLabelEn}`
              : `आगामी: ${cd.activeLabelHi} • ${cd.dateLabelHi}`}
        </p>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
        {!cd.isOngoing && (
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {units.map((u) => (
              <div
                key={u.label}
                className="min-w-[52px] sm:min-w-[58px] rounded-2xl bg-black/40 border border-[#F3DC9B]/35 px-2 py-1.5 text-center backdrop-blur-xs"
              >
                <div className="font-mono text-base sm:text-lg font-black text-[#FDE68A] leading-none">
                  {String(u.value).padStart(2, '0')}
                </div>
                <div className="text-[9px] sm:text-[10px] font-bold text-amber-100/80 mt-0.5">
                  {u.label}
                </div>
              </div>
            ))}
          </div>
        )}
        <ChevronRight className="w-5 h-5 text-[#F3DC9B] shrink-0" aria-hidden="true" />
      </div>
    </button>
  );
};
