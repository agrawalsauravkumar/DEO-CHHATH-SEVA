/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { MessageSquareHeart, RefreshCw, Star } from 'lucide-react';
import { apiRequest } from '../services/apiClient';

interface FeedbackItem {
  id: string;
  referenceCode: string;
  name: string | null;
  phone: string | null;
  city: string | null;
  category: string;
  rating: number;
  message: string;
  createdAt: string;
}

export const FeedbackAdminPanel: React.FC<{ notify: (msg: string) => void }> = ({ notify }) => {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ total: number; avgRating: number; items: FeedbackItem[] }>(
        '/api/admin/feedback',
        {},
        true
      );
      setItems(res.items || []);
      setAvgRating(res.avgRating || 0);
    } catch (error) {
      notify(`सुझाव लोड नहीं हुए: ${error instanceof Error ? error.message : 'सर्वर त्रुटि'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3 flex-wrap">
        <div>
          <h3 className="text-base font-black text-stone-900 flex items-center gap-2">
            <MessageSquareHeart className="w-5 h-5 text-[#C85518]" />
            <span>श्रद्धालु अनुभव व सुझाव (Feedback)</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            कुल संदेश: <strong>{items.length}</strong> • औसत रेटिंग: <strong>{avgRating}/5</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700"
          title="रीलोड करें"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading ? (
        <p className="text-center text-xs font-bold text-stone-500 py-8">लोड हो रहा है…</p>
      ) : items.length === 0 ? (
        <p className="text-center text-xs font-bold text-stone-500 py-8">
          अभी कोई सुझाव प्राप्त नहीं हुआ है।
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-stone-700">{item.referenceCode}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-[10px] font-bold">
                    {item.category}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {item.rating}/5
                </span>
              </div>
              <p className="text-stone-900 font-medium leading-relaxed">{item.message}</p>
              <div className="text-[11px] text-stone-500 flex flex-wrap gap-x-3 gap-y-0.5">
                <span>नाम: {item.name || 'गुमनाम'}</span>
                {item.phone && <span className="font-mono">फ़ोन: {item.phone}</span>}
                {item.city && <span>शहर: {item.city}</span>}
                <span>{new Date(item.createdAt).toLocaleString('hi-IN')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
