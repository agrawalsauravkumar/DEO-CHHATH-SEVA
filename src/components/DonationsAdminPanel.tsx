/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  HeartHandshake,
  Loader2,
  MailCheck,
  Printer,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import { apiUrl } from '../services/apiUrl';
import { AdminService } from '../services/AdminService';
import { FestivalConfigService } from '../services/FestivalConfigService';
import { printDonationReceipt } from '../utils/donationReceipt';

const PURPOSE_LABELS_EN: Record<string, string> = {
  general: 'General Seva & Mela Support',
  prasad: 'Free Prasad & Soop',
  water: 'Clean Water & Sanitation',
  medical: 'Medical & First Aid Camp',
  shelter: 'Shelter & Pilgrim Helpdesk',
};

type DonationStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'RECEIPT_SENT' | 'REJECTED';

interface AdminDonation {
  id: string;
  referenceCode: string;
  donorName: string;
  phone: string;
  email: string | null;
  city: string | null;
  pan: string | null;
  amountInr: number;
  purpose: string;
  paymentMode: string;
  utrReference: string | null;
  proofFile?: string | null;
  message: string | null;
  status: DonationStatus;
  adminNote: string | null;
  createdAt: string;
}

interface DonationSummary {
  totalCount: number;
  verifiedCount: number;
  pendingCount: number;
  receiptSentCount: number;
  totalVerifiedAmount: number;
  totalPendingAmount: number;
}

const PURPOSE_LABELS: Record<string, string> = {
  general: 'सामान्य जनसेवा',
  prasad: 'प्रसाद व सूप',
  water: 'पेयजल व स्वच्छता',
  medical: 'चिकित्सा शिविर',
  shelter: 'विश्राम व सहायता',
};

