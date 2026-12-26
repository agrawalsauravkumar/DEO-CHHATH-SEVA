/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bus, Car, Compass, Info, MapPin, Navigation, Plane, Train } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { useApp } from '../context/AppContext';

export const HowToReachScreen: React.FC = () => {
  const { language, navigate } = useApp();
  const isEnglish = language === 'en';

  const routes = [
    {
      cityHi: 'औरंगाबाद शहर',
      cityEn: 'Aurangabad Town',
      dist: '~18 km',
      timeHi: '30–40 मिनट',
      timeEn: '30–40 min',
      modeHi: 'बस / ऑटो / निजी वाहन (SH / ग्रामीण मार्ग)',
      modeEn: 'Bus / Auto / Private vehicle',
    },
    {
      cityHi: 'अनुग्रह नारायण रोड (AOR) स्टेशन',
      cityEn: 'Anugrah Narayan Road (AOR) Station',
      dist: '~16–22 km',
      timeHi: '35–50 मिनट',
      timeEn: '35–50 min',
      modeHi: 'निकटतम प्रमुख रेलवे स्टेशन • ऑटो / टैक्सी / विशेष बस',
      modeEn: 'Nearest major railhead • Auto / Taxi / Special bus',
    },
    {
      cityHi: 'गया जंक्शन व गया एयरपोर्ट',
      cityEn: 'Gaya Junction & Gaya Airport',
      dist: '~75–85 km',
      timeHi: '2–2.5 घंटे',
      timeEn: '2–2.5 hrs',
      modeHi: 'NH-19 व औरंगाबाद मार्ग से बस / टैक्सी',
      modeEn: 'Via NH-19 & Aurangabad by bus / taxi',
    },
    {
      cityHi: 'पटना (राजधानी)',
      cityEn: 'Patna (Capital)',
      dist: '~145–155 km',
      timeHi: '3.5–4.5 घंटे',
      timeEn: '3.5–4.5 hrs',
      modeHi: 'NH-139 (दाउदनगर–औरंगाबाद) अथवा ट्रेन से AOR',
      modeEn: 'Via NH-139 (Daudnagar–Aurangabad) or train to AOR',
    },
    {
      cityHi: 'रांची (झारखंड)',
      cityEn: 'Ranchi (Jharkhand)',
      dist: '~210–225 km',
      timeHi: '5–6 घंटे',
      timeEn: '5–6 hrs',
      modeHi: 'डाल्टनगंज / जीटी रोड मार्ग से बस या वाहन',
      modeEn: 'Via Daltonganj / GT Road by bus or car',
    },
    {
      cityHi: 'वाराणसी (उत्तर प्रदेश)',
      cityEn: 'Varanasi (Uttar Pradesh)',
      dist: '~175–185 km',
      timeHi: '4–5 घंटे',
      timeEn: '4–5 hrs',
      modeHi: 'NH-19 (सासाराम–डेहरी–औरंगाबाद) मार्ग',
      modeEn: 'Via NH-19 (Sasaram–Dehri–Aurangabad)',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] pb-[calc(9.5rem+env(safe-area-inset-bottom))]">
      <TopBar title={isEnglish ? 'How to Reach Deo' : 'देव आने का मार्ग गाइड'} showBack />

      <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
        <section
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="overflow-hidden rounded-[2rem] border text-white shadow-lg"
        >
          <div className="relative h-44 w-full">
            <img
              src="/images/chhath/deo-sun-temple.jpg"
              alt={isEnglish ? 'Deo Surya Mandir, Aurangabad, Bihar' : 'देव सूर्य मंदिर, औरंगाबाद, बिहार'}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex items-end p-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F3DC9B]">
                  {isEnglish ? 'Travel Guide • Deo, Aurangabad, Bihar' : 'यात्रा मार्गदर्शिका • देव, औरंगाबाद, बिहार'}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold leading-snug text-white mt-0.5">
                  {isEnglish ? 'How to Reach Deo Surya Mandir' : 'देव सूर्य मंदिर कैसे पहुँचें'}
                </h1>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate('map')}
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-[var(--theme-secondary)] px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:brightness-110"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>{isEnglish ? 'Open Deo Live Map' : 'देव सेवा नक्शा खोलें'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('parking')}
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-4 text-xs sm:text-sm font-bold text-white hover:bg-white/20"
            >
              <Car className="h-4 w-4" aria-hidden="true" />
              <span>{isEnglish ? 'View Parking Zones' : 'पार्किंग स्थल देखें'}</span>
            </button>
          </div>
        </section>

        {/* Quick Modes */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs space-y-1.5">
            <Train className="h-6 w-6 text-[var(--theme-secondary)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-stone-900">{isEnglish ? 'By Train' : 'ट्रेन द्वारा'}</h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              {isEnglish
                ? 'Nearest major station: Anugrah Narayan Road (AOR). Alternate: Dehri-on-Sone & Gaya Jn.'
                : 'निकटतम स्टेशन: अनुग्रह नारायण रोड (AOR)। अन्य विकल्प: डेहरी-ऑन-सोन व गया जंक्शन।'}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs space-y-1.5">
            <Bus className="h-6 w-6 text-[var(--theme-secondary)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-stone-900">{isEnglish ? 'By Road / Bus' : 'सड़क / बस द्वारा'}</h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              {isEnglish
                ? 'Well connected via NH-19 (GT Road) & Aurangabad town. Use P1/P2/P3 parking during Mela.'
                : 'NH-19 (जीटी रोड) और औरंगाबाद से सीधा सड़क संपर्क। मेले में वाहन P1/P2/P3 में पार्क करें।'}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs space-y-1.5">
            <Plane className="h-6 w-6 text-[var(--theme-secondary)]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-stone-900">{isEnglish ? 'By Air' : 'हवाई मार्ग'}</h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              {isEnglish
                ? 'Nearest airport: Gaya International Airport (~85 km). Major hub: Patna Airport (~155 km).'
                : 'निकटतम एयरपोर्ट: गया (~85 किमी)। बड़ा एयरपोर्ट: पटना (~155 किमी)।'}
            </p>
          </div>
        </section>

        {/* Distance Table */}
        <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Compass className="h-5 w-5 text-[var(--theme-primary)]" aria-hidden="true" />
            <span>{isEnglish ? 'Key Routes & Approximate Distances' : 'प्रमुख शहर व अनुमानित दूरी'}</span>
          </h2>
          <div className="space-y-2.5">
            {routes.map((r) => (
              <div
                key={r.cityEn}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50 p-3.5"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--theme-secondary)] mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900">{isEnglish ? r.cityEn : r.cityHi}</p>
                    <p className="text-xs text-stone-600">{isEnglish ? r.modeEn : r.modeHi}</p>
                  </div>
                </div>
                <div className="shrink-0 sm:text-right pl-6 sm:pl-0">
                  <span className="inline-block rounded-full bg-white border border-stone-200 px-3 py-1 text-xs font-bold text-stone-900">
                    {r.dist} • {isEnglish ? r.timeEn : r.timeHi}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <Info className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            {isEnglish
              ? 'Distances and travel times are approximate estimates. During Chhath Mela, follow official district traffic diversions and announcements.'
              : 'दी गई दूरियाँ व समय अनुमानित हैं। छठ मेले के दौरान जिला प्रशासन के ताज़ा ट्रैफ़िक डायवर्जन और आधिकारिक सूचनाओं का पालन करें।'}
          </p>
        </div>

        <BrandFooter language={language} />
      </main>
    </div>
  );
};
