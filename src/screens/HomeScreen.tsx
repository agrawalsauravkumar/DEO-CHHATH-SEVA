import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { LocationPermissionModal } from '../components/LocationPermissionModal';
import { DeoChhathSevaLogo } from '../components/DeoChhathSevaLogo';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { BrandFooter, OnlineOfflineBadge } from '../components/ChhathThemeComponents';
import { HOME_EMERGENCY_SCREEN, HOME_PRIMARY_ACTIONS } from './homeActions';
import { FacilityService } from '../services/FacilityService';
import { AnnouncementService } from '../services/AnnouncementService';
import { ChhathArghyaMuhurat } from '../components/ChhathArghyaMuhurat';
import { ChhathVratiModeSection } from '../components/ChhathVratiModeSection';
import { ChhathGhatDirectory } from '../components/ChhathGhatDirectory';
import { DeoChhathDarshan } from '../components/DeoChhathDarshan';
import { ChhathPujaChecklist } from '../components/ChhathPujaChecklist';
import { ChhathDevotionalPlayer } from '../components/ChhathDevotionalPlayer';
import { ChhathSafetyBadgeModal } from '../components/ChhathSafetyBadgeModal';
import { ChhathSolarCompassModal } from '../components/ChhathSolarCompassModal';
import { ChhathSafetySection } from '../components/ChhathSafetySection';
import { ChhathCrowdStatusWidget, ChhathSevaImpactWidget } from '../components/ChhathCrowdImpactWidgets';
import { QuickVoiceAssistant } from '../components/QuickVoiceAssistant';
import { ChhathCountdownStrip } from '../components/ChhathCountdownStrip';
import { InstallAppBanner } from '../components/InstallAppBanner';
import {
  FESTIVAL_CONFIG_UPDATED_EVENT,
  FestivalConfigService,
} from '../services/FestivalConfigService';
import type { FestivalConfig } from '../config/festivalConfig';
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  MapPin,
  Pause,
  Play,
  Shield,
  Siren,
  UsersRound,
  ShoppingBag,
  Music,
  QrCode,
  Car,
  IdCard,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';

