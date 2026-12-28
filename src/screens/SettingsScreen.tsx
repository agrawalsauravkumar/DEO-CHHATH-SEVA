import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import {
  Type,
  Accessibility,
  Globe,
  HardDrive,
  CheckCircle,
  Palette,
  SunMoon,
  Moon,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { LanguageCode } from '../types';
import { isLanguageAvailable } from '../utils/languageSupport';
import {
  APP_THEME_OPTIONS,
  AppThemeId,
  resolvePraharTheme,
} from '../config/festivalConfig';
import {
  FestivalConfigService,
  getUserThemePreference,
  resolveEffectiveTheme,
  setUserThemePreference,
  USER_THEME_UPDATED_EVENT,
  UserThemePreference,
} from '../services/FestivalConfigService';

const languageOptions: { code: LanguageCode; label: string }[] = [
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'bho', label: 'भोजपुरी (Bhojpuri)' },
  { code: 'mag', label: 'मगही (Magahi)' },
  { code: 'en', label: 'English' },
];

export const SettingsScreen: React.FC = () => {
  const {
    seniorMode,
    toggleSeniorMode,
    fontSize,
    setFontSize,
    language,
    setLanguage,
    offlineMapDownloaded,
    navigate,
    currentUser,
    isAuthenticated,
  } = useApp();
  const isEnglish = language === 'en';
  const [themePref, setThemePref] = useState<UserThemePreference>(() => getUserThemePreference());

  useEffect(() => {
    const syncPref = () => setThemePref(getUserThemePreference());
    window.addEventListener(USER_THEME_UPDATED_EVENT, syncPref);
    return () => window.removeEventListener(USER_THEME_UPDATED_EVENT, syncPref);
  }, []);

  const officialConfig = FestivalConfigService.getConfig();
  const activeThemeId: AppThemeId = resolveEffectiveTheme(officialConfig, themePref);
  const activeThemeMeta = APP_THEME_OPTIONS.find((t) => t.id === activeThemeId) || APP_THEME_OPTIONS[0];
  const currentPraharMeta = APP_THEME_OPTIONS.find((t) => t.id === resolvePraharTheme()) || APP_THEME_OPTIONS[0];

  const handleSelectThemePref = (pref: UserThemePreference) => {
    setUserThemePreference(pref);
    setThemePref(pref);
  };

  return (
    <div className="min-h-screen bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col">
      <TopBar title={isEnglish ? 'App Settings' : 'ऐप सेटिंग्स'} showBack />

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 space-y-4">
        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-lg shrink-0">
                {isAuthenticated ? '👤' : '🔑'}
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-stone-900 truncate">
                  {isAuthenticated
                    ? currentUser?.fullName
                    : isEnglish ? 'User Account' : 'उपयोगकर्ता खाता'}
                </h4>
                <p className="text-xs text-stone-500">
                  {isAuthenticated
                    ? `+91 ${currentUser?.mobileNumber} • ${isEnglish ? 'Role' : 'भूमिका'}: ${currentUser?.role}`
                    : isEnglish ? 'Not logged in. Sign in safely with OTP.' : 'लॉगिन नहीं हैं। ओटीपी द्वारा सुरक्षित प्रवेश करें।'}
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate(isAuthenticated ? 'profile' : 'login')}
              className="px-3.5 py-1.5 bg-gradient-to-r from-[#C85518] to-[#A93F0B] hover:brightness-110 text-white font-bold rounded-xl text-xs transition-colors shadow-xs shrink-0"
            >
              {isAuthenticated
                ? isEnglish ? 'View Profile' : 'प्रोफ़ाइल देखें'
                : isEnglish ? 'Log In' : 'लॉगिन करें'}
            </button>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Type className="w-5 h-5 text-[#C85518]" />
            <h3 className="text-base font-bold text-stone-900">
              {isEnglish ? 'Text Size' : 'अक्षर का आकार'}
            </h3>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setFontSize('normal')}
              className={`min-h-[44px] rounded-xl text-xs font-bold border transition-all ${
                fontSize === 'normal'
                  ? 'bg-[#C85518] text-white border-[#A93F0B]'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {isEnglish ? 'Normal' : 'सामान्य'}
            </button>
            <button
              onClick={() => setFontSize('large')}
              className={`min-h-[44px] rounded-xl text-sm font-bold border transition-all ${
                fontSize === 'large'
                  ? 'bg-[#C85518] text-white border-[#A93F0B]'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {isEnglish ? 'Large' : 'बड़ा'}
            </button>
            <button
              onClick={() => setFontSize('xlarge')}
              className={`min-h-[44px] rounded-xl text-base font-bold border transition-all ${
                fontSize === 'xlarge'
                  ? 'bg-[#C85518] text-white border-[#A93F0B]'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {isEnglish ? 'Extra Large' : 'बहुत बड़ा'}
            </button>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Accessibility className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-stone-900">
                {isEnglish ? 'Senior & Accessibility Mode' : 'वरिष्ठ नागरिक एवं दिव्यांग मोड'}
              </h4>
              <p className="text-xs text-stone-500">
                {isEnglish ? 'Extra-large buttons and high contrast' : 'अतिरिक्त बड़े बटन और उच्च कंट्रास्ट'}
              </p>
            </div>
          </div>

          <button
            onClick={toggleSeniorMode}
            className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none ${
              seniorMode ? 'bg-[#C85518]' : 'bg-stone-300'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full bg-white shadow-md block transition-transform transform ${
                seniorMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#C85518]" />
            <h3 className="text-base font-bold text-stone-900">
              {isEnglish ? 'Language' : 'भाषा चुनें'}
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {languageOptions.map((l) => {
              const available = isLanguageAvailable(l.code);
              return (
                <button
                  key={l.code}
                  type="button"
                  disabled={!available}
                  aria-label={available ? l.label : `${l.label}, ${isEnglish ? 'coming soon' : 'जल्द उपलब्ध'}`}
                  onClick={() => {
                    if (available) setLanguage(l.code);
                  }}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border text-left flex items-center justify-between transition-all ${
                    language === l.code
                      ? 'bg-[var(--theme-canvas)] border-[var(--theme-secondary)] text-[var(--chhath-text)]'
                      : available
                        ? 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                        : 'bg-stone-100 border-stone-200 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  <span>
                    {l.label}
                    {available ? '' : isEnglish ? ' · Soon' : ' · जल्द उपलब्ध'}
                  </span>
                  {language === l.code && <CheckCircle className="w-4 h-4 text-[#C85518]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Personal Live Theme Picker */}
        <section className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-[var(--theme-secondary)] shrink-0" />
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  {isEnglish ? 'App Theme & Night Mode' : 'रंग थीम व डार्क मोड'}
                </h3>
                <p className="text-[11px] text-stone-500">
                  {isEnglish
                    ? 'Personalize your look on this device. Saved instantly.'
                    : 'अपनी पसंद की थीम चुनें — केवल आपके डिवाइस पर तुरंत लागू होगी।'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border border-amber-300 bg-amber-50 text-amber-900">
              {activeThemeMeta.isDark ? <Moon className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
              {isEnglish ? activeThemeMeta.nameEn : activeThemeMeta.nameHi}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSelectThemePref('official')}
              className={`min-h-[46px] px-3 py-2 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all ${
                themePref === 'official'
                  ? 'border-[var(--theme-secondary)] bg-[var(--theme-canvas)] ring-2 ring-[var(--theme-accent)]/50'
                  : 'border-stone-200 bg-stone-50 hover:bg-stone-100'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-stone-900">
                  {isEnglish ? 'Official Default Theme' : 'आधिकारिक थीम (Default)'}
                </div>
                <div className="text-[10px] text-stone-500 truncate">
                  {isEnglish ? 'Recommended by temple seva committee' : 'संस्था द्वारा निर्धारित मुख्य रंग रूप'}
                </div>
              </div>
              {themePref === 'official' && (
                <CheckCircle className="w-4 h-4 text-[var(--theme-secondary)] shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectThemePref('auto')}
              className={`min-h-[46px] px-3 py-2 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all ${
                themePref === 'auto'
                  ? 'border-[var(--theme-secondary)] bg-[var(--theme-canvas)] ring-2 ring-[var(--theme-accent)]/50'
                  : 'border-stone-200 bg-stone-50 hover:bg-stone-100'
              }`}
            >
              <div className="min-w-0 flex items-center gap-2">
                <SunMoon className="w-4 h-4 text-[var(--theme-secondary)] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-stone-900">
                    {isEnglish ? 'Auto by Time (4-Prahar)' : 'ऑटो प्रहर (दिन → रात डार्क)'}
                  </div>
                  <div className="text-[10px] text-stone-500 truncate">
                    {isEnglish
                      ? `Now: ${currentPraharMeta.nameEn}`
                      : `अभी: ${currentPraharMeta.nameHi}`}
                  </div>
                </div>
              </div>
              {themePref === 'auto' && (
                <CheckCircle className="w-4 h-4 text-[var(--theme-secondary)] shrink-0" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {APP_THEME_OPTIONS.map((theme) => {
              const isSelected = themePref === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelectThemePref(theme.id)}
                  className={`p-3 rounded-2xl border-2 text-left transition-all space-y-2 ${
                    isSelected
                      ? 'border-[var(--theme-secondary)] bg-[var(--theme-canvas)] shadow-sm ring-2 ring-[var(--theme-accent)]/60'
                      : 'border-stone-200 bg-stone-50 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-5 h-5 rounded-full border border-black/15 shadow-xs"
                      style={{ background: theme.primary }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-black/15 shadow-xs"
                      style={{ background: theme.secondary }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-black/15 shadow-xs"
                      style={{ background: theme.accent }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-stone-400/50 shadow-xs"
                      style={{ background: theme.canvas }}
                    />
                    {theme.isDark && (
                      <span className="ml-1 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold bg-[#0C0F1D] text-[#F3DC9B] border border-[#F3DC9B]/40">
                        <Moon className="w-2.5 h-2.5" />
                        {isEnglish ? 'Dark' : 'डार्क'}
                      </span>
                    )}
                    {isSelected && (
                      <CheckCircle className="w-4 h-4 text-[var(--theme-secondary)] ml-auto shrink-0" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-stone-900">
                      {isEnglish ? theme.nameEn : theme.nameHi}
                    </div>
                    <div className="text-[10px] text-stone-500 leading-snug">
                      {isEnglish ? theme.descriptionEn : theme.descriptionHi}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 text-[10px] text-stone-500">
            <span>
              {isEnglish
                ? '4-Prahar: 05–12 Usha • 12–16:30 Sandstone • 16:30–20 Sandhya • 20–05 Ratra Dark'
                : '4-प्रहर: 05–12 उषा • 12–16:30 पाषाण • 16:30–20 संध्या • 20–05 रात्रि डार्क'}
            </span>
            {themePref !== 'official' && (
              <button
                type="button"
                onClick={() => handleSelectThemePref('official')}
                className="inline-flex items-center gap-1 font-bold text-[var(--theme-secondary)] hover:underline shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                {isEnglish ? 'Reset to Official' : 'डिफ़ॉल्ट पर रीसेट'}
              </button>
            )}
          </div>
        </section>

        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-[#C85518]" />
              <h3 className="text-base font-bold text-stone-900">
                {isEnglish ? 'Offline Data Status' : 'ऑफ़लाइन डेटा स्थिति'}
              </h3>
            </div>
            <span className="text-xs text-stone-500">
              {offlineMapDownloaded
                ? isEnglish ? 'Map pack active' : 'मैप पैकेज सक्रिय'
                : isEnglish ? 'Online tiles required' : 'ऑनलाइन टाइल आवश्यक'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('offline-map')}
              className="flex-1 min-h-[42px] bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl"
            >
              {isEnglish ? 'Open Offline Map Manager' : 'ऑफ़लाइन मैप स्क्रीन देखें'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('privacy-policy')}
          className="w-full bg-white border border-stone-200 rounded-2xl p-4 shadow-xs flex items-center justify-between gap-3 text-left hover:border-[var(--theme-secondary)] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-stone-900">
                {isEnglish ? 'Privacy Policy & Data Safety' : 'गोपनीयता नीति व डेटा सुरक्षा'}
              </h4>
              <p className="text-xs text-stone-500 truncate">
                {isEnglish
                  ? 'How your GPS, account & donation data stay protected'
                  : 'GPS, खाता व दान जानकारी की सुरक्षा व हटाने की प्रक्रिया'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
        </button>

        <div className="text-center text-xs text-stone-500 pt-3 space-y-3">
          <div className="space-y-1">
            <p className="font-bold text-stone-700">
              {isEnglish ? 'DEO CHHATH SEVA • v1.5.0 (2027)' : 'DEO CHHATH SEVA • v1.5.0 (मेला 2027)'}
            </p>
            <p className="font-bold text-[#C85518]">NEXTGEN DEVBHOOMI FOUNDATION</p>
            <p className="text-[11px] text-stone-400">
              {isEnglish ? 'Navigation • Assistance • Service' : '“रास्ता भी • सहायता भी • सेवा भी”'}
            </p>
          </div>

          <details className="text-left bg-stone-100 rounded-xl p-3 border border-stone-200">
            <summary className="text-[11px] font-bold text-stone-600 cursor-pointer select-none">
              {isEnglish ? '📍 GPS & Offline Information' : '📍 जीपीएस और ऑफ़लाइन जानकारी'}
            </summary>
            <div className="mt-2 space-y-2 text-xs text-stone-600 pt-1 border-t border-stone-200">
              <p className="text-[11px]">
                {isEnglish
                  ? 'GPS uses your device geolocation independently of internet connectivity.'
                  : 'जीपीएस केवल ब्राउज़र Geolocation API से डिवाइस पर अनुरोध किया जाता है। स्थान प्राप्त होना इंटरनेट स्थिति से अलग है।'}
              </p>
              <p className="text-[11px]">
                {isEnglish
                  ? 'Saved verified landmarks remain accessible offline; live tiles require internet.'
                  : 'सहेजे गए सत्यापित स्थान ऑफ़लाइन उपलब्ध रहते हैं; लाइव मैप टाइलों के लिए इंटरनेट आवश्यक है।'}
              </p>
            </div>
          </details>
        </div>
      </main>
    </div>
  );
};
