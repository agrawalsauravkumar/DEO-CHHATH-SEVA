/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { DeoMap } from '../components/DeoMap';
import { RouteService } from '../services/RouteService';
import { LocationService } from '../services/LocationService';
import { VoiceNavigationService } from '../services/VoiceNavigationService';
import { RouteStep, TravelMode } from '../types';
import {
  ArrowLeft,
  Compass,
  Volume2,
  VolumeX,
  Pause,
  Play,
  StopCircle,
  AlertTriangle,
  CheckCircle2,
  CornerUpRight,
  CornerUpLeft,
  ArrowUp,
  WifiOff,
  Footprints,
  Bike,
  Car,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { DEO_LOCATIONS } from '../data/deoData';

function formatArrivalClock(secondsFromNow: number): string {
  const arrival = new Date(Date.now() + secondsFromNow * 1000);
  try {
    return new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(arrival);
  } catch {
    return arrival.toTimeString().slice(0, 5);
  }
}

export const NavigationScreen: React.FC = () => {
  const {
    activeNavigationTarget,
    selectedMapItem,
    deviceLocation,
    locationStatus,
    locationErrorMessage,
    userLocationGranted,
    requestDeviceLocation,
    activeRoute,
    setActiveRoute,
    travelMode,
    setTravelMode,
    startNavigation,
    isOnline,
    stopNavigation,
    goBack,
    navigate,
    language,
  } = useApp();
  const isEnglish = language === 'en';

  const destination = activeNavigationTarget || selectedMapItem;
  const destinationCoordinates = useMemo(
    () =>
      destination?.latitude !== undefined && destination.longitude !== undefined
        ? ([destination.latitude, destination.longitude] as const)
        : null,
    [destination?.latitude, destination?.longitude]
  );

  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isOffRoute, setIsOffRoute] = useState<boolean>(false);
  const [isDestinationReached, setIsDestinationReached] = useState<boolean>(false);
  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const autoGpsRequestedRef = useRef<boolean>(false);
  const autoRouteRequestedRef = useRef<boolean>(false);
  const lastRecalcAtRef = useRef<number>(0);
  const recalcSeqRef = useRef<number>(0);
  const spokenTurnAlertRef = useRef<Set<string>>(new Set());

  const steps: RouteStep[] = activeRoute?.steps || [];
  const currentStep = steps[Math.min(currentStepIndex, Math.max(0, steps.length - 1))];
  const nextStep = currentStepIndex + 1 < steps.length ? steps[currentStepIndex + 1] : null;

  // 1. Automatically start GPS & continuous watchPosition when entering Live Navigation
  useEffect(() => {
    if (autoGpsRequestedRef.current) return;
    autoGpsRequestedRef.current = true;
    if (!userLocationGranted || !deviceLocation) {
      void requestDeviceLocation();
    }
  }, [userLocationGranted, deviceLocation, requestDeviceLocation]);

  // 2. Keep phone screen awake while actively navigating (Screen Wake Lock API)
  useEffect(() => {
    if (isPaused || isDestinationReached) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        const navAny = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (!navAny.wakeLock || document.visibilityState !== 'visible') return;
        const lock = await navAny.wakeLock.request('screen');
        if (cancelled) {
          await lock.release();
          return;
        }
        sentinel = lock;
      } catch {
        // Safe no-op when unsupported/denied
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (sentinel) {
        void sentinel.release().catch(() => undefined);
      }
    };
  }, [isPaused, isDestinationReached]);

  // 3. Reset progress whenever destination changes
  useEffect(() => {
    setCurrentStepIndex(0);
    setIsOffRoute(false);
    setIsDestinationReached(false);
    autoRouteRequestedRef.current = false;
    spokenTurnAlertRef.current.clear();
  }, [destination?.id]);

  // 4. Recalculate route helper (race-safe + debounced + offline road graph fallback)
  const handleRecalculate = async (modeOverride?: TravelMode) => {
    const modeToUse = modeOverride || travelMode;
    if (!deviceLocation || !destination || !destinationCoordinates || isRecalculating) return;

    lastRecalcAtRef.current = Date.now();
    const seq = ++recalcSeqRef.current;

    if (!isOnline) {
      setVoiceNotice(
        isEnglish
          ? 'Offline mode: calculating route from local road graph.'
          : 'ऑफलाइन मोड: स्थानीय सड़क ग्राफ से मार्ग बनाया जा रहा है।'
      );
      setTimeout(() => setVoiceNotice(null), 3500);
    }

    setIsRecalculating(true);
    try {
      const newRoute = await RouteService.calculateRoute({
        startLatitude: deviceLocation.latitude,
        startLongitude: deviceLocation.longitude,
        destinationLatitude: destinationCoordinates[0],
        destinationLongitude: destinationCoordinates[1],
        destinationName: destination.name,
        travelMode: modeToUse,
      });

      if (seq !== recalcSeqRef.current) return;
      setActiveRoute(newRoute);
      setCurrentStepIndex(0);
      setIsOffRoute(false);
      spokenTurnAlertRef.current.clear();
      setVoiceNotice(isEnglish ? 'Route updated.' : 'नया मार्ग निर्धारित कर लिया गया है।');
      setTimeout(() => setVoiceNotice(null), 2500);
    } catch (error: unknown) {
      if (seq !== recalcSeqRef.current) return;
      setVoiceNotice(error instanceof Error ? error.message : 'रूट सेवा अभी उपलब्ध नहीं है।');
      setTimeout(() => setVoiceNotice(null), 4000);
    } finally {
      if (seq === recalcSeqRef.current) {
        setIsRecalculating(false);
      }
    }
  };

  // 5. Auto-calculate route if user entered Live Navigation without an activeRoute
  useEffect(() => {
    if (
      activeRoute ||
      !deviceLocation ||
      !destinationCoordinates ||
      isRecalculating ||
      autoRouteRequestedRef.current
    ) {
      return;
    }
    autoRouteRequestedRef.current = true;
    void handleRecalculate();
  }, [activeRoute, deviceLocation, destinationCoordinates, isRecalculating]);

  // 6. Speak instruction whenever current step advances (works offline via Web Speech API)
  useEffect(() => {
    if (activeRoute && !isPaused && !isMuted && currentStep) {
      VoiceNavigationService.speak(currentStep.instruction);
    }
  }, [currentStepIndex, isPaused, isMuted, activeRoute, currentStep]);

  // 7. Google-Maps-style Live Remaining Distance, ETA, Arrival Clock & Distance-to-Next-Turn
  const liveProgress = useMemo(() => {
    const avgMps =
      travelMode === 'WALKING' ? 1.33 : travelMode === 'TWO_WHEELER' ? 6.1 : 7.8;

    if (!deviceLocation || !destinationCoordinates) {
      const fallbackSecs = activeRoute?.durationSeconds || 0;
      return {
        distanceDisplay: activeRoute?.distanceDisplay || '—',
        durationDisplay: activeRoute?.durationDisplay || '—',
        arrivalClock: fallbackSecs > 0 ? formatArrivalClock(fallbackSecs) : '—',
        nextTurnMeters: currentStep?.distanceMeters ?? null,
      };
    }

    let remainingMeters =
      LocationService.calculateDistanceKm(
        { latitude: deviceLocation.latitude, longitude: deviceLocation.longitude },
        { latitude: destinationCoordinates[0], longitude: destinationCoordinates[1] }
      ) * 1000;

    // Accurate distance along remaining polyline when reasonably on-route
    const geom = activeRoute?.geometry;
    if (geom && geom.length >= 2) {
      let closestIdx = 0;
      let minDistM = Infinity;
      for (let i = 0; i < geom.length; i++) {
        const d =
          LocationService.calculateDistanceKm(
            { latitude: deviceLocation.latitude, longitude: deviceLocation.longitude },
            { latitude: geom[i][0], longitude: geom[i][1] }
          ) * 1000;
        if (d < minDistM) {
          minDistM = d;
          closestIdx = i;
        }
      }
      if (minDistM < 150) {
        let polyM = minDistM;
        for (let i = closestIdx; i < geom.length - 1; i++) {
          polyM +=
            LocationService.calculateDistanceKm(
              { latitude: geom[i][0], longitude: geom[i][1] },
              { latitude: geom[i + 1][0], longitude: geom[i + 1][1] }
            ) * 1000;
        }
        remainingMeters = polyM;
      }
    }

    const meters = Math.max(0, Math.round(remainingMeters));
    const distanceDisplay =
      meters >= 1000
        ? `${(meters / 1000).toFixed(1)} ${isEnglish ? 'km' : 'किमी'}`
        : `${meters} ${isEnglish ? 'm' : 'मी'}`;

    const liveSpeed =
      typeof deviceLocation.speed === 'number' && deviceLocation.speed >= 0.6
        ? Math.min(deviceLocation.speed, travelMode === 'WALKING' ? 2.5 : 18)
        : avgMps;
    const etaSeconds = meters / Math.max(0.8, liveSpeed);
    const etaMinutes = Math.max(1, Math.round(etaSeconds / 60));
    const durationDisplay =
      meters <= 35
        ? isEnglish ? 'Arrived' : 'पहुँच गए'
        : `${etaMinutes} ${isEnglish ? 'min' : 'मिनट'}`;

    const arrivalClock = meters <= 35 ? '—' : formatArrivalClock(etaSeconds);

    // Distance countdown specifically to the UPCOMING turn point (like Google Maps "In 120 m ↱")
    let nextTurnMeters: number | null = currentStep?.distanceMeters ?? null;
    if (nextStep?.location && nextStep.location.length === 2) {
      nextTurnMeters = Math.round(
        LocationService.calculateDistanceKm(
          { latitude: deviceLocation.latitude, longitude: deviceLocation.longitude },
          { latitude: nextStep.location[0], longitude: nextStep.location[1] }
        ) * 1000
      );
    }

    return { distanceDisplay, durationDisplay, arrivalClock, nextTurnMeters };
  }, [deviceLocation, destinationCoordinates, activeRoute, travelMode, isEnglish, currentStep, nextStep]);

  const liveSpeedKmh = useMemo(() => {
    if (!deviceLocation || typeof deviceLocation.speed !== 'number' || deviceLocation.speed < 0.4) {
      return null;
    }
    return (deviceLocation.speed * 3.6).toFixed(1);
  }, [deviceLocation]);

  // 8. Monitor live GPS for arrival, step progression, ~65m turn approach voice prompt, and off-route
  useEffect(() => {
    if (!deviceLocation || !destinationCoordinates || !activeRoute || isPaused || isDestinationReached) {
      return;
    }

    // Arrival Detection (within 35m)
    if (
      RouteService.isUserAtDestination(
        deviceLocation.latitude,
        deviceLocation.longitude,
        destinationCoordinates[0],
        destinationCoordinates[1],
        35
      )
    ) {
      setIsDestinationReached(true);
      setIsOffRoute(false);
      VoiceNavigationService.speak('आप अपने गंतव्य पर पहुँच गए हैं।', true);
      return;
    }

    // Advance active step along route
    if (activeRoute.steps?.length) {
      const nextIdx = RouteService.findCurrentStepIndex(
        deviceLocation.latitude,
        deviceLocation.longitude,
        activeRoute.steps
      );
      if (nextIdx > currentStepIndex) {
        setCurrentStepIndex(nextIdx);
      }
    }

    // Google-Maps-style voice warning when approaching next turn (~65m away, spoken ONCE)
    if (nextStep && !isMuted && liveProgress.nextTurnMeters !== null && liveProgress.nextTurnMeters <= 65 && liveProgress.nextTurnMeters >= 15) {
      const alertKey = `${currentStepIndex + 1}:${nextStep.instruction}`;
      if (!spokenTurnAlertRef.current.has(alertKey)) {
        spokenTurnAlertRef.current.add(alertKey);
        VoiceNavigationService.speak(`अगले ${liveProgress.nextTurnMeters} मीटर पर ${nextStep.instruction}`);
      }
    }

    // Off-Route Detection (ONLY when GPS accuracy <= 65m & 12s cooldown elapsed)
    if (activeRoute.geometry?.length && deviceLocation.accuracy <= 65) {
      const offRoute = RouteService.isUserOffRoute(
        deviceLocation.latitude,
        deviceLocation.longitude,
        activeRoute.geometry,
        75
      );

      if (offRoute) {
        if (!isOffRoute) {
          setIsOffRoute(true);
        }
        if (Date.now() - lastRecalcAtRef.current >= 12_000 && !isRecalculating) {
          VoiceNavigationService.speak('आप निर्धारित रास्ते से हट गए हैं। नया मार्ग खोजा जा रहा है।');
          void handleRecalculate();
        }
      } else if (isOffRoute) {
        setIsOffRoute(false);
      }
    }
  }, [
    deviceLocation,
    isPaused,
    isMuted,
    isDestinationReached,
    activeRoute,
    destinationCoordinates,
    currentStepIndex,
    nextStep,
    liveProgress.nextTurnMeters,
    isOffRoute,
    isRecalculating,
  ]);

  const handleModeSwitch = (mode: TravelMode) => {
    if (mode === travelMode) return;
    setTravelMode(mode);
    if (deviceLocation) {
      void handleRecalculate(mode);
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    VoiceNavigationService.setMuted(next);
    setVoiceNotice(next ? (isEnglish ? 'Voice muted' : 'ध्वनि निर्देश बंद') : (isEnglish ? 'Voice enabled' : 'ध्वनि निर्देश चालू'));
    setTimeout(() => setVoiceNotice(null), 2000);
  };

  const handleTogglePause = () => {
    setIsPaused((prev) => {
      if (!prev) VoiceNavigationService.stop();
      return !prev;
    });
  };

  const handleStopNavigation = () => {
    VoiceNavigationService.stop();
    stopNavigation();
    navigate('map');
  };

  const openInGoogleMaps = () => {
    if (!destinationCoordinates) return;
    const gMode =
      travelMode === 'WALKING'
        ? 'walking'
        : travelMode === 'TWO_WHEELER'
          ? 'two-wheeler'
          : 'driving';
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destinationCoordinates[0]},${destinationCoordinates[1]}&travelmode=${gMode}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const getManeuverIcon = (type: string, modifier?: string) => {
    if (type === 'arrive') return <span className="text-3xl">🏁</span>;
    if (modifier?.includes('right')) return <CornerUpRight className="w-8 h-8 text-white" />;
    if (modifier?.includes('left')) return <CornerUpLeft className="w-8 h-8 text-white" />;
    return <ArrowUp className="w-8 h-8 text-white" />;
  };

  if (!destination || !destinationCoordinates) {
    return (
      <main className="min-h-screen bg-[var(--theme-canvas)] p-6 text-center">
        <h1 className="text-xl font-black text-[var(--chhath-royal-blue)]">
          {isEnglish ? 'No destination selected' : 'गंतव्य उपलब्ध नहीं है'}
        </h1>
        <p className="mt-2 text-sm text-stone-700">
          {isEnglish ? 'Search a verified place to start navigation.' : 'सत्यापित स्थान खोजकर फिर से मार्ग चुनें।'}
        </p>
        <button
          onClick={() => navigate('search')}
          className="mt-4 min-h-[48px] rounded-xl bg-[var(--chhath-royal-blue)] px-5 font-bold text-white"
        >
          {isEnglish ? 'Search Places' : 'स्थान खोजें'}
        </button>
      </main>
    );
  }

  const routeAvailable = Boolean(activeRoute && currentStep);

  return (
    <div className="min-h-[100dvh] bg-stone-950 text-white flex flex-col font-['Noto_Sans_Devanagari','Inter',sans-serif] select-none">
      {/* Compact Top Bar */}
      <header className="bg-stone-900 border-b border-stone-800 px-3 py-2 shadow-md sticky top-0 z-30">
        <div className="max-w-3xl sm:max-w-4xl mx-auto flex items-center justify-between gap-2 min-h-[40px]">
          <button
            onClick={goBack}
            className="min-h-[38px] px-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 active:scale-95 text-white text-xs font-black flex items-center gap-1"
            aria-label={isEnglish ? 'Back' : 'वापस'}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEnglish ? 'Back' : 'वापस'}</span>
          </button>

          <div className="flex items-center gap-1.5 min-w-0">
            <Compass className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs sm:text-sm font-black text-white truncate">
              {isEnglish ? destination.nameEn || destination.name : destination.name}
            </span>
          </div>

          <button
            type="button"
            onClick={openInGoogleMaps}
            className="min-h-[38px] px-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
            title={isEnglish ? 'Open in Google Maps' : 'Google Maps में खोलें'}
          >
            <span>Maps</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </header>

      {/* Google-Maps-Style TOP Emerald Turn Banner (easy eyes-up viewing while moving!) */}
      {routeAvailable && !isDestinationReached && (
        <div className="bg-emerald-700 border-b-2 border-emerald-400/70 px-3.5 py-2.5 shadow-lg z-20">
          <div className="max-w-3xl sm:max-w-4xl mx-auto flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-900/60 border border-emerald-300/40 flex items-center justify-center shrink-0">
              {getManeuverIcon(currentStep?.maneuverType || 'continue', currentStep?.modifier)}
            </div>
            <div className="min-w-0 flex-1">
              {liveProgress.nextTurnMeters !== null && liveProgress.nextTurnMeters > 0 && (
                <span className="text-[11px] font-extrabold text-emerald-100 uppercase tracking-wide block">
                  {nextStep
                    ? isEnglish
                      ? `Next turn in ${liveProgress.nextTurnMeters} m`
                      : `अगला मोड़ ${liveProgress.nextTurnMeters} मीटर में`
                    : isEnglish
                      ? `${liveProgress.nextTurnMeters} m ahead`
                      : `${liveProgress.nextTurnMeters} मीटर आगे`}
                </span>
              )}
              <p className="text-base sm:text-lg font-black text-white leading-tight truncate">
                {currentStep?.instruction || (isEnglish ? 'Head straight' : 'सीधे जाएँ')}
              </p>
            </div>
            {isRecalculating && (
              <RefreshCw className="w-4 h-4 text-emerald-100 animate-spin shrink-0" />
            )}
          </div>
          {nextStep && (
            <div className="max-w-3xl sm:max-w-4xl mx-auto mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-950/60 px-2.5 py-0.5 text-[11px] text-emerald-100 max-w-full">
              <span className="font-black text-emerald-300 shrink-0">
                {isEnglish ? 'Then:' : 'इसके बाद:'}
              </span>
              <span className="truncate">{nextStep.instruction}</span>
            </div>
          )}
        </div>
      )}

      {/* Voice Notice Toast */}
      {voiceNotice && (
        <div className="bg-amber-500 text-stone-950 px-4 py-1.5 text-xs font-black flex items-center justify-center gap-2 shadow-md">
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          <span>{voiceNotice}</span>
        </div>
      )}

      {/* Off-Route Banner */}
      {isOffRoute && (
        <div className="bg-rose-600 text-white px-4 py-2 text-xs font-black flex items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{isEnglish ? 'Off route — recalculating…' : 'आप निर्धारित रास्ते से हट गए हैं।'}</span>
          </div>
          <button
            onClick={() => void handleRecalculate()}
            disabled={isRecalculating}
            className="px-2.5 py-1 bg-white text-rose-900 text-[11px] font-black rounded-lg shrink-0"
          >
            {isRecalculating ? (isEnglish ? 'Finding…' : 'खोज रहे…') : (isEnglish ? 'Reroute' : 'नया मार्ग')}
          </button>
        </div>
      )}

      {/* Live GPS Status Pill Strip */}
      <div
        className={`px-3 py-1 text-[11px] font-bold flex items-center justify-center gap-2 border-b ${
          deviceLocation && locationStatus === 'success'
            ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
            : deviceLocation && locationStatus === 'low-accuracy'
              ? 'bg-amber-950/90 border-amber-500/40 text-amber-200'
              : locationStatus === 'loading'
                ? 'bg-sky-950/90 border-sky-500/40 text-sky-200'
                : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
        }`}
      >
        {deviceLocation && locationStatus === 'success' ? (
          <span>
            🟢 {isEnglish ? `GPS Live (±${deviceLocation.accuracy}m)` : `लाइव GPS (±${deviceLocation.accuracy}m)`}
            {liveSpeedKmh ? ` • ${liveSpeedKmh} ${isEnglish ? 'km/h' : 'किमी/घं'}` : ''}
          </span>
        ) : deviceLocation && locationStatus === 'low-accuracy' ? (
          <span>
            ⚠️ {isEnglish ? `Weak GPS (±${deviceLocation.accuracy}m)` : `कमज़ोर GPS (±${deviceLocation.accuracy}m) — खुले स्थान पर चलें`}
          </span>
        ) : locationStatus === 'loading' ? (
          <span>📡 {isEnglish ? 'Locking GPS…' : 'लाइव GPS खोजा जा रहा है…'}</span>
        ) : (
          <>
            <span className="truncate">
              {locationErrorMessage || (isEnglish ? 'GPS is off' : 'GPS बंद है — लाइव ट्रैकिंग हेतु चालू करें')}
            </span>
            <button
              type="button"
              onClick={() => void requestDeviceLocation()}
              className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-black text-rose-950 shrink-0"
            >
              {isEnglish ? 'Enable' : 'चालू करें'}
            </button>
          </>
        )}
      </div>

      {/* Offline Mode Bar */}
      {!isOnline && (
        <div className="bg-stone-800 text-stone-200 px-3 py-1 text-[10px] text-center flex items-center justify-center gap-1">
          <WifiOff className="w-3 h-3 text-amber-400" />
          <span>{isEnglish ? 'Offline mode • local Deo road graph & GPS active' : 'ऑफलाइन मोड • देव स्थानीय सड़क नेटवर्क व GPS चालू'}</span>
        </div>
      )}

      {/* Map Canvas (tall & prominent — gray behind, bright blue ahead!) */}
      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-2 flex flex-col gap-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="rounded-2xl overflow-hidden shadow-2xl border border-stone-800 relative">
          <DeoMap
            heightClass="h-[44vh] min-h-[300px] sm:h-[460px]"
            routeGeometry={activeRoute?.geometry}
            showRouteLine={Boolean(activeRoute && activeRoute.geometry && activeRoute.geometry.length > 1)}
            centerOnUserByDefault={true}
            followUser={!isPaused && !isDestinationReached}
            cleanRouteView={true}
            hidePoiCard={true}
          />
        </div>

        {/* Bottom Docked Google-Maps-Style Control Panel */}
        {!routeAvailable ? (
          <section className="rounded-2xl border border-amber-400 bg-stone-900 p-4 text-center text-white">
            <h2 className="font-black text-amber-300 text-sm">
              {isEnglish ? 'Preparing route…' : 'रूट गणना तैयार हो रही है'}
            </h2>
            <p className="mt-1 text-xs text-stone-300">
              {deviceLocation
                ? isEnglish ? 'Calculating best path from your live location.' : 'आपकी लाइव लोकेशन से रास्ता खोजा जा रहा है।'
                : isEnglish ? 'Turn on GPS to start live turn-by-turn guidance.' : 'लाइव दिशा-निर्देश हेतु कृपया GPS चालू करें।'}
            </p>
            <button
              onClick={() => (deviceLocation ? void handleRecalculate() : void requestDeviceLocation())}
              disabled={isRecalculating}
              className="mt-3 min-h-[44px] rounded-xl bg-amber-600 px-5 text-xs font-black text-white disabled:opacity-50"
            >
              {isRecalculating
                ? isEnglish ? 'Calculating…' : 'गणना जारी…'
                : deviceLocation
                  ? isEnglish ? 'Recalculate Route' : 'रूट फिर से प्राप्त करें'
                  : isEnglish ? 'Enable GPS' : 'मेरा स्थान चालू करें'}
            </button>
          </section>
        ) : isDestinationReached ? (
          <div className="bg-emerald-950 border-2 border-emerald-400 rounded-3xl p-5 text-center space-y-3 shadow-2xl">
            <div className="w-14 h-14 bg-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto border border-emerald-400/40">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                {isEnglish ? 'You have arrived!' : '✓ आप अपने गंतव्य पर पहुँच गए हैं!'}
              </h2>
              <p className="text-xs text-emerald-200 mt-0.5">
                {destination.name} • देव, औरंगाबाद
              </p>
            </div>
            {(destination.category === 'parking' || destination.id.includes('parking') || travelMode === 'DRIVING') && (
              <button
                type="button"
                onClick={() => {
                  const suryaKund = DEO_LOCATIONS.find((l) => l.id === 'surya-kund') || DEO_LOCATIONS[1];
                  setTravelMode('WALKING');
                  startNavigation(suryaKund);
                  navigate('navigation-preview');
                }}
                className="w-full min-h-[44px] bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md"
              >
                <Footprints className="w-4 h-4" />
                <span>{isEnglish ? 'Walk to Surya Kund Ghat' : 'सूर्य कुंड घाट तक पैदल चलें'}</span>
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleStopNavigation}
                className="min-h-[46px] bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl"
              >
                {isEnglish ? 'Done' : 'समाप्त करें'}
              </button>
              <button
                onClick={() => {
                  setIsDestinationReached(false);
                  setCurrentStepIndex(0);
                }}
                className="min-h-[46px] bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold text-xs rounded-xl border border-stone-700"
              >
                {isEnglish ? 'Show Route Again' : 'फिर से रास्ता देखें'}
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-stone-900 border border-[#E7C266]/50 rounded-3xl p-3.5 shadow-2xl space-y-2.5">
            {/* Live Mode Switcher: Walk / Bike / Car */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { mode: 'WALKING' as TravelMode, labelHi: 'पैदल', labelEn: 'Walk', Icon: Footprints },
                  { mode: 'TWO_WHEELER' as TravelMode, labelHi: 'बाइक', labelEn: 'Bike', Icon: Bike },
                  { mode: 'DRIVING' as TravelMode, labelHi: 'कार', labelEn: 'Car', Icon: Car },
                ] as const
              ).map(({ mode, labelHi, labelEn, Icon }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleModeSwitch(mode)}
                  className={`min-h-[34px] rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all ${
                    travelMode === mode
                      ? 'bg-[#C85518] text-white shadow-sm'
                      : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isEnglish ? labelEn : labelHi}</span>
                </button>
              ))}
            </div>

            {/* 3 Google-Maps-style Live Metrics: Distance Left | Time Left | Arrival Clock */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-stone-950 py-2 px-1 rounded-xl border border-stone-800">
                <span className="text-[10px] text-stone-400 block font-semibold">
                  {isEnglish ? 'Distance' : 'शेष दूरी'}
                </span>
                <span className="text-sm sm:text-base font-black text-amber-300">
                  {liveProgress.distanceDisplay}
                </span>
              </div>
              <div className="bg-stone-950 py-2 px-1 rounded-xl border border-stone-800">
                <span className="text-[10px] text-stone-400 block font-semibold">
                  {isEnglish ? 'ETA' : 'शेष समय'}
                </span>
                <span className="text-sm sm:text-base font-black text-emerald-400">
                  {liveProgress.durationDisplay}
                </span>
              </div>
              <div className="bg-stone-950 py-2 px-1 rounded-xl border border-stone-800">
                <span className="text-[10px] text-stone-400 block font-semibold">
                  {isEnglish ? 'Arrive' : 'पहुँच समय'}
                </span>
                <span className="text-sm sm:text-base font-black text-sky-300">
                  {liveProgress.arrivalClock}
                </span>
              </div>
            </div>

            {/* Bottom Action Controls */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleToggleMute}
                className={`min-h-[44px] rounded-xl font-black text-xs flex items-center justify-center gap-1.5 border ${
                  !isMuted
                    ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-500'
                    : 'bg-stone-800 hover:bg-stone-700 text-stone-400 border-stone-700'
                }`}
              >
                {!isMuted ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{!isMuted ? (isEnglish ? 'Voice' : 'आवाज़') : (isEnglish ? 'Muted' : 'म्यूट')}</span>
              </button>

              <button
                onClick={handleTogglePause}
                className="min-h-[44px] rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 font-black text-xs flex items-center justify-center gap-1.5"
              >
                {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4 text-amber-400" />}
                <span>{isPaused ? (isEnglish ? 'Resume' : 'जारी रखें') : (isEnglish ? 'Pause' : 'रोकें')}</span>
              </button>

              <button
                onClick={handleStopNavigation}
                className="min-h-[44px] rounded-xl bg-rose-700 hover:bg-rose-800 border border-rose-600 text-white font-black text-xs flex items-center justify-center gap-1"
              >
                <StopCircle className="w-4 h-4" />
                <span>{isEnglish ? 'Exit' : 'समाप्त'}</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