interface HeroSlide {
  src: string;
  altHi: string;
  altEn: string;
  badgeHi: string;
  badgeEn: string;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  objectPosition: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    src: '/images/chhath/deo-surya-mandir-golden.jpg',
    altHi: 'देव सूर्य मंदिर — स्वर्णिम प्रातः दर्शन (मूल मंदिर छायाचित्र का संवर्धित दृश्य)',
    altEn: 'Deo Surya Mandir — Golden-hour view (enhanced from authentic temple photograph)',
    badgeHi: 'देवार्क धाम • औरंगाबाद (बिहार)',
    badgeEn: 'Deoark Dham • Aurangabad (Bihar)',
    titleHi: 'देव छठ महापर्व सेवा २०२७',
    titleEn: 'Deo Chhath Mahaparv Seva 2027',
    subtitleHi: 'विश्व प्रसिद्ध सूर्य मंदिर एवं सूर्य कुंड महातीर्थ • रास्ता भी • सहायता भी • सेवा भी',
    subtitleEn: 'Sacred Sun Temple & Surya Kund Mahatirth • Navigation • Help • Service',
    objectPosition: 'object-center',
  },
  {
    src: '/images/chhath/surya-kund-arghya.jpg',
    altHi: 'सूर्य कुंड महातीर्थ में छठ व्रतियों का पावन सूर्योदय अर्घ्य',
    altEn: 'Sacred sunrise arghya by Chhath vratis at Surya Kund Mahatirth',
    badgeHi: 'सूर्य कुंड • पावन अर्घ्य सरोवर',
    badgeEn: 'Surya Kund • Sacred Arghya Pond',
    titleHi: 'उषा अर्घ्य • पावन सूर्योदय',
    titleEn: 'Usha Arghya • Sacred Sunrise',
    subtitleHi: 'देव के पवित्र सूर्य कुंड घाट पर श्रद्धा, आस्था और लोकपर्व का अद्भुत संगम',
    subtitleEn: 'Devotion, faith and Chhath heritage on the sacred ghats of Surya Kund',
    objectPosition: 'object-center',
  },
  {
    src: '/images/chhath/chhath-vrati-sunrise-prayer.jpg',
    altHi: 'पवित्र जल में खड़ी छठ व्रती द्वारा उगते सूर्य को सूप से अर्घ्य अर्पण',
    altEn: 'Chhath vrati standing in calm sunrise water offering sacred bamboo soop arghya',
    badgeHi: 'व्रती आराधना • निर्जला तपस्या',
    badgeEn: 'Vrati Devotion • Sacred Fast',
    titleHi: 'पावन अर्घ्य • उगते सूर्य को नमन',
    titleEn: 'Sacred Offering • Rising Sun Prayer',
    subtitleHi: '36 घंटे के अखंड निर्जला व्रत के बाद भगवान भास्कर को श्रद्धा-भरा प्रातः अर्घ्य',
    subtitleEn: 'Heartfelt morning prayer to Lord Surya after the 36-hour sacred fast',
    objectPosition: 'object-[50%_28%]',
  },
  {
    src: '/images/chhath/chhath-daura-procession.jpg',
    altHi: 'सिर पर बांस का दउरा लिए श्रद्धालुओं की पारंपरिक छठ घाट यात्रा',
    altEn: 'Traditional Chhath Puja daura procession with devotees carrying bamboo baskets',
    badgeHi: 'दउरा यात्रा • लोक उत्सव',
    badgeEn: 'Daura Procession • Community Spirit',
    titleHi: 'दउरा यात्रा • श्रद्धा की राह',
    titleEn: 'Daura Procession • Path of Faith',
    subtitleHi: 'गन्ना, फल और छठी मईया के लोकगीतों के साथ परिवार संग महापर्व की शोभायात्रा',
    subtitleEn: 'Families walking together with sugarcane, fruits and Chhath folk songs',
    objectPosition: 'object-[50%_30%]',
  },
  {
    src: '/images/chhath/chhath-kharna-thekua.jpg',
    altHi: 'खरना का रसियाव खीर, रोटी, बांस के सूप में शुद्ध ठेकुआ और कलश',
    altEn: 'Traditional Kharna jaggery kheer, handmade roti, carved thekua and brass kalash',
    badgeHi: 'खरना प्रसाद • शुद्ध सात्विक भोजन',
    badgeEn: 'Kharna Prasad • Pure Satvik Offering',
    titleHi: 'खरना व ठेकुआ • पावन महाप्रसाद',
    titleEn: 'Kharna & Thekua • Sacred Prasad',
    subtitleHi: 'मिट्टी की हांडी में गुड़ की खीर, केले के पत्ते पर रोटी और शुद्ध घी का ठेकुआ',
    subtitleEn: 'Clay-pot jaggery kheer, flatbread on banana leaf and traditional golden thekua',
    objectPosition: 'object-center',
  },
  {
    src: '/images/chhath/chhath-arghya-bihar.jpg',
    altHi: 'पारंपरिक छठ पूजा सामग्री — सूप, दउरा, ठेकुआ, फल और दीप',
    altEn: 'Traditional Chhath Puja offerings — soop, daura, thekua, fruits and diya',
    badgeHi: 'पावन सामग्री • लोक संस्कृति',
    badgeEn: 'Sacred Offerings • Folk Heritage',
    titleHi: 'सूप, दउरा व ऋतुफल अर्पण',
    titleEn: 'Soop, Daura & Seasonal Fruits',
    subtitleHi: 'शुद्धता, प्रकृति-पूजा और बिहार की अमूल्य छठ परंपरा का जीवंत रूप',
    subtitleEn: 'Purity, nature worship and Bihar’s timeless Chhath Puja tradition',
    objectPosition: 'object-center',
  },
  {
    src: '/images/chhath/sandhya-arghya.jpg',
    altHi: 'छठ महापर्व संध्या अर्घ्य — अस्ताचलगामी सूर्य को नमन',
    altEn: 'Chhath Mahaparv Sandhya Arghya — offering prayers to the setting sun',
    badgeHi: 'संध्या अर्घ्य • महापर्व दृश्य',
    badgeEn: 'Sandhya Arghya • Sunset Devotion',
    titleHi: 'संध्या अर्घ्य • डूबते सूर्य को प्रणाम',
    titleEn: 'Sandhya Arghya • Setting Sun Prayer',
    subtitleHi: 'घाटों पर जलते दीप, छठी मईया के लोकगीत और अस्ताचलगामी सूर्य की आराधना',
    subtitleEn: 'Glowing diyas, traditional Chhath songs and evening prayers by the ghat',
    objectPosition: 'object-center',
  },
  {
    src: '/images/chhath/chhath-ghat-diyas-night.jpg',
    altHi: 'संध्या के बाद सैंकड़ों मिट्टी के दीयों से जगमगाता प्राचीन छठ घाट',
    altEn: 'Ancient Bihar Chhath ghat glowing with hundreds of clay diyas at twilight',
    badgeHi: 'दीपोत्सव घाट • सांध्य सौंदर्य',
    badgeEn: 'Ghat of Lights • Twilight Serenity',
    titleHi: 'दीपोत्सव • जगमगाता छठ घाट',
    titleEn: 'Festival of Lamps • Glowing Ghat',
    subtitleHi: 'सीढ़ियों और शांत जल पर तैरते सैकड़ों मिट्टी के दीयों की अलौकिक आभा',
    subtitleEn: 'Hundreds of earthen lamps illuminating the stone steps and sacred water',
    objectPosition: 'object-center',
  },
  {
    src: '/images/chhath/chhath-kosi-puja.jpg',
    altHi: 'छठ रात्रि कोसी भराई अनुष्ठान — पांच गन्ने, हाथी कोसी, अरिपन व दीये',
    altEn: 'Traditional Chhath Puja Kosi Bharai night ritual with sugarcane canopy and clay elephant lamp',
    badgeHi: 'कोसी भराई • रात्रि आराधना',
    badgeEn: 'Kosi Bharai • Night Devotion',
    titleHi: 'कोसी भराई • आंगन में भक्ति',
    titleEn: 'Kosi Bharai • Family Devotion',
    subtitleHi: 'पांच हरे गन्नों के मंडप तले हाथी कोसी, अरिपन और मंगल छठ गीतों का पावन संगम',
    subtitleEn: 'Sacred sugarcane canopy, terracotta elephant kosi, aripan and evening Chhath geet',
    objectPosition: 'object-center',
  },
  {
    src: '/images/chhath/deo-surya-mandir-heritage.jpg',
    altHi: 'देव सूर्य मंदिर का ऐतिहासिक 1800 ई. का चित्र (थॉमस डैनियल, Oriental Scenery)',
    altEn: '1800 historical plate of Deo Surya Mandir by Thomas Daniell (Oriental Scenery)',
    badgeHi: 'ऐतिहासिक धरोहर • 1800 ई.',
    badgeEn: 'Heritage Plate • 1800 CE',
    titleHi: 'अमर विरासत • देवार्क सूर्य मंदिर',
    titleEn: 'Timeless Heritage • Deo Sun Temple',
    subtitleHi: 'थॉमस डैनियल द्वारा वर्ष 1800 में अंकित देव सूर्य मंदिर का दुर्लभ ऐतिहासिक चित्र',
    subtitleEn: 'Rare 1800 archival illustration of Deo Surya Mandir from Oriental Scenery',
    objectPosition: 'object-[50%_22%]',
  },
];

const HERO_SLIDE_INTERVAL_MS = 3500;

