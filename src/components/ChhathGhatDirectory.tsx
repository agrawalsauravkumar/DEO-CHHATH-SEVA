/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../context/AppContext';
import { DEO_LOCATIONS } from '../data/deoData';
import {
  Navigation,
  MapPin,
  Droplets,
  ShieldCheck,
  Compass,
  ArrowRight,
  Car,
  HeartPulse,
  Sparkles,
  AlertTriangle,
  Users,
} from 'lucide-react';

export const ChhathGhatDirectory: React.FC = () => {
  const { navigate, setSelectedMapItem, language } = useApp();
  const isEnglish = language === 'en';

  const ghats = [
    {
      id: 'surya-kund',
      name: isEnglish ? 'Surya Kund Mahatirth Ghat' : 'सूर्य कुंड महातीर्थ घाट',
      tagline: isEnglish
        ? 'Main Chhath Arghya Sarovar (Western & Southern Banks)'
        : 'मुख्य छठ महापर्व अर्घ्य सरोवर (पश्चिमी व दक्षिणी तट)',
      description: isEnglish
        ? 'Sacred Arghya pond visited by lakhs of devotees. Central venue for morning and evening sun offerings.'
        : 'लाखों छठ व्रतियों का पावन अर्घ्य स्थल। भगवान भास्कर को प्रातः एवं सांध्य अर्घ्य अर्पण का मुख्य केंद्र।',
      landmark: isEnglish ? 'Opposite Surya Mandir Gate' : 'सूर्य मंदिर सिंहद्वार के सम्मुख',
      distance: isEnglish ? '200 m' : '200 मी',
      walkingTime: isEnglish ? '3 min' : '3 मिनट',
      latitude: 24.6538,
      longitude: 84.4375,
      isVerified: true,
      crowdStatus: {
        color: 'bg-amber-100 text-amber-900 border-amber-300',
        badge: isEnglish ? '🟡 Moderate Crowd' : '🟡 मध्यम भीड़',
        percent: 68,
        barColor: 'bg-amber-500',
        diversion: isEnglish
          ? 'If western bank gets crowded, consider the northern bank or Rudra Kund.'
          : 'मुख्य पश्चिमी तट पर भीड़ बढ़ने पर उत्तरी घाट या रुद्र कुंड सरोवर का उपयोग करें।',
      },
      waterSafety: {
        depthLabel: isEnglish ? '3–5 ft (Safe zone)' : '3 - 5 फीट (सुरक्षित क्षेत्र)',
        currentFeet: 3.8,
        barPercent: 72,
        barColor: 'from-emerald-500 via-amber-400 to-rose-500',
        sdrfStatus: isEnglish
          ? 'SDRF boat, divers & life-jacket post advisory'
          : 'एसडीआरएफ नाव, गोताखोर व लाइफ जैकेट सहायता पोस्ट',
        rescuePoints: isEnglish
          ? '2 rescue posts on southern & northern banks'
          : 'दक्षिणी व उत्तरी तट पर 2 आपातकालीन रेस्क्यू पोस्ट',
      },
      safetyAlert: isEnglish
        ? 'Safety Notice: Offer Arghya from paved steps only. Deep water lies beyond the red barricading.'
        : 'सुरक्षा सूचना: पक्की सीढ़ियों पर ही अर्घ्य दें। लाल झंडे व बैरिकेडिंग से आगे गहरा जल है। सुरक्षित गहराई: 3-5 फीट।',
      nearbyFacilities: {
        parking: isEnglish
          ? 'P1 High School (350 m), P2 Degree College (450 m)'
          : 'P1 हाई स्कूल (350 मी), P2 डिग्री कॉलेज (450 मी)',
        medical: isEnglish ? 'Surya Kund First Aid Post (108)' : 'सूर्य कुंड प्राथमिक चिकित्सा सहायता पोस्ट (108)',
        toilet: isEnglish ? 'South Bank Women / Accessible Toilets' : 'सूर्य कुंड दक्षिणी तट महिला/दिव्यांग शौचालय',
        water: isEnglish ? 'NextGen Free Drinking Water Center (0 m)' : 'नेक्स्टजेन अमृत शीतल पेय जल केंद्र (0 मी)',
        help: isEnglish ? 'Central Mela Control Room (100 m)' : 'केंद्रीय मेला सहायता नियंत्रण कक्ष (100 मी)',
      },
      gradient: 'from-amber-600/20 via-orange-500/10 to-transparent',
      borderColor: 'border-amber-400',
    },
    {
      id: 'rudra-kund',
      name: isEnglish ? 'Rudra Kund Sacred Ghat' : 'रुद्र कुंड पावन सरोवर घाट',
      tagline: isEnglish
        ? 'Secondary Arghya & Bathing Pond (Eastern Corridor)'
        : 'द्वितीय अर्घ्य एवं स्नान सरोवर (पूर्वी मार्ग)',
      description: isEnglish
        ? 'Peaceful sacred pond near Surya Kund with parikrama path, women changing rooms, and extra Arghya steps.'
        : 'सूर्य कुंड के निकट स्थित शांत व पावन सरोवर। परिक्रमा मार्ग, महिला चेंजिंग रूम एवं अतिरिक्त अर्घ्य वेदी उपलब्ध।',
      landmark: isEnglish ? 'Rudra Kund Link Road, Deo' : 'रुद्र कुंड लिंक मार्ग, देव',
      distance: isEnglish ? '650 m' : '650 मी',
      walkingTime: isEnglish ? '8 min' : '8 मिनट',
      latitude: 24.6525,
      longitude: 84.4358,
      isVerified: true,
      crowdStatus: {
        color: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        badge: isEnglish ? '🟢 Easy Access' : '🟢 सुगम अर्घ्य',
        percent: 38,
        barColor: 'bg-emerald-500',
        diversion: isEnglish
          ? 'Best alternate pond for a calm and spacious Arghya offering.'
          : 'आरामदायक अर्घ्य व स्नान हेतु सर्वोत्तम वैकल्पिक सरोवर।',
      },
      waterSafety: {
        depthLabel: isEnglish ? '2.5–4 ft (Very safe)' : '2.5 - 4 फीट (अत्यंत सुरक्षित)',
        currentFeet: 3.0,
        barPercent: 52,
        barColor: 'from-emerald-500 via-emerald-400 to-amber-400',
        sdrfStatus: isEnglish
          ? 'Lifeguards & rope-safety barrier advisory'
          : 'स्थानीय लाइफगार्ड व रस्सा-सुरक्षा व्यवस्था',
        rescuePoints: isEnglish
          ? 'Volunteer help post near eastern entrance'
          : 'पूर्वी प्रवेश द्वार के पास स्वयंसेवक सहायता पोस्ट',
      },
      safetyAlert: isEnglish
        ? 'Calm & accessible water level suitable for children and senior citizens (depth: 2.5–4 ft).'
        : 'सुरक्षित घाट: बच्चों व वृद्ध व्रतियों हेतु अत्यंत शांत व सुगम जलस्तर (गहराई: 2.5-4 फीट)।',
      nearbyFacilities: {
        parking: isEnglish ? 'P1 Raja Jagannath High School (400 m)' : 'P1 राजा जगन्नाथ हाई स्कूल (400 मी)',
        medical: isEnglish ? 'Rudra Kund First Aid Post' : 'रुद्र कुंड प्राथमिक स्वास्थ्य पोस्ट',
        toilet: isEnglish ? 'Thana Mor Sulabh Toilet (250 m)' : 'थाना मोड़ सार्वजनिक सुलभ शौचालय (250 मी)',
        water: isEnglish ? 'Rudra Kund Drinking Water Point' : 'रुद्र कुंड मार्ग शुद्ध जल केंद्र',
        help: isEnglish ? 'Volunteer Help Point 4' : 'स्वयंसेवक सहायता पॉइंट 4',
      },
      gradient: 'from-sky-600/20 via-blue-500/10 to-transparent',
      borderColor: 'border-sky-400',
    },
    {
      id: 'brahma-kund',
      name: isEnglish ? 'Brahma Kund Heritage Ghat' : 'ब्रह्म कुंड ऐतिहासिक सरोवर घाट',
      tagline: isEnglish
        ? 'Quiet Heritage Arghya Pond (Southern Zone)'
        : 'तृतीय शांत अर्घ्य सरोवर (दक्षिणी क्षेत्र)',
      description: isEnglish
        ? 'Calm heritage pond away from heavy crowds with clean water, parikrama platform, and shaded daura resting area.'
        : 'भीड़ से अलग अत्यंत शांत व पवित्र सरोवर। स्वच्छ जल, परिक्रमा चबूतरा एवं निःशुल्क दउरा रखने की छायादार व्यवस्था।',
      landmark: isEnglish ? 'Rani Talab Road, Deo' : 'रानी तालाब मार्ग, देव',
      distance: isEnglish ? '900 m' : '900 मी',
      walkingTime: isEnglish ? '11 min' : '11 मिनट',
      latitude: 24.6508,
      longitude: 84.4325,
      isVerified: true,
      crowdStatus: {
        color: 'bg-sky-100 text-sky-900 border-sky-300',
        badge: isEnglish ? '🟢 Peaceful' : '🟢 शांत वातावरण',
        percent: 22,
        barColor: 'bg-sky-500',
        diversion: isEnglish
          ? 'Ideal for senior citizens and families with young children.'
          : 'वरिष्ठ नागरिकों व छोटे बच्चों के साथ शांत अर्घ्य हेतु उपयुक्त।',
      },
      waterSafety: {
        depthLabel: isEnglish ? '2–3.5 ft (Flat safe bank)' : '2 - 3.5 फीट (सुरक्षित समतल घाट)',
        currentFeet: 2.5,
        barPercent: 40,
        barColor: 'from-emerald-500 to-sky-400',
        sdrfStatus: isEnglish
          ? 'Barricading & local safety watch'
          : 'बैरिकेडिंग व स्थानीय सुरक्षा निगरानी',
        rescuePoints: isEnglish
          ? 'Help desk at Rani Talab Road entry'
          : 'रानी तालाब मार्ग प्रवेश बिंदु सहायता डेस्क',
      },
      safetyAlert: isEnglish
        ? 'Clean water and flat steps for comfortable senior entry.'
        : 'स्वच्छ जल एवं समतल घाट। बुजुर्गों के लिए सुगम प्रवेश द्वार।',
      nearbyFacilities: {
        parking: isEnglish ? 'P3 Block Office Parking (300 m)' : 'P3 ब्लॉक परिसर पार्किंग (300 मी)',
        medical: isEnglish ? 'CHC Deo Hospital (500 m)' : 'सामुदायिक स्वास्थ्य केंद्र देव (500 मी)',
        toilet: isEnglish ? 'Mobile Toilet Unit 2' : 'सार्वजनिक चल शौचालय यूनिट 2',
        water: isEnglish ? 'Drinking Water Tanker Point' : 'शुद्ध पेयजल टैंकर पॉइंट',
        help: isEnglish ? 'Civic Seva Support Team' : 'नागरिक सेवा सहायता दल',
      },
      gradient: 'from-emerald-600/20 via-teal-500/10 to-transparent',
      borderColor: 'border-emerald-400',
    },
  ];

  const handleNavigateToGhat = (ghatId: string) => {
    const loc = DEO_LOCATIONS.find((l) => l.id === ghatId) || DEO_LOCATIONS[1];
    setSelectedMapItem(loc);
    navigate('navigation-preview');
  };

  return (
    <section
      aria-label={isEnglish ? 'Sacred Ghats Directory' : 'छठ घाट निर्देशिका'}
      className="space-y-4"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-2xl">☀️</span>
          <div>
            <h3 className="text-base sm:text-lg font-black text-stone-900 leading-tight">
              {isEnglish ? 'Sacred Ghats & Kunds' : 'छठ घाट व कुंड'}
            </h3>
            <p className="text-[11px] text-stone-500 font-bold">
              {isEnglish
                ? 'Arghya ponds, crowd guidance, water safety & walking routes'
                : 'पवित्र अर्घ्य सरोवर, भीड़ मार्गदर्शक, सुरक्षा व सुगम पैदल रास्ता'}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full shrink-0">
          {isEnglish ? 'Official Ghats' : 'अधिकृत घाट'}
        </span>
      </div>

      {/* Ghat Cards */}
      <div className="space-y-4">
        {ghats.map((ghat) => (
          <div
            key={ghat.id}
            className={`bg-white border ${ghat.borderColor} rounded-3xl p-4 sm:p-6 shadow-md relative overflow-hidden space-y-4 transition-all hover:shadow-lg`}
          >
            {/* Subtle River Wave Gradient Background */}
            <div className={`absolute top-0 right-0 w-48 h-32 bg-gradient-to-bl ${ghat.gradient} rounded-bl-full pointer-events-none`} />

            {/* Top Row: Name, Tagline & Badges */}
            <div className="flex items-start justify-between gap-2 relative z-10">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-base font-black text-[var(--chhath-royal-blue)] leading-tight">
                    {ghat.name}
                  </h4>
                  <span className="inline-flex items-center gap-1 text-[10px] font-black bg-emerald-50 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>{isEnglish ? 'Verified' : 'सत्यापित'}</span>
                  </span>
                  <span className={`text-[10px] font-black border px-2 py-0.5 rounded-full ${ghat.crowdStatus.color}`}>
                    {ghat.crowdStatus.badge}
                  </span>
                </div>
                <p className="text-xs font-bold text-amber-900">
                  {ghat.tagline}
                </p>
              </div>

              {/* Walking ETA Badge */}
              <div className="text-right shrink-0 bg-stone-50 border border-stone-200 px-2.5 py-1 rounded-xl">
                <span className="block text-xs font-black text-stone-900 leading-none">
                  {ghat.walkingTime}
                </span>
                <span className="text-[10px] text-stone-500 font-semibold block mt-0.5">
                  ({ghat.distance})
                </span>
              </div>
            </div>

            {/* Description */}
            <p className="text-xs text-stone-600 leading-relaxed relative z-10">
              {ghat.description}
            </p>

            {/* Water Depth, SDRF Safety Meter & Crowd Advisory */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 relative z-10">
              {/* Crowd Density Gauge */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-black text-stone-800">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-amber-700" />
                    {isEnglish ? 'Crowd level (advisory)' : 'भीड़ स्तर (मार्गदर्शक)'}
                  </span>
                  <span>{ghat.crowdStatus.percent}%</span>
                </div>
                <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${ghat.crowdStatus.barColor}`}
                    style={{ width: `${ghat.crowdStatus.percent}%` }}
                  />
                </div>
                <p className="text-[10px] text-stone-700 font-medium leading-snug">
                  {ghat.crowdStatus.diversion}
                </p>
              </div>

              {/* Water Depth & SDRF Safety Gauge */}
              <div className="bg-sky-50/80 border border-sky-200/80 rounded-2xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-black text-sky-950">
                  <span className="flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-sky-700" />
                    {isEnglish ? 'Water Depth Advisory' : 'जलस्तर सुरक्षा मीटर'}
                  </span>
                  <span className="text-[10px] bg-white px-1.5 py-0.5 rounded-md border border-sky-200">
                    {isEnglish ? `~${ghat.waterSafety.currentFeet} ft` : `~${ghat.waterSafety.currentFeet} फ़ीट`}
                  </span>
                </div>
                <div className="relative w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${ghat.waterSafety.barColor}`}
                    style={{ width: `${ghat.waterSafety.barPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-sky-900 font-bold">
                  <span>{ghat.waterSafety.depthLabel}</span>
                </div>
                <p className="text-[10px] text-emerald-800 font-semibold leading-snug">
                  🛟 {ghat.waterSafety.sdrfStatus}
                </p>
              </div>
            </div>

            {/* Water Depth & Safety Alert */}
            <div className="bg-rose-50 border border-rose-200/80 rounded-2xl p-2.5 text-xs text-rose-950 flex items-start gap-2 relative z-10">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-snug font-medium">
                {ghat.safetyAlert}
                <span className="block text-[10px] text-rose-800/80 mt-0.5">
                  {isEnglish
                    ? `📍 ${ghat.waterSafety.rescuePoints} • Advisory estimate (follow on-site SDRF instructions)`
                    : `📍 ${ghat.waterSafety.rescuePoints} • अनुमानित/मार्गदर्शक डेटा (अंतिम निर्णय हेतु घाट पर तैनात सुरक्षा बल के निर्देश मानें)`}
                </span>
              </p>
            </div>

            {/* Nearby Verified Facilities Grid */}
            <div className="bg-stone-50/90 rounded-2xl p-3 border border-stone-200/80 space-y-2 text-xs relative z-10">
              <span className="text-[10px] font-black uppercase tracking-wider text-stone-500 block">
                {isEnglish ? 'Nearby essential facilities:' : 'घाट के समीप आवश्यक सुविधाएँ:'}
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-stone-700 font-medium">
                <div className="flex items-center gap-1.5">
                  <span>🅿️</span>
                  <span className="truncate">
                    <strong>{isEnglish ? 'Parking:' : 'पार्किंग:'}</strong> {ghat.nearbyFacilities.parking}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>🚑</span>
                  <span className="truncate">
                    <strong>{isEnglish ? 'Medical:' : 'चिकित्सा:'}</strong> {ghat.nearbyFacilities.medical}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>🚻</span>
                  <span className="truncate">
                    <strong>{isEnglish ? 'Toilets:' : 'शौचालय:'}</strong> {ghat.nearbyFacilities.toilet}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>💧</span>
                  <span className="truncate">
                    <strong>{isEnglish ? 'Water:' : 'पेयजल:'}</strong> {ghat.nearbyFacilities.water}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-rose-900 font-bold border-t border-stone-200/60">
                <span>🆘</span>
                <span>
                  <strong>{isEnglish ? 'Help Desk:' : 'सहायता केंद्र:'}</strong> {ghat.nearbyFacilities.help}
                </span>
              </div>
            </div>

            {/* Direct Action */}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-1 relative z-10">
              <span className="text-xs text-stone-500 font-bold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-700" />
                <span>{ghat.landmark}</span>
              </span>

              <button
                onClick={() => handleNavigateToGhat(ghat.id)}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 font-black text-xs rounded-xl shadow-xs flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <Compass className="w-4 h-4 text-stone-950" />
                <span>{isEnglish ? 'Show Ghat Route' : 'घाट का रास्ता दिखाएँ'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
