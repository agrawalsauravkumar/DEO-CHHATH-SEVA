import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { LocationItem, LocationCategory, MapFacility } from '../types';
import { MapFacilityService } from '../services/MapFacilityService';
import {
  ArrowLeft,
  Search,
  X,
  MapPin,
  ChevronRight,
  Info,
  WifiOff,
} from 'lucide-react';

export const SearchScreen: React.FC = () => {
  const { setSelectedMapItem, navigate, goBack, isOnline, language } = useApp();
  const isEnglish = language === 'en';
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [sourceLocations, setSourceLocations] = useState<LocationItem[]>([]);
  const [facilityStatus, setFacilityStatus] = useState<'loading' | 'loaded' | 'unavailable' | 'error'>('loading');
  const [facilityCacheTimestamp, setFacilityCacheTimestamp] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    MapFacilityService.getVerifiedFacilities(controller.signal)
      .then((result) => {
        setSourceLocations(result.facilities.map(toLocationItem));
        setFacilityCacheTimestamp(result.source === 'CACHE' ? result.syncedAt ?? null : null);
        setFacilityStatus(result.facilities.length ? 'loaded' : 'unavailable');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error('Verified destination search data could not be loaded:', error);
        setFacilityStatus('error');
      });
    return () => controller.abort();
  }, [isOnline]);

  function toLocationItem(facility: MapFacility): LocationItem {
    const idAndName = `${facility.id} ${facility.name} ${facility.nameEn || ''}`.toLowerCase();
    const mappedCategory: LocationCategory =
      facility.category === 'RELIGIOUS'
        ? /kund|कुंड|घाट|ghat/.test(idAndName)
          ? 'kund'
          : 'temple'
        : (['PARKING', 'MEDICAL', 'TOILET', 'WATER', 'HELP', 'SHUTTLE'].includes(facility.category)
            ? (facility.category.toLowerCase() as LocationCategory)
            : 'other');

    return {
      id: facility.id,
      name: facility.name,
      nameEn: facility.nameEn || facility.name,
      category: mappedCategory,
      distance: isEnglish ? 'Route available on map' : 'नक्शे पर मार्ग देखें',
      walkingTime: isEnglish ? 'Tap to preview' : 'प्रीव्यू के लिए टैप करें',
      description: facility.description,
      landmark: facility.landmark || '',
      latitude: facility.latitude,
      longitude: facility.longitude,
      isDemo: false,
      x: 50,
      y: 50,
      isWheelchairAccessible: Boolean(facility.accessibilityInfo),
    };
  }

  // Popular category items requested in the prompt
  const popularCategories: {
    id: string;
    icon: string;
    label: string;
    filterCategory?: LocationCategory;
    targetKeyword?: string;
  }[] = [
    { id: 'temple', icon: '☀️', label: isEnglish ? 'Sun Temple' : 'सूर्य मंदिर', filterCategory: 'temple', targetKeyword: 'सूर्य' },
    { id: 'ghat', icon: '🙏', label: isEnglish ? 'Chhath Ghats' : 'छठ घाट', filterCategory: 'kund', targetKeyword: 'घाट' },
    { id: 'parking', icon: '🅿️', label: isEnglish ? 'Parking' : 'पार्किंग', filterCategory: 'parking', targetKeyword: 'parking' },
    { id: 'medical', icon: '🚑', label: isEnglish ? 'Medical' : 'चिकित्सा', filterCategory: 'medical', targetKeyword: 'medical' },
    { id: 'toilet', icon: '🚻', label: isEnglish ? 'Toilets' : 'शौचालय', filterCategory: 'toilet', targetKeyword: 'toilet' },
    { id: 'water', icon: '💧', label: isEnglish ? 'Water' : 'पेयजल', filterCategory: 'water', targetKeyword: 'water' },
    { id: 'help', icon: '🆘', label: isEnglish ? 'Help Desk' : 'सहायता केंद्र', filterCategory: 'help', targetKeyword: 'सहायता' },
    { id: 'shuttle', icon: '🛺', label: isEnglish ? 'Shuttle' : 'शटल प्वाइंट', filterCategory: 'shuttle', targetKeyword: 'shuttle' },
    { id: 'other', icon: '📍', label: isEnglish ? 'Other' : 'अन्य स्थान', filterCategory: 'other', targetKeyword: 'अन्य' },
  ];

  // Search logic supporting Hindi and English, case-insensitive
  const filteredLocations = sourceLocations.filter((loc) => {
    // If category filter is actively picked
    if (activeCategory) {
      const cat = popularCategories.find((c) => c.id === activeCategory);
      if (cat?.filterCategory && loc.category !== cat.filterCategory) {
        return false;
      }
    }

    if (!query.trim()) {
      return true;
    }

    const q = query.trim().toLowerCase();
    const nameHi = loc.name.toLowerCase();
    const nameEn = loc.nameEn.toLowerCase();
    const desc = loc.description.toLowerCase();
    const landmark = loc.landmark.toLowerCase();
    const category = loc.category.toLowerCase();

    // Direct matches or transliteration aliases
    const aliases: Record<string, string[]> = {
      'सूर्य': ['surya', 'sun', 'mandir', 'temple', 'सूर्य'],
      'parking': ['parking', 'पार्किंग', 'park', 'गाड़ी', 'वाहन', 'p1', 'p2'],
      'medical': ['medical', 'hospital', 'चिकित्सा', 'अस्पताल', 'दवा', 'एम्बुलेंस', 'doctor'],
      'water': ['water', 'पानी', 'जल', 'पेयजल', 'ro'],
      'toilet': ['toilet', 'शौचालय', 'bio', 'bathroom', 'लैट्रिन'],
      'shuttle': ['shuttle', 'शटल', 'rickshaw', 'ई-रिक्शा', 'रिक्शा'],
      'help': ['help', 'सहायता', 'control', 'मदद', 'पुलिस', 'खोया'],
      'ghat': ['ghat', 'घाट', 'kund', 'कुंड', 'अर्घ्य', 'तालाब'],
    };

    // Check direct substring
    if (nameHi.includes(q) || nameEn.includes(q) || desc.includes(q) || landmark.includes(q) || category.includes(q)) {
      return true;
    }

    // Check aliases
    for (const [key, aliasList] of Object.entries(aliases)) {
      if (aliasList.some((alias) => q.includes(alias) || alias.includes(q))) {
        if (nameHi.includes(key) || nameEn.toLowerCase().includes(key) || category.includes(key)) {
          return true;
        }
      }
    }

    return false;
  });

  const handleSelectLocation = (loc: LocationItem) => {
    setSelectedMapItem(loc);
    navigate('map');
  };

  const handleSelectCategory = (catId: string) => {
    if (activeCategory === catId) {
      setActiveCategory(null);
    } else {
      setActiveCategory(catId);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col">
      <header className="sticky top-0 z-30 bg-white border-b border-stone-200 px-4 py-3 shadow-xs">
        <div className="max-w-3xl sm:max-w-4xl mx-auto flex items-center justify-between min-h-[44px]">
          <button
            onClick={goBack}
            aria-label={isEnglish ? 'Go back' : 'वापस जाएं'}
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-stone-800" />
          </button>

          <h1 className="text-lg sm:text-xl font-bold text-stone-900 truncate">
            {isEnglish ? 'Where would you like to go?' : 'आप कहाँ जाना चाहते हैं?'}
          </h1>

          <div className="w-8" />
        </div>
      </header>

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="destination-search" className="block text-xs font-bold uppercase tracking-wider text-stone-600">
            {isEnglish ? '🔍 Search Destination' : '🔍 कहाँ जाना है?'}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
              <Search className="w-5 h-5 text-[#C85518]" />
            </div>
            <input
              id="destination-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isEnglish ? 'e.g. Sun Temple, Surya Kund, Parking…' : 'जैसे सूर्य मंदिर, छठ घाट, पार्किंग…'}
              className="w-full min-h-[52px] pl-11 pr-11 bg-white border-2 border-stone-300 rounded-2xl text-stone-900 text-base font-semibold focus:outline-none focus:border-[#C85518] focus:ring-2 focus:ring-[#C85518]/20 shadow-xs"
              autoFocus
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label={isEnglish ? 'Clear search' : 'खोज साफ करें'}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-800 tracking-tight">
              {isEnglish ? 'Service Categories' : 'सेवा श्रेणियाँ'}
            </h3>
            {activeCategory && (
              <button
                onClick={() => setActiveCategory(null)}
                className="text-xs font-bold text-[#C85518] hover:underline"
              >
                {isEnglish ? 'Show All' : 'सभी दिखाएँ'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {popularCategories.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`min-h-[56px] p-2.5 rounded-xl border text-center flex flex-col items-center justify-center transition-all active:scale-95 ${
                    isSelected
                      ? 'bg-amber-100/90 border-amber-600 text-stone-900 font-black shadow-xs ring-1 ring-amber-600'
                      : 'bg-white border-stone-200 hover:border-amber-300 text-stone-800 font-bold'
                  }`}
                >
                  <span className="text-xl mb-0.5">{cat.icon}</span>
                  <span className="text-xs leading-tight block truncate w-full">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results List */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500 px-1">
            <span>
              {isEnglish ? `Available places (${filteredLocations.length})` : `उपलब्ध स्थल (${filteredLocations.length})`}
            </span>
            <span className="text-right text-[11px] text-amber-800">
              {facilityCacheTimestamp
                ? isEnglish
                  ? `Cached • ${new Date(facilityCacheTimestamp).toLocaleString('en-IN')}`
                  : `सहेजा डेटा • अंतिम सिंक ${new Date(facilityCacheTimestamp).toLocaleString('hi-IN')}`
                : isEnglish ? 'Tap to view on map' : 'टच करके नक्शे पर देखें'}
            </span>
          </div>

          {filteredLocations.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-stone-200 space-y-2">
              <span className="text-3xl block">{isOnline ? '🔍' : '🟠'}</span>
              <h4 className="text-base font-bold text-stone-800">
                {facilityStatus === 'loading'
                  ? isEnglish ? 'Loading verified locations…' : 'सत्यापित स्थान लोड हो रहे हैं…'
                  : facilityStatus === 'error'
                    ? isEnglish ? 'Search service unavailable' : 'स्थान खोज सेवा उपलब्ध नहीं है'
                    : !isOnline && !sourceLocations.length
                      ? isEnglish ? 'Offline — no saved locations found' : 'ऑफ़लाइन — सहेजा सत्यापित स्थान डेटा उपलब्ध नहीं है'
                      : query
                        ? isEnglish ? 'No matching places found' : 'कोई सत्यापित स्थान नहीं मिला'
                        : isEnglish ? 'No verified places available' : 'सत्यापित स्थान डेटा उपलब्ध नहीं है'}
              </h4>
              <p className="text-xs text-stone-500 max-w-xs mx-auto">
                {facilityStatus === 'error'
                  ? isEnglish ? 'Please check your connection and retry.' : 'कृपया नेटवर्क जाँचकर पुनः प्रयास करें।'
                  : isEnglish ? 'Only verified places from authorized sources are listed.' : 'अधिकृत स्रोत का सत्यापित डेटा मिलने पर ही स्थान दिखेंगे।'}
              </p>
              {facilityStatus === 'error' && (
                <button
                  onClick={() => window.location.reload()}
                  style={{ background: 'var(--theme-hero-bg)' }}
                  className="mt-2 min-h-[44px] px-4 text-white text-sm font-bold rounded-xl"
                >
                  {isEnglish ? 'Try Again' : 'फिर से प्रयास करें'}
                </button>
              )}
            </div>
          ) : (
            filteredLocations.map((loc) => (
              <div
                key={loc.id}
                onClick={() => handleSelectLocation(loc)}
                className="bg-white border border-stone-200/90 hover:border-amber-400 rounded-2xl p-3.5 shadow-xs flex items-center justify-between gap-3 cursor-pointer active:scale-98 transition-all group"
              >
                <div className="space-y-1 min-w-0">
                  {facilityCacheTimestamp && (
                    <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                      सहेजा गया • लाइव नहीं
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-base shrink-0">
                      {loc.category === 'temple'
                        ? '☀️'
                        : loc.category === 'kund'
                        ? '🙏'
                        : loc.category === 'parking'
                        ? '🅿️'
                        : loc.category === 'medical'
                        ? '🚑'
                        : loc.category === 'toilet'
                        ? '🚻'
                        : loc.category === 'water'
                        ? '💧'
                        : loc.category === 'help'
                        ? '🆘'
                        : loc.category === 'shuttle'
                        ? '🛺'
                        : '📍'}
                    </span>
                    <h4 className="text-base font-bold text-stone-900 truncate leading-snug group-hover:text-[#C85518] transition-colors">
                      {isEnglish ? loc.nameEn || loc.name : loc.name}
                    </h4>
                    {!isOnline && (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded shrink-0">
                        ऑफलाइन जानकारी
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-600 line-clamp-1">{loc.description}</p>
                  <div className="flex items-center gap-2 text-[11px] text-stone-500 pt-0.5">
                    <span className="flex items-center gap-1 font-bold text-amber-800">
                      <MapPin className="w-3 h-3" />
                      {loc.landmark}
                    </span>
                    <span>•</span>
                    <span className="font-semibold">{loc.distance}</span>
                    <span>•</span>
                    <span>{loc.walkingTime}</span>
                  </div>
                </div>

                <div className="w-8 h-8 rounded-full bg-stone-100 group-hover:bg-amber-100 text-stone-600 group-hover:text-amber-900 flex items-center justify-center shrink-0 transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Reusable Data architecture notice */}
        <div className="bg-stone-100 rounded-xl p-3 border border-stone-200 text-xs text-stone-600 flex items-start gap-2">
          <Info className="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
          <p>
            ये विकल्प केवल अधिकृत स्रोत से मिले सत्यापित स्थल डेटा को छाँटते हैं। डेटा उपलब्ध न होने पर कोई स्थान या लाइव रूट नहीं दिखाया जाएगा।
          </p>
        </div>
      </main>
    </div>
  );
};
