/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MessageSquareHeart, Send, Star } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';

const CATEGORIES = [
  { id: 'EXPERIENCE', labelHi: 'यात्रा अनुभव', labelEn: 'Travel Experience' },
  { id: 'SUGGESTION', labelHi: 'सुझाव / नया विचार', labelEn: 'Suggestion / Idea' },
  { id: 'GHAT_ISSUE', labelHi: 'घाट / सुविधा समस्या', labelEn: 'Ghat / Facility Issue' },
  { id: 'APP_HELP', labelHi: 'ऐप / वेबसाइट मदद', labelEn: 'App / Website Help' },
  { id: 'APPRECIATION', labelHi: 'सराहना व आशीर्वाद', labelEn: 'Appreciation' },
] as const;

export const FeedbackScreen: React.FC = () => {
  const { language } = useApp();
  const isEnglish = language === 'en';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('EXPERIENCE');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [refCode, setRefCode] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (message.trim().length < 5) {
      setErrorMsg(
        isEnglish
          ? 'Please write at least 5 characters.'
          : 'कृपया कम से कम 5 अक्षरों का सुझाव या अनुभव लिखें।'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ success: boolean; referenceCode: string }>('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim() || undefined,
          phone: phone.trim() || undefined,
          city: city.trim() || undefined,
          category,
          rating,
          message: message.trim(),
        }),
      });
      setRefCode(res.referenceCode);
      setMessage('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEnglish
            ? 'Could not submit feedback.'
            : 'संदेश भेजा नहीं जा सका। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] pb-[calc(9.5rem+env(safe-area-inset-bottom))]">
      <TopBar title={isEnglish ? 'Feedback & Suggestions' : 'अनुभव एवं सुझाव बॉक्स'} showBack />

      <main className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
        <section
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="rounded-3xl border p-5 text-white shadow-lg flex items-center gap-3.5"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E7C266]/20 border border-[#E7C266]/45 text-[#F3DC9B]">
            <MessageSquareHeart className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white">
              {isEnglish ? 'Share Your Experience' : 'अपना अनुभव व सुझाव साझा करें'}
            </h1>
            <p className="text-xs sm:text-sm text-[#FAF4EA]/85 mt-0.5">
              {isEnglish
                ? 'Your feedback helps us improve pilgrim services for Deo Chhath.'
                : 'आपका हर सुझाव देव छठ जनसेवा को और बेहतर बनाने में हमारी मदद करता है।'}
            </p>
          </div>
        </section>

        {refCode ? (
          <section className="rounded-3xl border border-emerald-300 bg-emerald-50 p-6 text-center space-y-3 shadow-sm">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-emerald-950">
              {isEnglish ? 'Thank You for Your Feedback!' : 'आपके अमूल्य सुझाव हेतु धन्यवाद!'}
            </h2>
            <p className="text-xs font-mono font-bold text-emerald-800 bg-white inline-block px-4 py-1.5 rounded-full border border-emerald-200">
              {refCode}
            </p>
            <div>
              <button
                type="button"
                onClick={() => setRefCode('')}
                className="min-h-10 rounded-xl border border-emerald-300 bg-white px-4 text-xs font-bold text-emerald-900"
              >
                {isEnglish ? 'Send Another Message' : 'एक और सुझाव भेजें'}
              </button>
            </div>
          </section>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-4 text-xs sm:text-sm"
          >
            {/* Star Rating */}
            <div className="space-y-1.5">
              <label className="font-bold text-stone-800 block">
                {isEnglish ? 'Rate Your Experience' : 'सेवा को रेटिंग दें'}
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} star`}
                    className="p-1.5 rounded-xl hover:bg-amber-50 transition-transform active:scale-90"
                  >
                    <Star
                      className={`h-7 w-7 ${
                        star <= rating ? 'fill-amber-400 text-amber-500' : 'text-stone-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-1 text-xs font-bold text-stone-600">{rating}/5</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  {isEnglish ? 'Category' : 'विषय'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-bold"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isEnglish ? c.labelEn : c.labelHi}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  {isEnglish ? 'Name (optional)' : 'नाम (वैकल्पिक)'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isEnglish ? 'Your name' : 'आपका नाम'}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  {isEnglish ? 'Mobile (optional)' : 'मोबाइल (वैकल्पिक)'}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  {isEnglish ? 'City / Village (optional)' : 'शहर / गाँव (वैकल्पिक)'}
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={isEnglish ? 'e.g. Aurangabad' : 'जैसे: औरंगाबाद'}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">
                {isEnglish ? 'Your Message / Suggestion *' : 'आपका अनुभव / सुझाव *'}
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isEnglish
                    ? 'Write your suggestion or issue report here...'
                    : 'अपना सुझाव, अनुभव या किसी घाट की समस्या यहाँ लिखें...'
                }
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium"
              />
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-800 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border px-5 text-sm font-bold text-[#FFFDF9] shadow-md hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> {isEnglish ? 'Submitting…' : 'भेजा जा रहा है…'}</>
              ) : (
                <><Send className="h-4 w-4" /> {isEnglish ? 'Submit Feedback' : 'सुझाव भेजें'}</>
              )}
            </button>
          </form>
        )}

        <BrandFooter language={language} />
      </main>
    </div>
  );
};
