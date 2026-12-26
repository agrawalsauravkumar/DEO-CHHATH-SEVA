import React from 'react';
import { useApp } from '../context/AppContext';

export const DataFreshnessNotice: React.FC = () => {
  const { language } = useApp();
  const isEnglish = language === 'en';
  return (
    <div
      role="note"
      className="mx-auto my-2 w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950"
    >
      {isEnglish
        ? 'Live availability of venues and services is not guaranteed by the app. Confirm with local administration if needed.'
        : 'स्थल और सेवाओं की मौजूदा उपलब्धता की पुष्टि ऐप नहीं करता। अधिकृत डेटा न दिखे तो स्थानीय प्रशासन से जानकारी लें।'}
    </div>
  );
};
