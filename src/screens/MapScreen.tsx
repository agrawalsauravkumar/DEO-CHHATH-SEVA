/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../context/AppContext';
import { DeoMap } from '../components/DeoMap';
import { LocationPermissionModal } from '../components/LocationPermissionModal';
import { Navigation, X } from 'lucide-react';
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
    <div className="map-screen relative h-[100dvh] w-full overflow-hidden bg-stone-200 flex flex-col">
      <main className="relative flex-1 w-full h-full">
        <DeoMap
          heightClass="h-[100dvh]"
          routeGeometry={activeRoute?.geometry}
          showRouteLine={Boolean(activeRoute && activeRoute.geometry && activeRoute.geometry.length > 1)}
          onNavigateToPreview={handleNavigateToPreview}
          googleMapsUi={true}
          onBack={goBack}
        />

        {/* Sleek floating route bar when a route is active */}
        {activeRoute && activeRoute.geometry && activeRoute.geometry.length > 1 && (
          <div className="absolute bottom-[calc(5.2rem+env(safe-area-inset-bottom))] left-3 right-16 z-[1000] mx-auto max-w-md rounded-2xl bg-[#171D38]/95 backdrop-blur-md text-white px-3.5 py-2.5 border border-[#E7C266]/70 shadow-2xl flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs font-bold text-[#F3DC9B] truncate block">
                {activeRoute.destinationName || (isEnglish ? 'Destination Route' : 'गंतव्य मार्ग')}
              </span>
              <span className="text-[11px] text-white/90 font-bold block">
                {activeRoute.distanceDisplay} • {activeRoute.durationDisplay}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => navigate('navigation')}
                className="px-3 py-1.5 bg-[#1A73E8] hover:bg-[#1557B0] text-white font-black text-xs rounded-full shadow-xs active:scale-95 flex items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5 fill-white" />
                <span>{isEnglish ? 'Start' : 'चलें'}</span>
              </button>
              <button
                onClick={() => setActiveRoute(null)}
                aria-label={isEnglish ? 'Clear route' : 'मार्ग हटाएं'}
                className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      <LocationPermissionModal
        isOpen={showPrePermissionModal}
        onClose={() => setShowPrePermissionModal(false)}
      />
    </div>
  );
};
