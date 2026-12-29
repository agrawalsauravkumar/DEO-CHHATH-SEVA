/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, RefreshCw, Save, Radio, ShieldCheck, AlertCircle, Palette, Megaphone, HeartHandshake, Activity, Users } from 'lucide-react';
import {
  APP_THEME_OPTIONS,
  AppThemeId,
  CrowdLevel,
  CrowdSpotConfig,
  DEFAULT_CROWD_SPOTS,
  DEFAULT_DONATION_CONFIG,
  DEFAULT_FESTIVAL_CONFIG,
  DEFAULT_SEVA_IMPACT,
  DonationConfig,
  FestivalConfig,
  resolvePraharTheme,
  SevaImpactConfig,
} from '../config/festivalConfig';
import { applyAppTheme, FestivalConfigService } from '../services/FestivalConfigService';

interface Props {
  notify: (msg: string) => void;
}

export const FestivalConfigPanel: React.FC<Props> = ({ notify }) => {
  const [config, setConfig] = useState<FestivalConfig>(DEFAULT_FESTIVAL_CONFIG);
  const [isDefault, setIsDefault] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await FestivalConfigService.fetchAdminConfig();
      setConfig(res.config);
      setIsDefault(res.isDefault);
    } catch (error) {
      notify(`महोत्सव सेटिंग्स लोड नहीं हुईं: ${error instanceof Error ? error.message : 'सर्वर त्रुटि'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConfig();
  }, []);

  const updateDay = (idx: number, field: string, value: string) => {
    setConfig((prev) => ({
      ...prev,
      days: prev.days.map((d, i) => (i === idx ? { ...d, [field]: value } : d)),
    }));
  };

  const donationCfg: DonationConfig = {
    ...DEFAULT_DONATION_CONFIG,
    ...(config.donation || {}),
  };

  const updateDonation = <K extends keyof DonationConfig>(field: K, value: DonationConfig[K]) => {
    setConfig((prev) => ({
      ...prev,
      donation: {
        ...DEFAULT_DONATION_CONFIG,
        ...(prev.donation || {}),
        [field]: value,
      },
    }));
  };

  const crowdSpots: CrowdSpotConfig[] = config.crowdSpots?.length ? config.crowdSpots : DEFAULT_CROWD_SPOTS;
  const updateCrowdLevel = (spotId: string, level: CrowdLevel) => {
    setConfig((prev) => {
      const base = prev.crowdSpots?.length ? prev.crowdSpots : DEFAULT_CROWD_SPOTS;
      return {
        ...prev,
        crowdSpots: base.map((s) => (s.id === spotId ? { ...s, level } : s)),
      };
    });
  };

  const sevaImpact: SevaImpactConfig = { ...DEFAULT_SEVA_IMPACT, ...(config.sevaImpact || {}) };
  const updateImpact = <K extends keyof SevaImpactConfig>(field: K, value: SevaImpactConfig[K]) => {
    setConfig((prev) => ({
      ...prev,
      sevaImpact: { ...DEFAULT_SEVA_IMPACT, ...(prev.sevaImpact || {}), [field]: value },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await FestivalConfigService.saveAdminConfig(config);
      setConfig(saved);
      setIsDefault(false);
      notify(`छठ महापर्व ${saved.year} की कॉन्फ़िगरेशन सर्वर पर सुरक्षित हो गई।`);
    } catch (error) {
      notify(`सेव असफल: ${error instanceof Error ? error.message : 'सर्वर त्रुटि'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div>
          <h3 className="text-base font-black text-stone-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-600" />
            <span>महोत्सव कैलेंडर व 2027 सेटिंग्स (Festival Configuration)</span>
          </h3>
          <p className="text-xs text-stone-500 font-medium mt-0.5">
            बिना कोड बदले हर साल की तिथियाँ, अर्घ्य समय, नियंत्रण कक्ष नंबर और लाइव दर्शन लिंक यहाँ से अपडेट करें।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
              isDefault
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-emerald-100 text-emerald-900 border-emerald-300'
            }`}
          >
            {isDefault ? 'डिफ़ॉल्ट 2027 मान' : 'डेटाबेस में सहेजा हुआ'}
          </span>
          <button
            type="button"
            onClick={() => void loadConfig()}
            disabled={loading}
            className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700"
            title="रीलोड करें"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5 text-xs">
        {/* LIVE THEME STUDIO — ADMIN SELECTABLE */}
        <section className="p-4 rounded-2xl bg-[var(--theme-canvas)] border border-[#E7C266]/60 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="font-bold text-stone-900 text-sm flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#C85518]" />
              <span>वेबसाइट व ऐप थीम चुनें (Live Theme Studio)</span>
            </h4>
            <span className="text-[10px] font-bold text-stone-600">
              चुनते ही तुरंत लाइव प्रीव्यू दिखेगा — सहेजने पर सभी यूज़र्स के लिए लागू होगा
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {APP_THEME_OPTIONS.map((theme) => {
              const isSelected = (config.activeTheme || 'sandstone-dawn') === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => {
                    setConfig((prev) => ({ ...prev, activeTheme: theme.id as AppThemeId, autoThemeByTime: false }));
                    applyAppTheme(theme.id, false);
                  }}
                  className={`p-3 rounded-2xl border-2 text-left transition-all bg-white space-y-2 ${
                    isSelected && !config.autoThemeByTime
                      ? 'border-[#C85518] shadow-md ring-2 ring-[#E7C266]/60'
                      : 'border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded-full border border-black/10" style={{ background: theme.primary }} />
                    <span className="w-6 h-6 rounded-full border border-black/10" style={{ background: theme.secondary }} />
                    <span className="w-6 h-6 rounded-full border border-black/10" style={{ background: theme.accent }} />
                    <span className="w-6 h-6 rounded-full border border-stone-300" style={{ background: theme.canvas }} />
                    {theme.isDark && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-950 text-amber-300 border border-amber-300/40">
                        डार्क
                      </span>
                    )}
                    {isSelected && !config.autoThemeByTime && (
                      <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                        चयनित
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-stone-900 text-xs">{theme.nameHi}</div>
                    <div className="text-[10px] text-stone-500 font-medium">{theme.descriptionHi}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-[#E7C266]/70 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(config.autoThemeByTime)}
              onChange={(e) => {
                const checked = e.target.checked;
                setConfig((prev) => ({ ...prev, autoThemeByTime: checked }));
                applyAppTheme(config.activeTheme, checked);
              }}
              className="w-4 h-4 mt-0.5 accent-[#C85518]"
            />
            <span className="space-y-0.5">
              <span className="font-bold text-stone-900 block">
                4-प्रहर ऑटो-थीम चालू करें (समय के अनुसार दिन से रात डार्क मोड तक)
              </span>
              <span className="text-[10px] text-stone-600 block">
                सुबह 05–12: उषा प्रभात • दोपहर 12–16:30: देवार्क पाषाण • शाम 16:30–20: संध्या अर्घ्य • रात 20–05: रात्रि दीपोत्सव (डार्क मोड) (अभी सक्रिय: <strong>{APP_THEME_OPTIONS.find((t) => t.id === resolvePraharTheme())?.nameHi}</strong>)
              </span>
            </span>
          </label>
        </section>

        {/* HOME PAGE LIVE CMS CONTROLS */}
        <section className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
          <h4 className="font-bold text-stone-900 text-sm flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#126165]" />
            <span>होम पेज संदेश व लाइव नियंत्रण</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-stone-700 block mb-1">शीर्ष नोटिस पट्टी — हिन्दी (खाली = छुपा रहे)</label>
              <input
                type="text"
                placeholder="जैसे: आज शाम 5 बजे से मुख्य मार्ग पर वाहन बंद रहेंगे..."
                value={config.noticeTickerHi || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, noticeTickerHi: e.target.value }))}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">Top Notice Bar — English (optional)</label>
              <input
                type="text"
                placeholder="e.g. Main temple road closed to vehicles after 5 PM..."
                value={config.noticeTickerEn || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, noticeTickerEn: e.target.value }))}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-stone-700 block mb-1">मुख्य स्वागत संदेश (हिन्दी)</label>
              <textarea
                rows={2}
                value={config.heroWelcomeHi || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, heroWelcomeHi: e.target.value }))}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">Hero Welcome Message (English)</label>
              <textarea
                rows={2}
                value={config.heroWelcomeEn || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, heroWelcomeEn: e.target.value }))}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-stone-200 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showLiveDarshanBanner !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, showLiveDarshanBanner: e.target.checked }))}
              className="w-4 h-4 accent-[#126165]"
            />
            <span className="font-bold text-stone-800">
              होम पेज पर लाइव दर्शन बैनर दिखाएँ
            </span>
          </label>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="font-bold text-stone-700 block mb-1">महोत्सव वर्ष (Year)</label>
            <input
              type="number"
              min={2025}
              max={2050}
              value={config.year}
              onChange={(e) => setConfig((prev) => ({ ...prev, year: Number(e.target.value) || 2027 }))}
              className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 font-bold"
              required
            />
          </div>

          <div>
            <label className="font-bold text-stone-700 block mb-1">नियंत्रण कक्ष फ़ोन</label>
            <input
              type="text"
              value={config.controlRoomPhone}
              onChange={(e) => setConfig((prev) => ({ ...prev, controlRoomPhone: e.target.value }))}
              className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 font-bold"
            />
          </div>

          <div>
            <label className="font-bold text-stone-700 block mb-1 flex items-center gap-1">
              <Radio className="w-3.5 h-3.5 text-red-600" />
              लाइव दर्शन YouTube/HLS URL
            </label>
            <input
              type="url"
              placeholder="https://www.youtube.com/embed/..."
              value={config.liveStreamUrl}
              onChange={(e) => setConfig((prev) => ({ ...prev, liveStreamUrl: e.target.value }))}
              className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 font-medium"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-amber-50 border border-amber-200 cursor-pointer">
          <input
            type="checkbox"
            checked={config.isTimingsVerified}
            onChange={(e) => setConfig((prev) => ({ ...prev, isTimingsVerified: e.target.checked }))}
            className="w-4 h-4 accent-emerald-600"
          />
          <span className="font-bold text-stone-800 flex items-center gap-1.5">
            {config.isTimingsVerified ? (
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600" />
            )}
            ये चारों तिथियाँ एवं अर्घ्य समय जिला प्रशासन / स्थानीय पंचांग द्वारा आधिकारिक रूप से सत्यापित हैं
          </span>
        </label>

        <div>
          <label className="font-bold text-stone-700 block mb-1">सत्यापन / पंचांग नोट (यूज़र को दिखेगा)</label>
          <textarea
            rows={2}
            value={config.verificationNoteHi}
            onChange={(e) => setConfig((prev) => ({ ...prev, verificationNoteHi: e.target.value }))}
            className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 font-medium"
          />
        </div>

        <div className="space-y-2.5">
          <h4 className="font-black text-stone-800 text-sm">चार दिवसीय छठ महापर्व अनुसूची</h4>
          {config.days.map((day, idx) => (
            <div
              key={day.key}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-stone-50 border border-stone-200"
            >
              <div>
                <label className="text-[10px] font-bold text-stone-500 block">दिवस {day.dayNumber} नाम</label>
                <input
                  type="text"
                  value={day.nameHi}
                  onChange={(e) => updateDay(idx, 'nameHi', e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-lg p-2 font-bold text-xs mt-0.5"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 block">तारीख लेबल</label>
                <input
                  type="text"
                  value={day.dateLabelHi}
                  onChange={(e) => updateDay(idx, 'dateLabelHi', e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-lg p-2 font-bold text-xs mt-0.5"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 block">अर्घ्य समय (जैसे 05:17 PM)</label>
                <input
                  type="text"
                  value={day.arghyaTime || ''}
                  onChange={(e) => updateDay(idx, 'arghyaTime', e.target.value)}
                  placeholder="वैकल्पिक"
                  className="w-full bg-white border border-stone-300 rounded-lg p-2 font-bold text-xs mt-0.5"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 block">ISO Timestamp (+05:30)</label>
                <input
                  type="text"
                  value={day.isoTimestamp}
                  onChange={(e) => updateDay(idx, 'isoTimestamp', e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-lg p-2 font-mono text-[11px] mt-0.5"
                />
              </div>
            </div>
          ))}
        </div>

        {/* SEVA SAHYOG / DONATION SETTINGS */}
        <section className="p-4 rounded-2xl bg-amber-50/60 border border-amber-300/70 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="font-bold text-stone-900 text-sm flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-[#C85518]" />
              <span>सेवा सहयोग व दान सेटिंग्स (Donation / UPI / Bank)</span>
            </h4>
            <label className="flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={donationCfg.enabled}
                onChange={(e) => updateDonation('enabled', e.target.checked)}
                className="w-4 h-4 accent-[#C85518]"
              />
              <span>दान पेज सक्रिय रखें</span>
            </label>
          </div>
          <p className="text-[11px] text-amber-900 font-medium">
            केवल संस्था के सत्यापित आधिकारिक UPI ID और बैंक विवरण ही दर्ज करें। ऑनलाइन भुगतान (Razorpay) के लिए <strong>RAZORPAY_KEY_ID</strong> और <strong>RAZORPAY_KEY_SECRET</strong> को केवल सर्वर एनवायरनमेंट (AWS / .env) में सुरक्षित रखें — यहाँ कभी Secret Key न डालें।
          </p>

          {donationCfg.qrImageUrl && (
            <div className="flex items-center gap-3 rounded-xl bg-white border border-stone-200 p-2.5">
              <img
                src={donationCfg.qrImageUrl}
                alt="QR Preview"
                className="w-16 h-16 object-contain rounded-lg border border-stone-200"
              />
              <div className="text-[11px] text-stone-600">
                <p className="font-bold text-stone-900">QR कोड लाइव प्रीव्यू</p>
                <p className="break-all font-mono text-[10px]">{donationCfg.qrImageUrl}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-stone-700 block mb-1">आधिकारिक UPI ID</label>
              <input
                type="text"
                placeholder="जैसे: foundation@sbi"
                value={donationCfg.upiId}
                onChange={(e) => updateDonation('upiId', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">प्राप्तकर्ता संस्था नाम (Payee Name)</label>
              <input
                type="text"
                value={donationCfg.payeeName}
                onChange={(e) => updateDonation('payeeName', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">QR कोड इमेज URL (वैकल्पिक, https://...)</label>
              <input
                type="url"
                placeholder="https://..."
                value={donationCfg.qrImageUrl}
                onChange={(e) => updateDonation('qrImageUrl', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">बैंक का नाम</label>
              <input
                type="text"
                value={donationCfg.bankName}
                onChange={(e) => updateDonation('bankName', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">खाताधारक नाम (Account Holder)</label>
              <input
                type="text"
                value={donationCfg.accountHolder}
                onChange={(e) => updateDonation('accountHolder', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">खाता संख्या (Account Number)</label>
              <input
                type="text"
                value={donationCfg.accountNumber}
                onChange={(e) => updateDonation('accountNumber', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">IFSC कोड</label>
              <input
                type="text"
                value={donationCfg.ifscCode}
                onChange={(e) => updateDonation('ifscCode', e.target.value.toUpperCase())}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-mono uppercase"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">बैंक शाखा (Branch)</label>
              <input
                type="text"
                value={donationCfg.branchName}
                onChange={(e) => updateDonation('branchName', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">
                80G पंजीकरण संख्या (केवल सत्यापित होने पर भरें)
              </label>
              <input
                type="text"
                placeholder="उदा. अपनी संस्था का वास्तविक 80G नंबर"
                value={donationCfg.reg80gNumber}
                onChange={(e) =>
                  updateDonation(
                    'reg80gNumber',
                    e.target.value.toUpperCase().replace(/[^A-Z0-9/-]/g, '').slice(0, 40)
                  )
                }
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-mono uppercase"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">रसीद WhatsApp / संपर्क फ़ोन (वैकल्पिक)</label>
              <input
                type="text"
                placeholder="जैसे: 98XXXXXXXX"
                value={donationCfg.contactPhone}
                onChange={(e) => updateDonation('contactPhone', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">रसीद ईमेल</label>
              <input
                type="email"
                value={donationCfg.contactEmail}
                onChange={(e) => updateDonation('contactEmail', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-stone-700 block mb-1">पारदर्शिता / 80G नोट (हिन्दी)</label>
              <textarea
                rows={2}
                value={donationCfg.taxBenefitNoteHi}
                onChange={(e) => updateDonation('taxBenefitNoteHi', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">Transparency / 80G Note (English)</label>
              <textarea
                rows={2}
                value={donationCfg.taxBenefitNoteEn}
                onChange={(e) => updateDonation('taxBenefitNoteEn', e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl p-2.5 font-medium"
              />
            </div>
          </div>
        </section>

        {/* LIVE CROWD STATUS CONTROL */}
        <section className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
          <h4 className="font-bold text-stone-900 text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C85518]" />
            <span>घाट व पार्किंग भीड़ स्थिति नियंत्रण (Live Crowd Meter)</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {crowdSpots.map((spot) => (
              <div key={spot.id} className="rounded-xl bg-white border border-stone-200 p-2.5 space-y-1">
                <label className="font-bold text-stone-800 text-[11px] block">{spot.labelHi}</label>
                <select
                  value={spot.level}
                  onChange={(e) => updateCrowdLevel(spot.id, e.target.value as CrowdLevel)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-lg p-1.5 font-bold text-xs"
                >
                  <option value="UNKNOWN">अपडेट लंबित</option>
                  <option value="LOW">🟢 कम भीड़</option>
                  <option value="MODERATE">🟡 मध्यम भीड़</option>
                  <option value="HIGH">🔴 भारी भीड़</option>
                </select>
              </div>
            ))}
          </div>
        </section>

        {/* SEVA IMPACT COUNTER */}
        <section className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="font-bold text-stone-900 text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-700" />
              <span>सार्वजनिक सेवा प्रभाव संख्या (Seva Impact Counter)</span>
            </h4>
            <label className="flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={sevaImpact.enabled}
                onChange={(e) => updateImpact('enabled', e.target.checked)}
                className="w-4 h-4 accent-emerald-700"
              />
              <span>होम पेज पर दिखाएँ</span>
            </label>
          </div>
          <p className="text-[11px] text-emerald-900">
            केवल संस्था द्वारा सत्यापित वास्तविक संख्याएँ ही दर्ज करें।
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="text-[10px] font-bold text-stone-600 block mb-1">सेवा प्राप्त श्रद्धालु</label>
              <input
                type="number"
                min={0}
                value={sevaImpact.pilgrimsAssisted}
                onChange={(e) => updateImpact('pilgrimsAssisted', Math.max(0, Number(e.target.value) || 0))}
                className="w-full bg-white border border-stone-300 rounded-lg p-2 font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-stone-600 block mb-1">प्रसाद / सूप वितरण</label>
              <input
                type="number"
                min={0}
                value={sevaImpact.prasadDistributed}
                onChange={(e) => updateImpact('prasadDistributed', Math.max(0, Number(e.target.value) || 0))}
                className="w-full bg-white border border-stone-300 rounded-lg p-2 font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-stone-600 block mb-1">सक्रिय स्वयंसेवक</label>
              <input
                type="number"
                min={0}
                value={sevaImpact.activeVolunteers}
                onChange={(e) => updateImpact('activeVolunteers', Math.max(0, Number(e.target.value) || 0))}
                className="w-full bg-white border border-stone-300 rounded-lg p-2 font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-stone-600 block mb-1">निःशुल्क सेवा शिविर</label>
              <input
                type="number"
                min={0}
                value={sevaImpact.freeCamps}
                onChange={(e) => updateImpact('freeCamps', Math.max(0, Number(e.target.value) || 0))}
                className="w-full bg-white border border-stone-300 rounded-lg p-2 font-bold"
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="px-5 py-2.5 border hover:brightness-110 text-[#FFFDF9] font-bold text-xs rounded-xl shadow-md flex items-center gap-2 disabled:opacity-60"
        >
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'सहेजा जा रहा है…' : 'महोत्सव कॉन्फ़िगरेशन सर्वर पर सहेजें'}</span>
        </button>

        {!isDefault && (
          <p className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            अंतिम अपडेट: {new Date(config.updatedAt).toLocaleString('hi-IN')}
          </p>
        )}
      </form>
    </div>
  );
};
