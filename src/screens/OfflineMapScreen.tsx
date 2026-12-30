/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { TopBar } from '../components/TopBar';
import {
  MapPin,
  WifiOff,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Compass,
  Layers,
  X,
} from 'lucide-react';
import { OfflineMapService, OfflinePackageMetadata } from '../services/OfflineMapService';

export const OfflineMapScreen: React.FC = () => {
  const { navigate, isOnline, language } = useApp();
  const isEnglish = language === 'en';
  const [meta, setMeta] = useState<OfflinePackageMetadata>(OfflineMapService.getOfflineDataStatus());
  const [liveTileCount, setLiveTileCount] = useState<number>(0);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [downloadDetail, setDownloadDetail] = useState<string>('');
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<string>(isEnglish ? 'Checking…' : 'जाँच हो रही है…');

  const refreshStatus = () => {
    setMeta(OfflineMapService.getOfflineDataStatus());
    OfflineMapService.getCachedTileStats().then((stats) => {
      setLiveTileCount(stats.count);
    });
  };

  useEffect(() => {
    refreshStatus();
    OfflineMapService.getAvailableStorageEstimate().then(setStorageInfo);
  }, []);

  const handleDownload = async () => {
    setIsDownloading(true);
    setDownloadProgress(0);
    setDownloadDetail('');
    setDownloadError(null);
    setSuccessMessage(null);

    const result = await OfflineMapService.downloadOfflineData((percent, detail) => {
      setDownloadProgress(percent);
      if (detail) setDownloadDetail(detail);
    });

    setIsDownloading(false);
    if (result.success) {
      setSuccessMessage(
        isEnglish
          ? `Deo offline map downloaded (${result.cachedTiles}/${result.totalTiles} real map tiles, ${result.sizeDisplay}). Streets, ghats, and facilities now work offline.`
          : `देव क्षेत्र का असली ऑफ़लाइन मैप डाउनलोड हो गया (${result.cachedTiles}/${result.totalTiles} मैप टाइलें, ${result.sizeDisplay})। अब बिना इंटरनेट के भी सड़कें, घाट और सुविधाएँ दिखेंगी।`
      );
      refreshStatus();
    } else {
      setDownloadError(result.error || (isEnglish ? 'Download failed.' : 'डाउनलोड विफल हुआ।'));
      refreshStatus();
    }
  };

  const handleDelete = () => {
    const confirmText = isEnglish
      ? 'Delete all downloaded Deo offline map tiles and route data?'
      : 'क्या आप डाउनलोड की गई देव ऑफ़लाइन मैप टाइलें और रास्ता डेटा हटाना चाहते हैं?';
    if (window.confirm(confirmText)) {
      OfflineMapService.deleteOfflineData();
      setSuccessMessage(
        isEnglish ? 'Offline map tiles and data deleted.' : 'ऑफ़लाइन मैप डेटा और टाइलें हटा दी गई हैं।'
      );
      setDownloadError(null);
      setLiveTileCount(0);
      refreshStatus();
    }
  };

  const totalTiles = meta.totalTileCount || 175;
  const shownTileCount = Math.max(liveTileCount, meta.cachedTileCount || 0);
  const isReady = meta.status === 'ready';

  return (
    <div className="min-h-screen bg-[var(--chhath-page)] pb-32">
      <TopBar title={isEnglish ? 'Offline Map' : 'ऑफ़लाइन मैप'} showBack />

      <main className="mx-auto flex max-w-3xl sm:max-w-4xl flex-col gap-4 p-4 sm:p-5">
        <section
          style={{ background: 'var(--chhath-card-bg)', borderColor: 'var(--chhath-card-border)' }}
          className="rounded-3xl border p-5 text-center shadow-sm"
        >
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[var(--theme-canvas)] text-[#171D38] border border-[var(--chhath-card-border)]">
            {isReady ? (
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            ) : !isOnline ? (
              <WifiOff className="h-8 w-8 text-amber-600" />
            ) : (
              <Layers className="h-8 w-8 text-[#C85518]" />
            )}
          </div>

          <h1 className="mt-3 text-xl font-bold text-[var(--chhath-text)]">
            {isReady
              ? isEnglish ? 'Deo offline map is active' : 'देव क्षेत्र का ऑफ़लाइन मैप सक्रिय है'
              : isEnglish ? 'Download Deo offline map' : 'देव क्षेत्र का ऑफ़लाइन मैप डाउनलोड करें'}
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-[var(--chhath-text-secondary)]">
            {isReady
              ? isEnglish
                ? 'Real OpenStreetMap street tiles (zoom 13–17), Deo Sun Temple, Surya Kund, Rudra Kund, parking, and emergency posts are saved on this device.'
                : 'असली OpenStreetMap सड़क टाइलें (zoom 13–17), देव सूर्य मंदिर, सूर्य कुंड, रुद्र कुंड, पार्किंग व आपातकालीन केंद्र इस डिवाइस पर सेव हैं।'
              : isEnglish
                ? 'Download real OpenStreetMap street tiles (~1.5–2.5 MB) so the full map works even with weak or zero mobile network.'
                : 'असली OpenStreetMap सड़क टाइलें (~1.5–2.5 MB) डाउनलोड करें ताकि बिना इंटरनेट के भी पूरा नक्शा और घाट दिखाई दें।'}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-[var(--chhath-page)] p-3 text-left text-xs text-[var(--chhath-text-secondary)] border border-[var(--chhath-card-border)]">
            <div>
              <span className="font-bold text-[var(--chhath-text-muted)]">{isEnglish ? 'Coverage:' : 'कवर क्षेत्र:'}</span>
              <p className="font-bold text-[var(--chhath-text)]">{meta.area}</p>
            </div>
            <div>
              <span className="font-bold text-[var(--chhath-text-muted)]">{isEnglish ? 'Package Size:' : 'पैकेज आकार:'}</span>
              <p className="font-bold text-[var(--chhath-text)]">{meta.dataSizeDisplay}</p>
            </div>
            <div>
              <span className="font-bold text-[var(--chhath-text-muted)]">{isEnglish ? 'Saved Map Tiles:' : 'सेव मैप टाइलें:'}</span>
              <p className="font-bold text-[var(--chhath-text)]">
                {shownTileCount} / {totalTiles}
              </p>
            </div>
            <div>
              <span className="font-bold text-[var(--chhath-text-muted)]">{isEnglish ? 'Available Storage:' : 'उपलब्ध स्टोरेज:'}</span>
              <p className="font-bold text-[var(--chhath-text)]">{storageInfo}</p>
            </div>
            <div>
              <span className="font-bold text-[var(--chhath-text-muted)]">{isEnglish ? 'Verified Places:' : 'सत्यापित स्थल:'}</span>
              <p className="font-bold text-[var(--chhath-text)]">
                {isEnglish ? `${meta.poiCount} locations (15 categories)` : `${meta.poiCount} स्थान (15 श्रेणियाँ)`}
              </p>
            </div>
            <div>
              <span className="font-bold text-[var(--chhath-text-muted)]">{isEnglish ? 'Walking Corridors:' : 'पैदल कॉरिडोर:'}</span>
              <p className="font-bold text-[var(--chhath-text)]">
                {isEnglish ? `${meta.routeCount} key routes` : `${meta.routeCount} मुख्य मार्ग`}
              </p>
            </div>
            {meta.downloadedAt && (
              <div className="col-span-2 border-t border-[var(--chhath-card-border)] pt-2 text-[var(--chhath-text-muted)]">
                {isEnglish ? 'Last downloaded: ' : 'अंतिम डाउनलोड: '}
                <strong className="text-[var(--chhath-text)]">
                  {new Date(meta.downloadedAt).toLocaleString(isEnglish ? 'en-IN' : 'hi-IN')}
                </strong>
              </div>
            )}
          </div>
        </section>

        {/* Feedback Alerts */}
        {successMessage && (
          <div className="rounded-2xl border border-green-300 bg-green-50 p-4 text-sm font-bold text-green-900 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" />
            <span>{successMessage}</span>
          </div>
        )}

        {downloadError && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm font-bold text-rose-900 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-700" />
            <span>{downloadError}</span>
          </div>
        )}

        {/* Downloading Progress Bar */}
        {isDownloading && (
          <div className="rounded-2xl border border-sky-300 bg-sky-50 p-4 space-y-3">
            <div className="flex justify-between text-xs font-bold text-[#171D38]">
              <span className="flex items-center gap-1.5">
                <Loader2 className="h-4 w-4 animate-spin" />
                {downloadDetail || (isEnglish ? 'Downloading map tiles…' : 'मैप टाइलें डाउनलोड हो रही हैं…')}
              </span>
              <span>{downloadProgress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-sky-200">
              <div
                className="h-full bg-[#171D38] transition-all duration-300 ease-out"
                style={{ width: `${downloadProgress}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                OfflineMapService.cancelDownload();
                setIsDownloading(false);
                setDownloadProgress(0);
                setDownloadDetail('');
                setDownloadError(isEnglish ? 'Download cancelled.' : 'डाउनलोड रद्द किया गया।');
              }}
              className="w-full py-2 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-black flex items-center justify-center gap-1.5 transition-all"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'Cancel Download' : 'डाउनलोड रद्द करें'}</span>
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          {!isReady ? (
            <button
              onClick={handleDownload}
              disabled={isDownloading || !isOnline}
              className="min-h-[50px] w-full rounded-2xl bg-[#171D38] px-4 font-black text-white shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>{isEnglish ? 'Downloading…' : 'डाउनलोड जारी है…'}</span>
                </>
              ) : (
                <>
                  <Download className="h-5 w-5" />
                  <span>
                    {isEnglish
                      ? `Download Deo Offline Map (${totalTiles} tiles)`
                      : `देव ऑफ़लाइन मैप डाउनलोड करें (${totalTiles} टाइलें)`}
                  </span>
                </>
              )}
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate('map')}
                className="min-h-[50px] w-full rounded-2xl bg-[#171D38] px-4 font-black text-white shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <Compass className="h-5 w-5" />
                <span>{isEnglish ? 'Open Map' : 'मानचित्र खोलें'}</span>
              </button>
              <div className="flex gap-2">
                <button
                  onClick={handleDownload}
                  disabled={isDownloading || !isOnline}
                  className="min-h-[44px] flex-1 rounded-xl border border-[var(--chhath-card-border)] bg-[var(--chhath-card-bg)] px-3 text-xs font-bold text-[var(--chhath-text)] hover:brightness-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{isEnglish ? 'Update Tiles' : 'डेटा अपडेट करें'}</span>
                </button>
                <button
                  onClick={handleDelete}
                  className="min-h-[44px] flex-1 rounded-xl border border-rose-300 bg-white px-3 text-xs font-bold text-rose-700 hover:bg-rose-50 flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isEnglish ? 'Delete Data' : 'ऑफलाइन डेटा हटाएं'}</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* GPS Independent Guidance */}
        <section
          style={{ background: 'var(--chhath-card-bg)', borderColor: 'var(--chhath-card-border)' }}
          className="rounded-2xl border p-4 text-sm text-[var(--chhath-text)] space-y-1"
        >
          <h2 className="font-black flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#C85518]" />
            <span>{isEnglish ? 'GPS works even without internet' : 'GPS बिना इंटरनेट के भी काम करता है'}</span>
          </h2>
          <p className="text-xs text-[var(--chhath-text-secondary)] leading-relaxed">
            {isEnglish
              ? 'Your phone GPS connects directly to satellites. Tap "My Location" on the map to view your live position even when mobile data is off.'
              : 'आपके स्मार्टफोन का इन-बिल्ट GPS सैटेलाइट से जुड़ता है। इंटरनेट बंद रहने पर भी मैप में “मेरा स्थान” बटन दबाने पर आपकी वर्तमान लोकेशन दिखती है।'}
          </p>
        </section>

        {/* Routing Distinction Note */}
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-1">
          <h2 className="font-black flex items-center gap-1.5 text-amber-900 text-sm">
            <AlertTriangle className="h-4 w-4" />
            <span>{isEnglish ? 'Online vs Offline Routing' : 'लाइव रूटिंग एवं ऑफलाइन व्यू में अंतर'}</span>
          </h2>
          <p className="leading-relaxed text-stone-700">
            {isEnglish
              ? 'Live turn-by-turn routes use Google / Valhalla / OSRM when online. Offline mode uses cached real OpenStreetMap street tiles (zoom 13–17) plus Deo’s local walking road graph.'
              : 'लाइव टर्न-बाय-टर्न रूटिंग ऑनलाइन में Google / Valhalla / OSRM से चलती है। ऑफ़लाइन मोड में सेव की गई असली OpenStreetMap सड़क टाइलें (zoom 13–17) और देव का स्थानीय पैदल ग्राफ़ काम करता है।'}
          </p>
        </section>

        <p className="text-center text-[11px] text-[var(--chhath-text-muted)]">
          {isEnglish ? 'Map Data: ' : 'मानचित्र डेटा: '}&copy; OpenStreetMap contributors | NextGen DevBhoomi Foundation
        </p>
      </main>
    </div>
  );
};
