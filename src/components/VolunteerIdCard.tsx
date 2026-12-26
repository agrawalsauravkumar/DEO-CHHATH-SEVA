/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, MapPin, Clock, Share2, Download, Check, Languages } from 'lucide-react';
import { Volunteer } from '../types';

interface Props {
  volunteer: Volunteer;
}

export const VolunteerIdCard: React.FC<Props> = ({ volunteer }) => {
  const [copied, setCopied] = useState(false);
  const isVerified = volunteer.verificationStatus === 'VERIFIED';

  const handleCopyId = async () => {
    const summary =
      `🪪 NEXTGEN DEVBHOOMI FOUNDATION — स्वयंसेवक डिजिटल पास\n` +
      `नाम: ${volunteer.name}\n` +
      `सत्यापन ID: ${volunteer.id}\n` +
      `स्थिति: ${isVerified ? 'VERIFIED VOLUNTEER' : 'VERIFICATION PENDING'}\n` +
      `ड्यूटी सेक्टर: ${volunteer.serviceArea}\n` +
      `उपलब्धता: ${volunteer.availabilityTime || '24 घंटे'}\n` +
      `DEO CHHATH SEVA • https://seva.nextgendevbhoomi.org/`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    const grad = ctx.createLinearGradient(0, 0, 900, 540);
    grad.addColorStop(0, '#04283F');
    grad.addColorStop(0.55, '#0B5E8E');
    grad.addColorStop(1, '#063B5C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 540);

    // Gold border
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 860, 500);

    // Header band
    ctx.fillStyle = '#FFD54F';
    ctx.fillRect(20, 20, 860, 92);

    ctx.fillStyle = '#04283F';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('DEO CHHATH SEVA — VOLUNTEER PASS', 50, 70);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('NEXTGEN DEVBHOOMI FOUNDATION • DEO, AURANGABAD (BIHAR)', 50, 98);

    // Body text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(volunteer.name, 50, 185);

    ctx.fillStyle = '#FFD54F';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`PASS ID: ${volunteer.id}`, 50, 228);

    ctx.fillStyle = isVerified ? '#34D399' : '#FBBF24';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(
      isVerified ? 'STATUS: VERIFIED VOLUNTEER' : 'STATUS: VERIFICATION PENDING',
      50,
      270
    );

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '24px sans-serif';
    ctx.fillText(`Duty Sector: ${volunteer.serviceArea}`, 50, 330);
    ctx.fillText(`Services: ${volunteer.services.slice(0, 3).join(', ')}`, 50, 370);
    ctx.fillText(`Languages: ${volunteer.languages.join(', ')}`, 50, 410);
    ctx.fillText(`Shift / Timing: ${volunteer.availabilityTime || '24x7'}`, 50, 450);

    // Footer
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '16px sans-serif';
    ctx.fillText('Emergency: 112 (Police) • 108 (Ambulance) • seva.nextgendevbhoomi.org', 50, 495);

    const link = document.createElement('a');
    link.download = `DEO-Volunteer-Pass-${volunteer.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="rounded-3xl overflow-hidden border-2 border-amber-400 shadow-lg bg-gradient-to-br from-[#04283F] via-[var(--chhath-river-blue)] to-[var(--chhath-royal-blue)] text-white">
      {/* Top Gold Stripe */}
      <div className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 px-4 py-2.5 text-[#04283F] flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest leading-none">
            NEXTGEN DEVBHOOMI FOUNDATION
          </p>
          <h4 className="text-sm font-black leading-tight">
            डिजिटल स्वयंसेवक ड्यूटी पास
          </h4>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 flex items-center gap-1 ${
            isVerified ? 'bg-emerald-800 text-emerald-100' : 'bg-stone-900 text-amber-300'
          }`}
        >
          {isVerified ? <ShieldCheck className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
          {isVerified ? 'VERIFIED' : 'PENDING'}
        </span>
      </div>

      {/* Main Card Body */}
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h3 className="text-lg sm:text-xl font-black text-white leading-tight truncate">
              {volunteer.name}
            </h3>
            <p className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>ड्यूटी सेक्टर: {volunteer.serviceArea}</span>
            </p>
            <p className="text-[11px] text-sky-100 flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 shrink-0" />
              <span>{volunteer.languages.join(', ')}</span>
            </p>
          </div>

          <div className="bg-white text-[#04283F] rounded-2xl px-3 py-2 text-center shrink-0 border-2 border-amber-300 shadow-inner">
            <span className="text-[9px] font-black uppercase tracking-wider text-stone-500 block">
              सत्यापन कोड
            </span>
            <span className="text-xs font-mono font-black block tracking-tight">
              {volunteer.id.slice(0, 12)}
            </span>
          </div>
        </div>

        <div className="bg-white/10 border border-white/15 rounded-2xl p-2.5 flex flex-wrap gap-1.5 text-[11px]">
          {volunteer.services.map((srv, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-100 font-bold"
            >
              {srv}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleDownloadCard}
            className="py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG पास डाउनलोड</span>
          </button>
          <button
            type="button"
            onClick={handleCopyId}
            className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'कॉपी हो गया!' : 'विवरण कॉपी करें'}</span>
          </button>
        </div>

        <p className="text-[10px] text-sky-200/80 leading-snug">
          पुलिस व मेला प्रशासन समन्वय हेतु यह डिजिटल पास प्रस्तुत करें। यह पास केवल सत्यापित स्थिति (VERIFIED) होने पर ही आधिकारिक ड्यूटी हेतु मान्य है।
        </p>
      </div>
    </div>
  );
};
