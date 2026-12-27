/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import {
  Building2,
  PhoneCall,
  Navigation,
  MapPin,
  CheckCircle2,
  Users,
  Shield,
  Zap,
  Droplets,
  Heart,
  ExternalLink,
  BedDouble,
  Info,
} from 'lucide-react';
import { DEO_LOCATIONS } from '../data/deoData';

interface AccommodationItem {
  id: string;
  name: string;
  type: 'TENT_CITY' | 'DHARAMSHALA' | 'RAIN_BASERA';
  typeLabel: string;
  capacity: string;
  status: 'AMPLE' | 'FILLING' | 'FULL';
  statusLabel: string;
  fee: 'निःशुल्क (Free)' | 'सशुल्क (Nominal Fee)';
  locationDesc: string;
  facilities: string[];
  inCharge: string;
  phone: string;
  lat: number;
  lng: number;
}

const ACCOMMODATIONS: AccommodationItem[] = [
  {
    id: 'gandhi-maidan-tent',
    name: 'गांधी मैदान विशाल टेंट सिटी (जिला प्रशासन)',
    type: 'TENT_CITY',
    typeLabel: 'विशाल टेंट सिटी',
    capacity: '50,000 श्रद्धालु',
    status: 'AMPLE',
    statusLabel: 'पर्याप्त स्थान उपलब्ध',
    fee: 'निःशुल्क (Free)',
    locationDesc: 'गांधी मैदान, देव मेला प्रवेश मार्ग (सूर्य मंदिर से 800 मीटर)',
    facilities: ['निःशुल्क कंबल', '24 घंटे पेयजल', 'मोबाइल चार्जिंग प्वाइंट', 'चिकित्सा शिविर', 'सुरक्षा बल तैनात'],
    inCharge: 'कैंप प्रभारी: श्री आर. के. सिंह (दंडाधिकारी)',
    phone: '06186224200',
    lat: 24.6565,
    lng: 84.4285,
  },
  {
    id: 'raja-bagicha-camp',
    name: 'राजा बगीचा निःशुल्क आश्रय स्थल',
    type: 'RAIN_BASERA',
    typeLabel: 'आश्रय स्थल',
    capacity: '25,000 श्रद्धालु',
    status: 'AMPLE',
    statusLabel: 'पर्याप्त स्थान उपलब्ध',
    fee: 'निःशुल्क (Free)',
    locationDesc: 'राजा बगीचा परिसर, देव (सूर्य कुंड से 500 मीटर)',
    facilities: ['विशाल शेड', 'पेयजल टैंकर', 'अस्थाई बायो-टॉयलेट', 'प्रकाश व्यवस्था', 'हेल्प डेस्क'],
    inCharge: 'कैंप प्रभारी: मो. इरफान (प्रशासनिक अधिकारी)',
    phone: '06186224200',
    lat: 24.6548,
    lng: 84.4352,
  },
  {
    id: 'deo-high-school-camp',
    name: 'देव उच्च विद्यालय परिसर रैन बसेरा',
    type: 'RAIN_BASERA',
    typeLabel: 'रैन बसेरा',
    capacity: '15,000 श्रद्धालु',
    status: 'FILLING',
    statusLabel: 'सीमित स्थान शेष',
    fee: 'निःशुल्क (Free)',
    locationDesc: 'देव-अंबा मुख्य मार्ग, देव',
    facilities: ['पक्के हॉल', 'कंबल व दरी', 'महिला एवं पुरुष पृथक कक्ष', 'शुद्ध पेयजल'],
    inCharge: 'कैंप प्रभारी: श्री संजय कुमार',
    phone: '06186224200',
    lat: 24.6508,
    lng: 84.4325,
  },
  {
    id: 'surya-mandir-dharamshala',
    name: 'देव सूर्य मंदिर न्यास धर्मशाला',
    type: 'DHARAMSHALA',
    typeLabel: 'पक्की धर्मशाला',
    capacity: '3,000 श्रद्धालु',
    status: 'FILLING',
    statusLabel: 'कमरे तेजी से भर रहे हैं',
    fee: 'सशुल्क (Nominal Fee)',
    locationDesc: 'सूर्य मंदिर उत्तरी द्वार के समीप, देव',
    facilities: ['पक्के कमरे व डोरमेट्री', 'स्वच्छ शौचालय', 'सुरक्षित सामान गृह', 'अन्नक्षेत्र'],
    inCharge: 'प्रबंधक: मंदिर न्यास समिति देव',
    phone: '06186224200',
    lat: 24.6546,
    lng: 84.4368,
  },
  {
    id: 'shanti-kunj-niwas',
    name: 'शांति कुंज यात्री निवास एवं सेवा सदन',
    type: 'DHARAMSHALA',
    typeLabel: 'यात्री निवास',
    capacity: '2,000 श्रद्धालु',
    status: 'AMPLE',
    statusLabel: 'कमरे उपलब्ध',
    fee: 'सशुल्क (Nominal Fee)',
    locationDesc: 'अस्पताल रोड, देव',
    facilities: ['पारिवारिक कक्ष', 'गर्म पानी व्यवस्था', 'पार्किंग सुविधा', 'चाय-नाश्ता कैंटीन'],
    inCharge: 'व्यवस्थापक: श्री अरुण गुप्ता',
    phone: '06186224200',
    lat: 24.6555,
    lng: 84.4342,
  },
];

