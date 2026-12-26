/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../context/AppContext';
import { DeoMap } from '../components/DeoMap';
import { LocationPermissionModal } from '../components/LocationPermissionModal';
import { ArrowLeft, Search, Navigation, Compass, X } from 'lucide-react';
import { LocationItem } from '../types';

export const MapScreen: React.FC = () => {
  const {
    navigate,
    goBack,
    startNavigation,
    activeRoute,
    setActiveRoute,
    showPrePermissionModal,
    setShowPrePermissionModal,
    language,
  } = useApp();
  const isEnglish = language === 'en';

  const handleNavigateToPreview = (item: LocationItem) => {
    startNavigation(item);
    navigate('navigation-preview');
  };

  return (
    <div className="map-screen min-h-[100dvh] bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col">
      <header
        style={{ background: 'var(--theme-header-bg)', borderColor: 'var(--theme-border-accent)' }}
        className="sticky top-0 z-30 border-b px-3 sm:px-4 py-2.5 shadow-md text-white"
      >
        <div className="map-screen__header-inner flex items-center justify-between min-h-[44px]">
          <button
            onClick={goBack}
            className="min-h-[44px] px-3 -ml-1 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-sm font-bold flex items-center gap-1.5 transition-colors border border-white/15"
            aria-label={isEnglish ? 'Back' : 'वापस'}
          >
            <ArrowLeft className="w-5 h-5 text-white" />
            <span>{isEnglish ? 'Back' : 'वापस'}</span>
          </button>

          <div className="text-center">
            <h1 className="text-base sm:text-lg font-bold text-white leading-tight">
              {isEnglish ? 'Deo Seva Map & Routes' : 'देव सेवा नक्शा व सड़क मार्ग'}
            </h1>
            <span className="text-[10px] text-[#E7C266] font-bold block">
              {isEnglish
                ? 'Sun Temple • Surya Kund • Ghats & Parking'
                : 'सूर्य मंदिर • सूर्य कुंड • घाट एवं पार्किंग'}
            </span>
          </div>

          <button
            onClick={() => navigate('search')}
            className="min-h-[44px] px-3.5 bg-gradient-to-r from-[#F3DC9B] to-[#E7C266] hover:brightness-105 active:scale-95 text-[#171D38] border border-[#E7C266] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-xs transition-all"
          >
            <Search className="w-4 h-4 text-[#171D38]" />
            <span>{isEnglish ? 'Search' : 'खोजें'}</span>
          </button>
        </div>
      </header>

      {activeRoute && activeRoute.geometry && activeRoute.geometry.length > 1 && (
        <div
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="text-white px-3 sm:px-4 py-2.5 border-b shadow-lg flex items-center justify-between gap-2 z-20"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#E7C266] text-[#171D38] flex items-center justify-center font-bold text-sm shrink-0">
              🧭
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-[#E7C266] truncate block">
                {activeRoute.destinationName || (isEnglish ? 'Destination Route' : 'गंतव्य मार्ग')}
              </span>
              <span className="text-[11px] text-white/90 font-bold block">
                {isEnglish ? 'Distance: ' : 'सड़क दूरी: '}
                {activeRoute.distanceDisplay} • {activeRoute.durationDisplay}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => navigate('navigation')}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs active:scale-95 flex items-center gap-1"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'Navigate' : 'नेविगेट'}</span>
            </button>
            <button
              onClick={() => setActiveRoute(null)}
              className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl active:scale-95"
              title={isEnglish ? 'Clear route' : 'मार्ग हटाएं'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="map-screen__main flex-1 w-full p-2 sm:p-3 flex flex-col">
        <DeoMap
          heightClass="h-[calc(100dvh-200px)] min-h-[340px] sm:min-h-[460px]"
          routeGeometry={activeRoute?.geometry}
          showRouteLine={Boolean(activeRoute && activeRoute.geometry && activeRoute.geometry.length > 1)}
          onNavigateToPreview={handleNavigateToPreview}
        />
      </main>

      <LocationPermissionModal
        isOpen={showPrePermissionModal}
        onClose={() => setShowPrePermissionModal(false)}
      />
    </div>
  );
};
