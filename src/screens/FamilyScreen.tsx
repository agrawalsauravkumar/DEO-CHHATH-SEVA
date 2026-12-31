/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Edit3,
  HeartPulse,
  Info,
  MapPin,
  Navigation,
  Phone,
  Share2,
  Shield,
  Shirt,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import {
  FamilyEmergencyBackup,
  FamilyMeetingPoint,
  FamilyService,
} from '../services/FamilyService';
import type { FamilyGroupMember, LocationItem } from '../types';

const RELATION_OPTIONS = [
  { value: 'माता', labelHi: 'माता', labelEn: 'Mother' },
  { value: 'पिता', labelHi: 'पिता', labelEn: 'Father' },
  { value: 'पत्नी', labelHi: 'पत्नी', labelEn: 'Wife' },
  { value: 'पति', labelHi: 'पति', labelEn: 'Husband' },
  { value: 'बेटा', labelHi: 'बेटा', labelEn: 'Son' },
  { value: 'बेटी', labelHi: 'बेटी', labelEn: 'Daughter' },
  { value: 'दादा/दादी', labelHi: 'दादा / दादी', labelEn: 'Grandparent' },
  { value: 'भाई/बहन', labelHi: 'भाई / बहन', labelEn: 'Sibling' },
  { value: 'रिश्तेदार', labelHi: 'रिश्तेदार', labelEn: 'Relative' },
  { value: 'मित्र', labelHi: 'मित्र', labelEn: 'Friend' },
  { value: 'अन्य', labelHi: 'अन्य', labelEn: 'Other' },
];

const MEETING_POINTS: Array<Omit<FamilyMeetingPoint, 'note'>> = [
  {
    id: 'deo-sun-temple',
    nameHi: 'देव सूर्य मंदिर (मुख्य द्वार)',
    nameEn: 'Deo Sun Temple (Main Gate)',
    latitude: 24.65871,
    longitude: 84.436984,
  },
  {
    id: 'surya-kund-ghat',
    nameHi: 'सूर्य कुंड घाट (मुख्य अर्घ्य)',
    nameEn: 'Surya Kund Main Ghat',
    latitude: 24.6538,
    longitude: 84.4375,
  },
  {
    id: 'rudra-kund-ghat',
    nameHi: 'रुद्र कुंड घाट',
    nameEn: 'Rudra Kund Ghat',
    latitude: 24.6525,
    longitude: 84.4358,
  },
  {
    id: 'parking-p1',
    nameHi: 'पार्किंग P1 (राजा जगन्नाथ स्कूल)',
    nameEn: 'Parking P1 (Raja Jagannath School)',
    latitude: 24.6508,
    longitude: 84.4325,
  },
  {
    id: 'chc-hospital-deo',
    nameHi: 'सरकारी अस्पताल (CHC Deo)',
    nameEn: 'CHC Hospital Deo',
    latitude: 24.661068,
    longitude: 84.432698,
  },
];

