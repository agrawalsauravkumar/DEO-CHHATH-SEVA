/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  Download,
  IdCard,
  Printer,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { useApp } from '../context/AppContext';
import { FestivalConfigService } from '../services/FestivalConfigService';

type CardTab = 'YATRA' | 'SAFETY' | 'CALENDAR';

function formatIcsUtc(iso: string, offsetMinutes = 0): string {
  const dt = new Date(Date.parse(iso) + offsetMinutes * 60000);
  return dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export const YatraCardScreen: React.FC = () => {
  const { language } = useApp();
  const isEnglish = language === 'en';
  const [tab, setTab] = useState<CardTab>('YATRA');

  // Yatra card state
  const [pilgrimName, setPilgrimName] = useState('');
  const [pilgrimCity, setPilgrimCity] = useState('');
  const [familyCount, setFamilyCount] = useState('4');

  // Safety tag state
  const [personName, setPersonName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [meetingPoint, setMeetingPoint] = useState('सूर्य कुंड सहायता केंद्र');
  const [extraNote, setExtraNote] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const festival = useMemo(() => FestivalConfigService.getConfig(), []);

  const downloadCanvasPng = (filename: string, mode: 'YATRA' | 'SAFETY') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 900;
    canvas.height = 560;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (mode === 'YATRA') {
      const grad = ctx.createLinearGradient(0, 0, 900, 560);
      grad.addColorStop(0, '#12172E');
      grad.addColorStop(0.55, '#261E3A');
      grad.addColorStop(1, '#7A3310');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 900, 560);

      // Gold outer border
      ctx.strokeStyle = '#E7C266';
      ctx.lineWidth = 8;
      ctx.strokeRect(22, 22, 856, 516);
      ctx.strokeStyle = 'rgba(231,194,102,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, 828, 488);

      ctx.fillStyle = '#F3DC9B';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('NEXTGEN DEVBHOOMI FOUNDATION', 64, 92);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 46px sans-serif';
      ctx.fillText(`Deo Chhath Mahaparv ${festival.year}`, 64, 156);

      ctx.fillStyle = '#FFE082';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Deo Surya Mandir • Aurangabad, Bihar', 64, 198);

      ctx.strokeStyle = 'rgba(231,194,102,0.5)';
      ctx.beginPath();
      ctx.moveTo(64, 226);
      ctx.lineTo(836, 226);
      ctx.stroke();

      ctx.fillStyle = '#FAF4EA';
      ctx.font = '24px sans-serif';
      ctx.fillText('Pilgrim / श्रद्धालु:', 64, 286);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText((pilgrimName.trim() || 'Chhath Vrati / Devotee').slice(0, 32), 64, 340);

      ctx.fillStyle = '#F3DC9B';
      ctx.font = '24px sans-serif';
      ctx.fillText(`City / शहर: ${(pilgrimCity.trim() || 'Deo, Bihar').slice(0, 28)}`, 64, 400);
      ctx.fillText(`Family / परिवार: ${familyCount || '1'}`, 64, 440);

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '18px sans-serif';
      ctx.fillText('seva.nextgendevbhoomi.org  •  रास्ता भी • सहायता भी • सेवा भी', 64, 496);
    } else {
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, 900, 560);

      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(0, 0, 900, 118);

      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 18, 864, 524);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('EMERGENCY SAFETY TAG / सुरक्षा पहचान पत्र', 56, 72);

      ctx.fillStyle = '#1E1916';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Name / नाम:', 56, 184);
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText((personName.trim() || 'Child / Senior Name').slice(0, 30), 56, 238);

      ctx.fillStyle = '#B91C1C';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Call Immediately / तुरंत कॉल करें:', 56, 310);
      ctx.font = 'bold 54px monospace';
      ctx.fillText((emergencyPhone.trim() || '112 / 108').slice(0, 16), 56, 372);

      ctx.fillStyle = '#334155';
      ctx.font = '24px sans-serif';
      ctx.fillText(`Meeting Point: ${(meetingPoint.trim() || 'Surya Kund Helpdesk').slice(0, 36)}`, 56, 434);
      if (extraNote.trim()) {
        ctx.fillText(`Note: ${extraNote.trim().slice(0, 44)}`, 56, 474);
      }

      ctx.fillStyle = '#64748B';
      ctx.font = '18px sans-serif';
      ctx.fillText('DEO CHHATH SEVA • Mela Control Room: 06186-224200 • Police: 112', 56, 518);
    }

    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const downloadChhathIcs = () => {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//NEXTGEN DEVBHOOMI FOUNDATION//DEO CHHATH SEVA//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:Deo Chhath Mahaparv ${festival.year}`,
    ];

    for (const day of festival.days) {
      const uid = `${day.key}-${festival.year}@seva.nextgendevbhoomi.org`;
      const dtStart = formatIcsUtc(day.isoTimestamp, 0);
      const dtEnd = formatIcsUtc(day.isoTimestamp, 90);
      lines.push(
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${formatIcsUtc(new Date().toISOString())}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${day.nameEn} - Deo Chhath ${festival.year}`,
        `DESCRIPTION:${day.taglineHi} (Estimated Panchang — confirm locally with Deo Administration)`,
        'LOCATION:Deo Surya Mandir & Surya Kund, Aurangabad, Bihar',
        'BEGIN:VALARM',
        'TRIGGER:-PT60M',
        'ACTION:DISPLAY',
        `DESCRIPTION:Reminder: ${day.nameEn} in 1 hour (Deo Chhath ${festival.year})`,
        'END:VALARM',
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        `DESCRIPTION:Reminder: ${day.nameEn} in 15 minutes (Deo Chhath ${festival.year})`,
        'END:VALARM',
        'END:VEVENT'
      );
    }
    lines.push('END:VCALENDAR');

    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deo-chhath-${festival.year}-reminders.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShareWhatsapp = () => {
    const msg = isEnglish
      ? `Jai Chhathi Maiya! ${pilgrimName.trim() || 'Our family'} is visiting Deo Surya Mandir for Chhath Mahaparv ${festival.year}. Get free route, ghat & emergency help: https://seva.nextgendevbhoomi.org/`
      : `जय छठी मइया! ${pilgrimName.trim() || 'हमारा परिवार'} छठ महापर्व ${festival.year} पर देव सूर्य मंदिर की पावन यात्रा पर है। निःशुल्क मार्ग व सहायता ऐप: https://seva.nextgendevbhoomi.org/`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] pb-[calc(9.5rem+env(safe-area-inset-bottom))]">
      <TopBar
        title={isEnglish ? 'Yatra Card, Safety Tag & Reminders' : 'यात्रा कार्ड, सुरक्षा टैग व रिमाइंडर'}
        showBack
      />
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
        {/* Segmented Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xs text-[11px] sm:text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('YATRA')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 transition-all ${
              tab === 'YATRA'
                ? 'bg-[var(--theme-primary)] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <IdCard className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isEnglish ? 'Yatra Card' : 'यात्रा कार्ड'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('SAFETY')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 transition-all ${
              tab === 'SAFETY'
                ? 'bg-[var(--theme-primary)] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isEnglish ? 'Safety Tag' : 'सुरक्षा टैग'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('CALENDAR')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 transition-all ${
              tab === 'CALENDAR'
                ? 'bg-[var(--theme-primary)] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isEnglish ? 'Reminders' : 'अर्घ्य अलार्म'}</span>
          </button>
        </div>

        {/* TAB 1: DIGITAL YATRA CARD */}
        {tab === 'YATRA' && (
          <section className="space-y-4">
            <div
              style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
              className="rounded-3xl border-2 p-5 sm:p-6 text-white shadow-lg space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#F3DC9B]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>NEXTGEN DEVBHOOMI FOUNDATION</span>
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#F3DC9B]">
                  {festival.year}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white">
                {pilgrimName.trim() || (isEnglish ? 'Your Name Here' : 'आपका नाम यहाँ दिखेगा')}
              </h2>
              <p className="text-xs text-[#FAF4EA]/90">
                {pilgrimCity.trim() || (isEnglish ? 'Your City / Village' : 'आपका शहर / गाँव')} •{' '}
                {isEnglish ? `Family: ${familyCount || 1}` : `परिवार सदस्य: ${familyCount || 1}`}
              </p>
              <p className="text-[11px] font-bold text-[#F3DC9B] border-t border-white/15 pt-2.5">
                {isEnglish
                  ? 'Deo Surya Mandir • Aurangabad, Bihar'
                  : 'देव सूर्य मंदिर • औरंगाबाद, बिहार — रास्ता भी • सहायता भी • सेवा भी'}
              </p>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-5 space-y-3 shadow-xs text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={pilgrimName}
                  onChange={(e) => setPilgrimName(e.target.value)}
                  placeholder={isEnglish ? 'Full Name' : 'आपका नाम'}
                  className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
                <input
                  type="text"
                  value={pilgrimCity}
                  onChange={(e) => setPilgrimCity(e.target.value)}
                  placeholder={isEnglish ? 'City / Village' : 'शहर / गाँव'}
                  className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={familyCount}
                  onChange={(e) => setFamilyCount(e.target.value)}
                  placeholder={isEnglish ? 'Family Members' : 'परिवार संख्या'}
                  className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => downloadCanvasPng(`deo-chhath-card-${festival.year}.png`, 'YATRA')}
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-[var(--theme-secondary)] px-5 text-xs sm:text-sm font-bold text-white shadow-sm hover:brightness-110"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{isEnglish ? 'Download Card (PNG)' : 'कार्ड डाउनलोड करें (PNG)'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareWhatsapp}
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-emerald-700 px-5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-800"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>{isEnglish ? 'Share on WhatsApp' : 'WhatsApp पर शेयर करें'}</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: PRINTABLE CHILD / SENIOR SAFETY TAG */}
        {tab === 'SAFETY' && (
          <section className="space-y-4">
            <div className="rounded-3xl border-4 border-red-700 bg-white overflow-hidden shadow-lg">
              <div className="bg-red-700 px-5 py-3 text-white font-bold text-sm sm:text-base">
                {isEnglish
                  ? 'EMERGENCY SAFETY ID — PLEASE CALL FAMILY'
                  : 'आपातकालीन सुरक्षा पहचान टैग — कृपया परिवार को कॉल करें'}
              </div>
              <div className="p-5 space-y-2">
                <p className="text-xs font-bold text-stone-500">
                  {isEnglish ? 'Child / Senior Name' : 'बच्चे / बुजुर्ग का नाम'}
                </p>
                <p className="text-2xl font-bold text-stone-900">
                  {personName.trim() || (isEnglish ? 'Name Here' : 'नाम यहाँ लिखें')}
                </p>
                <p className="text-xs font-bold text-red-700 pt-2">
                  {isEnglish ? 'Emergency Contact Number' : 'आपातकालीन परिवार फ़ोन नंबर'}
                </p>
                <p className="text-3xl font-mono font-black text-red-700 tracking-wide">
                  {emergencyPhone.trim() || '112 / 108'}
                </p>
                <p className="text-xs text-stone-700 pt-2">
                  <strong>{isEnglish ? 'Meeting Point:' : 'मिलन स्थल:'}</strong> {meetingPoint}
                </p>
                {extraNote.trim() && (
                  <p className="text-xs text-stone-600">
                    <strong>{isEnglish ? 'Note:' : 'नोट:'}</strong> {extraNote}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-5 space-y-3 shadow-xs text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder={isEnglish ? 'Child / Senior Name' : 'बच्चे / बुजुर्ग का नाम'}
                  className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
                <input
                  type="tel"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  placeholder={isEnglish ? 'Parent / Guardian Phone' : 'अभिभावक का मोबाइल नंबर'}
                  className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-mono font-medium"
                />
                <input
                  type="text"
                  value={meetingPoint}
                  onChange={(e) => setMeetingPoint(e.target.value)}
                  placeholder={isEnglish ? 'Meeting Point' : 'मिलन स्थल'}
                  className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
                <input
                  type="text"
                  value={extraNote}
                  onChange={(e) => setExtraNote(e.target.value)}
                  placeholder={isEnglish ? 'Blood group / medical note' : 'रक्त समूह / आवश्यक दवा (वैकल्पिक)'}
                  className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => downloadCanvasPng('deo-chhath-safety-tag.png', 'SAFETY')}
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-red-700 px-5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-red-800"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{isEnglish ? 'Save Safety Tag (PNG)' : 'सुरक्षा टैग डाउनलोड करें'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-stone-300 bg-white px-5 text-xs sm:text-sm font-bold text-stone-800 hover:bg-stone-50"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>{isEnglish ? 'Print Tag' : 'प्रिंट करें'}</span>
                </button>
              </div>
              <p className="text-[11px] text-stone-500">
                {isEnglish
                  ? 'All safety card details stay strictly on your device and are never uploaded.'
                  : 'यह सुरक्षा कार्ड विवरण केवल आपके फ़ोन पर बनता है — कहीं अपलोड नहीं होता।'}
              </p>
            </div>
          </section>
        )}

        {/* TAB 3: OFFLINE ARGHYA CALENDAR REMINDERS (.ics) */}
        {tab === 'CALENDAR' && (
          <section className="rounded-3xl border border-[#E7C266]/70 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900">
                {isEnglish
                  ? `Add Chhath ${festival.year} Arghya Reminders to Your Phone Calendar`
                  : `छठ ${festival.year} के अर्घ्य रिमाइंडर फ़ोन कैलेंडर में जोड़ें`}
              </h2>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                {isEnglish
                  ? 'Downloads a standard .ics calendar file with automatic 1-hour and 15-minute reminders — works offline on Android, iPhone, and Desktop.'
                  : 'एक क्लिक में चारों दिन की तिथियों व 1 घंटे / 15 मिनट पहले अलार्म वाली कैलेंडर फ़ाइल (.ics) डाउनलोड करें — Android, iPhone और कंप्यूटर पर ऑफ़लाइन काम करती है।'}
              </p>
            </div>

            <div className="space-y-2">
              {festival.days.map((d) => (
                <div
                  key={d.key}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-[var(--theme-canvas)] p-3 text-xs sm:text-sm"
                >
                  <div>
                    <p className="font-bold text-stone-900">{isEnglish ? d.nameEn : d.nameHi}</p>
                    <p className="text-[11px] text-stone-600">{d.dateLabelHi} {d.arghyaTime ? `• ${d.arghyaTime}` : ''}</p>
                  </div>
                  <span className="rounded-full bg-white border border-stone-200 px-2.5 py-0.5 text-[10px] font-bold text-stone-700">
                    -60m / -15m
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={downloadChhathIcs}
              style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border px-5 text-sm font-bold text-[#FFFDF9] shadow-md hover:brightness-110"
            >
              <CalendarPlus className="h-5 w-5 text-[#F3DC9B]" aria-hidden="true" />
              <span>
                {isEnglish
                  ? `Download Chhath ${festival.year} Calendar (.ics)`
                  : `छठ ${festival.year} रिमाइंडर डाउनलोड करें (.ics)`}
              </span>
            </button>
          </section>
        )}

        <BrandFooter language={language} />
      </main>
    </div>
  );
};