const STATUS_META: Record<DonationStatus, { label: string; className: string }> = {
  PENDING_VERIFICATION: { label: 'सत्यापन लंबित', className: 'bg-amber-100 text-amber-900 border-amber-300' },
  VERIFIED: { label: 'सत्यापित', className: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  RECEIPT_SENT: { label: 'रसीद भेजी गई', className: 'bg-sky-100 text-sky-900 border-sky-300' },
  REJECTED: { label: 'अस्वीकृत', className: 'bg-rose-100 text-rose-900 border-rose-300' },
};

interface Props {
  notify: (msg: string) => void;
}

export const DonationsAdminPanel: React.FC<Props> = ({ notify }) => {
  const [donations, setDonations] = useState<AdminDonation[]>([]);
  const [razorpayMode, setRazorpayMode] = useState<'LIVE' | 'TEST' | 'NOT_CONFIGURED'>('NOT_CONFIGURED');
  const [summary, setSummary] = useState<DonationSummary>({
    totalCount: 0,
    verifiedCount: 0,
    pendingCount: 0,
    receiptSentCount: 0,
    totalVerifiedAmount: 0,
    totalPendingAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [proofPreview, setProofPreview] = useState<{
    url: string;
    refCode: string;
    donorName: string;
    amountInr: number;
    utr: string | null;
  } | null>(null);
  const [loadingProofId, setLoadingProofId] = useState<string | null>(null);

  useEffect(() => {
    if (!proofPreview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        URL.revokeObjectURL(proofPreview.url);
        setProofPreview(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [proofPreview]);

  const closeProofPreview = () => {
    if (proofPreview?.url) URL.revokeObjectURL(proofPreview.url);
    setProofPreview(null);
  };

  const handleViewProof = async (d: AdminDonation) => {
    setLoadingProofId(d.id);
    try {
      const token = AdminService.getCurrentAdmin()?.token || '';
      const response = await fetch(apiUrl(`/api/admin/donations/${encodeURIComponent(d.id)}/proof`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        throw new Error('स्क्रीनशॉट उपलब्ध नहीं है या अनुमति नहीं है।');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      if (proofPreview?.url) URL.revokeObjectURL(proofPreview.url);
      setProofPreview({
        url,
        refCode: d.referenceCode,
        donorName: d.donorName,
        amountInr: Number(d.amountInr),
        utr: d.utrReference,
      });
    } catch (error) {
      notify(`स्क्रीनशॉट नहीं खुला: ${error instanceof Error ? error.message : 'सर्वर त्रुटि'}`);
    } finally {
      setLoadingProofId(null);
    }
  };

  const loadDonations = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        summary: DonationSummary;
        donations: AdminDonation[];
        razorpayMode?: 'LIVE' | 'TEST' | 'NOT_CONFIGURED';
      }>('/api/admin/donations', {}, true);
      setDonations(res.donations || []);
      if (res.summary) setSummary(res.summary);
      if (res.razorpayMode) setRazorpayMode(res.razorpayMode);
    } catch (error) {
      notify(`दान डेटा लोड नहीं हुआ: ${error instanceof Error ? error.message : 'सर्वर त्रुटि'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDonations();
  }, []);

  const handleUpdateStatus = async (id: string, nextStatus: DonationStatus) => {
    setUpdatingId(id);
    try {
      const res = await apiRequest<{
        success: boolean;
        receiptEmailSent?: boolean;
        receiptEmailReason?: string;
      }>(
        `/api/admin/donations/${encodeURIComponent(id)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        },
        true
      );
      if (res.receiptEmailSent) {
        notify('सत्यापित हुआ • डोनर को PDF रसीद ईमेल भेज दी गई।');
      } else if (nextStatus === 'VERIFIED' && res.receiptEmailReason) {
        notify(`दान सत्यापित हुआ (ईमेल नहीं गया: ${res.receiptEmailReason})`);
      } else {
        notify(`दान स्थिति अपडेट हुई: ${STATUS_META[nextStatus].label}`);
      }
      await loadDonations();
    } catch (error) {
      notify(`अपडेट असफल: ${error instanceof Error ? error.message : 'सर्वर त्रुटि'}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleResendReceiptEmail = async (d: AdminDonation) => {
    setUpdatingId(d.id);
    try {
      await apiRequest(
        `/api/admin/donations/${encodeURIComponent(d.id)}/send-receipt`,
        { method: 'POST' },
        true
      );
      notify(`आधिकारिक PDF रसीद ${d.email} पर सफलतापूर्वक भेजी गई।`);
      await loadDonations();
    } catch (error) {
      notify(`ईमेल असफल: ${error instanceof Error ? error.message : 'सर्वर त्रुटि'}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = AdminService.getCurrentAdmin()?.token || '';
      const response = await fetch(apiUrl('/api/admin/donations/export.csv'), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('CSV डाउनलोड असफल');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `deo-chhath-donations-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('दाता सूची (CSV/Excel) डाउनलोड हो गई।');
    } catch (error) {
      notify(`CSV त्रुटि: ${error instanceof Error ? error.message : 'सर्वर त्रुटि'}`);
    }
  };

  const filteredDonations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return donations.filter((d) => {
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.donorName.toLowerCase().includes(q) ||
        d.phone.includes(q) ||
        d.referenceCode.toLowerCase().includes(q) ||
        (d.utrReference || '').toLowerCase().includes(q) ||
        (d.city || '').toLowerCase().includes(q)
      );
    });
  }, [donations, searchQuery, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-base font-black text-stone-900 flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 text-[#C85518]" />
              <span>दान व दाता प्रबंधन (Donations & Donor Records)</span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              श्रद्धालुओं द्वारा जमा किए गए सभी दान विवरण, संकल्प और UTR संदर्भ यहाँ से सत्यापित करें एवं Excel/CSV में डाउनलोड करें।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                razorpayMode === 'LIVE'
                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  : razorpayMode === 'TEST'
                    ? 'bg-sky-100 text-sky-900 border-sky-300'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
              }`}
            >
              {razorpayMode === 'LIVE'
                ? '● Razorpay LIVE'
                : razorpayMode === 'TEST'
                  ? '● Razorpay TEST'
                  : 'Razorpay Keys लंबित'}
            </span>
            <button
              type="button"
              onClick={() => void handleExportCsv()}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Excel / CSV डाउनलोड</span>
            </button>
            <button
              type="button"
              onClick={() => void loadDonations()}
              disabled={loading}
              className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700"
              title="रीलोड करें"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5">
            <p className="font-bold text-emerald-800">सत्यापित कुल राशि</p>
            <p className="text-lg font-black text-emerald-950 mt-0.5">
              ₹{summary.totalVerifiedAmount.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-emerald-700">{summary.verifiedCount} सत्यापित दाता</p>
          </div>
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
            <p className="font-bold text-amber-800">सत्यापन लंबित</p>
            <p className="text-lg font-black text-amber-950 mt-0.5">
              ₹{summary.totalPendingAmount.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-amber-700">{summary.pendingCount} लंबित अनुरोध</p>
          </div>
          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3.5">
            <p className="font-bold text-sky-800">रसीद भेजी गई</p>
            <p className="text-lg font-black text-sky-950 mt-0.5">{summary.receiptSentCount}</p>
            <p className="text-[11px] text-sky-700">पूर्ण प्रक्रिया</p>
          </div>
          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
            <p className="font-bold text-stone-700">कुल दाता प्रविष्टियाँ</p>
            <p className="text-lg font-black text-stone-900 mt-0.5">{summary.totalCount}</p>
            <p className="text-[11px] text-stone-500">सुरक्षित डेटाबेस रिकॉर्ड</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="नाम, मोबाइल, संदर्भ ID, UTR या शहर खोजें..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs font-medium"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs font-bold"
          >
            <option value="ALL">सभी स्थिति</option>
            <option value="PENDING_VERIFICATION">सत्यापन लंबित</option>
            <option value="VERIFIED">सत्यापित</option>
            <option value="RECEIPT_SENT">रसीद भेजी गई</option>
            <option value="REJECTED">अस्वीकृत</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-2xl border border-stone-200">
          {loading ? (
            <div className="p-8 text-center text-xs font-bold text-stone-500">
              दाता रिकॉर्ड लोड हो रहे हैं…
            </div>
          ) : filteredDonations.length === 0 ? (
            <div className="p-8 text-center text-xs font-bold text-stone-500">
              अभी कोई दान प्रविष्टि उपलब्ध नहीं है।
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="bg-stone-100 text-stone-700 font-bold border-b border-stone-200">
                <tr>
                  <th className="p-3">संदर्भ / तिथि</th>
                  <th className="p-3">दाता विवरण</th>
                  <th className="p-3">राशि / उद्देश्य</th>
                  <th className="p-3">माध्यम / UTR</th>
                  <th className="p-3">स्थिति</th>
                  <th className="p-3 text-right">कार्रवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredDonations.map((d) => {
                  const meta = STATUS_META[d.status] || STATUS_META.PENDING_VERIFICATION;
                  const busy = updatingId === d.id;
                  return (
                    <tr key={d.id} className="hover:bg-stone-50/80 align-top">
                      <td className="p-3 font-mono text-[11px]">
                        <div className="font-bold text-stone-900">{d.referenceCode}</div>
                        <div className="text-stone-500 mt-0.5">
                          {new Date(d.createdAt).toLocaleString('hi-IN')}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-stone-900">{d.donorName}</div>
                        <div className="text-stone-600 font-mono">{d.phone}</div>
                        {d.city && <div className="text-stone-500">{d.city}</div>}
                        {d.email && <div className="text-stone-500 break-all">{d.email}</div>}
                        {d.pan && <div className="text-[10px] font-mono text-stone-500">PAN: {d.pan}</div>}
                      </td>
                      <td className="p-3">
                        <div className="font-black text-stone-900">
                          ₹{Number(d.amountInr).toLocaleString('en-IN')}
                        </div>
                        <div className="text-stone-600">{PURPOSE_LABELS[d.purpose] || d.purpose}</div>
                        {d.message && (
                          <div className="text-[11px] text-stone-500 italic mt-0.5 max-w-[180px]">
                            “{d.message}”
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <span className="inline-block px-2 py-0.5 rounded bg-stone-100 border border-stone-200 font-bold text-[10px]">
                          {d.paymentMode}
                        </span>
                        {d.utrReference && (
                          <div className="font-mono text-[11px] text-stone-700 mt-1 break-all">
                            {d.utrReference}
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${meta.className}`}>
                          {d.status === 'PENDING_VERIFICATION' && <Clock className="w-3 h-3" />}
                          {meta.label}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {d.proofFile && (
                            <button
                              type="button"
                              disabled={loadingProofId === d.id}
                              onClick={() => void handleViewProof(d)}
                              className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[10px] font-bold flex items-center gap-1 disabled:opacity-50"
                              title="अपलोड किया गया भुगतान स्क्रीनशॉट देखें"
                            >
                              {loadingProofId === d.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Eye className="w-3 h-3" />
                              )}
                              स्क्रीनशॉट
                            </button>
                          )}
                          {d.status === 'VERIFIED' || d.status === 'RECEIPT_SENT' ? (
                            <button
                              type="button"
                              onClick={() =>
                                printDonationReceipt({
                                  referenceCode: d.referenceCode,
                                  donorName: d.donorName,
                                  phone: d.phone,
                                  email: d.email || undefined,
                                  city: d.city || undefined,
                                  pan: d.pan || undefined,
                                  amountInr: Number(d.amountInr),
                                  purposeLabelHi: PURPOSE_LABELS[d.purpose] || d.purpose,
                                  purposeLabelEn: PURPOSE_LABELS_EN[d.purpose] || d.purpose,
                                  paymentMode: d.paymentMode,
                                  paymentId: d.paymentMode === 'RAZORPAY' ? d.utrReference || undefined : undefined,
                                  utrReference: d.utrReference || undefined,
                                  message: d.message || undefined,
                                  status: d.status,
                                  createdAt: d.createdAt,
                                  bankAccountSummary: (() => {
                                    const cfg = FestivalConfigService.getConfig().donation;
                                    const holder = (cfg?.accountHolder || cfg?.payeeName || 'NEXTGEN DEVBHOOMI FOUNDATION').trim();
                                    const bank = (cfg?.bankName || 'State Bank of India (SBI)').trim();
                                    const acc = (cfg?.accountNumber || '45515098565').trim();
                                    const ifsc = (cfg?.ifscCode || 'SBIN0012605').trim();
                                    return `Account Name: ${holder} • ${bank} • A/C: ${acc} • IFSC: ${ifsc}`;
                                  })(),
                                  cinNumber: FestivalConfigService.getConfig().donation?.cinNumber || undefined,
                                  registeredAddress: FestivalConfigService.getConfig().donation?.registeredAddress || undefined,
                                  signatoryName: FestivalConfigService.getConfig().donation?.signatoryName || undefined,
                                  signatoryTitle: FestivalConfigService.getConfig().donation?.signatoryTitle || undefined,
                                  reg80gNumber: FestivalConfigService.getConfig().donation?.reg80gNumber || undefined,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-[var(--theme-primary)] hover:brightness-110 text-[#F3DC9B] text-[10px] font-bold flex items-center gap-1"
                              title="1-पेज आधिकारिक PDF रसीद प्रिंट/डाउनलोड करें"
                            >
                              <Printer className="w-3 h-3" /> PDF रसीद
                            </button>
                          ) : (
                            <span
                              className="px-2 py-1 rounded-lg bg-stone-100 border border-stone-200 text-stone-400 text-[10px] font-bold flex items-center gap-1 cursor-not-allowed"
                              title="पहले बैंक/PhonePe स्टेटमेंट से UTR सत्यापित करें, तब आधिकारिक PDF रसीद बनेगी"
                            >
                              <Printer className="w-3 h-3" /> सत्यापन के बाद PDF
                            </span>
                          )}
                          {d.status !== 'VERIFIED' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleUpdateStatus(d.id, 'VERIFIED')}
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3 h-3" /> सत्यापित
                            </button>
                          )}
                          {(d.status === 'VERIFIED' || d.status === 'RECEIPT_SENT') && d.email && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleResendReceiptEmail(d)}
                              className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold flex items-center gap-1 disabled:opacity-50"
                              title="PDF रसीद डोनर के ईमेल पर भेजें / पुनः भेजें"
                            >
                              <MailCheck className="w-3 h-3" /> ईमेल PDF
                            </button>
                          )}
                          {d.status !== 'RECEIPT_SENT' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleUpdateStatus(d.id, 'RECEIPT_SENT')}
                              className="px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold flex items-center gap-1 disabled:opacity-50"
                            >
                              <MailCheck className="w-3 h-3" /> रसीद भेजी
                            </button>
                          )}
                          {d.status !== 'REJECTED' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleUpdateStatus(d.id, 'REJECTED')}
                              className="px-2 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-[10px] font-bold flex items-center gap-1 disabled:opacity-50"
                            >
                              <XCircle className="w-3 h-3" /> अस्वीकृत
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Private Payment Screenshot Lightbox */}
      {proofPreview && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="भुगतान स्क्रीनशॉट"
          onClick={closeProofPreview}
        >
          <div
            className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-[#E7C266] bg-white p-4 sm:p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-2.5">
              <div>
                <h4 className="text-sm font-black text-stone-900">
                  भुगतान स्क्रीनशॉट — {proofPreview.refCode}
                </h4>
                <p className="text-[11px] text-stone-600 mt-0.5">
                  {proofPreview.donorName} • ₹{proofPreview.amountInr.toLocaleString('en-IN')}
                  {proofPreview.utr ? ` • UTR: ${proofPreview.utr}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={closeProofPreview}
                aria-label="बंद करें"
                className="grid h-8 w-8 place-items-center rounded-full bg-stone-100 hover:bg-stone-200 text-stone-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={proofPreview.url}
              alt={`Payment screenshot for ${proofPreview.refCode}`}
              className="w-full max-h-[70vh] object-contain rounded-2xl border border-stone-200 bg-stone-50"
            />
          </div>
        </div>
      )}
    </div>
  );
};
