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
  const { navigate, setSelectedMapItem } = useApp();

  const ghats = [
    {
      id: 'surya-kund',
      name: 'सूर्य कुंड महातीर्थ घाट',
      nameEn: 'Surya Kund Mahatirth Ghat',
      tagline: 'मुख्य छठ महापर्व अर्घ्य सरोवर (Western & Southern Banks)',
      description: 'लाखों छठ व्रतियों का पावन अर्घ्य स्थल। भगवान भास्कर को प्रातः एवं सांध्य अर्घ्य अर्पण का मुख्य केंद्र।',
      landmark: 'सूर्य मंदिर सिंहद्वार के सम्मुख',
      distance: '200 मी',
      walkingTime: '3 मिनट',
      latitude: 24.6538,
      longitude: 84.4375,
      isVerified: true,
      crowdStatus: {
        label: 'मध्यम भीड़ (कतारबद्ध)',
        color: 'bg-amber-100 text-amber-900 border-amber-300',
        badge: '🟡 मध्यम भीड़',
        percent: 68,
        barColor: 'bg-amber-500',
        diversion: 'मुख्य पश्चिमी तट पर भीड़ बढ़ने पर उत्तरी घाट या रुद्र कुंड सरोवर का उपयोग करें।',
      },
      waterSafety: {
        depthLabel: '3 - 5 फीट (सुरक्षित क्षेत्र)',
        maxSafeFeet: 5,
        currentFeet: 3.8,
        barPercent: 72,
        barColor: 'from-emerald-500 via-amber-400 to-rose-500',
        sdrfStatus: 'SDRF वोट, गोताखोर व लाइफ जैकेट पोस्ट सक्रिय',
        rescuePoints: 'दक्षिणी व उत्तरी तट पर 2 आपातकालीन रेस्क्यू पोस्ट',
      },
      safetyAlert: 'सुरक्षा सूचना: पक्की सीढ़ियों पर ही अर्घ्य दें। लाल झंडे व बैरिकेडिंग से आगे गहरा जल है। SDRF व लाइफगार्ड तैनात हैं। (सुरक्षित गहराई: 3-5 फीट)',
      nearbyFacilities: {
        parking: 'P1 डिग्री कॉलेज (450 मी), P2 हाई स्कूल (350 मी)',
        medical: 'सूर्य कुंड प्राथमिक चिकित्सा सहायता पोस्ट (108)',
        toilet: 'सूर्य कुंड दक्षिणी तट महिला/दिव्यांग शौचालय',
        water: 'NextGen अमृत शीतल पेय जल केंद्र (0 मी)',
        help: 'केंद्रीय मेला सहायता नियंत्रण कक्ष (100 मी)',
      },
      gradient: 'from-amber-600/20 via-orange-500/10 to-transparent',
      borderColor: 'border-amber-400',
    },
    {
      id: 'rudra-kund',
      name: 'रुद्र कुंड पावन सरोवर घाट',
      nameEn: 'Rudra Kund Sacred Ghat',
      tagline: 'द्वितीय अर्घ्य एवं स्नान सरोवर (Eastern Corridor)',
      description: 'सूर्य कुंड के निकट स्थित शांत व पावन सरोवर। परिक्रमा मार्ग, महिला चेंजिंग रूम एवं अतिरिक्त अर्घ्य वेदी उपलब्ध।',
      landmark: 'रुद्र कुंड लिंक मार्ग, देव',
      distance: '650 मी',
      walkingTime: '8 मिनट',
      latitude: 24.6525,
      longitude: 84.4358,
      isVerified: true,
      crowdStatus: {
        label: 'सामान्य भीड़ (सुगम)',
        color: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        badge: '🟢 सुगम अर्घ्य',
        percent: 38,
        barColor: 'bg-emerald-500',
        diversion: 'आरामदायक अर्घ्य व स्नान हेतु सर्वोत्तम वैकल्पिक सरोवर।',
      },
      waterSafety: {
        depthLabel: '2.5 - 4 फीट (अत्यंत सुरक्षित)',
        maxSafeFeet: 5,
        currentFeet: 3.0,
        barPercent: 52,
        barColor: 'from-emerald-500 via-emerald-400 to-amber-400',
        sdrfStatus: 'स्थानीय लाइफगार्ड व रस्सा-सुरक्षा व्यवस्था उपलब्ध',
        rescuePoints: 'पूर्वी प्रवेश द्वार के पास स्वयंसेवक सहायता पोस्ट',
      },
      safetyAlert: 'सुरक्षित घाट: बच्चों व वृद्ध व्रतियों हेतु अत्यंत शांत व सुगम जलस्तर (गहराई: 2.5-4 फीट)।',
      nearbyFacilities: {
        parking: 'P2 राजा जगन्नाथ हाई स्कूल (400 मी)',
        medical: 'रुद्र कुंड प्राथमिक स्वास्थ्य पोस्ट',
        toilet: 'थाना मोड़ सार्वजनिक सुलभ शौचालय (250 मी)',
        water: 'रुद्र कुंड मार्ग शुद्ध जल केंद्र',
        help: 'स्वयंसेवक सहायता पॉइंट 4',
      },
      gradient: 'from-sky-600/20 via-blue-500/10 to-transparent',
      borderColor: 'border-sky-400',
    },
    {
      id: 'brahma-kund',
      name: 'ब्रह्म कुंड ऐतिहासिक सरोवर घाट',
      nameEn: 'Brahma Kund Heritage Ghat',
      tagline: 'तृतीय शांत अर्घ्य सरोवर (Southern Heritage Zone)',
      description: 'भीड़ से अलग अत्यंत शांत व पवित्र सरोवर। स्वच्छ जल, परिक्रमा चबूतरा एवं निःशुल्क दउरा रखने की छायादार व्यवस्था।',
      landmark: 'रानी तालाब मार्ग, देव',
      distance: '900 मी',
      walkingTime: '11 मिनट',
      latitude: 24.6508,
      longitude: 84.4342,
      isVerified: true,
      crowdStatus: {
        label: 'अल्प भीड़ (अत्यंत शांत)',
        color: 'bg-sky-100 text-sky-900 border-sky-300',
        badge: '🟢 शांत वातावरण',
        percent: 22,
        barColor: 'bg-sky-500',
        diversion: 'वरिष्ठ नागरिकों व छोटे बच्चों के साथ शांत अर्घ्य हेतु उपयुक्त।',
      },
      waterSafety: {
        depthLabel: '2 - 3.5 फीट (सुरक्षित समतल घाट)',
        maxSafeFeet: 5,
        currentFeet: 2.5,
        barPercent: 40,
        barColor: 'from-emerald-500 to-sky-400',
        sdrfStatus: 'बैरिकेडिंग व स्थानीय सुरक्षा निगरानी',
        rescuePoints: 'रानी तालाब मार्ग प्रवेश बिंदु सहायता डेस्क',
      },
      safetyAlert: 'स्वच्छ जल एवं समतल घाट। बुजुर्गों के लिए सुगम प्रवेश द्वार।',
      nearbyFacilities: {
        parking: 'P3 ब्लॉक परिसर पार्किंग (300 मी)',
        medical: 'सामुदायिक स्वास्थ्य केंद्र देव (500 मी)',
        toilet: 'सार्वजनिक चल शौचालय यूनिट 2',
        water: 'शुद्ध पेयजल टैंकर पॉइंट',
        help: 'नागरिक सेवा सहायता दल',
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
    <section aria-label="छठ घाट निर्देशिका" className="space-y-4 font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      {/* Section Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-2xl">☀️</span>
          <div>
            <h3 className="text-base sm:text-lg font-black text-stone-900 leading-tight">
              छठ घाट व कुंड (Sacred Ghats & Crowd Status)
            </h3>
            <p className="text-[11px] text-stone-500 font-bold">
              पवित्र अर्घ्य सरोवर, लाइव भीड़ स्थिति, सुरक्षा व सुगम पैदल रास्ता
            </p>
          </div>
        </div>
        <span className="text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full shrink-0">
          अधिकृत घाट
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
                  <h4 className="text-base font-black text-[#075985] leading-tight">
                    {ghat.name}
                  </h4>
                  <span className="inline-flex items-center gap-1 text-[10px] font-black bg-emerald-50 text-emerald-800 border border-emerald-300 px-2 py-0.2 rounded-full">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>VERIFIED</span>
                  </span>
                  <span className={`text-[10px] font-black border px-2 py-0.2 rounded-full ${ghat.crowdStatus.color}`}>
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
                    भीड़ स्तर (मार्गदर्शक)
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
                    जलस्तर सुरक्षा मीटर
                  </span>
                  <span className="text-[10px] bg-white px-1.5 py-0.5 rounded-md border border-sky-200">
                    ~{ghat.waterSafety.currentFeet} ft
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
                  📍 {ghat.waterSafety.rescuePoints} • अनुमानित/मार्गदर्शक डेटा (अंतिम निर्णय हेतु घाट पर तैनात SDRF के निर्देश मानें)
                </span>
              </p>
            </div>

            {/* Nearby Verified Facilities Grid */}
            <div className="bg-stone-50/90 rounded-2xl p-3 border border-stone-200/80 space-y-2 text-xs relative z-10">
              <span className="text-[10px] font-black uppercase tracking-wider text-stone-500 block">
                घाट के समीप आवश्यक सुविधाएँ:
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-stone-700 font-medium">
                <div className="flex items-center gap-1.5">
                  <span>🅿️</span>
                  <span className="truncate"><strong>पार्किंग:</strong> {ghat.nearbyFacilities.parking}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>🚑</span>
                  <span className="truncate"><strong>चिकित्सा:</strong> {ghat.nearbyFacilities.medical}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>🚻</span>
                  <span className="truncate"><strong>शौचालय:</strong> {ghat.nearbyFacilities.toilet}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>💧</span>
                  <span className="truncate"><strong>पेयजल:</strong> {ghat.nearbyFacilities.water}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-rose-900 font-bold border-t border-stone-200/60">
                <span>🆘</span>
                <span><strong>सहायता केंद्र:</strong> {ghat.nearbyFacilities.help}</span>
              </div>
            </div>

            {/* Direct Action: रास्ता देखें */}
            <div className="flex items-center justify-between pt-1 relative z-10">
              <span className="text-xs text-stone-500 font-bold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-700" />
                <span>{ghat.landmark}</span>
              </span>

              <button
                onClick={() => handleNavigateToGhat(ghat.id)}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 font-black text-xs rounded-xl shadow-xs flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <Compass className="w-4 h-4 text-stone-950" />
                <span>घाट का रास्ता दिखाएँ</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
