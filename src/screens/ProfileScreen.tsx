/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import { AuthService } from '../services/AuthService';
import { AppUserRole } from '../types';
import {
  Phone,
  Mail,
  Calendar,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Globe,
  ChevronRight,
  Pencil,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

export const ProfileScreen: React.FC = () => {
  const {
    currentUser,
    setCurrentUser,
    logoutUser,
    navigate,
    language,
    setLanguage,
  } = useApp();
  const isEnglish = language === 'en';

  const [editMode, setEditMode] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>(currentUser?.fullName || '');
  const [email, setEmail] = useState<string>(currentUser?.email || '');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  useEffect(() => {
    setFullName(currentUser?.fullName || '');
    setEmail(currentUser?.email || '');
    setAvatarFailed(false);
  }, [currentUser?.id, currentUser?.fullName, currentUser?.email, currentUser?.profilePhoto]);

  const openEditMode = () => {
    setFullName(currentUser?.fullName || '');
    setEmail(currentUser?.email || '');
    setErrorToast(null);
    setEditMode(true);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[var(--chhath-page)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col font-['Noto_Sans_Devanagari','Inter',sans-serif]">
        <TopBar title={isEnglish ? 'User Profile' : 'उपयोगकर्ता प्रोफ़ाइल'} showBack />
        <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-[var(--chhath-card-bg)] border border-[var(--chhath-card-border)] text-[var(--chhath-text-muted)] flex items-center justify-center text-2xl shadow-xs">
            👤
          </div>
          <h2 className="text-lg font-black text-[var(--chhath-text)]">
            {isEnglish ? 'You are not logged in' : 'आप वर्तमान में लॉगिन नहीं हैं'}
          </h2>
          <p className="text-xs text-[var(--chhath-text-muted)] max-w-xs">
            {isEnglish
              ? 'Please log in to view your profile, edit your name, volunteer duties, or family safety settings.'
              : 'अपनी प्रोफ़ाइल देखने, नाम संपादित करने, स्वयंसेवक कार्यों अथवा परिवार सुरक्षा हेतु कृपया लॉगिन करें।'}
          </p>
          <button
            onClick={() => navigate('login')}
            className="px-6 py-3 bg-[#E7C266] hover:brightness-105 text-[#171D38] font-black rounded-2xl shadow-sm text-sm transition-all"
          >
            {isEnglish ? 'Log In' : 'लॉगिन करें'}
          </button>
        </main>
      </div>
    );
  }

  const isOnlineVerified = currentUser.authMode === 'online' && Boolean(currentUser.token);
  const hasMobile = Boolean(currentUser.mobileNumber && currentUser.mobileNumber.trim());
  const hasEmail = Boolean(currentUser.email && currentUser.email.trim());

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorToast(null);
    setSuccessToast(null);
    setIsSaving(true);
    try {
      const result = await AuthService.saveProfileChanges({
        fullName,
        email: isOnlineVerified ? undefined : email,
        preferredLanguage: language,
      });
      if (!result.success || !result.user) {
        setErrorToast(
          result.error ||
            (isEnglish ? 'Could not update profile.' : 'प्रोफ़ाइल अपडेट नहीं हो सकी।')
        );
        return;
      }
      setCurrentUser(result.user);
      setEditMode(false);
      setSuccessToast(
        result.syncedToServer
          ? isEnglish
            ? 'Profile updated and saved to your account.'
            : 'प्रोफ़ाइल अपडेट होकर आपके खाते में सहेज दी गई है।'
          : isEnglish
            ? 'Profile updated on this device (Guest mode).'
            : 'प्रोफ़ाइल इस डिवाइस पर अपडेट हो गई (अतिथि मोड)।'
      );
      window.setTimeout(() => setSuccessToast(null), 3500);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logoutUser('splash');
  };

  const getRoleBadge = (role: AppUserRole) => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'ADMIN':
        return { label: isEnglish ? 'Administrator' : 'मुख्य व्यवस्थापक', color: 'bg-rose-100 text-rose-800 border-rose-300' };
      case 'VOLUNTEER':
        return { label: isEnglish ? 'Verified Volunteer' : 'अधिकृत स्वयंसेवक', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
      case 'CONTENT_ADMIN':
        return { label: isEnglish ? 'Content Admin' : 'कंटेंट व्यवस्थापक', color: 'bg-blue-100 text-blue-800 border-blue-300' };
      case 'VOLUNTEER_ADMIN':
        return { label: isEnglish ? 'Volunteer Lead' : 'स्वयंसेवक प्रमुख', color: 'bg-purple-100 text-purple-800 border-purple-300' };
      default:
        return { label: isEnglish ? 'Pilgrim / User' : 'श्रद्धालु', color: 'bg-amber-100 text-amber-900 border-amber-300' };
    }
  };

  const roleInfo = getRoleBadge(currentUser.role);
  const avatarLetter = (currentUser.fullName || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[var(--chhath-page)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      <TopBar title={isEnglish ? 'My Profile' : 'मेरी प्रोफ़ाइल'} showBack />

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 space-y-4">
        {/* Toasts */}
        {successToast && (
          <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3 text-xs font-bold text-emerald-900 flex items-center gap-2 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {errorToast && (
          <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-3 text-xs font-bold text-rose-900 flex items-center gap-2 shadow-xs">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorToast}</span>
          </div>
        )}

        {/* User Card Header */}
        <div
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="text-white rounded-3xl p-5 border-2 shadow-xl space-y-4"
        >
          <div className="flex items-center gap-4">
            {currentUser.profilePhoto && !avatarFailed ? (
              <img
                src={currentUser.profilePhoto}
                alt={currentUser.fullName}
                onError={() => setAvatarFailed(true)}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#E7C266] shrink-0 shadow-md bg-white/10"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#E7C266] text-[#171D38] font-black text-2xl flex items-center justify-center shrink-0 shadow-md">
                {avatarLetter}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-black text-white truncate">{currentUser.fullName}</h2>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${roleInfo.color}`}>
                  {roleInfo.label}
                </span>
              </div>

              {hasMobile && (
                <p className="text-xs text-[#F3DC9B] font-bold flex items-center gap-1.5 mt-1">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>+91 {currentUser.mobileNumber}</span>
                </p>
              )}

              {hasEmail && (
                <p className="text-xs text-white/90 font-semibold flex items-center gap-1.5 mt-0.5 truncate">
                  <Mail className="w-3.5 h-3.5 shrink-0 text-[#F3DC9B]" />
                  <span className="truncate">{currentUser.email}</span>
                </p>
              )}

              <p className="text-[11px] text-white/70 flex items-center gap-1 mt-1">
                <Calendar className="w-3 h-3 shrink-0" />
                <span>
                  {isEnglish ? 'Joined: ' : 'पंजीकृत: '}
                  {new Date(currentUser.createdAt).toLocaleDateString(isEnglish ? 'en-IN' : 'hi-IN')}
                </span>
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-white/90">
              {isOnlineVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isEnglish ? 'Verified Account' : 'सत्यापित खाता'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-300/50 px-2.5 py-1 text-[11px] font-bold text-amber-100">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{isEnglish ? 'Local Guest (This Device)' : 'स्थानीय अतिथि (इसी डिवाइस पर)'}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => (editMode ? setEditMode(false) : openEditMode())}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E7C266] hover:brightness-105 text-[#171D38] px-3.5 py-1.5 text-xs font-black shadow-sm transition-all"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>
                {editMode
                  ? isEnglish ? 'Close Edit' : 'संपादन बंद करें'
                  : isEnglish ? 'Edit Profile' : 'प्रोफ़ाइल एडिट करें'}
              </span>
            </button>
          </div>
        </div>

        {/* Edit Profile Form */}
        {editMode && (
          <div
            style={{ background: 'var(--chhath-card-bg)', borderColor: 'var(--chhath-card-border)' }}
            className="border-2 rounded-3xl p-5 shadow-md space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-[var(--chhath-text)] text-sm sm:text-base flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[var(--chhath-sunrise-saffron)]" />
                <span>{isEnglish ? 'Edit Profile Details' : 'प्रोफ़ाइल विवरण एडिट करें'}</span>
              </h3>
              <span className="text-[10px] font-bold text-[var(--chhath-text-muted)]">
                {isOnlineVerified
                  ? isEnglish ? 'Saves to server' : 'सर्वर पर सहेजा जाएगा'
                  : isEnglish ? 'Saves on this device' : 'इसी डिवाइस पर सहेजा जाएगा'}
              </span>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-[var(--chhath-text)] block mb-1">
                  {isEnglish ? 'Full Name *' : 'पूरा नाम *'}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  minLength={2}
                  maxLength={120}
                  placeholder={isEnglish ? 'Enter your full name' : 'अपना पूरा नाम लिखें'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--chhath-card-border)] bg-[var(--chhath-page)] font-bold text-[var(--chhath-text)] focus:outline-none focus:ring-2 focus:ring-[#E7C266]"
                  required
                />
              </div>

              {hasMobile && (
                <div>
                  <label className="text-xs font-bold text-[var(--chhath-text-secondary)] flex items-center gap-1 mb-1">
                    <Lock className="w-3 h-3" />
                    <span>{isEnglish ? 'Mobile Number' : 'मोबाइल नंबर'}</span>
                  </label>
                  <input
                    type="text"
                    value={`+91 ${currentUser.mobileNumber}`}
                    readOnly
                    disabled
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--chhath-card-border)] bg-black/5 font-bold text-[var(--chhath-text-muted)] cursor-not-allowed"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-[var(--chhath-text-secondary)] flex items-center gap-1 mb-1">
                  {isOnlineVerified && <Lock className="w-3 h-3" />}
                  <span>
                    {isOnlineVerified
                      ? isEnglish ? 'Account Email (Verified / Locked)' : 'खाता ईमेल (सुरक्षित / अपरिवर्तनीय)'
                      : isEnglish ? 'Email (optional)' : 'ईमेल (वैकल्पिक)'}
                  </span>
                </label>
                <input
                  type="email"
                  value={isOnlineVerified ? currentUser.email || '' : email}
                  onChange={(e) => setEmail(e.target.value)}
                  readOnly={isOnlineVerified}
                  disabled={isOnlineVerified}
                  placeholder={
                    isOnlineVerified
                      ? isEnglish ? 'Not linked' : 'लिंक नहीं है'
                      : 'name@example.com'
                  }
                  className={`w-full px-3.5 py-2.5 rounded-xl border border-[var(--chhath-card-border)] font-bold ${
                    isOnlineVerified
                      ? 'bg-black/5 text-[var(--chhath-text-muted)] cursor-not-allowed'
                      : 'bg-[var(--chhath-page)] text-[var(--chhath-text)] focus:outline-none focus:ring-2 focus:ring-[#E7C266]'
                  }`}
                />
              </div>

              <div className="pt-1 flex gap-2">
                <button
                  type="submit"
                  disabled={isSaving || fullName.trim().length < 2}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black rounded-xl text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isEnglish ? 'Save Changes' : 'परिवर्तन सहेजें'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditMode(false);
                    setErrorToast(null);
                  }}
                  className="px-4 py-2.5 border border-[var(--chhath-card-border)] bg-[var(--chhath-page)] text-[var(--chhath-text)] font-bold rounded-xl text-xs sm:text-sm"
                >
                  {isEnglish ? 'Cancel' : 'रद्द करें'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Role Quick Links */}
        <div
          style={{ background: 'var(--chhath-card-bg)', borderColor: 'var(--chhath-card-border)' }}
          className="border-2 rounded-3xl p-4 shadow-xs space-y-2.5"
        >
          <h4 className="text-xs font-black text-[var(--chhath-text-muted)] uppercase tracking-wider">
            {isEnglish ? 'Quick Access & Preferences' : 'त्वरित पहुंच व सेटिंग्स'}
          </h4>

          {/* Language Preference */}
          <div className="w-full flex items-center justify-between p-3 bg-[var(--chhath-page)] rounded-2xl border border-[var(--chhath-card-border)]">
            <div className="flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-[var(--chhath-sunrise-saffron)] shrink-0" />
              <div>
                <span className="block text-xs font-black text-[var(--chhath-text)]">
                  {isEnglish ? 'App Language' : 'ऐप की भाषा'}
                </span>
                <span className="block text-[11px] text-[var(--chhath-text-muted)]">
                  {isEnglish ? 'Switch between Hindi & English' : 'हिन्दी और अंग्रेज़ी के बीच बदलें'}
                </span>
              </div>
            </div>
            <div className="flex gap-1 bg-black/5 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                  language === 'hi'
                    ? 'bg-[#E7C266] text-[#171D38] shadow-xs'
                    : 'text-[var(--chhath-text-muted)]'
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                  language === 'en'
                    ? 'bg-[#E7C266] text-[#171D38] shadow-xs'
                    : 'text-[var(--chhath-text-muted)]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {currentUser.role === 'VOLUNTEER' && (
            <button
              onClick={() => navigate('volunteer-mode')}
              className="w-full flex items-center justify-between p-3 bg-emerald-50 hover:bg-emerald-100 rounded-2xl text-left border border-emerald-200"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🙋</span>
                <div>
                  <span className="block text-xs font-black text-emerald-950">
                    {isEnglish ? 'Volunteer Mode' : 'स्वयंसेवक मोड'}
                  </span>
                  <span className="block text-[11px] text-emerald-800">
                    {isEnglish ? 'View assigned help requests & duties' : 'असाइन की गई सहायता अनुरोध व ड्यूटी देखें'}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-700" />
            </button>
          )}

          {(currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN') && (
            <button
              onClick={() => navigate('admin-dashboard')}
              className="w-full flex items-center justify-between p-3 bg-rose-50 hover:bg-rose-100 rounded-2xl text-left border border-rose-200"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xl">📊</span>
                <div>
                  <span className="block text-xs font-black text-rose-950">
                    {isEnglish ? 'Admin Portal' : 'एडमिन डैशबोर्ड'}
                  </span>
                  <span className="block text-[11px] text-rose-800">
                    {isEnglish ? 'Mela control room & full management' : 'मेला नियंत्रण कक्ष व संपूर्ण प्रबंधन'}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-rose-700" />
            </button>
          )}

          <button
            onClick={() => navigate('family')}
            className="w-full flex items-center justify-between p-3 bg-[var(--chhath-page)] hover:brightness-95 rounded-2xl text-left border border-[var(--chhath-card-border)] transition-all"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-xl">👨‍👩‍👧</span>
              <div>
                <span className="block text-xs font-black text-[var(--chhath-text)]">
                  {isEnglish ? 'Family Safety & Meeting Point' : 'परिवार सुरक्षा व मिलन बिंदु'}
                </span>
                <span className="block text-[11px] text-[var(--chhath-text-muted)]">
                  {isEnglish ? 'Safe coordination with family members' : 'परिवार के सदस्यों के साथ सुरक्षित समन्वय'}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--chhath-text-muted)]" />
          </button>
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="w-full py-3.5 bg-[var(--chhath-card-bg)] hover:bg-rose-50 border-2 border-[var(--chhath-card-border)] hover:border-rose-300 text-[var(--chhath-text)] hover:text-rose-700 font-black rounded-2xl flex items-center justify-center gap-2 text-sm transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{isEnglish ? 'Log Out' : 'खाते से लॉगआउट करें'}</span>
        </button>
      </main>
    </div>
  );
};
