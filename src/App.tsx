/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { BottomNav } from './components/BottomNav';
import { ChhathFloatingSOS } from './components/ChhathFloatingSOS';
import {
  applyEffectiveTheme,
  FESTIVAL_CONFIG_UPDATED_EVENT,
  FestivalConfigService,
  getUserThemePreference,
  USER_THEME_UPDATED_EVENT,
} from './services/FestivalConfigService';
import type { FestivalConfig } from './config/festivalConfig';

const SplashScreen = React.lazy(() =>
  import('./screens/SplashScreen').then(({ SplashScreen }) => ({ default: SplashScreen }))
);
const LanguageScreen = React.lazy(() =>
  import('./screens/LanguageScreen').then(({ LanguageScreen }) => ({ default: LanguageScreen }))
);
const LocationScreen = React.lazy(() =>
  import('./screens/LocationScreen').then(({ LocationScreen }) => ({ default: LocationScreen }))
);
const OfflineMapScreen = React.lazy(() =>
  import('./screens/OfflineMapScreen').then(({ OfflineMapScreen }) => ({ default: OfflineMapScreen }))
);
const HomeScreen = React.lazy(() =>
  import('./screens/HomeScreen').then(({ HomeScreen }) => ({ default: HomeScreen }))
);
const SearchScreen = React.lazy(() =>
  import('./screens/SearchScreen').then(({ SearchScreen }) => ({ default: SearchScreen }))
);
const MapScreen = React.lazy(() =>
  import('./screens/MapScreen').then(({ MapScreen }) => ({ default: MapScreen }))
);
const NavigationPreviewScreen = React.lazy(() =>
  import('./screens/NavigationPreviewScreen').then(({ NavigationPreviewScreen }) => ({ default: NavigationPreviewScreen }))
);
const NavigationScreen = React.lazy(() =>
  import('./screens/NavigationScreen').then(({ NavigationScreen }) => ({ default: NavigationScreen }))
);
const ParkingScreen = React.lazy(() =>
  import('./screens/ParkingScreen').then(({ ParkingScreen }) => ({ default: ParkingScreen }))
);
const SaveParkingScreen = React.lazy(() =>
  import('./screens/SaveParkingScreen').then(({ SaveParkingScreen }) => ({ default: SaveParkingScreen }))
);
const MyParkingScreen = React.lazy(() =>
  import('./screens/MyParkingScreen').then(({ MyParkingScreen }) => ({ default: MyParkingScreen }))
);
const ShuttleScreen = React.lazy(() =>
  import('./screens/ShuttleScreen').then(({ ShuttleScreen }) => ({ default: ShuttleScreen }))
);
const MedicalScreen = React.lazy(() =>
  import('./screens/MedicalScreen').then(({ MedicalScreen }) => ({ default: MedicalScreen }))
);
const ToiletScreen = React.lazy(() =>
  import('./screens/ToiletScreen').then(({ ToiletScreen }) => ({ default: ToiletScreen }))
);
const WaterScreen = React.lazy(() =>
  import('./screens/WaterScreen').then(({ WaterScreen }) => ({ default: WaterScreen }))
);
const HelpScreen = React.lazy(() =>
  import('./screens/HelpScreen').then(({ HelpScreen }) => ({ default: HelpScreen }))
);
const EmergencyScreen = React.lazy(() =>
  import('./screens/EmergencyScreen').then(({ EmergencyScreen }) => ({ default: EmergencyScreen }))
);
const FamilyScreen = React.lazy(() =>
  import('./screens/FamilyScreen').then(({ FamilyScreen }) => ({ default: FamilyScreen }))
);
const LostFoundScreen = React.lazy(() =>
  import('./screens/LostFoundScreen').then(({ LostFoundScreen }) => ({ default: LostFoundScreen }))
);
const VolunteerScreen = React.lazy(() =>
  import('./screens/VolunteerScreen').then(({ VolunteerScreen }) => ({ default: VolunteerScreen }))
);
const VolunteerRegistrationScreen = React.lazy(() =>
  import('./screens/VolunteerRegistrationScreen').then(({ VolunteerRegistrationScreen }) => ({ default: VolunteerRegistrationScreen }))
);
const VolunteerModeScreen = React.lazy(() =>
  import('./screens/VolunteerModeScreen').then(({ VolunteerModeScreen }) => ({ default: VolunteerModeScreen }))
);
const VolunteerRequestScreen = React.lazy(() =>
  import('./screens/VolunteerRequestScreen').then(({ VolunteerRequestScreen }) => ({ default: VolunteerRequestScreen }))
);
const SeniorModeScreen = React.lazy(() =>
  import('./screens/SeniorModeScreen').then(({ SeniorModeScreen }) => ({ default: SeniorModeScreen }))
);
const AnnouncementsScreen = React.lazy(() =>
  import('./screens/AnnouncementsScreen').then(({ AnnouncementsScreen }) => ({ default: AnnouncementsScreen }))
);
const AboutScreen = React.lazy(() =>
  import('./screens/AboutScreen').then(({ AboutScreen }) => ({ default: AboutScreen }))
);
const TeamScreen = React.lazy(() =>
  import('./screens/TeamScreen').then(({ TeamScreen }) => ({ default: TeamScreen }))
);
const SettingsScreen = React.lazy(() =>
  import('./screens/SettingsScreen').then(({ SettingsScreen }) => ({ default: SettingsScreen }))
);
const MoreScreen = React.lazy(() =>
  import('./screens/MoreScreen').then(({ MoreScreen }) => ({ default: MoreScreen }))
);
const AdminLoginScreen = React.lazy(() =>
  import('./screens/AdminLoginScreen').then(({ AdminLoginScreen }) => ({ default: AdminLoginScreen }))
);
const AdminDashboardScreen = React.lazy(() =>
  import('./screens/AdminDashboardScreen').then(({ AdminDashboardScreen }) => ({ default: AdminDashboardScreen }))
);
const LoginScreen = React.lazy(() =>
  import('./screens/LoginScreen').then(({ LoginScreen }) => ({ default: LoginScreen }))
);
const ProfileScreen = React.lazy(() =>
  import('./screens/ProfileScreen').then(({ ProfileScreen }) => ({ default: ProfileScreen }))
);
const SessionExpiredScreen = React.lazy(() =>
  import('./screens/SessionExpiredScreen').then(({ SessionExpiredScreen }) => ({ default: SessionExpiredScreen }))
);
const OfflineScreen = React.lazy(() =>
  import('./screens/OfflineScreen').then(({ OfflineScreen }) => ({ default: OfflineScreen }))
);
const ErrorScreen = React.lazy(() =>
  import('./screens/ErrorScreen').then(({ ErrorScreen }) => ({ default: ErrorScreen }))
);
const ChhathKathaScreen = React.lazy(() =>
  import('./screens/ChhathKathaScreen').then(({ ChhathKathaScreen }) => ({ default: ChhathKathaScreen }))
);
const PrasadCampsScreen = React.lazy(() =>
  import('./screens/PrasadCampsScreen').then(({ PrasadCampsScreen }) => ({ default: PrasadCampsScreen }))
);
const LiveDarshanScreen = React.lazy(() =>
  import('./screens/LiveDarshanScreen').then(({ LiveDarshanScreen }) => ({ default: LiveDarshanScreen }))
);
const SuryaStotraScreen = React.lazy(() =>
  import('./screens/SuryaStotraScreen').then(({ SuryaStotraScreen }) => ({ default: SuryaStotraScreen }))
);
const SankalpScreen = React.lazy(() =>
  import('./screens/SankalpScreen').then(({ SankalpScreen }) => ({ default: SankalpScreen }))
);
const AccommodationScreen = React.lazy(() =>
  import('./screens/AccommodationScreen').then(({ AccommodationScreen }) => ({ default: AccommodationScreen }))
);
const PujaSamagriScreen = React.lazy(() =>
  import('./screens/PujaSamagriScreen').then(({ PujaSamagriScreen }) => ({ default: PujaSamagriScreen }))
);
const DonationScreen = React.lazy(() =>
  import('./screens/DonationScreen').then(({ DonationScreen }) => ({ default: DonationScreen }))
);
const HowToReachScreen = React.lazy(() =>
  import('./screens/HowToReachScreen').then(({ HowToReachScreen }) => ({ default: HowToReachScreen }))
);
const GalleryScreen = React.lazy(() =>
  import('./screens/GalleryScreen').then(({ GalleryScreen }) => ({ default: GalleryScreen }))
);
const YatraCardScreen = React.lazy(() =>
  import('./screens/YatraCardScreen').then(({ YatraCardScreen }) => ({ default: YatraCardScreen }))
);
const FeedbackScreen = React.lazy(() =>
  import('./screens/FeedbackScreen').then(({ FeedbackScreen }) => ({ default: FeedbackScreen }))
);
const PrivacyPolicyScreen = React.lazy(() =>
  import('./screens/PrivacyPolicyScreen').then(({ PrivacyPolicyScreen }) => ({ default: PrivacyPolicyScreen }))
);
const ReceiptVerifyModal = React.lazy(() =>
  import('./components/ReceiptVerifyModal').then(({ ReceiptVerifyModal }) => ({ default: ReceiptVerifyModal }))
);

