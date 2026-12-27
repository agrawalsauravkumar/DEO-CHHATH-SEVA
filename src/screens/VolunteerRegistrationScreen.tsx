import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import { VolunteerService } from '../services/VolunteerService';
import { isValidIndianMobileNumber } from '../utils/indianMobileNumber';
import {
  HeartHandshake,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Clock,
  Languages,
  Shield,
  Send,
} from 'lucide-react';

const SERVICE_OPTIONS = [
  { hi: '🧭 रास्ता बताना', en: '🧭 Wayfinding & Routes' },
  { hi: '🆘 सहायता', en: '🆘 General Assistance' },
  { hi: '🚑 मेडिकल सहायता', en: '🚑 Medical Assistance' },
  { hi: '👴 वरिष्ठ नागरिक सहायता', en: '👴 Senior Citizen Assistance' },
  { hi: '👩 महिला सहायता', en: '👩 Women Assistance' },
  { hi: '🧑‍🦽 दिव्यांग सहायता', en: '🧑‍🦽 Accessibility Support' },
  { hi: '👨‍👩‍👧 परिवार सहायता', en: '👨‍👩‍👧 Family Support' },
  { hi: '🔎 Lost & Found', en: '🔎 Lost & Found' },
  { hi: '🛺 Shuttle सहायता', en: '🛺 Shuttle Assistance' },
  { hi: 'अमृत जल व स्वच्छता सेवा', en: '💧 Drinking Water & Hygiene Seva' },
];

const SERVICE_AREAS = [
  { hi: 'सूर्य मंदिर पूर्वी तोरण द्वार एवं गर्भगृह', en: 'Sun Temple East Toran Gate & Sanctum' },
  { hi: 'सूर्य कुंड घाट (अर्घ्य सरोवर)', en: 'Surya Kund Ghat (Arghya Pond)' },
  { hi: 'रुद्र कुंड एवं परिक्रमा पथ', en: 'Rudra Kund & Parikrama Path' },
  { hi: 'P1 राजा जगन्नाथ उच्च विद्यालय पड़ाव', en: 'P1 Raja Jagannath High School Parking' },
  { hi: 'P2 देव डिग्री कॉलेज मैदान पड़ाव', en: 'P2 Deo Degree College Ground Parking' },
  { hi: 'P3 अंबा मोड़ मुख्य चेकपोस्ट', en: 'P3 Amba Mor Main Checkpost' },
  { hi: 'थाना मोड़ केंद्रीय नियंत्रण कक्ष', en: 'Thana Mor Central Control Room' },
];

const TIME_SLOTS = [
  { hi: '24 घंटे निरंतर सेवा (छठ महापर्व)', en: '24-hour continuous service (Chhath Mahaparv)' },
  { hi: 'सुबह की पाली (4:00 AM - 12:00 PM)', en: 'Morning shift (4:00 AM - 12:00 PM)' },
  { hi: 'शाम की अर्घ्य पाली (12:00 PM - 8:00 PM)', en: 'Evening arghya shift (12:00 PM - 8:00 PM)' },
  { hi: 'रात्रि सेवा (8:00 PM - 4:00 AM)', en: 'Night shift (8:00 PM - 4:00 AM)' },
];

