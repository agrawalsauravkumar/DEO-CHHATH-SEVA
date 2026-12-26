import React from 'react';
import { useApp } from '../context/AppContext';
import { DataFreshnessNotice } from '../components/DataFreshnessNotice';
import { TopBar } from '../components/TopBar';
import { ArrowRight, MapPin } from 'lucide-react';

export const SaveParkingScreen: React.FC = () => {
  const { savedParking, navigate, language } = useApp();
  const isEnglish = language === 'en';

  return (
    <div className="min-h-screen bg-[var(--chhath-cream)] pb-[calc(8.5rem+env(safe-area-inset-bottom))] flex flex-col">
      <TopBar title={isEnglish ? 'My Parking' : 'मेरी पार्किंग'} showBack />
      <DataFreshnessNotice />

      <main className="flex-1 max-w-3xl sm:max-w-4xl mx-auto w-full p-4 space-y-4">
        {savedParking ? (
          <section className="rounded-2xl border border-[#C99A2E]/40 bg-white p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#C85518]" aria-hidden />
              <div className="min-w-0">
                <h2 className="font-black text-stone-900">{savedParking.parkingName}</h2>
                <p className="mt-1 text-sm text-stone-700">
                  {savedParking.note || (isEnglish ? 'Your saved parking spot' : 'आपकी सहेजी गई पार्किंग जगह')}
                </p>
                <p className="mt-2 text-xs text-stone-500">
                  {isEnglish ? 'Saved at: ' : 'सहेजा गया: '}
                  {savedParking.savedAt}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('my-parking')}
              style={{ background: 'var(--theme-hero-bg)' }}
              className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 font-bold text-white"
            >
              {isEnglish ? 'View Saved Spot' : 'सहेजी जगह देखें'}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </section>
        ) : (
          <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
            <h2 className="font-black">
              {isEnglish ? 'No parking spot saved yet' : 'कोई पार्किंग जगह सहेजी नहीं गई है'}
            </h2>
            <p className="mt-1 text-sm">
              {isEnglish
                ? 'Choose a verified parking zone to save your vehicle location for easy return.'
                : 'वाहन वापसी में सुविधा के लिए किसी सत्यापित पार्किंग स्थल को चुनकर सहेजें।'}
            </p>
          </section>
        )}

        <button
          type="button"
          onClick={() => navigate('parking')}
          style={{ background: 'var(--theme-hero-bg)' }}
          className="min-h-12 w-full rounded-xl px-4 font-bold text-white"
        >
          {isEnglish ? 'View Verified Parking Zones' : 'सत्यापित पार्किंग जानकारी देखें'}
        </button>
      </main>
    </div>
  );
};
