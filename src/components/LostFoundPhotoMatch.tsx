/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Camera, Search, X, ShieldCheck, AlertCircle, PhoneCall, ImagePlus } from 'lucide-react';
import { LostFoundReport } from '../types';

interface Props {
  reports: LostFoundReport[];
  onSelectReport: (report: LostFoundReport) => void;
}

const COLOR_OPTIONS = [
  'लाल (Red)',
  'पीला (Yellow)',
  'नीला (Blue)',
  'हरा (Green)',
  'सफेद (White)',
  'काला (Black)',
  'नारंगी (Orange)',
  'गुलाबी (Pink)',
];

export const LostFoundPhotoMatch: React.FC<Props> = ({ reports, onSelectReport }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState('');
  const [ageHint, setAgeHint] = useState('');
  const [keyword, setKeyword] = useState('');
  const [targetType, setTargetType] = useState<'ALL' | 'FOUND' | 'LOST'>('ALL');

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const matchedReports = useMemo(() => {
    const cleanKeyword = keyword.trim().toLowerCase();
    const colorWord = selectedColor.split(' ')[0]?.toLowerCase() || '';
    const colorEn = (selectedColor.match(/\(([^)]+)\)/)?.[1] || '').toLowerCase();
    const cleanAge = ageHint.trim().toLowerCase();

    return reports
      .filter((r) => {
        if (targetType === 'FOUND') return r.type === 'FOUND_PERSON' || r.type === 'FOUND_ITEM';
        if (targetType === 'LOST') return r.type === 'LOST_PERSON' || r.type === 'LOST_ITEM';
        return true;
      })
      .map((r) => {
        const haystack = [
          r.title,
          r.description,
          r.category,
          r.location,
          r.identifyingFeatures || '',
        ]
          .join(' ')
          .toLowerCase();

        let score = 0;
        const reasons: string[] = [];

        if (cleanKeyword && haystack.includes(cleanKeyword)) {
          score += 50;
          reasons.push(`शब्द मिलान: "${keyword.trim()}"`);
        }
        if (colorWord && (haystack.includes(colorWord) || (colorEn && haystack.includes(colorEn)))) {
          score += 35;
          reasons.push(`कपड़े/रंग: ${selectedColor.split(' ')[0]}`);
        }
        if (cleanAge && haystack.includes(cleanAge)) {
          score += 25;
          reasons.push(`उम्र: ${cleanAge}`);
        }

        return { report: r, score, reasons };
      })
      .filter((item) => {
        if (!cleanKeyword && !colorWord && !cleanAge) return false;
        return item.score > 0;
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [reports, keyword, selectedColor, ageHint, targetType]);

  const hasQuery = Boolean(keyword.trim() || selectedColor || ageHint.trim());

  return (
    <div className="bg-gradient-to-br from-indigo-50 via-white to-sky-50 border-2 border-indigo-200 rounded-3xl p-4 shadow-xs space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 border border-indigo-300 text-indigo-800 flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-600 text-white px-2 py-0.5 rounded-full inline-block">
              फ़ोटो व विवरण मिलान सहायक
            </span>
            <h3 className="text-sm sm:text-base font-black text-indigo-950 mt-1">
              खोया-पाया त्वरित मिलान (Visual Match Helper)
            </h3>
            <p className="text-[11px] text-stone-600 font-medium leading-snug">
              बच्चे/व्यक्ति या सामान की फ़ोटो के साथ कपड़े के रंग, उम्र और पहचान लिखकर दर्ज रिपोर्टों से तुरंत मिलान करें।
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="px-3 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black shrink-0 transition-all active:scale-95"
        >
          {isOpen ? 'बंद करें' : 'खोलें'}
        </button>
      </div>

      {isOpen && (
        <div className="space-y-3 pt-2 border-t border-indigo-100 animate-fade-in">
          {/* Privacy-first notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-2.5 text-[11px] text-amber-950 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>गोपनीयता व पारदर्शिता:</strong> चुनी गई फ़ोटो केवल आपके मोबाइल स्क्रीन पर तुलना हेतु दिखती है, यह किसी सर्वर या बाहरी AI पर अपलोड नहीं होती। अंतिम पुष्टि केंद्रीय सहायता केंद्र पर ही की जाती है।
            </span>
          </div>

          {/* Photo preview uploader */}
          <div className="flex items-center gap-3">
            <label className="cursor-pointer flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white border-2 border-dashed border-indigo-300 hover:border-indigo-500 text-xs font-black text-indigo-900 transition-all">
              <ImagePlus className="w-4 h-4 text-indigo-600" />
              <span>{previewUrl ? 'फ़ोटो बदलें' : 'फ़ोटो चुनें / कैमरा'}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </label>

            {previewUrl && (
              <div className="relative">
                <img
                  src={previewUrl}
                  alt="चयनित तुलना फ़ोटो"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-400 shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setPreviewUrl(null)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xs"
                  aria-label="फ़ोटो हटाएं"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* Filter attributes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as 'ALL' | 'FOUND' | 'LOST')}
              className="p-2.5 rounded-xl border border-stone-300 bg-white font-bold text-stone-800"
            >
              <option value="ALL">सभी रिपोर्ट देखें</option>
              <option value="FOUND">केवल मिले हुए (FOUND)</option>
              <option value="LOST">केवल खोए हुए (LOST)</option>
            </select>

            <select
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="p-2.5 rounded-xl border border-stone-300 bg-white font-bold text-stone-800"
            >
              <option value="">कपड़े / सामान का रंग चुनें</option>
              {COLOR_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="उम्र (जैसे: 6 वर्ष)"
              value={ageHint}
              onChange={(e) => setAgeHint(e.target.value)}
              className="p-2.5 rounded-xl border border-stone-300 bg-white font-medium text-stone-900"
            />
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="नाम, पहचान चिन्ह, स्थान या वस्तु का विवरण लिखें..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 bg-white text-xs font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Results */}
          {hasQuery && (
            <div className="space-y-2 pt-1">
              {matchedReports.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-3 text-xs text-stone-600 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-medium">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    अभी कोई संभावित मिलान नहीं मिला। कृपया नई रिपोर्ट दर्ज करें या नियंत्रण कक्ष में संपर्क करें।
                  </span>
                  <a
                    href="tel:112"
                    className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-black text-[11px] shrink-0 flex items-center gap-1"
                  >
                    <PhoneCall className="w-3 h-3" />
                    112
                  </a>
                </div>
              ) : (
                matchedReports.map(({ report, score, reasons }) => (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => onSelectReport(report)}
                    className="w-full text-left bg-white border-2 border-emerald-200 hover:border-emerald-400 rounded-2xl p-3 space-y-1.5 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-stone-900">{report.title}</span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                        मिलान स्कोर {Math.min(100, score)}%
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 line-clamp-2">{report.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {reasons.map((reason, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-bold bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-md border border-indigo-200"
                        >
                          ✓ {reason}
                        </span>
                      ))}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