export const VolunteerRegistrationScreen: React.FC = () => {
  const { navigate, language } = useApp();
  const isEnglish = language === 'en';

  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [serviceArea, setServiceArea] = useState<string>(SERVICE_AREAS[0].hi);
  const [selectedServices, setSelectedServices] = useState<string[]>([
    SERVICE_OPTIONS[0].hi,
    SERVICE_OPTIONS[1].hi,
  ]);
  const [selectedTime, setSelectedTime] = useState<string>(TIME_SLOTS[0].hi);
  const [languages, setLanguages] = useState<string[]>(['हिन्दी', 'मगही']);
  const [formError, setFormError] = useState<string | null>(null);
  const [successSubmitted, setSuccessSubmitted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const toggleService = (srv: string) => {
    if (selectedServices.includes(srv)) {
      if (selectedServices.length > 1) {
        setSelectedServices(selectedServices.filter((s) => s !== srv));
      }
    } else {
      setSelectedServices([...selectedServices, srv]);
    }
  };

  const toggleLanguage = (lang: string) => {
    if (languages.includes(lang)) {
      if (languages.length > 1) {
        setLanguages(languages.filter((l) => l !== lang));
      }
    } else {
      setLanguages([...languages, lang]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(isEnglish ? 'Please enter your full name.' : 'कृपया अपना पूरा नाम दर्ज करें।');
      return;
    }
    if (!isValidIndianMobileNumber(phone)) {
      setFormError(
        isEnglish
          ? 'Please enter a valid 10-digit Indian mobile number.'
          : 'कृपया वैध 10 अंकों का मोबाइल नंबर दर्ज करें।'
      );
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    try {
      await VolunteerService.registerVolunteer({
        name: name.trim(),
        phone: phone.trim(),
        serviceArea,
        services: selectedServices,
        languages,
        availabilityTime: selectedTime,
      });
      setSuccessSubmitted(true);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : isEnglish
            ? 'Registration could not be submitted. Please try again.'
            : 'पंजीकरण भेजा नहीं जा सका। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col font-['Noto_Sans_Devanagari','Inter',sans-serif]">
      <TopBar title={isEnglish ? '🙋 Volunteer Registration' : '🙋 स्वयंसेवक पंजीकरण'} showBack />

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 space-y-4">
        {/* Success Confirmation Modal / Banner */}
        {successSubmitted ? (
          <div className="bg-white rounded-3xl p-6 border-2 border-emerald-400 shadow-xl space-y-4 text-center animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-3xl">
              ✅
            </div>
            <div className="space-y-1">
              <span className="text-xs font-black uppercase tracking-wider text-amber-700 block">
                NEXTGEN DEVBHOOMI FOUNDATION
              </span>
              <h3 className="text-xl font-black text-stone-900">
                {isEnglish ? 'Registration Submitted!' : 'पंजीकरण सफलतापूर्वक दर्ज हुआ!'}
              </h3>
            </div>

            <div className="bg-amber-50 p-4 rounded-2xl border border-amber-300 text-xs text-amber-950 font-bold leading-relaxed">
              <p>
                <strong>
                  {isEnglish
                    ? '“Your volunteer registration has been submitted for verification.”'
                    : '“आपका volunteer registration verification के लिए भेज दिया गया है।”'}
                </strong>
              </p>
              <p className="mt-1 text-[11px] font-normal text-stone-600">
                {isEnglish
                  ? 'Volunteer Mode will be activated after verification by the administration / foundation team to ensure safety and service quality.'
                  : 'सुरक्षा एवं सेवा गुणवत्ता सुनिश्चित करने हेतु प्रशासन / सेवा दल द्वारा सत्यापन के बाद आपका Volunteer Mode सक्रिय होगा।'}
              </p>
            </div>

            <button
              onClick={() => navigate('volunteer')}
              className="w-full min-h-[48px] bg-[var(--chhath-royal-blue)] hover:bg-[var(--chhath-royal-blue)] text-white font-black text-sm rounded-xl shadow-md transition-all active:scale-95"
            >
              <span>{isEnglish ? 'Back to Volunteer Portal' : 'स्वयंसेवक पोर्टल पर वापस जाएं'}</span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm space-y-4"
          >
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-amber-700 block">
                {isEnglish ? 'Selfless Public Service Pledge' : 'निःस्वार्थ लोकसेवा संकल्प'}
              </span>
              <h2 className="text-xl font-black text-stone-900">
                {isEnglish ? 'Volunteer Registration Form' : 'स्वयंसेवक पंजीकरण फॉर्म'}
              </h2>
              <p className="text-xs text-stone-500">
                {isEnglish
                  ? 'Please enter accurate details. An authorized badge will be issued after verification.'
                  : 'कृपया अपनी सही जानकारी भरें। सत्यापन के बाद आपको अधिकृत बैज प्रदान किया जाएगा।'}
              </p>
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-300 text-rose-900 p-3 rounded-2xl text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Name */}
            <div className="space-y-1 text-xs">
              <label className="font-bold text-stone-700 block">
                {isEnglish ? 'Full Name *' : 'पूरा नाम (Full Name) *'}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isEnglish ? 'e.g., Rahul Kumar' : 'उदा. राहुल कुमार'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>

            {/* Phone */}
            <div className="space-y-1 text-xs">
              <label className="font-bold text-stone-700 block">
                {isEnglish ? 'Mobile Number *' : 'मोबाइल नंबर (Phone) *'}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={isEnglish ? '10-digit mobile number' : '10 अंकों का मोबाइल नंबर'}
                maxLength={10}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>

            {/* Service Area */}
            <div className="space-y-1 text-xs">
              <label className="font-bold text-stone-700 block">
                {isEnglish ? 'Primary Service Area *' : 'प्राथमिक सेवा क्षेत्र (Service Area) *'}
              </label>
              <select
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 text-xs"
              >
                {SERVICE_AREAS.map((area, i) => (
                  <option key={i} value={area.hi}>
                    {isEnglish ? area.en : area.hi}
                  </option>
                ))}
              </select>
            </div>

            {/* Available Services */}
            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-stone-700 block">
                {isEnglish
                  ? 'Which services can you support? (Select at least one) *'
                  : 'आप किन सेवाओं में सहयोग कर सकते हैं? (कम से कम एक चुनें) *'}
              </label>
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                {SERVICE_OPTIONS.map((srv, i) => {
                  const isChecked = selectedServices.includes(srv.hi);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleService(srv.hi)}
                      className={`p-2 rounded-xl text-left text-xs font-bold transition-all border ${
                        isChecked
                          ? 'bg-amber-50 border-amber-400 text-amber-950 shadow-xs'
                          : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      <span>{isChecked ? '✓ ' : '+ '}</span>
                      <span>{isEnglish ? srv.en : srv.hi}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Availability Slot */}
            <div className="space-y-1 text-xs">
              <label className="font-bold text-stone-700 block">
                {isEnglish ? 'Availability Shift *' : 'उपलब्ध समय (Availability Slot) *'}
              </label>
              <select
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 text-xs"
              >
                {TIME_SLOTS.map((slot, i) => (
                  <option key={i} value={slot.hi}>
                    {isEnglish ? slot.en : slot.hi}
                  </option>
                ))}
              </select>
            </div>

            {/* Languages */}
            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-stone-700 block">
                {isEnglish ? 'Languages Known:' : 'भाषा ज्ञान (Languages):'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {['हिन्दी', 'मगही', 'भोजपुरी', 'English'].map((lang, i) => {
                  const isChecked = languages.includes(lang);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                        isChecked
                          ? 'bg-[var(--chhath-royal-blue)] text-white border-[var(--chhath-royal-blue)]'
                          : 'bg-stone-100 text-stone-700 border-stone-200'
                      }`}
                    >
                      {lang} {isChecked && '✓'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Verification Disclaimer */}
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 text-[11px] text-stone-600 leading-relaxed">
              <p>
                {isEnglish ? (
                  <>⚠️ <strong>Note:</strong> Service assignments do not start immediately after registration. You will be notified once admin verification is complete.</>
                ) : (
                  <>⚠️ <strong>नोट:</strong> पंजीकरण के तुरंत बाद सेवा असाइनमेंट नहीं मिलेंगे। एडमिन सत्यापन पूरा होने पर आपको एसएमएस/सूचना द्वारा सूचित किया जाएगा।</>
                )}
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[50px] bg-gradient-to-r from-amber-600 via-amber-700 to-orange-700 hover:from-amber-700 hover:to-orange-800 active:scale-98 text-white font-black text-sm rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all border border-amber-500/40"
            >
              <Send className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? isEnglish ? 'Submitting…' : 'भेजा जा रहा है…'
                  : isEnglish ? 'Submit Registration' : 'पंजीकरण भेजें'}
              </span>
            </button>
          </form>
        )}
      </main>
    </div>
  );
};
