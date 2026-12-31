/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl } from '../services/apiUrl';

interface ReceiptVerifyResponse {
  found: boolean;
  verified: boolean;
  status?: 'PENDING_VERIFICATION' | 'VERIFIED' | 'RECEIPT_SENT' | 'REJECTED' | string;
  referenceCode?: string;
  maskedDonorName?: string;
  amountInr?: number;
  purposeLabelEn?: string;
  purposeLabelHi?: string;
  paymentMode?: string;
  verifiedAt?: string | null;
  createdAt?: string;
  organizationName?: string;
  cinNumber?: string;
  officialWebsite?: string;
  sevaPortal?: string;
  error?: string;
}

interface ReceiptVerifyModalProps {
  referenceCode: string;
  onClose: () => void;
}

function formatIstDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return (
      new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(d) + ' IST'
    );
  } catch {
    return d.toISOString();
  }
}

export const ReceiptVerifyModal: React.FC<ReceiptVerifyModalProps> = ({
  referenceCode,
  onClose,
}) => {
  const { language } = useApp();
  const isEn = language === 'en';
  const [loading, setLoading] = useState(true);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [data, setData] = useState<ReceiptVerifyResponse | null>(null);

  const verify = useCallback(async () => {
    setLoading(true);
    setNetworkError(null);
    setData(null);
    try {
      const normalized = referenceCode.trim().toUpperCase();
      const res = await fetch(apiUrl(`/api/donations/verify/${encodeURIComponent(normalized)}`), {
        headers: { Accept: 'application/json' },
      });
      const json = (await res.json().catch(() => null)) as ReceiptVerifyResponse | null;
      if (!json) {
        setNetworkError(
          isEn ? 'Unable to read verification response.' : 'सत्यापन उत्तर पढ़ा नहीं जा सका।'
        );
        return;
      }
      setData(json);
    } catch {
      setNetworkError(
        isEn
          ? 'Could not reach the verification server. Please check your internet connection.'
          : 'सत्यापन सर्वर से संपर्क नहीं हो सका। कृपया अपना इंटरनेट जाँचें।'
      );
    } finally {
      setLoading(false);
    }
  }, [referenceCode, isEn]);

  useEffect(() => {
    void verify();
  }, [verify]);

  const isVerified = Boolean(data?.found && data?.verified);
  const isPending = Boolean(data?.found && !data?.verified && data?.status === 'PENDING_VERIFICATION');
  const isRejected = Boolean(data?.found && !data?.verified && data?.status === 'REJECTED');
  const isNotFound = Boolean(data && !data.found);

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#0C1024]/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-verify-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#C99A2E] bg-[#FFFDF8] shadow-2xl">
        {/* Header with Dual Branding Logos */}
        <div className="relative bg-[#171D38] px-5 pt-4 pb-4 text-center border-b-2 border-[#E7C266]">
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close verification' : 'सत्यापन बंद करें'}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-center gap-3 mb-2">
            <img
              src="/branding/nextgen-foundation-emblem.png"
              alt="NEXTGEN DEVBHOOMI FOUNDATION"
              className="h-11 w-11 rounded-full bg-white p-0.5 border border-[#E7C266] object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div className="text-center">
              <p className="text-[11px] font-extrabold tracking-wide text-[#F3DC9B]">
                {data?.organizationName || 'NEXTGEN DEVBHOOMI FOUNDATION'}
              </p>
              <p className="text-[11px] font-semibold text-amber-100/90">
                DEO CHHATH SEVA
              </p>
            </div>
            <img
              src="/branding/deo-chhath-seva-logo-opt.jpg"
              alt="DEO CHHATH SEVA"
              className="h-11 w-11 rounded-xl bg-white p-0.5 border border-[#E7C266] object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>

          <h2 id="receipt-verify-title" className="text-base font-extrabold text-white">
            {isEn ? 'Official Receipt Verification' : 'आधिकारिक रसीद सत्यापन'}
          </h2>
          <p className="text-[11px] font-mono text-[#F3DC9B] mt-0.5">
            Ref: {referenceCode.trim().toUpperCase()}
          </p>
        </div>

        {/* Body */}
        <div className="p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-[#C85518] mb-3" />
              <p className="text-sm font-bold text-[#171D38]">
                {isEn
                  ? 'Checking official foundation records…'
                  : 'आधिकारिक रिकॉर्ड की जाँच हो रही है…'}
              </p>
            </div>
          ) : networkError ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-center">
              <AlertTriangle className="h-9 w-9 text-amber-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-amber-950">{networkError}</p>
              <button
                type="button"
                onClick={() => void verify()}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#171D38] px-4 py-2 text-xs font-bold text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {isEn ? 'Retry Verification' : 'पुनः जाँचें'}
              </button>
            </div>
          ) : isVerified && data ? (
            <div>
              <div className="rounded-2xl border-2 border-emerald-500/70 bg-emerald-50 px-4 py-3 text-center mb-4">
                <div className="flex items-center justify-center gap-2 text-emerald-800">
                  <ShieldCheck className="h-6 w-6" />
                  <span className="text-base font-black tracking-wide">
                    {isEn ? 'PAYMENT VERIFIED' : 'भुगतान सत्यापित'}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-emerald-900/90">
                  {isEn
                    ? 'This receipt is authentic and recorded in our official database.'
                    : 'यह रसीद असली है और हमारे आधिकारिक रिकॉर्ड में सत्यापित है।'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E7C266] bg-[#FAF4EA]/70 divide-y divide-[#EADCC0] text-xs">
                <div className="flex justify-between gap-2 px-3.5 py-2.5">
                  <span className="font-semibold text-stone-600">{isEn ? 'Amount' : 'राशि'}</span>
                  <span className="font-black text-emerald-800 text-sm">
                    ₹{Math.round(Number(data.amountInr || 0)).toLocaleString('en-IN')}.00
                  </span>
                </div>
                <div className="flex justify-between gap-2 px-3.5 py-2.5">
                  <span className="font-semibold text-stone-600">{isEn ? 'Donor (Masked)' : 'दाता (गोपनीय)'}</span>
                  <span className="font-bold text-[#171D38]">{data.maskedDonorName || '—'}</span>
                </div>
                <div className="flex justify-between gap-2 px-3.5 py-2.5">
                  <span className="font-semibold text-stone-600">{isEn ? 'Seva Purpose' : 'सेवा उद्देश्य'}</span>
                  <span className="font-bold text-[#171D38] text-right">
                    {isEn ? data.purposeLabelEn : data.purposeLabelHi}
                  </span>
                </div>
                <div className="flex justify-between gap-2 px-3.5 py-2.5">
                  <span className="font-semibold text-stone-600">{isEn ? 'Payment Mode' : 'भुगतान माध्यम'}</span>
                  <span className="font-bold text-[#171D38]">{data.paymentMode}</span>
                </div>
                <div className="flex justify-between gap-2 px-3.5 py-2.5">
                  <span className="font-semibold text-stone-600">{isEn ? 'Verified On' : 'सत्यापन तिथि'}</span>
                  <span className="font-bold text-[#171D38] text-right">
                    {formatIstDateTime(data.verifiedAt || data.createdAt)}
                  </span>
                </div>
                {data.cinNumber && (
                  <div className="flex justify-between gap-2 px-3.5 py-2.5">
                    <span className="font-semibold text-stone-600">CIN</span>
                    <span className="font-mono font-bold text-[#171D38]">{data.cinNumber}</span>
                  </div>
                )}
              </div>

              <p className="mt-3 text-[11px] text-stone-500 text-center flex items-center justify-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                {isEn
                  ? 'Personal details (phone, email, PAN) are masked for donor privacy.'
                  : 'दाता की गोपनीयता हेतु मोबाइल, ईमेल व PAN छिपाए गए हैं।'}
              </p>
            </div>
          ) : isPending && data ? (
            <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-center">
              <Clock className="h-9 w-9 text-amber-600 mx-auto mb-2" />
              <p className="text-sm font-black text-amber-950">
                {isEn ? 'Pending Verification' : 'सत्यापन लंबित है'}
              </p>
              <p className="mt-1 text-xs text-amber-900 leading-relaxed">
                {isEn
                  ? 'This submission exists in our records and is awaiting confirmation by our accounts team.'
                  : 'यह विवरण हमारे रिकॉर्ड में प्राप्त हुआ है, पर अभी एडमिन द्वारा भुगतान की पुष्टि बाकी है।'}
              </p>
              <div className="mt-3 rounded-xl bg-white/80 border border-amber-200 px-3 py-2 text-xs text-left space-y-1">
                <div className="flex justify-between">
                  <span className="text-stone-500 font-semibold">{isEn ? 'Amount' : 'राशि'}:</span>
                  <span className="font-bold text-[#171D38]">
                    ₹{Math.round(Number(data.amountInr || 0)).toLocaleString('en-IN')}.00
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-semibold">{isEn ? 'Mode' : 'माध्यम'}:</span>
                  <span className="font-bold text-[#171D38]">{data.paymentMode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-semibold">{isEn ? 'Submitted' : 'तिथि'}:</span>
                  <span className="font-bold text-[#171D38]">{formatIstDateTime(data.createdAt)}</span>
                </div>
              </div>
            </div>
          ) : isRejected ? (
            <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-center">
              <ShieldX className="h-10 w-10 text-rose-600 mx-auto mb-2" />
              <p className="text-sm font-black text-rose-900">
                {isEn ? 'Receipt Not Verified' : 'रसीद सत्यापित नहीं है'}
              </p>
              <p className="mt-1 text-xs text-rose-800 leading-relaxed">
                {isEn
                  ? 'This payment reference was not confirmed or was rejected. Please contact the foundation with your UTR/receipt.'
                  : 'इस संदर्भ संख्या का भुगतान सत्यापित नहीं हुआ है या अस्वीकृत कर दिया गया है। कृपया अपने UTR के साथ संस्था से संपर्क करें।'}
              </p>
            </div>
          ) : isNotFound ? (
            <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-center">
              <ShieldX className="h-10 w-10 text-rose-600 mx-auto mb-2" />
              <p className="text-sm font-black text-rose-900">
                {isEn ? 'No Record Found' : 'कोई रिकॉर्ड नहीं मिला'}
              </p>
              <p className="mt-1 text-xs text-rose-800 leading-relaxed">
                {data?.error ||
                  (isEn
                    ? 'No verified donation matches this Reference ID. Do not trust unverified receipts.'
                    : 'इस संदर्भ संख्या से जुड़ा कोई सत्यापित दान हमारे रिकॉर्ड में नहीं मिला।')}
              </p>
            </div>
          ) : null}

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-[#171D38] py-2.5 text-sm font-bold text-[#F3DC9B] hover:bg-[#232B52]"
            >
              {isEn ? 'Continue to Deo Chhath Seva' : 'देव छठ सेवा ऐप खोलें'}
            </button>
            <div className="flex items-center justify-center gap-4 text-[11px] font-bold text-stone-600">
              <a
                href="https://nextgendevbhoomi.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#171D38]"
              >
                nextgendevbhoomi.org <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://seva.nextgendevbhoomi.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#C85518]"
              >
                seva.nextgendevbhoomi.org <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