export const AccommodationScreen: React.FC = () => {
  const { startNavigation, navigate, language } = useApp();
  const isEnglish = language === 'en';
  const [filter, setFilter] = useState<'ALL' | 'FREE' | 'DHARAMSHALA'>('ALL');

  const typeLabelEn: Record<AccommodationItem['type'], string> = {
    TENT_CITY: 'Tent City',
    DHARAMSHALA: 'Dharamshala',
    RAIN_BASERA: 'Night Shelter',
  };
  const statusLabelEn: Record<AccommodationItem['status'], string> = {
    AMPLE: 'Space likely available',
    FILLING: 'Limited space',
    FULL: 'Full',
  };
  const nameEn: Record<string, string> = {
    'gandhi-maidan-tent': 'Gandhi Maidan Tent City (District Admin)',
    'raja-bagicha-camp': 'Raja Bagicha Free Shelter Camp',
    'deo-high-school-camp': 'Deo High School Night Shelter',
    'surya-mandir-dharamshala': 'Deo Surya Mandir Trust Dharamshala',
    'shanti-kunj-niwas': 'Shanti Kunj Pilgrim Guest House',
  };
  const locEn: Record<string, string> = {
    'gandhi-maidan-tent': 'Gandhi Maidan, Deo Entry Road (~800 m from Temple)',
    'raja-bagicha-camp': 'Raja Bagicha Campus (~500 m from Surya Kund)',
    'deo-high-school-camp': 'Deo–Amba Main Road, Deo',
    'surya-mandir-dharamshala': 'Near North Gate of Surya Mandir, Deo',
    'shanti-kunj-niwas': 'Hospital Road, Deo',
  };

  const filteredItems = ACCOMMODATIONS.filter((item) => {
    if (filter === 'FREE') return item.fee.includes('निःशुल्क');
    if (filter === 'DHARAMSHALA') return item.type === 'DHARAMSHALA';
    return true;
  });

  const handleNavigate = (title: string, lat: number, lng: number) => {
    startNavigation({
      id: `acc-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      name: title,
      nameEn: title,
      category: 'help' as const,
      distance: 'मार्ग गणना जारी',
      walkingTime: '—',
      description: title,
      landmark: 'देव मेला क्षेत्र',
      latitude: lat,
      longitude: lng,
      x: 50,
      y: 50,
    });
    navigate('navigation-preview');
  };

  return (
    <div className="min-h-screen bg-[var(--chhath-cream)] text-stone-900 pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col">
      <TopBar title={isEnglish ? 'Dharamshala & Shelters' : 'रैन बसेरा, टेंट सिटी व धर्मशाला'} showBack />

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-3 sm:p-6 space-y-4">
        <div role="status" className="rounded-2xl border border-amber-500 bg-amber-50 p-4 text-sm font-bold text-amber-950">
          {isEnglish
            ? 'Capacity, availability, fees, and contact details are not yet officially verified. Confirm with local administration before traveling.'
            : 'इन स्थलों की क्षमता, उपलब्धता, शुल्क और संपर्क विवरण अभी आधिकारिक स्रोत से सत्यापित नहीं हैं। यात्रा से पहले स्थानीय प्रशासन से पुष्टि करें।'}
        </div>
        <div
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="text-white rounded-3xl p-5 shadow-lg border relative overflow-hidden"
        >
          <div className="space-y-1 relative z-10">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-400/20 border border-amber-300 text-amber-300 px-2.5 py-0.5 rounded-full inline-block">
              {isEnglish ? 'Pilgrim Night Stay Options' : 'छठ व्रतियों हेतु रात्रि विश्राम व्यवस्था'}
            </span>
            <h2 className="text-xl font-bold text-white">
              {isEnglish ? 'Free Tent City, Shelters & Dharamshalas' : 'निःशुल्क टेंट सिटी, रैन बसेरा व धर्मशालाएं'}
            </h2>
            <p className="text-xs text-amber-100">
              {isEnglish
                ? 'Listed resting spaces managed by district administration and temple trust (confirm on site).'
                : 'जिला प्रशासन एवं देव सूर्य मंदिर न्यास द्वारा संचालित प्रमुख विश्राम स्थल (पुष्टि स्थल पर करें)।'}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setFilter('ALL')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
              filter === 'ALL'
                ? 'bg-[#171D38] text-white border-[#171D38] shadow-sm'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
            }`}
          >
            {isEnglish ? `All (${ACCOMMODATIONS.length})` : `सभी (${ACCOMMODATIONS.length})`}
          </button>
          <button
            onClick={() => setFilter('FREE')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
              filter === 'FREE'
                ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
            }`}
          >
            {isEnglish ? 'Free Only' : 'केवल निःशुल्क'}
          </button>
          <button
            onClick={() => setFilter('DHARAMSHALA')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
              filter === 'DHARAMSHALA'
                ? 'bg-[#171D38] text-white border-[#171D38] shadow-sm'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
            }`}
          >
            {isEnglish ? 'Dharamshala' : 'धर्मशाला'}
          </button>
        </div>

        <div className="space-y-3.5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-3xl p-4 sm:p-5 border border-[#C99A2E]/40 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-[#171D38]">
                      {isEnglish ? typeLabelEn[item.type] : item.typeLabel}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.fee.includes('निःशुल्क')
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      }`}
                    >
                      {isEnglish ? (item.fee.includes('निःशुल्क') ? 'Free' : 'Nominal Fee') : item.fee}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'AMPLE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.status === 'FILLING'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-red-50 text-red-800'
                      }`}
                    >
                      ● {isEnglish ? statusLabelEn[item.status] : item.statusLabel}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#171D38] leading-snug">
                    {isEnglish ? nameEn[item.id] || item.name : item.name}
                  </h3>

                  <p className="text-xs text-stone-600 flex items-center gap-1 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    {isEnglish ? locEn[item.id] || item.locationDesc : item.locationDesc}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-stone-800 bg-stone-100 px-2 py-1 rounded-xl block">
                    {isEnglish ? item.capacity.replace('श्रद्धालु', 'devotees') : item.capacity}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {item.facilities.map((fac, i) => (
                  <span
                    key={i}
                    className="text-[10px] bg-[var(--theme-canvas)] text-stone-800 px-2 py-0.5 rounded-md border border-[#E7C266]/60 font-semibold"
                  >
                    ✓ {fac}
                  </span>
                ))}
              </div>

              <div className="text-[11px] text-stone-600 bg-stone-50 p-2.5 rounded-xl border border-stone-200 flex items-center justify-between">
                <span className="font-bold">{item.inCharge}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={`tel:${item.phone}`}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{isEnglish ? 'Call Desk' : 'सीधे कॉल करें'}</span>
                </a>

                <button
                  onClick={() => handleNavigate(isEnglish ? nameEn[item.id] || item.name : item.name, item.lat, item.lng)}
                  style={{ background: 'var(--theme-hero-bg)' }}
                  className="py-2.5 px-3 rounded-xl hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{isEnglish ? 'Route (GPS)' : 'रास्ता (जीपीएस)'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
