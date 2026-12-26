/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Activity, HeartHandshake, Users } from 'lucide-react';
import type { CrowdLevel, FestivalConfig } from '../config/festivalConfig';
import { DEFAULT_CROWD_SPOTS, DEFAULT_SEVA_IMPACT } from '../config/festivalConfig';

interface Props {
  config: FestivalConfig;
  isEnglish: boolean;
  onDonateClick?: () => void;
}

const LEVEL_META: Record<CrowdLevel, { labelHi: string; labelEn: string; cls: string; dot: string }> = {
  LOW: {
    labelHi: 'कम भीड़',
    labelEn: 'Low',
    cls: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    dot: 'bg-emerald-500',
  },
  MODERATE: {
    labelHi: 'मध्यम भीड़',
    labelEn: 'Moderate',
    cls: 'bg-amber-50 border-amber-300 text-amber-900',
    dot: 'bg-amber-500',
  },
  HIGH: {
    labelHi: 'भारी भीड़',
    labelEn: 'High',
    cls: 'bg-rose-50 border-rose-300 text-rose-900',
    dot: 'bg-rose-500',
  },
  UNKNOWN: {
    labelHi: 'अपडेट लंबित',
    labelEn: 'Awaiting update',
    cls: 'bg-stone-50 border-stone-200 text-stone-600',
    dot: 'bg-stone-400',
  },
};

export const ChhathCrowdStatusWidget: React.FC<{ config: FestivalConfig; isEnglish: boolean }> = ({
  config,
  isEnglish,
}) => {
  const spots = config.crowdSpots?.length ? config.crowdSpots : DEFAULT_CROWD_SPOTS;
  const hasAnyReported = spots.some((s) => s.level !== 'UNKNOWN');

  return (
    <section className="rounded-3xl border border-[#E7C266]/60 bg-white p-4 sm:p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2">
          <Activity className="h-4 w-4 text-[var(--theme-secondary)]" aria-hidden="true" />
          <span>{isEnglish ? 'Ghat & Parking Crowd Status' : 'घाट व पार्किंग भीड़ स्थिति'}</span>
        </h2>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
          {hasAnyReported
            ? isEnglish ? 'Admin Reported' : 'प्रशासनिक अपडेट'
            : isEnglish ? 'Live during Mela' : 'मेला अवधि में लाइव'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {spots.map((spot) => {
          const meta = LEVEL_META[spot.level] || LEVEL_META.UNKNOWN;
          return (
            <div key={spot.id} className={`rounded-2xl border p-2.5 ${meta.cls}`}>
              <div className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
                <span className="text-[11px] font-bold truncate">
                  {isEnglish ? spot.labelEn : spot.labelHi}
                </span>
              </div>
              <p className="text-[10px] font-semibold mt-1 pl-4">
                {isEnglish ? meta.labelEn : meta.labelHi}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const ChhathSevaImpactWidget: React.FC<Props> = ({ config, isEnglish, onDonateClick }) => {
  const impact = { ...DEFAULT_SEVA_IMPACT, ...(config.sevaImpact || {}) };
  const hasStats =
    impact.pilgrimsAssisted > 0 ||
    impact.prasadDistributed > 0 ||
    impact.activeVolunteers > 0 ||
    impact.freeCamps > 0;

  if (!impact.enabled || !hasStats) return null;

  const cards = [
    { labelHi: 'सेवा प्राप्त श्रद्धालु', labelEn: 'Pilgrims Assisted', value: impact.pilgrimsAssisted },
    { labelHi: 'प्रसाद / सूप वितरण', labelEn: 'Prasad / Soop Served', value: impact.prasadDistributed },
    { labelHi: 'सक्रिय स्वयंसेवक', labelEn: 'Active Volunteers', value: impact.activeVolunteers },
    { labelHi: 'निःशुल्क सेवा शिविर', labelEn: 'Free Seva Camps', value: impact.freeCamps },
  ].filter((c) => c.value > 0);

  return (
    <section
      style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
      className="rounded-3xl border p-5 text-[#FFFDF9] shadow-md space-y-4"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#F3DC9B]" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-bold text-white">
            {isEnglish ? 'Public Seva Impact Report' : 'सार्वजनिक सेवा प्रभाव रिपोर्ट'}
          </h2>
        </div>
        <span className="text-[10px] font-bold text-[#F3DC9B] bg-white/10 border border-[#E7C266]/40 px-2.5 py-0.5 rounded-full">
          NEXTGEN DEVBHOOMI FOUNDATION
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
        {cards.map((c) => (
          <div key={c.labelEn} className="rounded-2xl bg-white/10 border border-white/15 p-3">
            <p className="text-lg sm:text-xl font-bold text-[#F3DC9B]">
              {c.value.toLocaleString('en-IN')}+
            </p>
            <p className="text-[10px] sm:text-[11px] text-[#FAF4EA]/90 mt-0.5">
              {isEnglish ? c.labelEn : c.labelHi}
            </p>
          </div>
        ))}
      </div>

      {onDonateClick && (
        <button
          type="button"
          onClick={onDonateClick}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--theme-secondary)] px-4 text-xs font-bold text-white shadow-sm hover:brightness-110"
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>{isEnglish ? 'Support This Seva' : 'इस सेवा में सहयोग करें'}</span>
        </button>
      )}
    </section>
  );
};
