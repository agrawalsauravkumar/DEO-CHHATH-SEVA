import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, UsersRound } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { TeamMember, TeamService } from '../services/TeamService';
import { useApp } from '../context/AppContext';

type TeamState = 'loading' | 'ready' | 'empty' | 'error';

export const TeamScreen: React.FC = () => {
  const { navigate, language } = useApp();
  const isEnglish = language === 'en';
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [containsDemo, setContainsDemo] = useState(false);
  const [state, setState] = useState<TeamState>('loading');
  const [error, setError] = useState('');

  const loadMembers = useCallback(async () => {
    setState('loading');
    setError('');
    try {
      const result = await TeamService.getPublicMembers();
      setMembers(result.members);
      setContainsDemo(Boolean(result.containsDemo));
      setState(result.members.length ? 'ready' : 'empty');
    } catch (loadError) {
      setState('error');
      setError(
        loadError instanceof Error
          ? loadError.message
          : isEnglish ? 'Could not load team details.' : 'टीम विवरण लोड नहीं हो सका।'
      );
    }
  }, [isEnglish]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  return (
    <div className="min-h-[100dvh] bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))]">
      <TopBar title={isEnglish ? 'Our Team' : 'हमारी टीम'} showBack />
      <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6">
        <section
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="overflow-hidden rounded-3xl border p-5 text-white shadow-lg sm:p-7"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#E7C266] text-[#171D38]">
              <UsersRound className="h-6 w-6" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-bold tracking-wide text-[#FFF7E5]/80">NEXTGEN DEVBHOOMI FOUNDATION</p>
              <h1 className="text-2xl font-bold sm:text-3xl">
                {isEnglish ? 'Our Team (12 Key Seva Members)' : 'हमारी टीम (१२ प्रमुख सेवा दल)'}
              </h1>
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FFF7E5]/90">
            {isEnglish
              ? 'Our 12 core volunteer coordinators dedicated to guiding and serving devotees during Deo Chhath Mahaparv.'
              : 'देव छठ महापर्व में लाखों श्रद्धालुओं की सुरक्षा, सेवा एवं मार्गदर्शन हेतु समर्पित हमारे १२ प्रमुख सेवा दल पदाधिकारी।'}
          </p>
        </section>

        {containsDemo && (
          <p className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm font-bold leading-relaxed text-amber-900" role="note">
            {isEnglish
              ? 'ℹ️ Showing placeholder profile layout for the 12 seva team roles.'
              : 'ℹ️ प्रदर्शन हेतु संस्था के १२ सेवा दल पदाधिकारियों की रूपरेखा दिखाई जा रही है।'}
          </p>
        )}

        {state === 'loading' && (
          <p className="mt-8 text-center text-sm font-bold text-[var(--chhath-royal-blue)]" role="status">
            {isEnglish ? 'Loading team details…' : 'टीम विवरण लोड हो रहे हैं…'}
          </p>
        )}

        {state === 'error' && (
          <section className="mt-8 rounded-2xl border border-[#A61B29]/30 bg-white p-5 text-center" role="alert">
            <p className="font-bold text-[#7F1D1D]">
              {isEnglish ? 'Team details could not be loaded.' : 'टीम विवरण उपलब्ध नहीं हो सके।'}
            </p>
            <p className="mt-1 text-sm text-stone-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadMembers()}
              style={{ background: 'var(--theme-hero-bg)' }}
              className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold text-white"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
              {isEnglish ? 'Try Again' : 'पुनः प्रयास करें'}
            </button>
          </section>
        )}

        {state === 'empty' && (
          <p className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 text-center text-sm font-semibold text-stone-700">
            {isEnglish
              ? 'No approved team profiles are published yet.'
              : 'अभी कोई स्वीकृत टीम परिचय प्रकाशित नहीं है।'}
          </p>
        )}

        {state === 'ready' && (
          <ul className="mt-6 grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {members.map((member, index) => (
              <li
                key={member.id}
                className="group overflow-hidden rounded-2xl border border-[#C99A2E]/40 bg-white shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-100">
                  <img
                    src={TeamService.getPhotoUrl(member)}
                    alt={isEnglish ? `Profile of ${member.fullName}` : `${member.fullName} का प्रोफ़ाइल चित्र`}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(event) => {
                      if (!event.currentTarget.src.endsWith('/team-placeholder.svg')) {
                        event.currentTarget.src = '/team-placeholder.svg';
                      }
                    }}
                  />
                  <div className="absolute top-2 left-2">
                    <span className="px-2 py-0.5 rounded-md bg-black/60 text-[#E7C266] text-[10px] font-bold border border-[#E7C266]/40 backdrop-blur-xs">
                      #{index + 1}
                    </span>
                  </div>
                </div>
                <div className="border-t-2 border-[#E7C266] p-3 flex flex-col flex-1 justify-between bg-gradient-to-b from-white to-amber-50/20">
                  <div>
                    <h2 className="break-words text-sm sm:text-base font-bold leading-snug text-[#171D38]">
                      {member.fullName}
                    </h2>
                    <p className="mt-1 break-words text-xs sm:text-sm font-bold text-[#C85518] leading-tight">
                      {member.designation}
                    </p>
                    {member.biography && (
                      <p className="mt-2 break-words text-[11px] leading-relaxed text-stone-600 border-t border-stone-100 pt-1.5 font-medium">
                        {member.biography}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <section className="mt-8 rounded-2xl border border-[#C99A2E]/35 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--theme-canvas)] text-[#C85518]">
                <ShieldCheck className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-bold text-[#171D38]">
                  {isEnglish ? 'Authorized Foundation Administrator?' : 'अधिकृत संस्था व्यवस्थापक?'}
                </p>
                <p className="text-xs text-stone-600">
                  {isEnglish
                    ? 'Open the admin panel to add, edit, or publish team profiles.'
                    : 'टीम प्रोफ़ाइल संपादित करने, नई जोड़ने या प्रकाशित करने हेतु एडमिन पैनल में जाएँ।'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('admin-login')}
              style={{ background: 'var(--theme-hero-bg)' }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-110 active:scale-95 transition-all"
            >
              <span>{isEnglish ? 'Open Admin Panel' : 'एडमिन पैनल खोलें'}</span>
            </button>
          </div>
        </section>

        <BrandFooter className="mt-8 pb-2" language={language} />
      </main>
    </div>
  );
};
