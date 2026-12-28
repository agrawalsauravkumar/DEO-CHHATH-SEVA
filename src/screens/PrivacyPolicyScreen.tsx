/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, Mail, Trash2, MapPin, Database, Lock, Globe } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { useApp } from '../context/AppContext';

export const PrivacyPolicyScreen: React.FC = () => {
  const { language } = useApp();
  const isEnglish = language === 'en';

  const sections = isEnglish
    ? [
        {
          icon: MapPin,
          title: '1. Location (GPS) Data',
          body: 'Location access is requested only when you tap Map, Navigation, or Nearby Services so we can show directions to Deo Surya Mandir, Surya Kund, parking, medical, water, and toilet points. GPS is not sold or shared with advertisers.',
        },
        {
          icon: Database,
          title: '2. Account, Login & Service Data',
          body: 'If you sign in with Mobile OTP or Google Account, we store only your basic profile (name, verified mobile/email, language preference) to keep your session secure. Guest mode stays locally on your device without server registration.',
        },
        {
          icon: Lock,
          title: '3. Donations & Payment Security',
          body: 'Online donations are processed through Razorpay over encrypted HTTPS. We never store your card number, CVV, UPI PIN, or net-banking password. Optional donor fields (name, phone, email, city, and PAN if requesting an 80G receipt) are stored solely for verification and official receipts.',
        },
        {
          icon: Globe,
          title: '4. Offline & Local Storage',
          body: 'Your theme preference, language choice, puja checklist, saved parking notes, and virtual sankalp are stored locally on your device so the app works reliably even with weak network connectivity during the festival.',
        },
        {
          icon: Trash2,
          title: '5. Account & Data Deletion Request',
          body: 'You may request deletion of your account profile, volunteer application, or stored personal records at any time by emailing nextgendevbhoomi@gmail.com from your registered email or mentioning your registered mobile number. We process verified deletion requests promptly.',
        },
      ]
    : [
        {
          icon: MapPin,
          title: '1. लोकेशन (GPS) जानकारी',
          body: 'लोकेशन अनुमति केवल तभी माँगी जाती है जब आप नक्शा, दिशा-निर्देश या निकटतम सेवाएँ खोलते हैं — ताकि देव सूर्य मंदिर, सूर्य कुंड, पार्किंग, चिकित्सा, पेयजल व शौचालय का सही रास्ता दिख सके। आपका GPS डेटा किसी विज्ञापनदाता को नहीं बेचा जाता।',
        },
        {
          icon: Database,
          title: '2. खाता, लॉगिन व सेवा डेटा',
          body: 'मोबाइल OTP या Google लॉगिन करने पर केवल सुरक्षित सत्र हेतु आवश्यक जानकारी (नाम, सत्यापित मोबाइल/ईमेल और भाषा पसंद) रखी जाती है। बिना लॉगिन (Guest) उपयोग केवल आपके डिवाइस पर रहता है।',
        },
        {
          icon: Lock,
          title: '3. दान व ऑनलाइन भुगतान सुरक्षा',
          body: 'ऑनलाइन भुगतान एन्क्रिप्टेड HTTPS पर Razorpay द्वारा संसाधित होता है। हम कभी भी आपका कार्ड नंबर, CVV, UPI PIN या नेटबैंकिंग पासवर्ड नहीं रखते। दाता नाम, मोबाइल, ईमेल व (80G रसीद हेतु) PAN केवल सत्यापन और आधिकारिक रसीद के लिए सहेजे जाते हैं।',
        },
        {
          icon: Globe,
          title: '4. ऑफ़लाइन व डिवाइस स्टोरेज',
          body: 'आपकी थीम पसंद, भाषा, पूजा चेकलिस्ट, सहेजी गई पार्किंग व ई-संकल्प आपके डिवाइस में सुरक्षित रहते हैं ताकि मेले में कमज़ोर नेटवर्क पर भी ऐप तेज़ी से काम करे।',
        },
        {
          icon: Trash2,
          title: '5. खाता व डेटा हटाने का अनुरोध (Data Deletion)',
          body: 'आप कभी भी अपना खाता, स्वयंसेवक आवेदन या व्यक्तिगत रिकॉर्ड हटवाने के लिए nextgendevbhoomi@gmail.com पर अपने पंजीकृत ईमेल या मोबाइल नंबर सहित लिख सकते हैं। सत्यापन के बाद डेटा शीघ्र हटाया जाता है।',
        },
      ];

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col">
      <TopBar
        title={isEnglish ? 'Privacy Policy & Data Safety' : 'गोपनीयता नीति व डेटा सुरक्षा'}
        showBack
      />

      <main className="flex-1 w-full max-w-4xl mx-auto p-4 sm:p-6 space-y-4">
        <section
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="rounded-3xl border p-5 sm:p-7 text-[#FFFDF9] shadow-lg space-y-2"
        >
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DC9B]/50 bg-black/35 px-3 py-1 text-[11px] font-bold text-[#F3DC9B]">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>NEXTGEN DEVBHOOMI FOUNDATION</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            {isEnglish ? 'Privacy Policy & Data Safety' : 'गोपनीयता नीति और डेटा सुरक्षा'}
          </h1>
          <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed max-w-2xl">
            {isEnglish
              ? 'DEO CHHATH SEVA is a free public-service app and website. We collect only the minimum information required to provide safe navigation, assistance, and official receipts.'
              : 'DEO CHHATH SEVA एक निःशुल्क जनसेवा वेबसाइट व मोबाइल ऐप है। हम केवल सुरक्षित मार्गदर्शन, सहायता और आधिकारिक रसीद के लिए न्यूनतम आवश्यक जानकारी ही लेते हैं।'}
          </p>
          <p className="text-[11px] text-[#F3DC9B]/85 font-semibold pt-1">
            {isEnglish ? 'Last updated: December 2026' : 'अंतिम अद्यतन: दिसंबर 2026'}
          </p>
        </section>

        <div className="space-y-3">
          {sections.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-xs space-y-1.5"
              >
                <h2 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[var(--theme-secondary)] shrink-0" aria-hidden="true" />
                  <span>{item.title}</span>
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{item.body}</p>
              </article>
            );
          })}
        </div>

        <section className="rounded-2xl border border-amber-300/70 bg-amber-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-stone-900">
              {isEnglish ? 'Privacy or Data Deletion Contact' : 'गोपनीयता / डेटा हटाने हेतु संपर्क'}
            </h3>
            <p className="text-xs text-stone-600">
              {isEnglish
                ? 'NEXTGEN DEVBHOOMI FOUNDATION • Deo, Aurangabad, Bihar'
                : 'NEXTGEN DEVBHOOMI FOUNDATION • देव, औरंगाबाद, बिहार'}
            </p>
          </div>
          <a
            href="mailto:nextgendevbhoomi@gmail.com?subject=Privacy%20%2F%20Data%20Request%20-%20DEO%20CHHATH%20SEVA"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--theme-primary)] px-4 text-xs font-bold text-[#F3DC9B] shadow-xs hover:brightness-110 shrink-0"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>nextgendevbhoomi@gmail.com</span>
          </a>
        </section>

        <BrandFooter language={language} />
      </main>
    </div>
  );
};
