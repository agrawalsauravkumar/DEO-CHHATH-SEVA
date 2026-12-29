/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'deo_install_banner_dismissed_v1';

interface Props {
  language: string;
}

function isInsideNativeOrStandaloneApp(): boolean {
  if (typeof window === 'undefined') return true;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return true;
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
  if ((navigator as unknown as { standalone?: boolean }).standalone) return true;
  return false;
}

export const InstallAppBanner: React.FC<Props> = ({ language }) => {
  const isEnglish = language === 'en';
  const [hidden, setHidden] = useState<boolean>(() => {
    if (isInsideNativeOrStandaloneApp()) return true;
    try {
      return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showHelpHint, setShowHelpHint] = useState(false);

  useEffect(() => {
    if (isInsideNativeOrStandaloneApp()) return;
    const handlePrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setHidden(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (hidden) return null;

  const dismiss = () => {
    setHidden(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') setHidden(true);
      setDeferredPrompt(null);
      return;
    }
    setShowHelpHint((prev) => !prev);
  };

  return (
    <div
      className="rounded-2xl border border-[#E7C266]/65 bg-white p-3.5 sm:p-4 shadow-sm flex flex-col gap-2"
      role="region"
      aria-label={isEnglish ? 'Install mobile app' : 'मोबाइल ऐप इंस्टॉल करें'}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            style={{ background: 'var(--theme-hero-bg)' }}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#F3DC9B] shrink-0 shadow-xs"
          >
            <Smartphone className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-stone-900 truncate">
              {isEnglish ? 'Use Deo Chhath Seva as a Mobile App' : 'देव छठ सेवा को मोबाइल ऐप की तरह इस्तेमाल करें'}
            </p>
            <p className="text-[11px] text-stone-500 truncate">
              {isEnglish
                ? 'Fast offline access • One-tap home screen launch'
                : 'तेज़ ऑफ़लाइन सुविधा • सीधे होम स्क्रीन से खोलें'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleInstall()}
            style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold text-[#F3DC9B] shadow-xs hover:brightness-110 active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEnglish ? 'Install App' : 'ऐप इंस्टॉल'}</span>
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label={isEnglish ? 'Dismiss' : 'बंद करें'}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {showHelpHint && (
        <p className="text-[11px] font-medium text-stone-600 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2">
          {isEnglish
            ? 'In Chrome / Edge, open browser menu (⋮) and tap “Install app” or “Add to Home screen”. On iPhone Safari, tap Share → “Add to Home Screen”.'
            : 'Chrome में मेन्यू (⋮) खोलकर “Install app” या “Add to Home screen” चुनें। iPhone Safari में Share → “Add to Home Screen” दबाएँ।'}
        </p>
      )}
    </div>
  );
};