export const HomeScreen: React.FC = () => {
  const {
    language,
    navigate,
    deviceLocation,
    locationStatus,
    userLocationGranted,
    isOnline,
    showPrePermissionModal,
    setShowPrePermissionModal,
    currentUser,
    isAuthenticated,
  } = useApp();
  const isEnglish = language === 'en';
  const [operationalDataStatus, setOperationalDataStatus] = useState<'LOADING' | 'READY' | 'EMPTY' | 'ERROR'>('LOADING');
  const [showChecklistModal, setShowChecklistModal] = useState<boolean>(false);
  const [showDevotionalModal, setShowDevotionalModal] = useState<boolean>(false);
  const [showSafetyBadgeModal, setShowSafetyBadgeModal] = useState<boolean>(false);
  const [showSolarCompassModal, setShowSolarCompassModal] = useState<boolean>(false);
  const [siteConfig, setSiteConfig] = useState<FestivalConfig>(() => FestivalConfigService.getConfig());
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [isHeroPaused, setIsHeroPaused] = useState<boolean>(false);
  const [heroTouchStartX, setHeroTouchStartX] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (isHeroPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, HERO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [activeSlideIndex, isHeroPaused]);

  const goToNextSlide = () => {
    setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const goToPrevSlide = () => {
    setActiveSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const activeSlide = HERO_SLIDES[activeSlideIndex];

  useEffect(() => {
    const onConfigUpdate = (event: Event) => {
      const cfg = (event as CustomEvent<FestivalConfig>).detail;
      if (cfg) setSiteConfig(cfg);
    };
    window.addEventListener(FESTIVAL_CONFIG_UPDATED_EVENT, onConfigUpdate);
    return () => window.removeEventListener(FESTIVAL_CONFIG_UPDATED_EVENT, onConfigUpdate);
  }, []);

  useEffect(() => {
    if (!isOnline) {
      setOperationalDataStatus('ERROR');
      return;
    }
    let isMounted = true;
    Promise.all([
      FacilityService.syncFacilities(),
      AnnouncementService.syncAnnouncements(),
    ])
      .then(() => {
        if (!isMounted) return;
        const hasVerifiedData =
          FacilityService.getVerifiedFacilities().some((facility) => facility.active) ||
          AnnouncementService.getActiveAnnouncements().length > 0;
        setOperationalDataStatus(hasVerifiedData ? 'READY' : 'EMPTY');
      })
      .catch((error: unknown) => {
        console.error('Operational data could not be synchronized:', error);
        if (isMounted) setOperationalDataStatus('ERROR');
      });
    return () => {
      isMounted = false;
    };
  }, [isOnline]);

  const openMyLocation = () => {
    if (!deviceLocation && !userLocationGranted) {
      setShowPrePermissionModal(true);
      return;
    }
    navigate('map');
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--chhath-cream)] flex flex-col font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      <header className="home-brand-header">
        <div className="home-brand-header__top">
          <button
            type="button"
            onClick={() => navigate('about')}
            aria-label={isEnglish ? 'About DEO CHHATH SEVA' : 'DEO CHHATH SEVA के बारे में'}
            className="home-brand-header__logo-button"
          >
            <div className="w-12 h-12 rounded-2xl bg-white p-0.5 border-2 border-[#F3DC9B] shadow-[0_4px_14px_rgba(0,0,0,0.3)] flex items-center justify-center overflow-hidden" data-theme-preserve-light="true">
              <DeoChhathSevaLogo size={44} className="home-brand-header__logo rounded-xl" />
            </div>
          </button>
          <div className="home-brand-header__identity">
            <h1>DEO CHHATH SEVA</h1>
            <p>{isEnglish ? 'Navigation • Assistance • Service' : 'रास्ता भी • सहायता भी • सेवा भी'}</p>
            <span>NEXTGEN DEVBHOOMI FOUNDATION</span>
          </div>
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? 'profile' : 'login')}
            className="home-account-button"
            aria-label={
              isAuthenticated
                ? isEnglish ? 'Open my profile' : 'मेरी प्रोफ़ाइल खोलें'
                : isEnglish ? 'Log in' : 'लॉगिन करें'
            }
          >
            {isAuthenticated
              ? currentUser?.fullName?.split(' ')[0] || (isEnglish ? 'Profile' : 'प्रोफ़ाइल')
              : isEnglish ? 'Login' : 'लॉगिन'}
          </button>
          <LanguageSwitcher compact />
        </div>
        <div className="home-brand-header__status">
          <OnlineOfflineBadge isOnline={isOnline} language={language} />
          <button
            type="button"
            onClick={() => {
              if (!deviceLocation) {
                setShowPrePermissionModal(true);
              } else {
                navigate('map');
              }
            }}
            className="home-brand-header__location cursor-pointer hover:opacity-90 active:scale-95 transition-all"
            aria-live="polite"
            title={!deviceLocation ? (isEnglish ? 'Click to enable GPS' : 'जीपीएस चालू करने हेतु टैप करें') : (isEnglish ? 'View map' : 'नक्शा देखें')}
          >
            <MapPin aria-hidden className="h-3.5 w-3.5 shrink-0" />
            {deviceLocation
              ? locationStatus === 'low-accuracy'
                ? isEnglish
                  ? `Approx. GPS • ±${Math.round(deviceLocation.accuracy)} m`
                  : `अनुमानित जीपीएस • सटीकता ±${Math.round(deviceLocation.accuracy)} मीटर`
                : locationStatus === 'success'
                  ? isEnglish
                    ? `GPS • ±${Math.round(deviceLocation.accuracy)} m`
                    : `जीपीएस • सटीकता ±${Math.round(deviceLocation.accuracy)} मीटर`
                  : isEnglish
                    ? `Last GPS • ±${Math.round(deviceLocation.accuracy)} m`
                    : `अंतिम जीपीएस स्थान • सटीकता ±${Math.round(deviceLocation.accuracy)} मीटर`
              : isEnglish ? 'GPS location off • Tap to enable' : 'जीपीएस स्थान बंद • चालू करें'}
          </button>
        </div>
        {/* Desktop Website Top Navbar (hidden on Mobile / Android App) */}
        <nav
          aria-label={isEnglish ? 'Website navigation' : 'वेबसाइट नेविगेशन'}
          className="hidden lg:flex items-center justify-between gap-2 w-full max-w-[72rem] mx-auto mt-2 pt-2 px-4 border-t border-[#F3DC9B]/15 text-xs font-bold"
        >
          <div className="flex items-center gap-1">
            {[
              { id: 'home' as const, label: isEnglish ? 'Home' : 'होम' },
              { id: 'map' as const, label: isEnglish ? 'Live Map' : 'नक्शा' },
              { id: 'announcements' as const, label: isEnglish ? 'Muhurat & Alerts' : 'अर्घ्य मुहूर्त' },
              { id: 'gallery' as const, label: isEnglish ? 'Heritage Gallery' : 'गैलरी' },
              { id: 'yatra-card' as const, label: isEnglish ? 'Yatra Card' : 'यात्रा कार्ड' },
              { id: 'donation' as const, label: isEnglish ? 'Donate' : 'सेवा सहयोग' },
              { id: 'help' as const, label: isEnglish ? 'Help' : 'सहायता' },
              { id: 'about' as const, label: isEnglish ? 'About' : 'परिचय' },
              { id: 'privacy-policy' as const, label: isEnglish ? 'Privacy' : 'गोपनीयता' },
            ].map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => navigate(link.id)}
                className={`px-3 py-1.5 rounded-full transition-all ${
                  link.id === 'home'
                    ? 'bg-[#F3DC9B]/20 text-[#FDE68A] border border-[#F3DC9B]/45'
                    : link.id === 'donation'
                      ? 'text-[#FDE68A] hover:bg-[#F59E0B]/20'
                      : 'text-amber-50/85 hover:text-[#FDE68A] hover:bg-white/10'
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="px-3 py-1.5 rounded-full border border-white/20 bg-white/[0.06] text-[#F3DC9B] hover:bg-white/15 transition-all"
          >
            {isEnglish ? '🎨 Themes & Settings' : '🎨 थीम व सेटिंग्स'}
          </button>
        </nav>
      </header>

      <main className="home-content">
        {/* Web-only smart Install App banner (auto-hidden inside Android app / installed PWA) */}
        <InstallAppBanner language={language} />

        {/* Admin-controlled optional urgent festival notice ticker */}
        {((isEnglish ? siteConfig.noticeTickerEn : siteConfig.noticeTickerHi) || siteConfig.noticeTickerHi) && (
          <div
            role="status"
            style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
            className="rounded-2xl border px-4 py-2.5 text-xs sm:text-sm font-bold text-[#F3DC9B] shadow-md flex items-center gap-2.5"
          >
            <Bell className="w-4 h-4 shrink-0 text-[#E7C266]" aria-hidden />
            <span className="leading-snug">
              {isEnglish
                ? siteConfig.noticeTickerEn || siteConfig.noticeTickerHi
                : siteConfig.noticeTickerHi}
            </span>
          </div>
        )}

        {/* GRAND CHHATH DEVOTIONAL HERO BANNER */}
        <section
          aria-label={isEnglish ? 'Deo Chhath Seva Welcome' : 'देव छठ सेवा मुख्य दर्शन'}
          style={{ borderColor: 'var(--theme-border-accent)' }}
          className="relative overflow-hidden rounded-3xl border shadow-[0_16px_42px_rgba(23,29,56,0.24)] bg-[#171D38]"
        >
          {/* Auto-Rotating High-Resolution Chhath Puja Slideshow Carousel */}
          <div
            className="relative aspect-[16/9] w-full overflow-hidden bg-stone-900 select-none group"
            onTouchStart={(e) => {
              setHeroTouchStartX(e.touches[0]?.clientX ?? null);
            }}
            onTouchCancel={() => {
              setHeroTouchStartX(null);
            }}
            onTouchEnd={(e) => {
              if (heroTouchStartX !== null) {
                const endX = e.changedTouches[0]?.clientX ?? heroTouchStartX;
                const deltaX = endX - heroTouchStartX;
                if (deltaX <= -40) goToNextSlide();
                else if (deltaX >= 40) goToPrevSlide();
              }
              setHeroTouchStartX(null);
            }}
            aria-roledescription="carousel"
            aria-label={isEnglish ? 'Chhath Puja photo slideshow' : 'छठ पूजा मुख्य दर्शन स्लाइडशो'}
          >
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeSlideIndex;
              return (
                <img
                  key={slide.src}
                  src={slide.src}
                  alt={isEnglish ? slide.altEn : slide.altHi}
                  loading="eager"
                  decoding="async"
                  aria-hidden={!isActive}
                  className={`absolute inset-0 w-full h-full object-cover ${slide.objectPosition} ease-in-out ${
                    isActive
                      ? prefersReducedMotion
                        ? 'opacity-100 scale-100 z-[1]'
                        : 'opacity-100 scale-105 z-[1]'
                      : 'opacity-0 scale-100 z-0 pointer-events-none'
                  }`}
                  style={
                    prefersReducedMotion
                      ? { transitionProperty: 'opacity', transitionDuration: '600ms' }
                      : isActive
                        ? { transitionProperty: 'opacity, transform', transitionDuration: '900ms, 4200ms' }
                        : { transitionProperty: 'opacity, transform', transitionDuration: '900ms, 500ms' }
                  }
                />
              );
            })}

            {/* Subtle Gradient Veil for Crisp Text Readability */}
            <div className="absolute inset-0 z-[2] pointer-events-none bg-gradient-to-t from-black/82 via-black/28 to-black/15" />

            {/* Prev / Next Navigation Arrows */}
            <button
              type="button"
              onClick={goToPrevSlide}
              aria-label={isEnglish ? 'Previous photo' : 'पिछली तस्वीर'}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-[4] w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 active:scale-95 text-[#FFD54F] border border-[#FFD54F]/40 flex items-center justify-center backdrop-blur-xs transition-all opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goToNextSlide}
              aria-label={isEnglish ? 'Next photo' : 'अगली तस्वीर'}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-[4] w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 active:scale-95 text-[#FFD54F] border border-[#FFD54F]/40 flex items-center justify-center backdrop-blur-xs transition-all opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Top Floating Badges + Manual Pause/Play Toggle */}
            <div className="absolute top-3 left-3 right-3 z-[3] flex flex-wrap items-center justify-between gap-2">
              <span className="pointer-events-none px-3 py-1 rounded-full bg-black/65 text-[#F3DC9B] border border-[#F3DC9B]/60 text-xs font-bold shadow-md backdrop-blur-md flex items-center gap-1.5 transition-all">
                <span>🚩</span>
                <span>{isEnglish ? activeSlide.badgeEn : activeSlide.badgeHi}</span>
              </span>
              <div className="flex items-center gap-1.5">
                <span className="pointer-events-none px-3 py-1 rounded-full bg-black/65 text-[#F3DC9B] text-[11px] font-bold border border-[#F3DC9B]/55 backdrop-blur-md shadow-md">
                  {activeSlideIndex + 1}/{HERO_SLIDES.length} • {isEnglish ? 'Jai Chhathi Maiya' : '॥ जय छठी मईया ॥'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsHeroPaused((prev) => !prev)}
                  aria-label={
                    isHeroPaused
                      ? isEnglish
                        ? 'Resume slideshow'
                        : 'स्लाइडशो चालू करें'
                      : isEnglish
                        ? 'Pause slideshow'
                        : 'स्लाइडशो रोकें'
                  }
                  className="w-7 h-7 rounded-full bg-black/75 hover:bg-black/90 active:scale-95 text-[#F3DC9B] border border-[#F3DC9B]/70 shadow-md flex items-center justify-center backdrop-blur-md transition-all"
                >
                  {isHeroPaused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Bottom Hero Overlay Content + Dot Indicators */}
            <div className="absolute bottom-3 left-3.5 right-3.5 z-[3] flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
              <div className="min-w-0">
                <h2 className="text-base sm:text-2xl font-black text-[#FFF8E1] drop-shadow-md leading-tight">
                  {isEnglish ? activeSlide.titleEn : activeSlide.titleHi}
                </h2>
                <p className="text-[11px] sm:text-xs text-amber-200 font-bold drop-shadow-sm mt-0.5 line-clamp-2">
                  {isEnglish ? activeSlide.subtitleEn : activeSlide.subtitleHi}
                </p>
              </div>

              {/* Slide Progress Dots */}
              <div
                className="flex items-center gap-1 sm:gap-1.5 shrink-0 pb-0.5"
                role="tablist"
                aria-label={isEnglish ? 'Select hero slide' : 'मुख्य तस्वीर चुनें'}
              >
                {HERO_SLIDES.map((slide, idx) => {
                  const isActive = idx === activeSlideIndex;
                  return (
                    <button
                      key={slide.src}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={
                        isEnglish
                          ? `Slide ${idx + 1} of ${HERO_SLIDES.length}`
                          : `तस्वीर ${idx + 1} / ${HERO_SLIDES.length}`
                      }
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 border ${
                        isActive
                          ? 'w-5 sm:w-6 bg-[#FFD54F] border-[#FFF8E1] shadow-sm'
                          : 'w-1.5 sm:w-2 bg-white/50 border-white/40 hover:bg-white/80'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Golden Auto-Advance Progress Bar */}
            {!isHeroPaused && (
              <div className="absolute bottom-0 left-0 right-0 h-[3px] z-[4] bg-white/20 overflow-hidden pointer-events-none">
                <div
                  key={activeSlideIndex}
                  className="hero-slide-progress-bar h-full w-full bg-gradient-to-r from-[#EA580C] via-[#FFD54F] to-[#FFF8E1]"
                  style={{ animationDuration: `${HERO_SLIDE_INTERVAL_MS}ms` }}
                />
              </div>
            )}
          </div>

          {/* Devotional Welcome & Quick Action Bar */}
          <div
            style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
            className="p-4 border-t space-y-3"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-amber-300 font-extrabold flex items-center gap-1.5">
                <span>☀️</span>
                <span>{isEnglish ? '॥ Om Suryaya Namah ॥' : '॥ ॐ सूर्याय नमः ॥'}</span>
              </span>
              <span className="text-stone-300 font-bold text-[11px]">
                NEXTGEN DEVBHOOMI FOUNDATION
              </span>
            </div>

            <p className="text-xs text-amber-100/90 leading-relaxed font-semibold">
              {isEnglish
                ? siteConfig.heroWelcomeEn ||
                  'Welcome to the sacred land of Deo. Dedicated public service for all Chhath Vratis and pilgrims. May your pilgrimage be peaceful and blessed.'
                : siteConfig.heroWelcomeHi ||
                  'देव की पावन धरती पर आपका हार्दिक स्वागत है। छठ व्रतियों एवं श्रद्धालुओं की सेवा में समर्पित। आपकी यात्रा सुरक्षित और मंगलमय हो।'}
            </p>

            {/* 3 Pilgrimage Quick Navigation Chips */}
            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  const el = document.querySelector('[aria-label="देव छठ दर्शन एवं प्रामाणिक इतिहास"]');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else navigate('map');
                }}
                className="p-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 border border-amber-400/60 text-amber-200 text-center transition-all flex flex-col items-center gap-0.5"
              >
                <span className="text-base">🚩</span>
                <span className="text-[11px] font-black leading-tight">{isEnglish ? 'Sun Temple' : 'सूर्य मंदिर'}</span>
                <span className="text-[9px] text-amber-300/80 font-bold">{isEnglish ? '100 ft Spire' : '100 फ़ीट शिखर'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('map')}
                className="p-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 active:scale-95 border border-sky-400/60 text-sky-200 text-center transition-all flex flex-col items-center gap-0.5"
              >
                <span className="text-base">🌊</span>
                <span className="text-[11px] font-black leading-tight">{isEnglish ? 'Surya Kund' : 'सूर्य कुंड'}</span>
                <span className="text-[9px] text-sky-300/80 font-bold">{isEnglish ? 'Arghya Pond' : 'अर्घ्य सरोवर'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('prasad-camps')}
                className="p-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-95 border border-emerald-400/60 text-emerald-200 text-center transition-all flex flex-col items-center gap-0.5"
              >
                <span className="text-base">🎋</span>
                <span className="text-[11px] font-black leading-tight">{isEnglish ? 'Seva Camps' : 'सेवा शिविर'}</span>
                <span className="text-[9px] text-emerald-300/80 font-bold">{isEnglish ? 'Free Prasad' : 'सूप, दूध व दउरा'}</span>
              </button>
            </div>
          </div>
        </section>

        <ChhathCountdownStrip
          config={siteConfig}
          language={language}
          onOpenSchedule={() => navigate('announcements')}
        />

        {/* Modern Bento Quick Hub */}
        <section
          aria-label={isEnglish ? 'Quick highlights' : 'मुख्य आकर्षण'}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <button
            type="button"
            onClick={() => navigate('gallery')}
            className="col-span-2 relative overflow-hidden rounded-3xl border border-[#E7C266]/65 min-h-[144px] text-left group shadow-md"
          >
            <img
              src="/images/chhath/deo-surya-mandir-golden.jpg"
              alt={isEnglish ? 'Deo Surya Mandir Heritage Gallery' : 'देव सूर्य मंदिर विरासत गैलरी'}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />
            <div className="relative z-10 h-full p-4 flex flex-col justify-between text-white">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-black/55 border border-[#F3DC9B]/55 px-2.5 py-0.5 text-[10px] font-bold text-[#F3DC9B] backdrop-blur-xs">
                <ImageIcon className="w-3 h-3" aria-hidden="true" />
                <span>{isEnglish ? '15 Heritage Photos' : '15 ऐतिहासिक तस्वीरें'}</span>
              </span>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#FFFDF2] leading-tight">
                  {isEnglish ? 'Deoark Dham Gallery' : 'देवार्क धाम दर्शनीय गैलरी'}
                </h3>
                <p className="text-[11px] text-amber-100/90 mt-0.5">
                  {isEnglish ? '1800–1870 rare archives & Chhath Puja visuals' : '1800–1870 की दुर्लभ धरोहर व छठ महापर्व झलकियाँ'}
                </p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('yatra-card')}
            className="rounded-3xl border border-[#E7C266]/60 bg-white p-4 text-left shadow-xs hover:border-[var(--theme-secondary)] active:scale-[0.98] transition-all flex flex-col justify-between gap-3"
          >
            <span className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <IdCard className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-stone-900 leading-snug">
                {isEnglish ? 'Chhath Yatra Card' : 'छठ यात्रा कार्ड'}
              </h3>
              <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                {isEnglish ? 'Download & share on WhatsApp' : 'डाउनलोड करें व WhatsApp पर भेजें'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('parking')}
            className="rounded-3xl border border-[#E7C266]/60 bg-white p-4 text-left shadow-xs hover:border-[var(--theme-secondary)] active:scale-[0.98] transition-all flex flex-col justify-between gap-3"
          >
            <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Car className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-stone-900 leading-snug">
                {isEnglish ? 'Parking & Shuttle' : 'पार्किंग व शटल'}
              </h3>
              <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                {isEnglish ? 'Save car spot & ghat routes' : 'गाड़ी सेव करें व घाट मार्ग पाएँ'}
              </p>
            </div>
          </button>
        </section>

        <button
          type="button"
          onClick={() => navigate(HOME_EMERGENCY_SCREEN)}
          className="home-emergency-action"
          aria-label={isEnglish ? 'Emergency Assistance 24x7 SOS helpline' : 'आपातकालीन सहायता 24x7 हेल्पलाइन'}
        >
          <span className="home-emergency-action__icon" aria-hidden="true">
            <Siren className="h-6 w-6 text-white animate-pulse" />
          </span>
          <span className="home-emergency-action__text">
            <strong>{isEnglish ? 'Emergency Assistance (24×7 SOS)' : 'आपातकालीन सहायता (24×7 हेल्पलाइन)'}</strong>
            <small>
              {isEnglish
                ? 'Immediate help • Police, Ambulance, Control Room & Medical Camp'
                : 'त्वरित सहायता • पुलिस, एम्बुलेंस, कंट्रोल रूम व मेडिकल कैम्प'}
            </small>
          </span>
          <span className="home-emergency-action__arrow" aria-hidden="true">›</span>
        </button>

        {/* Divine Live Darshan & Aarti Direct Access Banner (Admin Toggleable) */}
        {siteConfig.showLiveDarshanBanner !== false && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate('live-darshan')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate('live-darshan');
            }
          }}
          style={{ background: 'var(--theme-live-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="relative overflow-hidden rounded-3xl p-4 sm:p-5 text-[#FFFDF9] shadow-[0_12px_32px_rgba(23,29,56,0.24)] border cursor-pointer active:scale-[0.99] transition-all"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 border border-amber-300/70 text-2xl shadow-inner">
                🏛️
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
              </div>
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                    {isEnglish ? 'LIVE HD' : 'लाइव दर्शन'}
                  </span>
                  <span className="text-[11px] font-bold text-amber-300">
                    {isEnglish ? 'Deo Sanctum & Surya Kund' : 'मुख्य गर्भगृह व सूर्य कुंड'}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                  {isEnglish ? 'Deo Sun Temple Live Darshan' : 'देव सूर्य मंदिर व सूर्य कुंड लाइव दर्शन'}
                </h3>
                <p className="text-[11px] sm:text-xs text-amber-100/90 font-medium">
                  {isEnglish ? 'Daily 4-Prahar Maha-Aarti, Bell chime & Virtual Puja' : 'दैनिक चार पहर महाआरती, घंटी-शंख वादन व ई-पूजा'}
                </p>
              </div>
            </div>
            <span className="shrink-0 self-start sm:self-center rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-stone-950 shadow-md">
              {isEnglish ? 'Watch Live ›' : 'दर्शन करें ›'}
            </span>
          </div>
        </div>
        )}

        {/* Chhath Arghya Timings & Live Sun Countdown */}
        <ChhathArghyaMuhurat
          language={language}
          onOpenCompass={() => setShowSolarCompassModal(true)}
        />

        {/* Unique Spiritual & Pilgrim Companion Action Cards */}
        <section aria-label="छठ महापर्व विशेष सेवाएँ" className="home-special-tools space-y-3.5">
          <div className="flex items-center justify-between px-1">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#FF8C00]">
                {isEnglish ? 'Devotion & Pilgrim Tools' : 'भक्ति व तीर्थयात्री सुविधाएँ'}
              </p>
              <h3 className="text-base sm:text-lg font-black text-[var(--chhath-royal-blue)] leading-tight">
                {isEnglish ? 'Chhath Special Services' : 'छठ महापर्व विशेष सेवाएँ'}
              </h3>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
            <button
              type="button"
              onClick={() => navigate('chhath-katha')}
              className="p-4 bg-gradient-to-br from-amber-500/12 via-orange-500/8 to-white border border-amber-400/50 rounded-2xl flex flex-col items-center text-center shadow-sm hover:border-amber-500 hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/25 text-amber-950 flex items-center justify-center text-lg mb-1 shrink-0 font-bold">
                📖
              </div>
              <span className="text-xs font-black text-stone-900 leading-tight">
                {isEnglish ? 'Katha & Songs' : 'व्रत कथा व गीत'}
              </span>
              <span className="text-[10px] text-stone-600 font-semibold mt-0.5">
                {isEnglish ? 'Offline Audio' : 'शारदा सिन्हा व आरती'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('surya-stotra')}
              className="p-4 bg-gradient-to-br from-amber-500/12 via-yellow-500/8 to-white border border-amber-400/50 rounded-2xl flex flex-col items-center text-center shadow-sm hover:border-amber-500 hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/25 text-amber-950 flex items-center justify-center text-lg mb-1 shrink-0 font-bold">
                📜
              </div>
              <span className="text-xs font-black text-stone-900 leading-tight">
                {isEnglish ? 'Aditya Hridaya' : 'आदित्य हृदय'}
              </span>
              <span className="text-[10px] text-stone-600 font-semibold mt-0.5">
                {isEnglish ? 'Stotra & Mantras' : 'स्तोत्र, चालीसा व 12 मंत्र'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('sankalp')}
              className="p-4 bg-gradient-to-br from-orange-500/12 via-amber-500/8 to-white border border-orange-400/50 rounded-2xl flex flex-col items-center text-center shadow-sm hover:border-orange-500 hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-orange-500/25 text-orange-950 flex items-center justify-center text-lg mb-1 shrink-0 font-bold">
                🙏
              </div>
              <span className="text-xs font-black text-stone-900 leading-tight">
                {isEnglish ? 'Virtual Sankalp' : 'दूरस्थ ई-संकल्प'}
              </span>
              <span className="text-[10px] text-stone-600 font-semibold mt-0.5">
                {isEnglish ? 'Digital Blessing' : 'डिजिटल आशीर्वाद पत्र'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('accommodation')}
              className="p-4 bg-gradient-to-br from-sky-500/12 via-blue-500/8 to-white border border-sky-400/50 rounded-2xl flex flex-col items-center text-center shadow-sm hover:border-sky-500 hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-sky-500/25 text-sky-950 flex items-center justify-center text-lg mb-1 shrink-0 font-bold">
                ⛺
              </div>
              <span className="text-xs font-black text-stone-900 leading-tight">
                {isEnglish ? 'Tent City & Shelter' : 'रैन बसेरा व टेंट सिटी'}
              </span>
              <span className="text-[10px] text-stone-600 font-semibold mt-0.5">
                {isEnglish ? 'Free Stay Finder' : 'धर्मशाला व आश्रय स्थल'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('puja-samagri')}
              className="p-4 bg-gradient-to-br from-indigo-500/12 via-sky-500/8 to-white border border-indigo-400/50 rounded-2xl flex flex-col items-center text-center shadow-sm hover:border-indigo-500 hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-indigo-500/25 text-indigo-950 flex items-center justify-center text-lg mb-1 shrink-0 font-bold">
                🛒
              </div>
              <span className="text-xs font-black text-stone-900 leading-tight">
                {isEnglish ? 'Fair Rates & Camps' : 'सामग्री दर व शिविर'}
              </span>
              <span className="text-[10px] text-stone-600 font-semibold mt-0.5">
                {isEnglish ? 'Official Price List' : 'प्रशासनिक मूल्य सूची'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('prasad-camps')}
              className="p-4 bg-gradient-to-br from-emerald-500/12 via-teal-500/8 to-white border border-emerald-400/50 rounded-2xl flex flex-col items-center text-center shadow-sm hover:border-emerald-500 hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500/25 text-emerald-950 flex items-center justify-center text-lg mb-1 shrink-0 font-bold">
                🎋
              </div>
              <span className="text-xs font-black text-stone-900 leading-tight">
                {isEnglish ? 'Free Camps' : 'निःशुल्क शिविर'}
              </span>
              <span className="text-[10px] text-stone-600 font-semibold mt-0.5">
                {isEnglish ? 'Soop, Milk, Daura' : 'सूप, दूध व ठेकुआ'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowChecklistModal(true)}
              className="p-4 bg-gradient-to-br from-teal-500/12 via-emerald-500/8 to-white border border-teal-400/50 rounded-2xl flex flex-col items-center text-center shadow-sm hover:border-teal-500 hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-teal-500/25 text-teal-950 flex items-center justify-center text-lg mb-1 shrink-0 font-bold">
                🧺
              </div>
              <span className="text-xs font-black text-stone-900 leading-tight">
                {isEnglish ? 'Puja Checklist' : 'सामग्री चेकलिस्ट'}
              </span>
              <span className="text-[10px] text-stone-600 font-semibold mt-0.5">
                {isEnglish ? 'Daura & Soop' : 'दउरा व सूप'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowSafetyBadgeModal(true)}
              className="p-4 bg-gradient-to-br from-rose-500/12 via-red-500/8 to-white border border-rose-400/50 rounded-2xl flex flex-col items-center text-center shadow-sm hover:border-rose-500 hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-rose-500/25 text-rose-950 flex items-center justify-center text-lg mb-1 shrink-0 font-bold">
                🛡️
              </div>
              <span className="text-xs font-black text-stone-900 leading-tight">
                {isEnglish ? 'Safety ID Badge' : 'सुरक्षा पहचान कार्ड'}
              </span>
              <span className="text-[10px] text-stone-600 font-semibold mt-0.5">
                {isEnglish ? 'Child & Senior' : 'बच्चे व बुजुर्ग'}
              </span>
            </button>
          </div>
        </section>

        {/* Magahi / Bhojpuri / Hindi Voice Assistant for Pilgrims & Seniors */}
        <QuickVoiceAssistant />

        {/* Chhath Vrati Tactile Mode */}
        <ChhathVratiModeSection />

        {/* Sacred Ghat Directory (Surya Kund & Rudra Kund) */}
        <ChhathGhatDirectory />

        {/* Authentic Deo Chhath Darshan, Real Photos & Heritage */}
        <DeoChhathDarshan />

        <section aria-labelledby="services-heading" className="home-services">
          <div className="home-section-heading">
            <div>
              <p>{isEnglish ? 'For pilgrims' : 'श्रद्धालुओं के लिए'}</p>
              <h2 id="services-heading">{isEnglish ? 'Explore services' : 'सेवाएँ खोजें'}</h2>
            </div>
            <span className="home-section-heading__sun" aria-hidden="true">☼</span>
          </div>
          <div className="home-service-grid">
            {HOME_PRIMARY_ACTIONS.map((action) => {
              const englishAction: Partial<Record<string, [string, string]>> = {
                map: ['Ghats and routes', 'View map and routes'],
                help: ['Help center', 'Available help options'],
                parking: ['Parking', 'Verified parking information'],
                'lost-found': ['Lost and found', 'Safe reporting and assistance'],
                family: ['Family safety', 'Family safety feature status'],
                announcements: ['Announcements', 'Official public notices'],
                shuttle: ['Shuttle service', 'Verified shuttle information'],
                medical: ['Medical care', 'Medical and first aid'],
                toilet: ['Toilets', 'Verified facility information'],
                water: ['Drinking water', 'Verified drinking water points'],
              };
              const [title, description] = isEnglish
                ? englishAction[action.id] || [action.title, action.description]
                : [action.title, action.description];
              return (
              <button
                key={action.id}
                type="button"
                onClick={() => navigate(action.id)}
                className={`home-service-card ${action.style}`}
                aria-label={`${title} — ${description}`}
              >
                <span className="home-service-card__icon" aria-hidden="true">
                  <action.icon className="h-6 w-6" aria-hidden />
                </span>
                <span className="home-service-card__title">{title}</span>
                <span className="home-service-card__description">{description}</span>
              </button>
            );})}
          </div>
          <p className="home-data-note" role="note">
            {operationalDataStatus === 'LOADING'
              ? isEnglish ? 'Loading verified pilgrimage facilities…' : 'सत्यापित मेला सुविधाओं की जानकारी लोड हो रही है…'
              : operationalDataStatus === 'READY'
                ? isEnglish ? 'All verified pilgrimage facilities and safety points are active.' : 'देव मेला की सभी सत्यापित सुविधाएं एवं सेवा केंद्र सक्रिय हैं।'
                : operationalDataStatus === 'EMPTY'
                  ? isEnglish ? 'Verified local assistance points are available on site.' : 'स्थानीय सहायता केंद्र व स्वयंसेवक स्थल पर उपस्थित हैं।'
                  : isEnglish ? 'Offline mode active: All saved local map facilities and emergency helpline numbers are fully functional.' : 'ऑफलाइन मोड सक्रिय: सभी सहेजी गई सुविधाएं व आपातकालीन हेल्पलाइन नंबर पूरी तरह चालू हैं।'}
          </p>
        </section>

        <ChhathSafetySection />

        <ChhathCrowdStatusWidget config={siteConfig} isEnglish={isEnglish} />

        <ChhathSevaImpactWidget
          config={siteConfig}
          isEnglish={isEnglish}
          onDonateClick={siteConfig.donation?.enabled !== false ? () => navigate('donation') : undefined}
        />

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" aria-label={isEnglish ? 'Pilgrim tools' : 'श्रद्धालु सुविधाएँ'}>
          <button
            type="button"
            onClick={() => navigate('yatra-card')}
            className="rounded-2xl border border-[#E7C266]/60 bg-white p-3 text-left shadow-xs hover:border-[var(--theme-secondary)] transition-all"
          >
            <span className="text-lg block" aria-hidden="true">🪪</span>
            <span className="text-xs font-bold text-stone-900 block mt-1">
              {isEnglish ? 'Yatra Card & Tag' : 'यात्रा कार्ड व टैग'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('how-to-reach')}
            className="rounded-2xl border border-[#E7C266]/60 bg-white p-3 text-left shadow-xs hover:border-[var(--theme-secondary)] transition-all"
          >
            <span className="text-lg block" aria-hidden="true">🚂</span>
            <span className="text-xs font-bold text-stone-900 block mt-1">
              {isEnglish ? 'How to Reach' : 'देव कैसे पहुँचें'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('gallery')}
            className="rounded-2xl border border-[#E7C266]/60 bg-white p-3 text-left shadow-xs hover:border-[var(--theme-secondary)] transition-all"
          >
            <span className="text-lg block" aria-hidden="true">📸</span>
            <span className="text-xs font-bold text-stone-900 block mt-1">
              {isEnglish ? 'Photo Gallery' : 'दर्शन गैलरी'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('feedback')}
            className="rounded-2xl border border-[#E7C266]/60 bg-white p-3 text-left shadow-xs hover:border-[var(--theme-secondary)] transition-all"
          >
            <span className="text-lg block" aria-hidden="true">📝</span>
            <span className="text-xs font-bold text-stone-900 block mt-1">
              {isEnglish ? 'Feedback' : 'सुझाव बॉक्स'}
            </span>
          </button>
        </section>

        <section className="home-secondary-actions" aria-label={isEnglish ? 'More options' : 'अन्य विकल्प'}>
          <button type="button" onClick={openMyLocation}>
            <MapPin className="h-5 w-5" aria-hidden />
            <span>{isEnglish ? 'My location' : 'मेरा स्थान'}</span>
          </button>
          <button type="button" onClick={() => navigate('volunteer')}>
            <HeartHandshake className="h-5 w-5" aria-hidden />
            <span>{isEnglish ? 'Volunteer' : 'सेवा करें'}</span>
          </button>
          <button type="button" onClick={() => navigate('about')}>
            <Shield className="h-5 w-5" aria-hidden />
            <span>{isEnglish ? 'About us' : 'हमारे बारे में'}</span>
          </button>
          <button type="button" onClick={() => navigate('team')}>
            <UsersRound className="h-5 w-5" aria-hidden />
            <span>{isEnglish ? 'Our team' : 'हमारी टीम'}</span>
          </button>
        </section>

        {siteConfig.donation?.enabled !== false && (
          <button
            type="button"
            onClick={() => navigate('donation')}
            style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
            className="w-full flex items-center gap-3 rounded-2xl border p-4 text-left text-[#FFFDF9] shadow-md hover:brightness-105 transition-all"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E7C266]/20 border border-[#E7C266]/40 text-[#F3DC9B]">
              <HeartHandshake className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block text-sm font-bold text-white">
                {isEnglish ? 'Seva Sahyog & Donation' : 'सेवा सहयोग एवं दान'}
              </strong>
              <small className="block text-[11px] text-[#FAF4EA]/85 leading-snug">
                {isEnglish
                  ? 'Support free prasad, water & medical camps (Voluntary)'
                  : 'निःशुल्क प्रसाद, पेयजल व चिकित्सा शिविर हेतु स्वैच्छिक सहयोग'}
              </small>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#F3DC9B]" aria-hidden />
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate('announcements')}
          className="home-announcements-link"
        >
          <Bell className="h-5 w-5 shrink-0 text-[var(--chhath-river-blue)]" aria-hidden />
          <span>
            <strong>{isEnglish ? 'Announcements' : 'सूचनाएँ'}</strong>
            <small>
              {isEnglish
                ? 'Official announcements appear here when available'
                : 'अधिकृत घोषणा उपलब्ध होने पर यहाँ देखें'}
            </small>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
        </button>

        <BrandFooter className="pt-5 pb-2" language={language} />
        <div className="text-center pb-2">
          <button
            type="button"
            onClick={() => navigate('privacy-policy')}
            className="text-[11px] font-semibold text-stone-500 hover:text-[var(--theme-secondary)] underline underline-offset-4 transition-colors"
          >
            {isEnglish ? 'Privacy Policy & Data Safety' : 'गोपनीयता नीति व डेटा सुरक्षा'}
          </button>
        </div>
      </main>

      <LocationPermissionModal
        isOpen={showPrePermissionModal}
        onClose={() => setShowPrePermissionModal(false)}
        onGranted={() => {
          setShowPrePermissionModal(false);
          navigate('map');
        }}
      />

      <ChhathPujaChecklist
        isOpen={showChecklistModal}
        onClose={() => setShowChecklistModal(false)}
      />

      <ChhathDevotionalPlayer
        isOpen={showDevotionalModal}
        onClose={() => setShowDevotionalModal(false)}
      />

      <ChhathSafetyBadgeModal
        isOpen={showSafetyBadgeModal}
        onClose={() => setShowSafetyBadgeModal(false)}
      />

      <ChhathSolarCompassModal
        isOpen={showSolarCompassModal}
        onClose={() => setShowSolarCompassModal(false)}
      />
    </div>
  );
};
