import React from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import {
  Compass,
  Car,
  BookmarkCheck,
  Bus,
  HeartPulse,
  LifeBuoy,
  PhoneCall,
  Sparkles,
  Droplet,
  Users,
  Megaphone,
  Heart,
  Accessibility,
  Bell,
  DownloadCloud,
  Globe,
  MapPin,
  Info,
  Settings,
  ArrowRight,
} from 'lucide-react';
import { ScreenId } from '../types';

export const MoreScreen: React.FC = () => {
  const { navigate, seniorMode, currentUser, isAuthenticated, language } = useApp();
  const isEnglish = language === 'en';

  const menuSections: {
    category: string;
    items: {
      id: ScreenId;
      label: string;
      desc: string;
      icon: string;
      badge?: string;
    }[];
  }[] = [
    {
      category: isEnglish ? 'Sacred Chhath Mahaparv' : 'छठ महापर्व विशेष',
      items: [
        {
          id: 'live-darshan',
          label: isEnglish ? 'Deo Sun Temple Live Darshan' : 'देव सूर्य मंदिर लाइव दर्शन',
          desc: isEnglish
            ? 'Sanctum & Surya Kund darshan, aarti timetable & virtual puja'
            : 'गर्भगृह एवं सूर्य कुंड सीधा प्रसारण, आरती समय व डिजिटल ई-पूजा',
          icon: '🔴',
          badge: isEnglish ? 'LIVE' : 'लाइव',
        },
        {
          id: 'surya-stotra',
          label: isEnglish ? 'Aditya Hridaya Stotra & Chalisa' : 'आदित्य हृदय स्तोत्र व सूर्य चालीसा',
          desc: isEnglish
            ? 'Valmiki Ramayana stotram, 12 Surya Namaskar mantras & arghya vidhi'
            : 'वाल्मीकि रामायण स्तोत्रम्, 12 सूर्य नमस्कार मंत्र व अर्घ्य विधान',
          icon: '📜',
          badge: isEnglish ? 'VEDIC' : 'वैदिक',
        },
        {
          id: 'sankalp',
          label: isEnglish ? 'Virtual E-Sankalp' : 'देवार्क धाम दूरस्थ ई-संकल्प',
          desc: isEnglish
            ? 'Offer devotional sankalp from home & get a digital blessing card'
            : 'घर बैठे अपने नाम-गोत्र से संकल्प करें व डिजिटल आशीर्वाद पत्र पाएं',
          icon: '🙏',
          badge: isEnglish ? 'SANKALP' : 'संकल्प',
        },
        {
          id: 'accommodation',
          label: isEnglish ? 'Tent City, Shelters & Dharamshala' : 'रैन बसेरा, टेंट सिटी व धर्मशाला',
          desc: isEnglish
            ? 'Free stay locator, night shelters and dharamshalas in Deo'
            : 'निःशुल्क गांधी मैदान टेंट सिटी, आश्रय स्थल व धर्मशाला लोकेटर',
          icon: '⛺',
          badge: isEnglish ? 'STAY' : 'विश्राम',
        },
        {
          id: 'puja-samagri',
          label: isEnglish ? 'Puja Material Rates & Free Camps' : 'पूजा सामग्री दर व निःशुल्क शिविर',
          desc: isEnglish
            ? 'Approved fair price list & free milk/soop distribution camps'
            : 'प्रशासनिक मूल्य दर सूची व संस्था के निःशुल्क दूध-सूप शिविर',
          icon: '🛒',
          badge: isEnglish ? 'RATES' : 'सुविधा',
        },
        {
          id: 'chhath-katha',
          label: isEnglish ? 'Chhath Katha, Songs & Mantras' : 'छठ व्रत कथा, गीत व मंत्र',
          desc: isEnglish
            ? 'Authentic Chhath katha, 10 offline devotional songs & aarti'
            : 'प्रामाणिक व्रत कथा, अमर लोकगीत, सूर्य गायत्री व आरती',
          icon: '📖',
          badge: isEnglish ? 'SONGS' : 'पावन',
        },
        {
          id: 'prasad-camps',
          label: isEnglish ? 'Free Prasad & Seva Camps' : 'निःशुल्क सामग्री व प्रसाद शिविर',
          desc: isEnglish
            ? 'Free sugarcane, soop, daura, raw milk & thekua prasad centers'
            : 'निःशुल्क ईख, सूप, दउरा, कच्चा दूध व ठेकुआ महाप्रसाद केंद्र',
          icon: '🎋',
          badge: isEnglish ? 'SEVA' : 'सेवा',
        },
        {
          id: 'donation',
          label: isEnglish ? 'Seva Sahyog & Donation' : 'सेवा सहयोग एवं दान',
          desc: isEnglish
            ? 'Voluntary contribution via verified UPI or bank transfer'
            : 'सत्यापित UPI या बैंक ट्रांसफर से स्वैच्छिक जनसेवा सहयोग',
          icon: '🤝',
          badge: isEnglish ? 'DONATE' : 'दान',
        },
        {
          id: 'yatra-card',
          label: isEnglish ? 'Yatra Card, Safety Tag & Reminders' : 'यात्रा कार्ड, सुरक्षा टैग व अलार्म',
          desc: isEnglish
            ? 'Downloadable digital pass, child/senior ID tag & .ics calendar'
            : 'डिजिटल स्मृति कार्ड, बच्चा/बुजुर्ग सुरक्षा टैग व अर्घ्य कैलेंडर रिमाइंडर',
          icon: '🪪',
          badge: isEnglish ? 'NEW' : 'नया',
        },
        {
          id: 'how-to-reach',
          label: isEnglish ? 'How to Reach Deo' : 'देव कैसे पहुँचें (मार्ग गाइड)',
          desc: isEnglish
            ? 'Train (AOR), airport (Gaya/Patna) and road distance guide'
            : 'रेल (AOR), गया एयरपोर्ट व प्रमुख शहरों से सड़क दूरी जानकारी',
          icon: '🚂',
        },
        {
          id: 'gallery',
          label: isEnglish ? 'Deoark Darshan Gallery' : 'देवार्क दर्शन फोटो गैलरी',
          desc: isEnglish
            ? 'Authentic Deo Surya Mandir and Chhath celebration photos'
            : 'देव सूर्य मंदिर एवं छठ महापर्व की पावन झलकियाँ',
          icon: '📸',
        },
        {
          id: 'feedback',
          label: isEnglish ? 'Feedback & Suggestions' : 'अनुभव एवं सुझाव बॉक्स',
          desc: isEnglish
            ? 'Rate services or report any ghat/app issue directly to admins'
            : 'अपना अनुभव, रेटिंग या घाट समस्या सीधे एडमिन तक भेजें',
          icon: '📝',
        },
      ],
    },
    {
      category: isEnglish ? 'Account & Security' : 'खाता एवं सुरक्षा',
      items: [
        {
          id: isAuthenticated ? 'profile' : 'login',
          label: isAuthenticated
            ? isEnglish
              ? `My Profile (${currentUser?.fullName?.split(' ')[0]})`
              : `मेरी प्रोफ़ाइल (${currentUser?.fullName?.split(' ')[0]})`
            : isEnglish
              ? 'Login with OTP'
              : 'ओटीपी द्वारा लॉगिन',
          desc: isAuthenticated
            ? isEnglish
              ? `Role: ${currentUser?.role} • Account details & settings`
              : `भूमिका: ${currentUser?.role} • खाता विवरण व सेटिंग्स`
            : isEnglish
              ? 'Secure login using your mobile number and OTP'
              : 'मोबाइल नंबर व ओटीपी द्वारा सुरक्षित लॉगिन',
          icon: '👤',
          badge: isAuthenticated ? currentUser?.role : isEnglish ? 'OTP' : 'सुरक्षा',
        },
      ],
    },
    {
      category: isEnglish ? 'Navigation & Transit' : 'मार्ग व परिवहन',
      items: [
        {
          id: 'map',
          label: isEnglish ? 'Deo Service Map' : 'देव सेवा नक्शा',
          desc: isEnglish
            ? 'Explore verified temples, ghats, parking & facilities'
            : 'अधिकृत स्रोत से सत्यापित स्थान व मार्ग देखें',
          icon: '🧭',
        },
        {
          id: 'search',
          label: isEnglish ? 'Find a Place' : 'गंतव्य खोजें',
          desc: isEnglish
            ? 'Search verified Deo places by name or category'
            : 'सत्यापित स्थलों को नाम या श्रेणी से खोजें',
          icon: '🔍',
        },
        {
          id: 'parking',
          label: isEnglish ? 'Parking Zones' : 'पार्किंग स्थल',
          desc: isEnglish
            ? 'Verified parking grounds P1, P2 & P3'
            : 'उपलब्ध सत्यापित पार्किंग जानकारी देखें',
          icon: '🅿️',
        },
        {
          id: 'save-parking',
          label: isEnglish ? 'My Saved Parking' : 'मेरी पार्किंग',
          desc: isEnglish
            ? 'View your saved parking spot or pick a verified zone'
            : 'सहेजी जगह देखें या सत्यापित पार्किंग चुनें',
          icon: '🚗',
        },
        {
          id: 'shuttle',
          label: isEnglish ? 'Free Shuttle & E-Rickshaw' : 'निःशुल्क शटल व ई-रिक्शा',
          desc: isEnglish
            ? 'Shuttle connectivity from P1, P2, P3 to Sun Temple & ghats'
            : 'पार्किंग P1, P2, P3 से सूर्य मंदिर व घाट हेतु शटल सेवा',
          icon: '🛺',
        },
        {
          id: 'offline-map',
          label: isEnglish ? 'Offline Map Manager' : 'ऑफ़लाइन मैप स्थिति',
          desc: isEnglish
            ? 'Access Deo ghats & key points without internet'
            : 'बिना इंटरनेट के देव तीर्थ क्षेत्र के सत्यापित स्थल, घाट व मार्ग',
          icon: '📥',
        },
      ],
    },
    {
      category: isEnglish ? 'Amenities & Help' : 'जनसुविधाएं एवं सहायता',
      items: [
        {
          id: 'water',
          label: isEnglish ? 'Drinking Water Points' : 'पेयजल केंद्र',
          desc: isEnglish
            ? 'Clean RO cool drinking water booths & tankers'
            : 'शुद्ध शीतल पेयजल केंद्र व टैंकर पॉइंट',
          icon: '💧',
        },
        {
          id: 'toilet',
          label: isEnglish ? 'Toilets & Changing Rooms' : 'शौचालय सुविधाएं',
          desc: isEnglish
            ? 'Women, men & accessible toilets and changing rooms'
            : 'महिला, पुरुष व दिव्यांग हेतु स्वच्छता परिसर व चेंजिंग रूम',
          icon: '🚻',
        },
        {
          id: 'medical',
          label: isEnglish ? 'Medical & First Aid' : 'चिकित्सा व प्राथमिक उपचार',
          desc: isEnglish
            ? 'CHC Hospital Deo, Surya Kund first aid & 108 ambulance'
            : 'सामुदायिक स्वास्थ्य केंद्र, सूर्य कुंड फर्स्ट एड व 108 एम्बुलेंस',
          icon: '🚑',
        },
        {
          id: 'help',
          label: isEnglish ? 'Help Centers' : 'सहायता केंद्र',
          desc: isEnglish
            ? 'Central control room, help desks & volunteer team'
            : 'केंद्रीय मेला नियंत्रण कक्ष, सहायता केंद्र व स्वयंसेवक दल',
          icon: '🆘',
        },
        {
          id: 'emergency',
          label: isEnglish ? 'Emergency SOS & Siren' : 'आपातकालीन सहायता व सायरन',
          desc: isEnglish
            ? '112, 108, loud safety siren & offline SMS alert'
            : '112, 108, तेज सुरक्षा सायरन व आपात नंबर',
          icon: '🚨',
          badge: isEnglish ? 'SOS' : 'आपात',
        },
      ],
    },
    {
      category: isEnglish ? 'Safety & Community' : 'श्रद्धालु व परिवार सुरक्षा',
      items: [
        {
          id: 'family',
          label: isEnglish ? 'My Family Group' : 'मेरा परिवार',
          desc: isEnglish
            ? 'Family safety group, invite code & meeting point'
            : 'परिवार सुरक्षा समूह, लाइव सदस्य व गुप्त कोड',
          icon: '👨‍👩‍👧',
        },
        {
          id: 'lost-found',
          label: isEnglish ? 'Lost & Found' : 'खोया-पाया केंद्र',
          desc: isEnglish
            ? 'Safe reporting for missing persons or items & claim desk'
            : 'लापता व्यक्ति व सामान की सुरक्षित रिपोर्टिंग एवं सहायता',
          icon: '🔎',
        },
        {
          id: 'senior-mode',
          label: isEnglish ? 'Senior Citizen Mode' : 'वरिष्ठ नागरिक मोड',
          desc: isEnglish
            ? 'Large text, simple buttons & voice guidance'
            : 'बड़े अक्षर, सरल 7 विकल्प और आवाज़ सहायता',
          icon: '👴',
        },
        {
          id: 'volunteer',
          label: isEnglish ? 'Volunteer Hub' : 'स्वयंसेवक केंद्र',
          desc: isEnglish
            ? 'Join as a volunteer or open volunteer dashboard'
            : 'स्वयंसेवक के रूप में जुड़ें व सेवा डैशबोर्ड',
          icon: '🙋',
        },
        {
          id: 'volunteer-register',
          label: isEnglish ? 'Register as Volunteer' : 'स्वयंसेवक पंजीकरण',
          desc: isEnglish
            ? 'Submit a new volunteer application form'
            : 'नया स्वयंसेवक पंजीकरण फॉर्म भरें',
          icon: '📝',
        },
        {
          id: 'volunteer-mode',
          label: isEnglish ? 'Volunteer Dashboard' : 'स्वयंसेवक डैशबोर्ड',
          desc: isEnglish
            ? 'Verified volunteer login & duty coordination'
            : 'सत्यापित स्वयंसेवक लॉगिन और सेवा समन्वय',
          icon: '⚡',
        },
        {
          id: 'volunteer-request',
          label: isEnglish ? 'Request Assistance' : 'सहायता का अनुरोध',
          desc: isEnglish
            ? 'Send a help request to available volunteers'
            : 'सहायता अनुरोध भेजें; उपलब्धता की पुष्टि अलग से आवश्यक है',
          icon: '🤝',
        },
        {
          id: 'announcements',
          label: isEnglish ? 'Official Announcements' : 'महत्वपूर्ण सूचना',
          desc: isEnglish
            ? 'View active verified public notices & route alerts'
            : 'अधिकृत और सक्रिय घोषणाएँ उपलब्ध होने पर देखें',
          icon: '📢',
          badge: isEnglish ? 'OFFICIAL' : 'अधिकृत',
        },
      ],
    },
    {
      category: isEnglish ? 'About & Settings' : 'ऐप व संस्था',
      items: [
        {
          id: 'about',
          label: isEnglish ? 'About Us' : 'हमारे बारे में',
          desc: isEnglish
            ? 'NEXTGEN DEVBHOOMI FOUNDATION mission & public service'
            : 'NEXTGEN DEVBHOOMI FOUNDATION सेवा संकल्प',
          icon: 'ℹ️',
        },
        {
          id: 'team',
          label: isEnglish ? 'Our Team' : 'हमारी टीम',
          desc: isEnglish
            ? 'Meet the 12 seva team coordinators'
            : 'प्रकाशित टीम परिचय देखें',
          icon: '👥',
        },
        {
          id: 'settings',
          label: isEnglish ? 'App Settings' : 'ऐप सेटिंग्स',
          desc: isEnglish
            ? 'Text size, language & offline storage'
            : 'अक्षर का आकार, भाषा, ऑफ़लाइन स्टोरेज',
          icon: '⚙️',
        },
        {
          id: 'language',
          label: isEnglish ? 'Choose Language' : 'भाषा चयन',
          desc: isEnglish
            ? 'English, Hindi (Bhojpuri & Magahi coming soon)'
            : 'हिन्दी, English (भोजपुरी व मगही जल्द उपलब्ध)',
          icon: '🌐',
        },
        {
          id: 'location-permission',
          label: isEnglish ? 'Location Permission' : 'लोकेशन अनुमति',
          desc: isEnglish
            ? 'GPS location settings & privacy info'
            : 'जीपीएस लोकेशन सेटिंग्स व जानकारी',
          icon: '📍',
        },
        {
          id: 'admin-login',
          label: isEnglish ? 'Admin Portal' : 'व्यवस्थापक पोर्टल',
          desc: isEnglish
            ? 'Authorized foundation & control room dashboard'
            : 'फाउंडेशन व नियंत्रण कक्ष अधिकृत लॉगिन एवं डैशबोर्ड',
          icon: '🔐',
          badge: isEnglish ? 'STAFF' : 'स्टाफ़',
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col">
      <TopBar title={isEnglish ? 'All Services & Menu' : 'सभी सेवाएँ एवं मेनू'} showBack />

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 sm:p-6 space-y-6">
        {menuSections.map((sec, idx) => (
          <div key={idx} className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 px-1">
              {sec.category}
            </h3>

            <div className="bg-white border border-stone-200/90 rounded-3xl overflow-hidden divide-y divide-stone-100 shadow-xs">
              {sec.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className="w-full p-3.5 flex items-center justify-between text-left hover:bg-amber-50/70 active:bg-amber-100/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl w-8 text-center shrink-0">{item.icon}</span>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold text-stone-900 leading-tight ${
                            seniorMode ? 'text-base' : 'text-sm'
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="text-[10px] bg-[#A92638] text-white font-bold px-1.5 py-0.5 rounded">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-500 line-clamp-1">{item.desc}</p>
                    </div>
                  </div>

                  <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="text-center pt-2 pb-4 text-xs text-stone-500 space-y-1">
          <p className="font-semibold text-stone-700">
            {isEnglish
              ? 'A public service initiative — NEXTGEN DEVBHOOMI FOUNDATION'
              : 'एक सेवा पहल — NEXTGEN DEVBHOOMI FOUNDATION'}
          </p>
          <p className="text-[11px] text-stone-500">
            {isEnglish ? 'Navigation • Assistance • Service' : '“रास्ता भी • सहायता भी • सेवा भी”'}
          </p>
        </div>
      </main>
    </div>
  );
};
