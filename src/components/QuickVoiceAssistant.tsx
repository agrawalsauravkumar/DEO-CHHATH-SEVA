/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mic, MicOff, Volume2, ArrowRight, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VoiceService } from '../services/VoiceService';
import { ScreenId } from '../types';

const QUICK_PROMPTS = [
  { label: 'सूर्य कुंड का रास्ता', query: 'सूर्य कुंड का रास्ता' },
  { label: 'डॉक्टर कैंप कहाँ है?', query: 'डॉक्टर' },
  { label: 'रैन बसेरा व टेंट', query: 'टेंट सिटी' },
  { label: 'सामान का भाव', query: 'सामग्री भाव' },
  { label: 'लाइव दर्शन', query: 'लाइव दर्शन' },
];

export const QuickVoiceAssistant: React.FC = () => {
  const { navigate, language } = useApp();
  const isEnglish = language === 'en';
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [targetScreen, setTargetScreen] = useState<ScreenId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const prompts = isEnglish
    ? [
        { label: 'Route to Surya Kund', query: 'surya kund' },
        { label: 'Where is medical camp?', query: 'doctor' },
        { label: 'Tent city & shelter', query: 'tent city' },
        { label: 'Puja item rates', query: 'puja samagri' },
        { label: 'Live darshan', query: 'live darshan' },
      ]
    : QUICK_PROMPTS;

  const handleQuery = (text: string) => {
    setTranscript(text);
    setErrorMsg(null);
    const feedback = VoiceService.processCommand(text);
    setResultMsg(feedback.message);
    if (feedback.recognized && feedback.screen) {
      setTargetScreen(feedback.screen as ScreenId);
      VoiceService.speak(feedback.message, !isEnglish);
    } else {
      setTargetScreen(null);
      VoiceService.speak(feedback.message, !isEnglish);
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      VoiceService.stopListening();
      setIsListening(false);
      return;
    }

    setErrorMsg(null);
    setResultMsg(null);
    setTargetScreen(null);

    if (!VoiceService.isVoiceRecognitionSupported()) {
      setErrorMsg(
        isEnglish
          ? 'Voice search is not supported in this browser. Use the quick buttons below for instant help.'
          : 'आपके ब्राउज़र/डिवाइस में माइक वॉयस सर्च उपलब्ध नहीं है। नीचे दिए गए बटन टैप करके तुरंत सहायता लें।'
      );
      return;
    }

    setIsListening(true);
    const started = VoiceService.startListening(
      (spokenText) => {
        setIsListening(false);
        handleQuery(spokenText);
      },
      (err) => {
        setIsListening(false);
        setErrorMsg(err);
      },
      () => {
        setIsListening(false);
      }
    );

    if (!started) {
      setIsListening(false);
    }
  };

  return (
    <section
      aria-label={
        isEnglish
          ? 'Voice Assistant — Hindi, Bhojpuri, Magahi & English'
          : 'बोलकर पूछें — मगही, भोजपुरी व हिन्दी सहायक'
      }
      style={{ background: 'var(--theme-voice-bg)', borderColor: 'var(--theme-border-accent)' }}
      className="text-[#FFFDF9] rounded-3xl p-4 sm:p-5 border shadow-[0_12px_30px_rgba(18,97,101,0.25)] space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-400/15 border border-amber-300/40 px-2 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" />
            {isEnglish ? 'Magahi • Bhojpuri • Hindi • English' : 'मगही • भोजपुरी • हिन्दी सहायता'}
          </span>
          <h3 className="text-base sm:text-lg font-black text-white leading-tight">
            {isEnglish ? 'Ask by Voice' : 'बोलकर पूछें'}
          </h3>
          <p className="text-[11px] text-amber-100/90 font-medium">
            {isEnglish
              ? 'Designed for seniors and pilgrims — tap the mic and ask for Surya Kund, medical camp, or parking.'
              : 'वरिष्ठ नागरिकों व माताओं के लिए — माइक दबाकर बोलें: “सूरज कुंड कन्ने हौ?” या “डॉक्टर कहवां बा?”'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleMic}
          aria-label={
            isListening
              ? isEnglish ? 'Stop listening' : 'सुनना बंद करें'
              : isEnglish ? 'Tap mic to ask by voice' : 'बोलकर खोजने के लिए माइक दबाएं'
          }
          className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 border-2 transition-all active:scale-95 shadow-lg ${
            isListening
              ? 'bg-red-600 border-white text-white animate-pulse'
              : 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-stone-950'
          }`}
        >
          {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          <span className="text-[9px] font-black mt-0.5">
            {isListening ? (isEnglish ? 'Listening' : 'सुन रहे...') : (isEnglish ? 'Speak' : 'बोलें')}
          </span>
        </button>
      </div>

      {/* Quick one-tap chips */}
      <div className="flex flex-wrap gap-1.5">
        {prompts.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => handleQuery(item.query)}
            className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-amber-100 transition-all active:scale-95"
          >
            “{item.label}”
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="bg-amber-500/20 border border-amber-300/60 text-amber-100 rounded-2xl p-2.5 text-[11px] font-medium">
          {errorMsg}
        </div>
      )}

      {(transcript || resultMsg) && (
        <div className="bg-white text-stone-900 rounded-2xl p-3 space-y-2 shadow-inner">
          {transcript && (
            <p className="text-xs font-bold text-stone-500">
              {isEnglish ? 'You asked: ' : 'आपने पूछा: '}
              <span className="text-stone-900 font-black">“{transcript}”</span>
            </p>
          )}
          {resultMsg && (
            <p className="text-xs font-bold text-[var(--chhath-river-blue)] flex items-start gap-1.5">
              <Volume2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{resultMsg}</span>
            </p>
          )}
          {targetScreen && (
            <button
              type="button"
              onClick={() => navigate(targetScreen)}
              className="w-full py-2 px-3 rounded-xl bg-[var(--chhath-river-blue)] hover:bg-[var(--theme-primary)] text-white font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            >
              <span>{isEnglish ? 'Open matching service now' : 'संबंधित सेवा अभी खोलें'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </section>
  );
};
