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
    id: 'deo-sun-temple-golden',
    src: '/images/chhath/deo-surya-mandir-golden-hour.jpg',
    titleHi: 'देव सूर्य मंदिर — सुनहरी संध्या झलक',
    titleEn: 'Deo Surya Mandir — Golden Hour View',
    captionHi: 'असली देव सूर्य मंदिर की मूल तस्वीर (CC BY-SA 4.0) से तैयार साफ़ सुनहरी संध्या झलक।',
    captionEn: 'Clean golden-hour lighting enhanced strictly from the real Deo Surya Mandir photograph.',
    tagHi: 'सुनहरी झलक',
    tagEn: 'Golden Hour',
  },
  {
    id: 'deo-sun-temple',
    src: '/images/chhath/deo-sun-temple.jpg',
    titleHi: 'देव सूर्य मंदिर (मूल कैमरा तस्वीर)',
    titleEn: 'Deo Surya Mandir (Original Photo)',
    captionHi: 'ऐतिहासिक पश्चिमाभिमुख पाषाण सूर्य मंदिर की मूल अनएडिटेड तस्वीर — औरंगाबाद, बिहार (Wikimedia Commons)।',
    captionEn: 'Unedited original photograph of the historic west-facing Sun Temple in Aurangabad, Bihar.',
    tagHi: 'मूल फ़ोटो',
    tagEn: 'Original',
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
  {
    id: 'chhath-vrati-sunrise-prayer',
    src: '/images/chhath/chhath-vrati-sunrise-prayer.jpg',
    titleHi: 'पावन अर्घ्य — उगते सूर्य को नमन',
    titleEn: 'Sacred Offering — Rising Sun Prayer',
    captionHi: '36 घंटे के अखंड निर्जला व्रत के उपरांत जल में खड़ी व्रती द्वारा उदीयमान सूर्य को सूप अर्पण।',
    captionEn: 'Devotee standing in calm sunrise water offering a bamboo soop to the rising sun after the 36-hour fast.',
    tagHi: 'उषा अर्घ्य',
    tagEn: 'Morning Arghya',
  },
  {
    id: 'chhath-daura-procession',
    src: '/images/chhath/chhath-daura-procession.jpg',
    titleHi: 'दउरा यात्रा — श्रद्धा की राह',
    titleEn: 'Daura Procession — Path of Faith',
    captionHi: 'सिर पर बांस का दउरा, हरे गन्ने और छठी मईया के लोकगीतों के साथ परिवार संग महापर्व यात्रा।',
    captionEn: 'Families walking with woven bamboo daura baskets, fresh sugarcane and Chhath folk songs.',
    tagHi: 'दउरा यात्रा',
    tagEn: 'Procession',
  },
  {
    id: 'chhath-kharna-thekua',
    src: '/images/chhath/chhath-kharna-thekua.jpg',
    titleHi: 'खरना व ठेकुआ — पावन महाप्रसाद',
    titleEn: 'Kharna & Thekua — Sacred Prasad',
    captionHi: 'मिट्टी की हांडी में गुड़ की खीर (रसियाव), केले के पत्ते पर रोटी और बांस के सूप में शुद्ध ठेकुआ।',
    captionEn: 'Clay-pot jaggery kheer (rasiyaw), handmade roti on banana leaf and traditional golden thekua.',
    tagHi: 'महाप्रसाद',
    tagEn: 'Prasad',
  },
  {
    id: 'chhath-ghat-diyas-night',
    src: '/images/chhath/chhath-ghat-diyas-night.jpg',
    titleHi: 'दीपोत्सव — जगमगाता छठ घाट',
    titleEn: 'Festival of Lamps — Glowing Ghat',
    captionHi: 'संध्या के बाद पत्थर की सीढ़ियों और शांत जल पर तैरते सैकड़ों मिट्टी के दीयों की अलौकिक आभा।',
    captionEn: 'Hundreds of earthen clay diyas illuminating the ancient stone steps and reflective water at twilight.',
    tagHi: 'दीपोत्सव',
    tagEn: 'Twilight Diyas',
  },
  {
    id: 'chhath-kosi-bharai',
    src: '/images/chhath/chhath-kosi-bharai.jpg',
    titleHi: 'कोसी भराई — आंगन में भक्ति',
    titleEn: 'Kosi Bharai — Family Devotion',
    captionHi: 'पांच हरे गन्नों के मंडप तले हाथी कोसी, अरिपन और मंगल छठ गीतों के साथ रात्रि आराधना।',
    captionEn: 'Night ritual under a five-sugarcane canopy with painted terracotta elephant kosi and aripan floor art.',
    tagHi: 'कोसी भराई',
    tagEn: 'Kosi Ritual',
  },
  {
    id: 'deo-1800-exterior',
    src: '/images/chhath/deo-surya-mandir-heritage.jpg',
    titleHi: 'देव सूर्य मंदिर — दुर्लभ 1800 ई. विरासत दृश्य',
    titleEn: 'Deo Surya Mandir — 1800 Heritage Plate',
    captionHi: 'प्रसिद्ध चित्रकार Thomas & William Daniell की 1800 ई. की ऐतिहासिक कृति (Oriental Scenery, Public Domain)।',
    captionEn: 'Classic 1800 heritage plate of Deo Sun Temple by Thomas & William Daniell (Oriental Scenery, Public Domain).',
    tagHi: '1800 विरासत',
    tagEn: '1800 Heritage',
  },
  {
    id: 'deo-1870-wide',
    src: '/images/chhath/deo-surya-mandir-1870-wide.jpg',
    titleHi: 'देव सूर्य मंदिर एवं देव राजमहल (1870)',
    titleEn: 'Deo Surya Mandir & Palace (1870)',
    captionHi: 'दुर्लभ 1870 की ऐतिहासिक तस्वीर — मूल पाषाण शिखर व देव राजमहल (स्रोत: Thomas Fraser Peppé / DPLA, Public Domain)।',
    captionEn: 'Rare 1870 archival photograph of Deo Sun Temple and nearby Deo palace (Thomas Fraser Peppé / DPLA, Public Domain).',
    tagHi: '1870 दुर्लभ',
    tagEn: '1870 Archive',
  },
  {
    id: 'deo-1870-shikhara',
    src: '/images/chhath/deo-surya-mandir-1870-shikhara.jpg',
    titleHi: 'पश्चिमाभिमुख मूल पाषाण शिखर (1870s)',
    titleEn: 'West-Facing Stone Shikhara (1870s)',
    captionHi: 'आधुनिक रंग-रोगन से पहले देव सूर्य मंदिर का मूल नक्काशीदार पाषाण स्वरूप (Public Domain / Wikimedia Commons)।',
    captionEn: 'Original carved sandstone architecture of Deo Surya Mandir prior to modern painting (Public Domain).',
    tagHi: 'ऐतिहासिक',
    tagEn: 'Archival',
  },
  {
    id: 'deo-1870-pilgrims',
    src: '/images/chhath/deo-surya-mandir-1870-pilgrims.jpg',
    titleHi: 'प्राचीन देव मंदिर परिसर व श्रद्धालु (1870s)',
    titleEn: 'Deo Temple Compound & Devotees (1870s)',
    captionHi: '150 वर्ष से भी पुरानी दुर्लभ झलक — मंदिर की प्राचीन चारदीवारी के बाहर स्थानीय लोग (Public Domain / DPLA)।',
    captionEn: 'Over 150-year-old photograph showing devotees gathered outside the historic temple wall (Public Domain).',
    tagHi: '150+ वर्ष पुराना',
    tagEn: '150+ Yrs Old',
  },
  {
    id: 'deo-1800-interior',
    src: '/images/chhath/deo-surya-mandir-1800-interior.jpg',
    titleHi: 'देव मंदिर आंतरिक स्तंभ (1800 की दुर्लभ कलाकृति)',
    titleEn: 'Interior Pillars of Deo Temple (1800 Aquatint)',
    captionHi: 'प्रसिद्ध चित्रकार Thomas & William Daniell की 1800 ई. की रंगीन एक्वाटिंट कृति (Wellcome Collection, CC BY 4.0)।',
    captionEn: '1800 coloured aquatint depicting carved stone pillars inside Deo temple (Thomas & William Daniell / Wellcome Collection, CC BY 4.0).',
    tagHi: '1800 कलाकृति',
    tagEn: '1800 Print',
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
