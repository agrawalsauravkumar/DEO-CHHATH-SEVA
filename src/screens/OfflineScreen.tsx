/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import { DeoChhathSevaLogo } from '../components/DeoChhathSevaLogo';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { WifiOff, DownloadCloud, ArrowRight } from 'lucide-react';

/**
 * OFFLINE SCREEN (Step 21 Requirement 14)
 * 🟠 आप Offline हैं
 * "कुछ सुविधाएँ सीमित हो सकती हैं।"
 * DEO CHHATH SEVA
 */
export const OfflineScreen: React.FC = () => {
  const { navigate, isOnline, language } = useApp();
  const isEnglish = language === 'en';

  return (
    <div className="min-h-screen bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col">
      <TopBar title={isEnglish ? 'Offline Status' : 'ऑफ़लाइन स्थिति'} showBack />

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 flex flex-col justify-between space-y-5">
        <div className="space-y-4 pt-2">
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-300 rounded-3xl p-6 text-center space-y-3 shadow-sm relative overflow-hidden">
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-44 h-44 bg-amber-400/20 rounded-full blur-2xl pointer-events-none" />
            <DeoChhathSevaLogo size={72} className="mx-auto drop-shadow-md relative z-10" />

            <div className="space-y-1 relative z-10">
              <h2 className="text-xl font-black text-amber-950">
                {isOnline
                  ? isEnglish ? 'Internet connection is available' : 'इंटरनेट कनेक्शन उपलब्ध है'
                  : isEnglish ? 'You are currently offline' : 'आप अभी ऑफ़लाइन हैं'}
              </h2>
              <p className="text-sm font-bold text-amber-800">
                {isOnline
                  ? isEnglish
                    ? 'Map tiles and online services can be refreshed.'
                    : 'मैप टाइलें और ऑनलाइन सेवाएँ फिर से लोड की जा सकती हैं।'
                  : isEnglish
                    ? 'Some online services may be unavailable.'
                    : 'कुछ ऑनलाइन सेवाएँ उपलब्ध नहीं होंगी।'}
              </p>
              <p className="text-xs text-stone-600 pt-1 leading-relaxed">
                {isEnglish
                  ? 'Device GPS works independently of the internet when permission is granted. Internet is needed for live map tiles and real-time updates.'
                  : 'डिवाइस जीपीएस इंटरनेट से अलग है और अनुमति मिलने पर ऑफ़लाइन भी स्थान दे सकता है। लाइव मैप टाइल और ताज़ा अपडेट के लिए इंटरनेट आवश्यक है।'}
              </p>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-stone-500">
              {isEnglish ? 'Offline Status:' : 'ऑफ़लाइन स्थिति:'}
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 border border-stone-200 font-bold text-stone-800">
                <span className="text-base">🗺️</span>
                <span>
                  {isEnglish
                    ? 'Saved verified locations and local route graph remain available offline.'
                    : 'पहले से सहेजे गए सत्यापित स्थान और लोकल मार्ग नेटवर्क ऑफ़लाइन उपलब्ध रहते हैं।'}
                </span>
              </div>

              <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 border border-stone-200 font-bold text-stone-800">
                <span className="text-base">📍</span>
                <span>
                  {isEnglish
                    ? 'Device GPS location can still be requested depending on device support.'
                    : 'डिवाइस जीपीएस स्थान अनुरोध किया जा सकता है; उपलब्धता डिवाइस पर निर्भर है।'}
                </span>
              </div>
              <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 border border-stone-200 font-bold text-stone-800">
                <span className="text-base">🚗</span>
                <span>
                  {isEnglish
                    ? 'Previously saved parking details, if stored on your device.'
                    : 'पहले से सहेजी गई पार्किंग जानकारी, यदि उपलब्ध हो।'}
                </span>
              </div>
              <div className="flex items-center gap-2.5 p-2 rounded-xl bg-rose-50 border border-rose-200 font-bold text-rose-900">
                <span className="text-base">🆘</span>
                <span>
                  {isEnglish
                    ? 'National helplines (112 / 108) work over mobile call even without internet.'
                    : '112 / 108 जैसी राष्ट्रीय हेल्पलाइन बिना इंटरनेट भी कॉल से उपलब्ध हैं।'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => navigate('offline-map')}
              className="w-full py-3.5 bg-gradient-to-r from-[#C85518] to-[#A93F0B] hover:brightness-110 active:scale-98 text-white font-bold rounded-2xl shadow-md text-sm flex items-center justify-center gap-2 transition-all"
            >
              <DownloadCloud className="w-5 h-5" />
              <span>{isEnglish ? 'Open Offline Map Manager' : 'ऑफ़लाइन नक्शा प्रबंधक देखें'}</span>
            </button>

            <button
              onClick={() => navigate('home')}
              className="w-full py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <span>{isEnglish ? 'Back to Home' : 'होम स्क्रीन पर वापस जाएँ'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <BrandFooter className="pt-4" language={language} />
      </main>
    </div>
  );
};
