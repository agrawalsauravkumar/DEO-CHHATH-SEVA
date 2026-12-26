/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Download, Image as ImageIcon, X } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { useApp } from '../context/AppContext';

interface GalleryItem {
  id: string;
  src: string;
  titleHi: string;
  titleEn: string;
  captionHi: string;
  captionEn: string;
  tagHi: string;
  tagEn: string;
}

const GALLERY_ITEMS: readonly GalleryItem[] = [
  {
    id: 'deo-sun-temple',
    src: '/images/chhath/deo-sun-temple.jpg',
    titleHi: 'देव सूर्य मंदिर (देवार्क धाम)',
    titleEn: 'Deo Surya Mandir (Deoark Dham)',
    captionHi: 'ऐतिहासिक पश्चिमाभिमुख पाषाण सूर्य मंदिर — औरंगाबाद, बिहार।',
    captionEn: 'Historic west-facing stone Sun Temple in Aurangabad, Bihar.',
    tagHi: 'मूल मंदिर',
    tagEn: 'Temple',
  },
  {
    id: 'surya-kund-arghya',
    src: '/images/chhath/surya-kund-arghya.jpg',
    titleHi: 'सूर्य कुंड महातीर्थ अर्घ्य झलक',
    titleEn: 'Surya Kund Arghya View',
    captionHi: 'भगवान भास्कर को अर्घ्य अर्पित करते श्रद्धालुओं की पावन झलक।',
    captionEn: 'Sacred Chhath Arghya offering at Surya Kund.',
    tagHi: 'सूर्य कुंड',
    tagEn: 'Surya Kund',
  },
  {
    id: 'sandhya-arghya',
    src: '/images/chhath/sandhya-arghya.jpg',
    titleHi: 'संध्या अर्घ्य महापर्व',
    titleEn: 'Sandhya Arghya Celebration',
    captionHi: 'अस्ताचलगामी सूर्य देव को प्रथम अर्घ्य की आस्था व परंपरा।',
    captionEn: 'Evening offering to the setting Sun God during Chhath Mahaparv.',
    tagHi: 'संध्या अर्घ्य',
    tagEn: 'Evening Arghya',
  },
  {
    id: 'chhath-arghya-bihar',
    src: '/images/chhath/chhath-arghya-bihar.jpg',
    titleHi: 'बिहार छठ आस्था एवं संस्कृति',
    titleEn: 'Chhath Heritage of Bihar',
    captionHi: 'पवित्र सूप-दउरा, दीप व सूर्य उपासना की अनुपम छटा।',
    captionEn: 'Traditional soop, daura, diyas, and devotion of Chhath Puja.',
    tagHi: 'विरासत',
    tagEn: 'Heritage',
  },
];

export const GalleryScreen: React.FC = () => {
  const { language } = useApp();
  const isEnglish = language === 'en';
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] pb-[calc(9.5rem+env(safe-area-inset-bottom))]">
      <TopBar title={isEnglish ? 'Deoark Darshan Gallery' : 'देवार्क दर्शन फोटो गैलरी'} showBack />

      <main className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
        <section
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="rounded-3xl border p-5 sm:p-6 text-white shadow-lg flex items-center gap-3.5"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E7C266]/20 border border-[#E7C266]/45 text-[#F3DC9B]">
            <ImageIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white">
              {isEnglish ? 'Sacred Glimpses of Deo Chhath' : 'देव सूर्य मंदिर एवं छठ महापर्व झलक'}
            </h1>
            <p className="text-xs sm:text-sm text-[#FAF4EA]/85 mt-0.5">
              {isEnglish
                ? 'Tap any photograph to view full size or download.'
                : 'किसी भी तस्वीर को पूरा देखने या डाउनलोड करने के लिए उस पर टैप करें।'}
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {GALLERY_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="group overflow-hidden rounded-3xl border border-[#E7C266]/55 bg-white text-left shadow-sm transition-all hover:shadow-lg"
            >
              <div className="relative h-56 w-full overflow-hidden bg-stone-100">
                <img
                  src={item.src}
                  alt={isEnglish ? item.titleEn : item.titleHi}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 rounded-full bg-black/65 backdrop-blur-xs border border-[#E7C266]/50 px-2.5 py-0.5 text-[10px] font-bold text-[#F3DC9B]">
                  {isEnglish ? item.tagEn : item.tagHi}
                </span>
              </div>
              <div className="p-4 space-y-1">
                <h2 className="text-sm sm:text-base font-bold text-stone-900">
                  {isEnglish ? item.titleEn : item.titleHi}
                </h2>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {isEnglish ? item.captionEn : item.captionHi}
                </p>
              </div>
            </button>
          ))}
        </section>

        <BrandFooter language={language} />
      </main>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-3xl bg-stone-950 border border-[#E7C266]/50 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label={isEnglish ? 'Close viewer' : 'बंद करें'}
              className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white border border-white/25 hover:bg-black/80"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={selected.src}
              alt={isEnglish ? selected.titleEn : selected.titleHi}
              className="max-h-[70vh] w-full object-contain bg-black"
            />
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-white">
              <div>
                <h3 className="text-base font-bold">{isEnglish ? selected.titleEn : selected.titleHi}</h3>
                <p className="text-xs text-stone-300 mt-0.5">
                  {isEnglish ? selected.captionEn : selected.captionHi}
                </p>
              </div>
              <a
                href={selected.src}
                download
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--theme-secondary)] px-4 text-xs font-bold text-white"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{isEnglish ? 'Download' : 'डाउनलोड'}</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
