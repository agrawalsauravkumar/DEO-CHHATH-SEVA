import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Crown,
  HeartHandshake,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
  UsersRound,
  X,
} from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { DeoChhathSevaLogo } from '../components/DeoChhathSevaLogo';
import { TeamMember, TeamService } from '../services/TeamService';
import { useApp } from '../context/AppContext';

type TeamState = 'loading' | 'ready' | 'empty' | 'error';

interface IndexedTeamMember {
  member: TeamMember;
  slotNumber: number;
  isVacant: boolean;
}

const isVacantMember = (member: TeamMember): boolean =>
  member.fullName.trim().toLowerCase() === 'to be added';

const formatSlot = (slotNumber: number): string => String(slotNumber).padStart(2, '0');

const handleImageFallback = (event: React.SyntheticEvent<HTMLImageElement>) => {
  if (!event.currentTarget.src.endsWith('/team-placeholder.svg')) {
    event.currentTarget.src = '/team-placeholder.svg';
  }
};

interface TierHeadingProps {
  title: string;
  subtitle?: string;
  subtle?: boolean;
  icon?: React.ReactNode;
}

const TierHeading: React.FC<TierHeadingProps> = ({ title, subtitle, subtle = false, icon }) => (
  <div className="flex flex-col items-center text-center gap-1.5 mb-5">
    <div className="flex w-full max-w-2xl items-center gap-3">
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-gradient-to-r from-transparent to-[#C99A2E]/50"
      />
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.15em] ${
          subtle
            ? 'border-dashed border-[#C99A2E]/40 bg-[var(--chhath-card-bg)] text-stone-500'
            : 'border-[#C99A2E]/55 bg-[var(--chhath-card-bg)] text-[var(--theme-secondary)] shadow-xs'
        }`}
      >
        {icon}
        <span>{title}</span>
      </span>
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-gradient-to-l from-transparent to-[#C99A2E]/50"
      />
    </div>
    {subtitle && (
      <p className="text-[11px] sm:text-xs font-medium text-stone-500 max-w-md">{subtitle}</p>
    )}
  </div>
);

interface MemberCardProps {
  item: IndexedTeamMember;
  isEnglish: boolean;
  onSelect: (item: IndexedTeamMember) => void;
  compact?: boolean;
}

const MemberCard: React.FC<MemberCardProps> = ({ item, isEnglish, onSelect, compact = false }) => {
  const { member, slotNumber, isVacant } = item;

  if (isVacant) {
    return (
      <li className="group flex flex-col overflow-hidden rounded-[1.4rem] border border-dashed border-[#C99A2E]/45 bg-[var(--chhath-card-bg)]/80 opacity-85 transition-opacity hover:opacity-100">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-100/70">
          <img
            src={TeamService.getPhotoUrl(member)}
            alt={isEnglish ? `Open position ${slotNumber}` : `आगामी पद ${slotNumber}`}
            loading="lazy"
            className="h-full w-full object-cover object-top opacity-70"
            onError={handleImageFallback}
          />
          <div className="absolute top-2.5 left-2.5">
            <span className="inline-flex items-center justify-center rounded-full border border-[#F3DC9B]/45 bg-black/55 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F3DC9B] backdrop-blur-md">
              {formatSlot(slotNumber)}
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-2.5 flex justify-center px-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C99A2E]/40 bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100/95 backdrop-blur-md">
              <UserPlus className="h-3 w-3 text-[#F3DC9B]" aria-hidden />
              <span>{isEnglish ? 'Reserved Slot' : 'आरक्षित स्थान'}</span>
            </span>
          </div>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-1 border-t border-dashed border-[#C99A2E]/35 px-3 py-3 text-center">
          <h3 className="break-words text-xs sm:text-sm font-bold text-[var(--chhath-text)] opacity-80">
            {isEnglish ? member.fullName : 'शीघ्र जुड़ेंगे'}
          </h3>
          <p className="break-words text-[10px] sm:text-[11px] font-semibold text-stone-500">
            {member.designation}
          </p>
        </div>
      </li>
    );
  }

  return (
    <li className="flex">
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={
          isEnglish
            ? `View profile of ${member.fullName}, ${member.designation}`
            : `${member.fullName}, ${member.designation} की प्रोफ़ाइल देखें`
        }
        className="group flex w-full cursor-pointer flex-col overflow-hidden rounded-[1.5rem] border border-[#C99A2E]/50 bg-[var(--chhath-card-bg)] text-center shadow-[0_8px_26px_rgba(23,29,56,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C85518]/75 hover:shadow-[0_18px_42px_rgba(23,29,56,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99A2E] focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-100">
          <img
            src={TeamService.getPhotoUrl(member)}
            alt={isEnglish ? `Profile of ${member.fullName}` : `${member.fullName} का प्रोफ़ाइल चित्र`}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            onError={handleImageFallback}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 via-black/10 to-transparent"
          />
          <div className="absolute top-2.5 left-2.5">
            <span className="inline-flex items-center justify-center rounded-full border border-[#F3DC9B]/50 bg-black/60 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F3DC9B] backdrop-blur-md shadow-xs">
              {formatSlot(slotNumber)}
            </span>
          </div>
          <span
            aria-hidden="true"
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/55 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#F3DC9B] opacity-0 transition-opacity duration-300 group-hover:opacity-100 backdrop-blur-md"
          >
            {isEnglish ? 'View' : 'देखें'}
          </span>
        </div>

        <div
          className={`relative flex flex-1 flex-col items-center justify-center gap-1.5 border-t-[3px] border-[#E7C266] bg-[var(--chhath-card-bg)] text-center ${
            compact ? 'px-2.5 py-3.5' : 'px-3 py-4'
          }`}
        >
          <h3
            className={`break-words font-black leading-snug tracking-tight text-[var(--chhath-text)] ${
              compact ? 'text-[13px] sm:text-sm' : 'text-sm sm:text-[15.5px]'
            }`}
          >
            {member.fullName}
          </h3>
          <span
            aria-hidden="true"
            className="block h-[2px] w-9 rounded-full bg-gradient-to-r from-transparent via-[#C99A2E] to-transparent"
          />
          <p className="max-w-[96%] break-words text-[11px] sm:text-xs font-bold leading-snug text-[var(--theme-secondary)]">
            {member.designation}
          </p>
        </div>
      </button>
    </li>
  );
};

interface ProfileModalProps {
  item: IndexedTeamMember;
  isEnglish: boolean;
  onClose: () => void;
  onSupportSeva: () => void;
}

const TeamProfileModal: React.FC<ProfileModalProps> = ({
  item,
  isEnglish,
  onClose,
  onSupportSeva,
}) => {
  const { member, slotNumber } = item;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-profile-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md sm:max-w-xl max-h-[92dvh] overflow-y-auto overflow-x-hidden rounded-[2rem] border border-[#C99A2E]/65 bg-[var(--chhath-card-bg)] shadow-[0_28px_80px_rgba(0,0,0,0.55)]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Top Accent Line */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-[#C85518] via-[#F3DC9B] to-[#C99A2E]"
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={isEnglish ? 'Close profile dialog' : 'प्रोफ़ाइल बंद करें'}
          className="absolute right-3.5 top-4 z-20 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DC9B]"
        >
          <X className="h-4.5 w-4.5" aria-hidden />
        </button>

        <div className="flex flex-col sm:flex-row">
          {/* Portrait */}
          <div className="relative aspect-[4/5] w-full max-h-[360px] sm:max-h-none sm:w-[235px] shrink-0 overflow-hidden bg-stone-900">
            <img
              src={TeamService.getPhotoUrl(member)}
              alt={isEnglish ? `Portrait of ${member.fullName}` : `${member.fullName} का चित्र`}
              className="h-full w-full object-cover object-top"
              onError={handleImageFallback}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent"
            />
            <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-[#F3DC9B]/55 bg-black/65 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F3DC9B] backdrop-blur-md">
              {slotNumber === 1 && <Crown className="h-3 w-3 text-[#F59E0B]" aria-hidden />}
              <span>{formatSlot(slotNumber)}</span>
            </span>
          </div>

          {/* Executive Details */}
          <div className="flex flex-1 flex-col justify-between gap-5 p-5 sm:p-6 text-center sm:text-left">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#C99A2E]/45 bg-[var(--theme-canvas)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--theme-secondary)]">
                  <Sparkles className="h-3 w-3 text-[#C99A2E]" aria-hidden />
                  <span>
                    {slotNumber === 1
                      ? isEnglish ? 'Leadership' : 'नेतृत्व'
                      : /architect/i.test(member.designation)
                      ? isEnglish ? 'Core Architect' : 'मुख्य आर्किटेक्ट'
                      : /qa|quality|analyst/i.test(member.designation)
                      ? isEnglish ? 'Quality Assurance' : 'गुणवत्ता विश्लेषण'
                      : slotNumber <= 5
                      ? isEnglish ? 'Department Head' : 'विभाग प्रमुख'
                      : isEnglish ? 'Community Lead' : 'कम्युनिटी लीड'}
                  </span>
                </span>
              </div>

              <div>
                <h2
                  id="team-profile-modal-title"
                  className="text-xl sm:text-2xl font-black tracking-tight text-[var(--chhath-text)] leading-tight"
                >
                  {member.fullName}
                </h2>
                <div
                  aria-hidden="true"
                  className="mx-auto sm:mx-0 my-2.5 h-[2px] w-14 rounded-full bg-gradient-to-r from-[#C99A2E] via-[#F3DC9B] to-transparent"
                />
                <p className="text-xs sm:text-sm font-bold text-[var(--theme-secondary)] leading-snug">
                  {member.designation}
                </p>
              </div>

              {member.biography && (
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--chhath-text)]/80">
                  {member.biography}
                </p>
              )}

              <div className="rounded-xl border border-[#C99A2E]/30 bg-[var(--theme-canvas)] px-3.5 py-2.5 text-center sm:text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[var(--theme-secondary)]">
                  NEXTGEN DEVBHOOMI FOUNDATION
                </p>
                <p className="mt-0.5 inline-flex items-center justify-center sm:justify-start gap-1 text-[11px] font-medium text-stone-500">
                  <MapPin className="h-3 w-3 text-[#C85518]" aria-hidden />
                  <span>
                    {isEnglish
                      ? 'Deo Surya Mandir, Aurangabad, Bihar'
                      : 'देव सूर्य मंदिर, औरंगाबाद, बिहार'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSupportSeva();
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FBE69A] via-[#E7C266] to-[#C99A2E] px-4 py-2 text-xs font-bold text-[#171D38] shadow-xs transition-all hover:brightness-105 active:scale-95"
              >
                <HeartHandshake className="h-3.5 w-3.5" aria-hidden />
                <span>{isEnglish ? 'Support Seva' : 'सेवा सहयोग'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#C99A2E]/45 bg-[var(--theme-canvas)] px-4 py-2 text-xs font-bold text-[var(--chhath-text)] transition-colors hover:border-[#C99A2E] active:scale-95"
              >
                {isEnglish ? 'Close' : 'बंद करें'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TeamScreen: React.FC = () => {
  const { navigate, language } = useApp();
  const isEnglish = language === 'en';
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [containsDemo, setContainsDemo] = useState(false);
  const [state, setState] = useState<TeamState>('loading');
  const [error, setError] = useState('');
  const [selectedItem, setSelectedItem] = useState<IndexedTeamMember | null>(null);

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
          : isEnglish
          ? 'Could not load team details.'
          : 'टीम विवरण लोड नहीं हो सका।'
      );
    }
  }, [isEnglish]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const tiers = useMemo(() => {
    const indexed: IndexedTeamMember[] = members.map((member, index) => ({
      member,
      slotNumber: index + 1,
      isVacant: isVacantMember(member),
    }));

    const spotlight =
      indexed.length > 0 && !indexed[0].isVacant && indexed[0].slotNumber === 1
        ? indexed[0]
        : null;

    const rest = spotlight ? indexed.slice(1) : indexed;
    const departmentHeads: IndexedTeamMember[] = [];
    const womenAndSpecialists: IndexedTeamMember[] = [];
    const communityLeads: IndexedTeamMember[] = [];

    for (const item of rest) {
      if (item.slotNumber >= 2 && item.slotNumber <= 5 && !item.isVacant) {
        departmentHeads.push(item);
      } else if (item.slotNumber >= 6 && item.slotNumber <= 8) {
        womenAndSpecialists.push(item);
      } else {
        communityLeads.push(item);
      }
    }

    return { spotlight, departmentHeads, womenAndSpecialists, communityLeads };
  }, [members]);

  return (
    <div className="min-h-[100dvh] bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))]">
      <TopBar title={isEnglish ? 'Our Team Members' : 'हमारी टीम के सदस्य'} showBack />
      <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6">
        {/* Hero Banner */}
        <section
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="relative isolate overflow-hidden rounded-[2rem] border p-5 sm:p-7 text-white shadow-[0_18px_46px_rgba(12,16,32,0.28)]"
        >
          <img
            src="/images/chhath/deo-surya-mandir-golden.jpg"
            alt=""
            aria-hidden="true"
            loading="eager"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center opacity-[0.26] scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                'linear-gradient(120deg, rgba(12,16,32,0.92) 0%, rgba(15,20,40,0.78) 55%, rgba(45,24,14,0.88) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 -z-10 h-56 w-56 rounded-full opacity-35 blur-3xl"
            style={{ background: 'var(--theme-accent)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-[1.55rem] border border-white/10"
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-2.5 text-center sm:text-left flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DC9B]/45 bg-black/40 px-3 py-0.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#F3DC9B] backdrop-blur-md">
                  <UsersRound className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden />
                  <span>NEXTGEN DEVBHOOMI FOUNDATION</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100/95 backdrop-blur-md">
                  <MapPin className="h-3 w-3 text-[#F59E0B]" aria-hidden />
                  <span>{isEnglish ? 'Deo, Bihar' : 'देव, बिहार'}</span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-black tracking-tight text-white drop-shadow-md leading-tight">
                {isEnglish ? 'Our Team Members' : 'हमारी टीम के सदस्य'}
              </h1>

              <div
                aria-hidden="true"
                className="mx-auto sm:mx-0 h-[2px] w-16 rounded-full bg-gradient-to-r from-[#F3DC9B] via-[#F59E0B] to-transparent"
              />

              <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-[#FFF7E5]/90">
                {isEnglish
                  ? 'Dedicated leaders and coordinators serving devotees with devotion, safety, and discipline during Deo Chhath Mahaparv.'
                  : 'देव छठ महापर्व में श्रद्धालुओं की सुरक्षा, सेवा, मार्गदर्शन एवं व्यवस्था हेतु समर्पित हमारे पदाधिकारी।'}
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('volunteer')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FBE69A] via-[#E7C266] to-[#C99A2E] px-3.5 py-2 text-xs font-bold text-[#171D38] shadow-md hover:brightness-105 active:scale-95 transition-all"
                >
                  <UsersRound className="h-3.5 w-3.5" aria-hidden />
                  <span>{isEnglish ? 'Join Volunteer Team' : 'स्वयंसेवक बनें'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('donation')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F3DC9B]/45 bg-black/40 px-3.5 py-2 text-xs font-bold text-[#F3DC9B] backdrop-blur-md hover:bg-black/60 active:scale-95 transition-all"
                >
                  <HeartHandshake className="h-3.5 w-3.5" aria-hidden />
                  <span>{isEnglish ? 'Support Seva' : 'सेवा सहयोग'}</span>
                </button>
              </div>
            </div>

            <div className="hidden sm:flex shrink-0 flex-col items-center gap-2 pr-1">
              <div
                className="rounded-3xl border-[2.5px] border-[#F3DC9B]/85 bg-white p-2 shadow-[0_12px_34px_rgba(0,0,0,0.45)]"
                data-theme-preserve-light="true"
              >
                <DeoChhathSevaLogo size={88} className="rounded-2xl" />
              </div>
              <span className="text-[10px] font-bold tracking-wider text-[#F3DC9B]/90">
                {isEnglish ? 'Navigation • Help • Seva' : 'रास्ता भी • सहायता भी • सेवा भी'}
              </span>
            </div>
          </div>
        </section>

        {containsDemo && (
          <p
            className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm font-bold leading-relaxed text-[var(--theme-secondary)]"
            role="note"
          >
            {isEnglish
              ? 'ℹ️ Showing sample layout until real team members are published from the Admin Panel.'
              : 'ℹ️ एडमिन पैनल से असली टीम सदस्य प्रकाशित होने तक यह नमूना रूपरेखा दिखाई जा रही है।'}
          </p>
        )}

        {state === 'loading' && (
          <p className="mt-8 text-center text-sm font-bold text-[var(--chhath-royal-blue)]" role="status">
            {isEnglish ? 'Loading team details…' : 'टीम विवरण लोड हो रहे हैं…'}
          </p>
        )}

        {state === 'error' && (
          <section
            className="mt-8 rounded-2xl border border-[#A61B29]/30 bg-[var(--chhath-card-bg)] p-5 text-center shadow-xs"
            role="alert"
          >
            <p className="font-bold text-[#7F1D1D]">
              {isEnglish ? 'Team details could not be loaded.' : 'टीम विवरण उपलब्ध नहीं हो सके।'}
            </p>
            <p className="mt-1 text-sm text-stone-600">{error}</p>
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
          <p className="mt-8 rounded-2xl border border-[#C99A2E]/30 bg-[var(--chhath-card-bg)] p-5 text-center text-sm font-semibold text-[var(--chhath-text)]">
            {isEnglish
              ? 'No approved team profiles are published yet.'
              : 'अभी कोई स्वीकृत टीम परिचय प्रकाशित नहीं है।'}
          </p>
        )}

        {state === 'ready' && (
          <div className="mt-8 space-y-10">
            {/* Tier 1: Founder & CEO Executive Spotlight */}
            {tiers.spotlight && (
              <section aria-label={isEnglish ? 'Leadership Spotlight' : 'संस्थापक व नेतृत्व'}>
                <TierHeading
                  title={isEnglish ? 'Leadership' : 'संस्थापक व नेतृत्व'}
                  icon={<Crown className="h-3.5 w-3.5 text-[#C99A2E]" aria-hidden />}
                />
                <div className="mx-auto max-w-[300px] sm:max-w-2xl">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(tiers.spotlight)}
                    aria-label={
                      isEnglish
                        ? `View profile of ${tiers.spotlight.member.fullName}, ${tiers.spotlight.member.designation}`
                        : `${tiers.spotlight.member.fullName}, ${tiers.spotlight.member.designation} की प्रोफ़ाइल देखें`
                    }
                    className="group relative flex w-full cursor-pointer flex-col sm:flex-row overflow-hidden rounded-[1.85rem] border-[1.5px] border-[#C99A2E]/80 bg-[var(--chhath-card-bg)] text-center sm:text-left shadow-[0_18px_48px_rgba(201,154,46,0.20)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C85518] hover:shadow-[0_24px_60px_rgba(201,154,46,0.30)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99A2E] focus-visible:ring-offset-2"
                  >
                    {/* Subtle Corner Gold Sheen */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#F3DC9B]/20 blur-3xl"
                    />

                    {/* Portrait */}
                    <div className="relative aspect-[4/5] w-full sm:w-[245px] shrink-0 overflow-hidden bg-stone-100">
                      <img
                        src={TeamService.getPhotoUrl(tiers.spotlight.member)}
                        alt={
                          isEnglish
                            ? `Profile of ${tiers.spotlight.member.fullName}`
                            : `${tiers.spotlight.member.fullName} का प्रोफ़ाइल चित्र`
                        }
                        loading="eager"
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        onError={handleImageFallback}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent"
                      />
                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#F3DC9B]/60 bg-black/65 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F3DC9B] backdrop-blur-md shadow-xs">
                          <Crown className="h-3 w-3 text-[#F59E0B]" aria-hidden />
                          <span>{formatSlot(tiers.spotlight.slotNumber)}</span>
                        </span>
                      </div>
                    </div>

                    {/* Executive Spotlight Details */}
                    <div className="relative flex flex-1 flex-col items-center sm:items-start justify-center gap-2.5 border-t-[3px] sm:border-t-0 sm:border-l-[3px] border-[#E7C266] px-5 py-6 sm:px-8 sm:py-7">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C99A2E]/50 bg-[var(--theme-canvas)] px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--theme-secondary)]">
                        <Sparkles className="h-3 w-3 text-[#C99A2E]" aria-hidden />
                        <span>{isEnglish ? 'Executive Spotlight' : 'मुख्य मार्गदर्शक'}</span>
                      </span>

                      <h2 className="break-words text-2xl sm:text-[1.75rem] font-black tracking-tight text-[var(--chhath-text)] leading-tight">
                        {tiers.spotlight.member.fullName}
                      </h2>

                      <span
                        aria-hidden="true"
                        className="block h-[2.5px] w-16 rounded-full bg-gradient-to-r from-[#C99A2E] via-[#F3DC9B] to-transparent"
                      />

                      <p className="break-words text-sm sm:text-[15px] font-bold leading-snug text-[var(--theme-secondary)]">
                        {tiers.spotlight.member.designation}
                      </p>

                      {tiers.spotlight.member.biography && (
                        <p className="mt-1 break-words text-xs leading-relaxed text-stone-500 line-clamp-3">
                          {tiers.spotlight.member.biography}
                        </p>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className="text-[11px] font-semibold text-stone-500">
                          NEXTGEN DEVBHOOMI FOUNDATION
                        </span>
                      </div>

                      <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#C99A2E]/55 bg-[var(--theme-canvas)] px-3.5 py-1 text-[11px] font-bold text-[var(--chhath-text)] transition-colors group-hover:bg-[#E7C266] group-hover:text-[#171D38] group-hover:border-[#C99A2E]">
                        <span>{isEnglish ? 'View Profile' : 'प्रोफ़ाइल देखें'}</span>
                      </span>
                    </div>
                  </button>
                </div>
              </section>
            )}

            {/* Tier 2: Department Heads & Architects (#2–#5) */}
            {tiers.departmentHeads.length > 0 && (
              <section aria-label={isEnglish ? 'Core Leadership & Architects' : 'विभाग प्रमुख व आर्किटेक्ट'}>
                <TierHeading
                  title={isEnglish ? 'Department Heads & Architects' : 'विभाग प्रमुख व आर्किटेक्ट'}
                  icon={<Award className="h-3.5 w-3.5 text-[#C99A2E]" aria-hidden />}
                />
                <ul className="mx-auto grid list-none grid-cols-2 gap-4 p-0 sm:gap-5 lg:grid-cols-4">
                  {tiers.departmentHeads.map((item) => (
                    <MemberCard
                      key={item.member.id}
                      item={item}
                      isEnglish={isEnglish}
                      onSelect={setSelectedItem}
                    />
                  ))}
                </ul>
              </section>
            )}

            {/* Tier 3: Women Leadership & Specialists (#6–#8, exact sequential slots) */}
            {tiers.womenAndSpecialists.length > 0 && (
              <section aria-label={isEnglish ? 'Core Team & Specialists' : 'कोर टीम व विशेषज्ञ'}>
                <TierHeading
                  title={isEnglish ? 'Core Team & Specialists' : 'कोर टीम व विशेषज्ञ'}
                  icon={<Sparkles className="h-3.5 w-3.5 text-[#C99A2E]" aria-hidden />}
                />
                <ul className="mx-auto grid max-w-3xl list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 sm:gap-5">
                  {tiers.womenAndSpecialists.map((item) => (
                    <MemberCard
                      key={item.member.id}
                      item={item}
                      isEnglish={isEnglish}
                      onSelect={setSelectedItem}
                      compact={item.isVacant}
                    />
                  ))}
                </ul>
              </section>
            )}

            {/* Tier 4: Community Leads (#9–#12 & additional members) */}
            {tiers.communityLeads.length > 0 && (
              <section aria-label={isEnglish ? 'Community Leads' : 'कम्युनिटी लीड्स'}>
                <TierHeading
                  title={isEnglish ? 'Community Leads' : 'कम्युनिटी लीड्स'}
                  icon={<UsersRound className="h-3.5 w-3.5 text-[#C99A2E]" aria-hidden />}
                />
                <ul className="grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
                  {tiers.communityLeads.map((item) => (
                    <MemberCard
                      key={item.member.id}
                      item={item}
                      isEnglish={isEnglish}
                      onSelect={setSelectedItem}
                    />
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {/* Admin Shortcut Footer Card */}
        <section className="mt-10 rounded-2xl border border-[#C99A2E]/35 bg-[var(--chhath-card-bg)] p-4 shadow-xs sm:p-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--theme-canvas)] text-[#C85518]">
                <ShieldCheck className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-bold text-[var(--chhath-text)]">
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
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-110 active:scale-95 transition-all"
            >
              <span>{isEnglish ? 'Open Admin Panel' : 'एडमिन पैनल खोलें'}</span>
            </button>
          </div>
        </section>

        <BrandFooter className="mt-8 pb-2" language={language} />
      </main>

      {/* Profile Quick-View Modal */}
      {selectedItem && (
        <TeamProfileModal
          item={selectedItem}
          isEnglish={isEnglish}
          onClose={() => setSelectedItem(null)}
          onSupportSeva={() => navigate('donation')}
        />
      )}
    </div>
  );
};
