/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, RefreshCw, Save, Radio, ShieldCheck, AlertCircle } from 'lucide-react';
import { DEFAULT_FESTIVAL_CONFIG, FestivalConfig } from '../config/festivalConfig';
import { FestivalConfigService } from '../services/FestivalConfigService';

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

      <form onSubmit={handleSave} className="space-y-4 text-xs">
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

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-gradient-to-r from-[#075985] to-[#063B5C] hover:brightness-110 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-2 disabled:opacity-60"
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