async function compressPhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('फोटो पढ़ी नहीं जा सकी।'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('अमान्य इमेज फ़ाइल।'));
      img.onload = () => {
        const maxDim = 280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('फोटो प्रोसेस नहीं हो सकी।'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function getAgeBadge(age: number | undefined, isEn: boolean) {
  if (typeof age !== 'number' || !Number.isFinite(age)) return null;
  if (age <= 12) {
    return {
      text: isEn ? `Child • ${age} yrs` : `बच्चा • ${age} वर्ष`,
      cls: 'bg-amber-100 text-amber-900 border-amber-300',
    };
  }
  if (age >= 60) {
    return {
      text: isEn ? `Senior • ${age} yrs` : `वरिष्ठ • ${age} वर्ष`,
      cls: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    };
  }
  return {
    text: isEn ? `${age} yrs` : `${age} वर्ष`,
    cls: 'bg-stone-100 text-stone-700 border-stone-200',
  };
}

export const FamilyScreen: React.FC = () => {
  const { navigate, startNavigation, language, currentUser } = useApp();
  const isEn = language === 'en';

  const [members, setMembers] = useState<FamilyGroupMember[]>(() =>
    FamilyService.getFamilyCardMembers()
  );
  const [meetingPoint, setMeetingPoint] = useState<FamilyMeetingPoint | null>(() =>
    FamilyService.getMeetingPoint()
  );
  const [backupContact, setBackupContact] = useState<FamilyEmergencyBackup | null>(() =>
    FamilyService.getEmergencyBackupContact()
  );

  // Add/Edit Member Modal
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [relationInput, setRelationInput] = useState('माता');
  const [ageInput, setAgeInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [clothingInput, setClothingInput] = useState('');
  const [medicalInput, setMedicalInput] = useState('');
  const [photoInput, setPhotoInput] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Meeting Point editor
  const [selectedPointId, setSelectedPointId] = useState<string>(
    () => meetingPoint?.id || MEETING_POINTS[0].id
  );
  const [meetingNote, setMeetingNote] = useState<string>(() => meetingPoint?.note || '');
  const [showMeetingEditor, setShowMeetingEditor] = useState(false);

  // Backup contact editor
  const [backupName, setBackupName] = useState<string>(() => backupContact?.name || '');
  const [backupPhone, setBackupPhone] = useState<string>(() => backupContact?.phone || '');
  const [showBackupEditor, setShowBackupEditor] = useState(false);

  // Delete confirmation & toast
  const [deleteTarget, setDeleteTarget] = useState<FamilyGroupMember | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const refreshAll = () => {
    setMembers(FamilyService.getFamilyCardMembers());
    setMeetingPoint(FamilyService.getMeetingPoint());
    setBackupContact(FamilyService.getEmergencyBackupContact());
  };

  const openAddModal = () => {
    setEditingId(null);
    setNameInput('');
    setRelationInput('माता');
    setAgeInput('');
    setPhoneInput('');
    setClothingInput('');
    setMedicalInput('');
    setPhotoInput(undefined);
    setFormError(null);
    setShowMemberModal(true);
  };

  const openEditModal = (m: FamilyGroupMember) => {
    setEditingId(m.id);
    setNameInput(m.name);
    setRelationInput(m.relationship || 'अन्य');
    setAgeInput(m.age ? String(m.age) : '');
    setPhoneInput(m.phone || '');
    setClothingInput(m.clothing || '');
    setMedicalInput(m.medicalNote || '');
    setPhotoInput(m.photoDataUrl);
    setFormError(null);
    setShowMemberModal(true);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError(isEn ? 'Please select a valid image file.' : 'कृपया सही फोटो चुनें।');
      return;
    }
    try {
      const compressed = await compressPhotoToDataUrl(file);
      setPhotoInput(compressed);
      setFormError(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'फोटो अपलोड विफल रही।');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const parsedAge = ageInput.trim() ? Number(ageInput.trim()) : undefined;
      if (ageInput.trim() && (!Number.isFinite(parsedAge) || parsedAge! < 1 || parsedAge! > 120)) {
        setFormError(isEn ? 'Please enter a valid age (1–120).' : 'कृपया सही उम्र (1–120) दर्ज करें।');
        return;
      }
      FamilyService.saveFamilyCardMember({
        id: editingId || undefined,
        name: nameInput,
        relationship: relationInput,
        age: parsedAge,
        phone: phoneInput,
        clothing: clothingInput,
        medicalNote: medicalInput,
        photoDataUrl: photoInput,
      });
      refreshAll();
      setShowMemberModal(false);
      showToast(
        editingId
          ? isEn
            ? 'Member details updated.'
            : 'सदस्य की जानकारी अपडेट हो गई।'
          : isEn
            ? 'Family member added to your card!'
            : 'नया सदस्य परिवार कार्ड में जुड़ गया!'
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'सहेजने में समस्या हुई।');
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    FamilyService.deleteFamilyCardMember(deleteTarget.id);
    setDeleteTarget(null);
    refreshAll();
    showToast(isEn ? 'Member removed.' : 'सदस्य को हटा दिया गया।');
  };

  const handleSaveMeetingPoint = () => {
    const base = MEETING_POINTS.find((p) => p.id === selectedPointId) || MEETING_POINTS[0];
    const point: FamilyMeetingPoint = { ...base, note: meetingNote.trim().slice(0, 120) || undefined };
    FamilyService.saveMeetingPoint(point);
    setMeetingPoint(point);
    setShowMeetingEditor(false);
    showToast(isEn ? 'Meeting point saved!' : 'तय मिलन बिंदु सहेजा गया!');
  };

  const handleNavigateToMeetingPoint = () => {
    if (!meetingPoint) return;
    const item: LocationItem = {
      id: `meeting_${meetingPoint.id}`,
      name: meetingPoint.nameHi,
      nameEn: meetingPoint.nameEn,
      category: 'other',
      latitude: meetingPoint.latitude,
      longitude: meetingPoint.longitude,
      distance: '—',
      walkingTime: '—',
      description: meetingPoint.note || (isEn ? 'Family Meeting Point' : 'परिवार का तय मिलन बिंदु'),
      landmark: meetingPoint.nameHi,
      x: 50,
      y: 50,
      status: 'सक्रिय',
    };
    startNavigation(item);
  };

  const handleSaveBackupContact = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      FamilyService.saveEmergencyBackupContact({ name: backupName, phone: backupPhone });
      refreshAll();
      setShowBackupEditor(false);
      showToast(isEn ? 'Backup contact saved!' : 'बैकअप संपर्क नंबर सहेजा गया!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'सही 10 अंकों का नंबर दर्ज करें।');
    }
  };

  const formatShareText = (m?: FamilyGroupMember) => {
    const mp = meetingPoint
      ? `\n📍 ${isEn ? 'Meeting Point' : 'मिलन बिंदु'}: ${isEn ? meetingPoint.nameEn : meetingPoint.nameHi}${meetingPoint.note ? ` (${meetingPoint.note})` : ''}`
      : '';
    const backup = backupContact
      ? `\n☎️ ${isEn ? 'Backup' : 'बैकअप'}: ${backupContact.name} (+91 ${backupContact.phone})`
      : '';
    if (m) {
      return [
        `🙏 ${isEn ? 'Deo Chhath Seva — Family Safety Card' : 'देव छठ सेवा — परिवार सुरक्षा कार्ड'}`,
        `👤 ${m.name}${m.relationship ? ` (${m.relationship})` : ''}`,
        m.age ? `🎂 ${isEn ? 'Age' : 'उम्र'}: ${m.age}` : '',
        m.phone ? `📞 ${isEn ? 'Phone' : 'मोबाइल'}: +91 ${m.phone}` : '',
        m.clothing ? `👕 ${isEn ? 'Clothing / ID' : 'कपड़े / पहचान'}: ${m.clothing}` : '',
        m.medicalNote ? `🩺 ${isEn ? 'Health Note' : 'स्वास्थ्य नोट'}: ${m.medicalNote}` : '',
        mp,
        backup,
      ]
        .filter(Boolean)
        .join('\n');
    }
    const list = members
      .map(
        (mem, idx) =>
          `${idx + 1}. ${mem.name}${mem.relationship ? ` (${mem.relationship})` : ''}${mem.age ? `, ${mem.age} yrs` : ''}${mem.phone ? ` • +91 ${mem.phone}` : ''}${mem.clothing ? ` • ${mem.clothing}` : ''}`
      )
      .join('\n');
    return `🙏 ${isEn ? 'Deo Chhath Seva — Family Safety Card' : 'देव छठ सेवा — परिवार सुरक्षा कार्ड'}\n${list || '—'}${mp}${backup}`;
  };

  const shareText = async (text: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Deo Chhath Seva — Family Card', text });
        return;
      }
      await navigator.clipboard.writeText(text);
      showToast(isEn ? 'Family details copied!' : 'जानकारी कॉपी हो गई — WhatsApp पर शेयर करें!');
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        showToast(isEn ? 'Family details copied!' : 'जानकारी कॉपी हो गई!');
      } catch {
        showToast(isEn ? 'Unable to share.' : 'शेयर नहीं हो सका।');
      }
    }
  };

  const handleReportLost = (m: FamilyGroupMember) => {
    try {
      let autoCategory = '';
      if (typeof m.age === 'number' && m.age <= 12) {
        autoCategory = 'बालक / बच्ची';
      } else if (typeof m.age === 'number' && m.age >= 60) {
        autoCategory = 'वृद्ध नागरिक';
      } else if (m.relationship === 'माता' || m.relationship === 'पत्नी' || m.relationship === 'बेटी') {
        autoCategory = 'महिला';
      } else if (m.relationship === 'पिता' || m.relationship === 'पति' || m.relationship === 'बेटा') {
        autoCategory = 'पुरुष';
      }
      const payload = {
        type: 'LOST_PERSON',
        category: autoCategory,
        title: m.name,
        age: m.age ? String(m.age) : '',
        clothes: m.clothing || '',
        identifyingFeatures: [m.clothing, m.relationship, m.medicalNote].filter(Boolean).join(' | '),
        locationStr: meetingPoint ? meetingPoint.nameHi : '',
        contactName: backupContact?.name || currentUser?.fullName || '',
        contactPhone: m.phone || backupContact?.phone || currentUser?.mobileNumber || '',
      };
      sessionStorage.setItem('deo_lost_found_prefill', JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    navigate('lost-found');
  };

  const childOrSeniorCount = useMemo(
    () => members.filter((m) => typeof m.age === 'number' && (m.age <= 12 || m.age >= 60)).length,
    [members]
  );

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] pb-[calc(7.5rem+env(safe-area-inset-bottom))] font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      <TopBar title={isEn ? 'Family Safety Card' : 'परिवार सुरक्षा कार्ड'} showBack />

      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[1100] bg-[#171D38] text-[#F3DC9B] text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl border border-[#E7C266] flex items-center gap-2 max-w-sm w-11/12">
          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
          <span className="flex-1">{toast}</span>
        </div>
      )}

      <main className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-4 space-y-4">
        {/* Hero Banner */}
        <section className="rounded-3xl bg-gradient-to-br from-[#171D38] via-[#1E274E] to-[#171D38] border-2 border-[#E7C266] p-4 sm:p-5 text-white shadow-lg space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                <Shield className="w-3 h-3" />
                {isEn ? 'Saved Offline on This Device' : 'इस फ़ोन में ऑफ़लाइन सुरक्षित'}
              </span>
              <h1 className="text-lg sm:text-xl font-black text-[#F3DC9B]">
                {isEn ? 'My Family Safety Card' : 'मेरा परिवार सुरक्षा कार्ड'}
              </h1>
              <p className="text-xs text-amber-100/85 leading-relaxed">
                {isEn
                  ? 'Save names, age, phone numbers, clothing notes & meeting point for quick calls or lost-person reporting in crowds.'
                  : 'भीड़ में सुरक्षा के लिए परिवार का नाम, उम्र, नंबर, कपड़े/पहचान और तय मिलन बिंदु एक जगह सहेजें।'}
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E7C266]/15 border border-[#E7C266]/60 text-[#F3DC9B]">
              <Users className="w-6 h-6" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-white/10 border border-white/10 py-2 px-2">
              <span className="block text-base font-black text-[#F3DC9B]">{members.length}</span>
              <span className="block text-[10px] font-bold text-amber-100/80">
                {isEn ? 'Members' : 'सदस्य'}
              </span>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 py-2 px-2">
              <span className="block text-base font-black text-[#F3DC9B]">{childOrSeniorCount}</span>
              <span className="block text-[10px] font-bold text-amber-100/80">
                {isEn ? 'Child/Senior' : 'बच्चे/वरिष्ठ'}
              </span>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/10 py-2 px-2">
              <span className="block text-base font-black text-emerald-300">
                {meetingPoint ? '✓' : '—'}
              </span>
              <span className="block text-[10px] font-bold text-amber-100/80">
                {isEn ? 'Meeting Pt' : 'मिलन बिंदु'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={openAddModal}
              className="flex-1 min-h-[44px] rounded-2xl bg-[#E7C266] hover:bg-[#F3DC9B] text-[#171D38] font-black text-xs sm:text-sm px-4 flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-[0.99]"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isEn ? 'Add Family Member' : '+ सदस्य जोड़ें'}</span>
            </button>
            {members.length > 0 && (
              <button
                type="button"
                onClick={() => void shareText(formatShareText())}
                className="min-h-[44px] rounded-2xl bg-white/10 hover:bg-white/20 border border-[#E7C266]/50 text-[#F3DC9B] font-bold text-xs px-3.5 flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" />
                <span>{isEn ? 'Share All' : 'सब शेयर करें'}</span>
              </button>
            )}
          </div>

          <p className="flex items-start gap-1.5 text-[10px] text-amber-100/70 leading-snug pt-0.5">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F3DC9B]" />
            <span>
              {isEn
                ? 'This card stays private on your phone (works offline). Live multi-device GPS tracking will be added separately.'
                : 'यह जानकारी केवल आपके फ़ोन में सेव रहती है (ऑफ़लाइन भी चलती है)। दूसरे फ़ोन पर लाइव GPS शेयरिंग अभी उपलब्ध नहीं है।'}
            </span>
          </p>
        </section>

        {/* Family Meeting Point Card */}
        <section className="rounded-3xl bg-white border border-[var(--theme-border-accent)] p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-[#C85518]">
                <MapPin className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-black text-[#171D38]">
                  {isEn ? 'Family Meeting Point' : 'तय मिलन बिंदु (Meeting Point)'}
                </h2>
                <p className="text-[11px] text-stone-500">
                  {meetingPoint
                    ? `${isEn ? meetingPoint.nameEn : meetingPoint.nameHi}${meetingPoint.note ? ` • ${meetingPoint.note}` : ''}`
                    : isEn
                      ? 'Pick a landmark where everyone reunites if separated.'
                      : 'बिछड़ने पर पूरा परिवार जहाँ मिले, वह जगह तय करें।'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowMeetingEditor((v) => !v)}
              className="shrink-0 text-xs font-bold text-[#C85518] px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200"
            >
              {meetingPoint ? (isEn ? 'Change' : 'बदलें') : isEn ? 'Set' : 'तय करें'}
            </button>
          </div>

          {meetingPoint && !showMeetingEditor && (
            <button
              type="button"
              onClick={handleNavigateToMeetingPoint}
              className="w-full min-h-[40px] rounded-xl bg-[#171D38] text-[#F3DC9B] text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{isEn ? 'Navigate to Meeting Point' : 'मैप पर रास्ता देखें'}</span>
            </button>
          )}

          {showMeetingEditor && (
            <div className="space-y-2 pt-2 border-t border-stone-100">
              <select
                value={selectedPointId}
                onChange={(e) => setSelectedPointId(e.target.value)}
                aria-label={isEn ? 'Select meeting landmark' : 'मिलन बिंदु चुनें'}
                className="w-full min-h-[42px] rounded-xl border border-stone-300 bg-stone-50 px-3 text-xs font-bold text-[#171D38]"
              >
                {MEETING_POINTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isEn ? p.nameEn : p.nameHi}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={meetingNote}
                onChange={(e) => setMeetingNote(e.target.value)}
                placeholder={isEn ? 'Optional note (e.g. Near East Gate)' : 'छोटा नोट (जैसे: पूर्वी गेट के पास)'}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-stone-50 px-3 text-xs font-medium text-stone-800"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveMeetingPoint}
                  className="flex-1 min-h-[40px] rounded-xl bg-[#171D38] text-[#F3DC9B] text-xs font-bold"
                >
                  {isEn ? 'Save Point' : 'सहेजें'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMeetingEditor(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-stone-300 text-xs font-bold text-stone-600"
                >
                  {isEn ? 'Cancel' : 'रद्द करें'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Emergency Backup Contact */}
        <section className="rounded-3xl bg-white border border-stone-200 p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                <Phone className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-black text-[#171D38]">
                  {isEn ? 'Emergency Backup Contact' : 'आपातकालीन बैकअप नंबर'}
                </h2>
                <p className="text-[11px] text-stone-500">
                  {backupContact
                    ? `${backupContact.name} • +91 ${backupContact.phone}`
                    : isEn
                      ? 'Add a trusted family contact at home.'
                      : 'घर के किसी विश्वसनीय व्यक्ति का नंबर सहेजें।'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {backupContact && !showBackupEditor && (
                <a
                  href={`tel:+91${backupContact.phone}`}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 text-white px-2.5 py-1.5 text-xs font-bold"
                >
                  <Phone className="w-3 h-3" /> {isEn ? 'Call' : 'कॉल'}
                </a>
              )}
              <button
                type="button"
                onClick={() => setShowBackupEditor((v) => !v)}
                className="text-xs font-bold text-[#171D38] px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-200"
              >
                {backupContact ? (isEn ? 'Edit' : 'बदलें') : isEn ? 'Add' : 'जोड़ें'}
              </button>
            </div>
          </div>

          {showBackupEditor && (
            <form onSubmit={handleSaveBackupContact} className="space-y-2 pt-2 border-t border-stone-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={backupName}
                  onChange={(e) => setBackupName(e.target.value)}
                  placeholder={isEn ? 'Contact Name' : 'नाम (जैसे: घर / बड़े भाई)'}
                  className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-stone-50 px-3 text-xs font-medium"
                />
                <input
                  type="tel"
                  maxLength={10}
                  value={backupPhone}
                  onChange={(e) => setBackupPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder={isEn ? '10-digit mobile number' : '10 अंकों का मोबाइल नंबर'}
                  className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-stone-50 px-3 text-xs font-bold tracking-wider"
                  required
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[40px] rounded-xl bg-[#171D38] text-[#F3DC9B] text-xs font-bold"
                >
                  {isEn ? 'Save Backup' : 'सहेजें'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowBackupEditor(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-stone-300 text-xs font-bold text-stone-600"
                >
                  {isEn ? 'Cancel' : 'रद्द करें'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Family Members List */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-black uppercase tracking-wider text-stone-500">
              {isEn ? `Family Members (${members.length})` : `परिवार के सदस्य (${members.length})`}
            </h2>
            <button
              type="button"
              onClick={openAddModal}
              className="text-xs font-black text-[#C85518] inline-flex items-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {isEn ? 'Add' : 'नया जोड़ें'}
            </button>
          </div>

          {members.length === 0 ? (
            <div className="rounded-3xl bg-white border border-dashed border-[#C99A2E] p-7 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-3xl">
                👨‍👩‍👧
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-[#171D38]">
                  {isEn ? 'No family members added yet' : 'अभी कोई परिवार सदस्य नहीं जोड़ा गया'}
                </p>
                <p className="text-xs text-stone-500 max-w-xs mx-auto leading-relaxed">
                  {isEn
                    ? 'Add your parents, spouse, children or friends so their details are ready for quick calling or helpdesk reporting.'
                    : 'माता-पिता, पत्नी, बच्चों या दोस्तों का नाम, उम्र, नंबर और पहचान जोड़ें ताकि भीड़ में तुरंत मदद मिल सके।'}
                </p>
              </div>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#171D38] px-5 text-xs font-black text-[#F3DC9B]"
              >
                <UserPlus className="w-4 h-4" />
                {isEn ? 'Add First Member' : '+ पहला सदस्य जोड़ें'}
              </button>
            </div>
          ) : (
            members.map((m) => {
              const ageBadge = getAgeBadge(m.age, isEn);
              const initial = m.name.trim().charAt(0).toUpperCase() || '👤';
              return (
                <article
                  key={m.id}
                  className="rounded-3xl bg-white border border-[#E7C266]/80 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start gap-3">
                    {m.photoDataUrl ? (
                      <img
                        src={m.photoDataUrl}
                        alt={m.name}
                        className="h-14 w-14 rounded-2xl object-cover border-2 border-[#E7C266] shrink-0"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#171D38] to-[#2B3768] text-[#F3DC9B] font-black text-xl flex items-center justify-center border-2 border-[#E7C266] shrink-0">
                        {initial}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-black text-[#171D38] truncate">
                          {m.name}
                        </h3>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            aria-label={isEn ? 'Edit member' : 'संपादित करें'}
                            className="p-1.5 rounded-lg bg-stone-100 text-stone-700 hover:bg-amber-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(m)}
                            aria-label={isEn ? 'Delete member' : 'हटाएँ'}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {m.relationship && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-[#A93F0B] border border-amber-200">
                            {m.relationship}
                          </span>
                        )}
                        {ageBadge && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${ageBadge.cls}`}
                          >
                            {ageBadge.text}
                          </span>
                        )}
                        {m.phone && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                            +91 {m.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {(m.clothing || m.medicalNote) && (
                    <div className="rounded-2xl bg-[#FAF4EA] border border-[#E7C266]/50 px-3 py-2 space-y-1 text-xs text-stone-700">
                      {m.clothing && (
                        <p className="flex items-start gap-1.5">
                          <Shirt className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#C85518]" />
                          <span>
                            <strong>{isEn ? 'Clothing / ID:' : 'कपड़े / पहचान:'}</strong>{' '}
                            {m.clothing}
                          </span>
                        </p>
                      )}
                      {m.medicalNote && (
                        <p className="flex items-start gap-1.5">
                          <HeartPulse className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600" />
                          <span>
                            <strong>{isEn ? 'Health Note:' : 'स्वास्थ्य नोट:'}</strong>{' '}
                            {m.medicalNote}
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1 border-t border-stone-100">
                    {m.phone && (
                      <a
                        href={`tel:+91${m.phone}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 text-xs font-bold text-white"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Call' : 'कॉल करें'}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void shareText(formatShareText(m))}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 px-3 text-xs font-bold text-[#171D38]"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Share' : 'शेयर'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReportLost(m)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 text-xs font-bold text-rose-700 ml-auto"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Report Lost' : 'लापता रिपोर्ट'}</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      {/* Add / Edit Member Modal */}
      {showMemberModal && (
        <div
          className="fixed inset-0 z-[1150] flex items-end sm:items-center justify-center bg-[#0C1024]/70 p-0 sm:p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border-2 border-[#E7C266] bg-[#FFFDF8] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between bg-[#171D38] px-5 py-3.5 text-white border-b border-[#E7C266]">
              <h3 className="text-sm sm:text-base font-black text-[#F3DC9B]">
                {editingId
                  ? isEn
                    ? 'Edit Family Member'
                    : 'सदस्य विवरण बदलें'
                  : isEn
                    ? 'Add Family Member'
                    : 'परिवार का नया सदस्य जोड़ें'}
              </h3>
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                aria-label={isEn ? 'Close modal' : 'बंद करें'}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="p-4 sm:p-5 space-y-3.5">
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-800">
                  {formError}
                </div>
              )}

              {/* Optional Photo */}
              <div className="flex items-center gap-3">
                {photoInput ? (
                  <img
                    src={photoInput}
                    alt="Preview"
                    className="h-14 w-14 rounded-2xl object-cover border-2 border-[#E7C266]"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-2xl bg-amber-50 border border-dashed border-[#C99A2E] flex items-center justify-center text-[#C85518]">
                    <Camera className="w-5 h-5" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                    id="family-photo-input"
                  />
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="family-photo-input"
                      className="cursor-pointer rounded-xl bg-stone-100 border border-stone-300 px-3 py-1.5 text-xs font-bold text-[#171D38] hover:bg-amber-50"
                    >
                      {photoInput
                        ? isEn
                          ? 'Change Photo'
                          : 'फोटो बदलें'
                        : isEn
                          ? 'Add Photo (Optional)'
                          : 'फोटो जोड़ें (वैकल्पिक)'}
                    </label>
                    {photoInput && (
                      <button
                        type="button"
                        onClick={() => setPhotoInput(undefined)}
                        className="text-xs font-bold text-rose-600"
                      >
                        {isEn ? 'Remove' : 'हटाएँ'}
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-stone-500 mt-0.5">
                    {isEn ? 'Stored privately on this phone.' : 'सिर्फ़ आपके फ़ोन में सेव होगी।'}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#171D38] mb-1">
                  {isEn ? 'Full Name *' : 'पूरा नाम *'}
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder={isEn ? 'e.g. Sunita Devi' : 'जैसे: सुनीता देवी'}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-[#171D38] focus:border-[#C85518] outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#171D38] mb-1">
                    {isEn ? 'Relation' : 'रिश्ता'}
                  </label>
                  <select
                    value={relationInput}
                    onChange={(e) => setRelationInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-2.5 text-sm font-bold text-[#171D38]"
                  >
                    {RELATION_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {isEn ? r.labelEn : r.labelHi}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#171D38] mb-1">
                    {isEn ? 'Age (Optional)' : 'उम्र (वैकल्पिक)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={ageInput}
                    onChange={(e) => setAgeInput(e.target.value)}
                    placeholder={isEn ? 'e.g. 52' : 'जैसे: 52'}
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-[#171D38]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#171D38] mb-1">
                  {isEn ? 'Mobile Number (Optional)' : 'मोबाइल नंबर (वैकल्पिक)'}
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-stone-500">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="98XXXXXXXX"
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white pl-11 pr-3 text-sm font-bold tracking-wider text-[#171D38]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#171D38] mb-1">
                  {isEn ? 'Clothing / Identification (Optional)' : 'कपड़े / पहचान (वैकल्पिक)'}
                </label>
                <input
                  type="text"
                  value={clothingInput}
                  onChange={(e) => setClothingInput(e.target.value)}
                  placeholder={
                    isEn ? 'e.g. Red saree, yellow shawl' : 'जैसे: लाल साड़ी, पीला शॉल'
                  }
                  className="w-full min-h-[42px] rounded-xl border border-stone-300 bg-white px-3 text-xs font-medium text-stone-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#171D38] mb-1">
                  {isEn ? 'Health / Special Note (Optional)' : 'स्वास्थ्य / विशेष नोट (वैकल्पिक)'}
                </label>
                <input
                  type="text"
                  value={medicalInput}
                  onChange={(e) => setMedicalInput(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g. BP / Sugar / Hard of hearing'
                      : 'जैसे: BP / शुगर / सुनने में कठिनाई'
                  }
                  className="w-full min-h-[42px] rounded-xl border border-stone-300 bg-white px-3 text-xs font-medium text-stone-800"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-2xl bg-[#171D38] text-[#F3DC9B] font-black text-sm shadow-sm"
                >
                  {editingId
                    ? isEn
                      ? 'Update Details'
                      : 'अपडेट करें'
                    : isEn
                      ? 'Save Member'
                      : 'सदस्य सहेजें'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="min-h-[46px] px-4 rounded-2xl border border-stone-300 text-xs font-bold text-stone-600"
                >
                  {isEn ? 'Cancel' : 'रद्द करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[1150] flex items-center justify-center bg-[#0C1024]/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xs rounded-3xl bg-white border border-rose-200 p-5 text-center space-y-3 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-[#171D38]">
              {isEn ? 'Remove Member?' : 'सदस्य को हटाएँ?'}
            </h3>
            <p className="text-xs text-stone-600">
              {isEn
                ? `Remove "${deleteTarget.name}" from your family card?`
                : `क्या "${deleteTarget.name}" को परिवार कार्ड से हटाना चाहते हैं?`}
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 min-h-[42px] rounded-xl bg-rose-600 text-white text-xs font-black"
              >
                {isEn ? 'Remove' : 'हटाएँ'}
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-stone-300 text-xs font-bold text-stone-700"
              >
                {isEn ? 'Cancel' : 'नहीं'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