const ScreenLoadingFallback = () => (
  <div
    className="flex min-h-[50vh] items-center justify-center px-4 text-center font-bold text-[var(--chhath-text)]"
    role="status"
    aria-live="polite"
  >
    Loading… / सेवा लोड हो रही है…
  </div>
);

const MainRouter: React.FC = () => {
  const {
    currentScreen,
    language,
    currentUser,
    navigate,
    isOnline,
    networkStatus,
    lastSyncTime,
    syncError,
    networkRecovered,
    retrySync,
  } = useApp();
  const isEnglish = language === 'en';

  React.useEffect(() => {
    const applyCurrentTheme = (cfg?: FestivalConfig) => {
      applyEffectiveTheme(cfg || FestivalConfigService.getConfig());
    };
    applyCurrentTheme();
    void FestivalConfigService.fetchPublicConfig().then((cfg) => {
      applyCurrentTheme(cfg);
    });
    const handleConfigUpdate = (event: Event) => {
      const cfg = (event as CustomEvent<FestivalConfig>).detail;
      applyCurrentTheme(cfg);
    };
    const handleUserThemeUpdate = () => {
      applyCurrentTheme();
    };
    const praharTimer = window.setInterval(() => {
      const pref = getUserThemePreference();
      const cfg = FestivalConfigService.getConfig();
      if (pref === 'auto' || (pref === 'official' && cfg.autoThemeByTime)) {
        applyCurrentTheme(cfg);
      }
    }, 60_000);
    window.addEventListener(FESTIVAL_CONFIG_UPDATED_EVENT, handleConfigUpdate);
    window.addEventListener(USER_THEME_UPDATED_EVENT, handleUserThemeUpdate);
    return () => {
      window.clearInterval(praharTimer);
      window.removeEventListener(FESTIVAL_CONFIG_UPDATED_EVENT, handleConfigUpdate);
      window.removeEventListener(USER_THEME_UPDATED_EVENT, handleUserThemeUpdate);
    };
  }, []);

  // Desktop-First / Full-Width Admin Dashboard (Step 17 Requirement 31)
  if (currentScreen === 'admin-login') {
    return (
      <React.Suspense fallback={<ScreenLoadingFallback />}>
        <AdminLoginScreen />
      </React.Suspense>
    );
  }

  if (currentScreen === 'admin-dashboard') {
    return (
      <React.Suspense fallback={<ScreenLoadingFallback />}>
        <AdminDashboardScreen />
      </React.Suspense>
    );
  }

  // Full-bleed edge-to-edge Splash experience (split website hero on desktop, native app launch on mobile)
  if (currentScreen === 'splash') {
    return (
      <React.Suspense fallback={<ScreenLoadingFallback />}>
        <SplashScreen />
      </React.Suspense>
    );
  }

  const renderScreen = () => {
    switch (currentScreen) {
      case 'language':
        return <LanguageScreen />;
      case 'location-permission':
        return <LocationScreen />;
      case 'offline-map':
        return <OfflineMapScreen />;
      case 'home':
        return <HomeScreen />;
      case 'search':
        return <SearchScreen />;
      case 'map':
        return <MapScreen />;
      case 'navigation-preview':
        return <NavigationPreviewScreen />;
      case 'navigation':
        return <NavigationScreen />;
      case 'parking':
        return <ParkingScreen />;
      case 'save-parking':
        return <SaveParkingScreen />;
      case 'my-parking':
        return <MyParkingScreen />;
      case 'shuttle':
        return <ShuttleScreen />;
      case 'medical':
        return <MedicalScreen />;
      case 'toilet':
        return <ToiletScreen />;
      case 'water':
        return <WaterScreen />;
      case 'help':
        return <HelpScreen />;
      case 'emergency':
        return <EmergencyScreen />;
      case 'family':
        return <FamilyScreen />;
      case 'lost-found':
        return <LostFoundScreen />;
      case 'volunteer':
        return <VolunteerScreen />;
      case 'volunteer-register':
        return <VolunteerRegistrationScreen />;
      case 'volunteer-mode':
        return <VolunteerModeScreen />;
      case 'volunteer-request':
        return <VolunteerRequestScreen />;
      case 'senior-mode':
        return <SeniorModeScreen />;
      case 'announcements':
        return <AnnouncementsScreen />;
      case 'about':
        return <AboutScreen />;
      case 'team':
        return <TeamScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'more':
        return <MoreScreen />;
      case 'login':
        return <LoginScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'session-expired':
        return <SessionExpiredScreen />;
      case 'offline':
        return <OfflineScreen />;
      case 'error':
        return <ErrorScreen />;
      case 'chhath-katha':
        return <ChhathKathaScreen />;
      case 'prasad-camps':
        return <PrasadCampsScreen />;
      case 'live-darshan':
        return (
          <div className="w-full">
            <div className="mx-auto max-w-4xl px-4 pt-3.5 sm:px-6">
              <div role="status" className="rounded-2xl border border-amber-400/70 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-bold text-amber-950 shadow-xs">
                वास्तविक लाइव वीडियो फीड कॉन्फ़िगर न होने पर प्रतीकात्मक झलक दिखाई जाती है; एडमिन पैनल से लाइव लिंक जोड़ा जा सकता है।
              </div>
            </div>
            <LiveDarshanScreen />
          </div>
        );
      case 'surya-stotra':
        return <SuryaStotraScreen />;
      case 'sankalp':
        return (
          <div className="w-full">
            <div className="mx-auto max-w-2xl px-4 pt-3.5 sm:px-6">
              <div role="status" className="rounded-2xl border border-amber-400/70 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-bold text-amber-950 shadow-xs">
                संकल्प केवल इसी डिवाइस पर सहेजा जाता है; यह मंदिर में आधिकारिक पंजीकरण या जमा होने की पुष्टि नहीं है।
              </div>
            </div>
            <SankalpScreen />
          </div>
        );
      case 'accommodation':
        return <AccommodationScreen />;
      case 'puja-samagri':
        return <PujaSamagriScreen />;
      case 'donation':
        return <DonationScreen />;
      case 'how-to-reach':
        return <HowToReachScreen />;
      case 'gallery':
        return <GalleryScreen />;
      case 'yatra-card':
        return <YatraCardScreen />;
      case 'feedback':
        return <FeedbackScreen />;
      case 'privacy-policy':
        return <PrivacyPolicyScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--chhath-cream)] w-full font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      <div className="app-shell w-full min-h-[100dvh] relative flex flex-col bg-[var(--chhath-cream)]">
        <div className="prahar-ambience pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
        <div className="relative z-10 flex min-h-[100dvh] flex-col">
          {currentUser?.authMode === 'offline' && (
            <div
              className="flex items-center justify-center gap-2 border-b border-amber-400 bg-amber-100 px-3 py-2 text-center text-xs font-bold text-amber-950"
              role="status"
              aria-live="polite"
            >
              <span>ऑफलाइन लॉगिन: यह सत्र केवल इस डिवाइस पर मान्य है; सर्वर/प्रशासक सुविधाओं के लिए ऑनलाइन सत्यापन जरूरी है।</span>
              <button onClick={() => navigate('login')} className="shrink-0 underline">
                ऑनलाइन लॉगिन
              </button>
            </div>
          )}
          {(!isOnline || networkStatus === 'SYNCING' || networkStatus === 'SYNC_ERROR' || networkRecovered) && (
            <div
              className={`flex min-h-10 items-center justify-center gap-2 px-3 py-1.5 text-center text-xs font-bold border-b transition-all ${
                !isOnline
                  ? 'bg-amber-100 text-amber-950 border-amber-300'
                  : networkStatus === 'SYNC_ERROR'
                    ? 'bg-rose-100 text-rose-900 border-rose-300'
                    : networkStatus === 'SYNCING'
                      ? 'bg-sky-100 text-sky-950 border-sky-300'
                      : 'bg-emerald-100 text-emerald-950 border-emerald-300'
              }`}
              role="status"
              aria-live="polite"
            >
              <span>
                {!isOnline
                  ? isEnglish
                    ? '🟠 You are offline — some features may not be available without an internet connection.'
                    : '🟠 आप ऑफलाइन हैं — कुछ सुविधाएँ इंटरनेट के बिना उपलब्ध नहीं हो सकतीं।'
                  : networkStatus === 'SYNCING'
                    ? isEnglish
                      ? 'Checking authorized announcement and facility sources…'
                      : 'अधिकृत सूचना और सुविधा स्रोत जाँचे जा रहे हैं…'
                    : networkStatus === 'SYNC_ERROR'
                      ? `${isEnglish ? 'Sync failed' : 'सिंक नहीं हुआ'}${syncError ? `: ${syncError}` : ''}`
                      : isEnglish ? '🟢 Internet connection restored' : '🟢 Internet वापस आ गया है'}
              </span>
              {isOnline && networkStatus === 'SYNC_ERROR' && (
                <button
                  onClick={() => void retrySync().catch(() => undefined)}
                  className="min-h-8 rounded-lg border border-current px-2.5 underline"
                >
                  {isEnglish ? 'Retry' : 'फिर से प्रयास करें'}
                </button>
              )}
            </div>
          )}
          <React.Suspense fallback={<ScreenLoadingFallback />}>
            {renderScreen()}
          </React.Suspense>
          <BottomNav />
          <ChhathFloatingSOS />
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [verifyRef, setVerifyRef] = React.useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('ref');
    if (!raw) return null;
    const cleaned = raw.trim().toUpperCase();
    return /^[A-Z0-9-]{6,40}$/.test(cleaned) ? cleaned : null;
  });

  const handleCloseVerify = React.useCallback(() => {
    setVerifyRef(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('ref');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  return (
    <AppProvider>
      <MainRouter />
      {verifyRef && (
        <React.Suspense fallback={null}>
          <ReceiptVerifyModal referenceCode={verifyRef} onClose={handleCloseVerify} />
        </React.Suspense>
      )}
    </AppProvider>
  );
}
