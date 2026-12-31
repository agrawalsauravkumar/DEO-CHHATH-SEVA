/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  HeartHandshake,
  Loader2,
  Lock,
  Mail,
  Maximize2,
  MessageCircle,
  Printer,
  QrCode,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { BrandFooter } from '../components/ChhathThemeComponents';
import { DeoChhathSevaLogo } from '../components/DeoChhathSevaLogo';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';
import { apiUrl } from '../services/apiUrl';
import {
  DEFAULT_DONATION_CONFIG,
  DonationConfig,
  FestivalConfig,
  isValidUpiId,
} from '../config/festivalConfig';
import {
  FESTIVAL_CONFIG_UPDATED_EVENT,
  FestivalConfigService,
} from '../services/FestivalConfigService';
import { printDonationReceipt } from '../utils/donationReceipt';
import { printDonationQrPoster } from '../utils/donationQrPoster';

const PRESET_AMOUNTS = [101, 251, 501, 1100, 2100] as const;

type PaymentTab = 'RAZORPAY' | 'QR_UPI';
type ManualMode = 'UPI' | 'BANK_TRANSFER' | 'CASH' | 'PLEDGE';

interface SevaCause {
  id: string;
  labelHi: string;
  labelEn: string;
  descHi: string;
  descEn: string;
  emoji: string;
}

const SEVA_CAUSES: readonly SevaCause[] = [
  {
    id: 'general',
    labelHi: 'सामान्य जनसेवा व व्यवस्था',
    labelEn: 'General Seva & Mela Support',
    descHi: 'संपूर्ण घाट व श्रद्धालु सहायता',
    descEn: 'Complete ghat & pilgrim care',
    emoji: '🙏',
  },
  {
    id: 'prasad',
    labelHi: 'निःशुल्क प्रसाद व सूप',
    labelEn: 'Free Prasad & Soop',
    descHi: 'ठेकुआ, कच्चा दूध व पूजा सहयोग',
    descEn: 'Thekua, raw milk & puja items',
    emoji: '🎋',
  },
  {
    id: 'water',
    labelHi: 'पेयजल व घाट स्वच्छता',
    labelEn: 'Clean Water & Sanitation',
    descHi: 'शुद्ध आरओ जल व स्वच्छ सरोवर',
    descEn: 'Safe drinking water & clean ghats',
    emoji: '💧',
  },
  {
    id: 'medical',
    labelHi: 'चिकित्सा व प्राथमिक उपचार',
    labelEn: 'Medical & First Aid Camp',
    descHi: 'दवाएँ, एम्बुलेंस व आपात सेवा',
    descEn: 'Medicines & rapid emergency aid',
    emoji: '🏥',
  },
  {
    id: 'shelter',
    labelHi: 'विश्राम व श्रद्धालु सहायता',
    labelEn: 'Shelter & Pilgrim Helpdesk',
    descHi: 'बुजुर्ग व परिवार मार्गदर्शन',
    descEn: 'Elderly & family guidance desk',
    emoji: '⛺',
  },
];

interface RazorpayConfig {
  razorpayEnabled: boolean;
  razorpayKeyId: string;
  mode: 'LIVE' | 'TEST' | 'NOT_CONFIGURED';
}

interface SubmissionConfirmation {
  referenceCode: string;
  amountInr: number;
  paymentMode: string;
  paymentId?: string;
  status: 'PENDING_VERIFICATION' | 'VERIFIED' | 'RECEIPT_SENT' | string;
  receiptEmailSent?: boolean;
  createdAt: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: Record<string, unknown>) => void) => void;
    };
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const DonationScreen: React.FC = () => {
  const { language, navigate } = useApp();
  const isEnglish = language === 'en';

  const [config, setConfig] = useState<FestivalConfig>(() => FestivalConfigService.getConfig());
  const [rzpConfig, setRzpConfig] = useState<RazorpayConfig>({
    razorpayEnabled: false,
    razorpayKeyId: '',
    mode: 'NOT_CONFIGURED',
  });
  const [activePaymentTab, setActivePaymentTab] = useState<PaymentTab>('RAZORPAY');
  const [selectedCause, setSelectedCause] = useState<string>('general');
  const [selectedAmount, setSelectedAmount] = useState<number>(501);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [donorName, setDonorName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [pan, setPan] = useState<string>('');
  const [wants80gReceipt, setWants80gReceipt] = useState<boolean>(false);
  const [manualMode, setManualMode] = useState<ManualMode>('UPI');
  const [utrRef, setUtrRef] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [confirmation, setConfirmation] = useState<SubmissionConfirmation | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [qrFailed, setQrFailed] = useState<boolean>(false);
  const [qrZoomOpen, setQrZoomOpen] = useState<boolean>(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string>('');

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    };
  }, [proofPreviewUrl]);

  const handleProofSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    const rawType = file.type.toLowerCase();
    const validMime = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(rawType);
    if (!validMime) {
      setSubmitError(
        isEnglish
          ? 'Please select a valid PNG, JPEG, or WebP screenshot.'
          : 'कृपया केवल PNG, JPEG या WebP भुगतान स्क्रीनशॉट चुनें।'
      );
      event.target.value = '';
      return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setSubmitError(
        isEnglish
          ? 'Screenshot size must be under 5 MB.'
          : 'स्क्रीनशॉट का आकार अधिकतम 5 MB से कम होना चाहिए।'
      );
      event.target.value = '';
      return;
    }
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    setProofFile(file);
    setProofPreviewUrl(URL.createObjectURL(file));
    setSubmitError('');
  };

  const clearProofFile = () => {
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    setProofFile(null);
    setProofPreviewUrl('');
  };

  useEffect(() => {
    if (!qrZoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [qrZoomOpen]);

  useEffect(() => {
    void FestivalConfigService.fetchPublicConfig().then((cfg) => setConfig(cfg));
    void apiRequest<RazorpayConfig>('/api/donations/payment-config')
      .then((res) => {
        if (res) setRzpConfig(res);
      })
      .catch(() => undefined);

    const onUpdate = (event: Event) => {
      const cfg = (event as CustomEvent<FestivalConfig>).detail;
      if (cfg) {
        setConfig(cfg);
        setQrFailed(false);
      }
    };
    window.addEventListener(FESTIVAL_CONFIG_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(FESTIVAL_CONFIG_UPDATED_EVENT, onUpdate);
  }, []);

  const donation: DonationConfig = {
    ...DEFAULT_DONATION_CONFIG,
    ...(config.donation || {}),
    payeeName: config.donation?.payeeName?.trim() || DEFAULT_DONATION_CONFIG.payeeName,
    qrImageUrl: config.donation?.qrImageUrl?.trim() || DEFAULT_DONATION_CONFIG.qrImageUrl,
    bankName: config.donation?.bankName?.trim() || DEFAULT_DONATION_CONFIG.bankName,
    accountHolder: config.donation?.accountHolder?.trim() || DEFAULT_DONATION_CONFIG.accountHolder,
    accountNumber: config.donation?.accountNumber?.trim() || DEFAULT_DONATION_CONFIG.accountNumber,
    ifscCode: config.donation?.ifscCode?.trim() || DEFAULT_DONATION_CONFIG.ifscCode,
    contactEmail: config.donation?.contactEmail?.trim() || DEFAULT_DONATION_CONFIG.contactEmail,
  };

  const hasValidUpi = isValidUpiId(donation.upiId);
  const hasBankDetails = Boolean(donation.accountNumber.trim() || donation.ifscCode.trim());
  const hasQr = Boolean(donation.qrImageUrl.trim()) && !qrFailed;
  const hasAnyQrOrBank = hasValidUpi || hasBankDetails || hasQr;

  const effectiveAmount = useMemo(() => {
    const parsed = Number(customAmount);
    if (customAmount.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      return Math.min(Math.round(parsed), 10000000);
    }
    return selectedAmount;
  }, [customAmount, selectedAmount]);

  const activeCause = SEVA_CAUSES.find((c) => c.id === selectedCause) || SEVA_CAUSES[0];

  const impactLabel = useMemo(() => {
    if (effectiveAmount >= 2100) {
      return isEnglish
        ? 'Supports a full day of free water, prasad & camp arrangements.'
        : 'पूरे दिन के निःशुल्क पेयजल, प्रसाद व शिविर सेवा में बड़ा योगदान।';
    }
    if (effectiveAmount >= 1100) {
      return isEnglish
        ? 'Helps fund essential first-aid & medical support at the ghats.'
        : 'घाट पर आवश्यक प्राथमिक उपचार व चिकित्सा शिविर सेवा में सहायक।';
    }
    if (effectiveAmount >= 501) {
      return isEnglish
        ? 'Contributes toward free Mahaprasad & clean drinking water.'
        : 'श्रद्धालुओं हेतु निःशुल्क महाप्रसाद व स्वच्छ पेयजल सेवा में सहयोग।';
    }
    if (effectiveAmount >= 251) {
      return isEnglish
        ? 'Supports raw milk, puja samagri & vrati helpdesk assistance.'
        : 'कच्चा दूध, सूप-दउरा व व्रती सहायता सेवा में सहभागी योगदान।';
    }
    return isEnglish
      ? 'Every selfless rupee brings comfort to visiting Chhath devotees.'
      : 'आपका हर छोटा-बड़ा निस्वार्थ सहयोग श्रद्धालुओं की सेवा को शक्ति देता है।';
  }, [effectiveAmount, isEnglish]);

  const upiDeepLink = useMemo(() => {
    if (!hasValidUpi) return '';
    const params = new URLSearchParams({
      pa: donation.upiId.trim(),
      pn: donation.payeeName || 'NEXTGEN DEVBHOOMI FOUNDATION',
      cu: 'INR',
      tn: `Deo Chhath Seva - ${activeCause.labelEn}`,
    });
    if (effectiveAmount > 0) params.set('am', String(effectiveAmount));
    return `upi://pay?${params.toString()}`;
  }, [activeCause.labelEn, donation.payeeName, donation.upiId, effectiveAmount, hasValidUpi]);

  const handleCopy = async (key: string, value: string) => {
    if (!value) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const el = document.createElement('textarea');
        el.value = value;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const normalizedPan = pan.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  const isPanFormatValid = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(normalizedPan);

  const validateFields = () => {
    const trimmedName = donorName.trim();
    const digits = phone.replace(/[^\d]/g, '');
    const normalizedPhone = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;

    if (trimmedName.length < 2) {
      return { ok: false as const, error: isEnglish ? 'Please enter your full name.' : 'कृपया अपना पूरा नाम दर्ज करें।' };
    }
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      return {
        ok: false as const,
        error: isEnglish
          ? 'Please enter a valid 10-digit Indian mobile number.'
          : 'कृपया वैध 10-अंकों का मोबाइल नंबर दर्ज करें।',
      };
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return {
        ok: false as const,
        error: isEnglish
          ? 'Please enter a valid email address (required to send your PDF receipt).'
          : 'रसीद भेजने के लिए कृपया वैध ईमेल पता दर्ज करें (अनिवार्य)।',
      };
    }
    if (wants80gReceipt && !normalizedPan) {
      return {
        ok: false as const,
        error: isEnglish
          ? 'PAN number is mandatory for an 80G receipt (e.g. ABCDE1234F).'
          : '80G रसीद के लिए PAN नंबर दर्ज करना अनिवार्य है (जैसे: ABCDE1234F)।',
      };
    }
    if (normalizedPan && !isPanFormatValid) {
      return {
        ok: false as const,
        error: isEnglish
          ? 'Please enter a valid 10-character PAN number (e.g. ABCDE1234F).'
          : 'कृपया वैध 10-अक्षर PAN नंबर दर्ज करें (जैसे: ABCDE1234F)।',
      };
    }
    if (effectiveAmount < 1) {
      return { ok: false as const, error: isEnglish ? 'Please enter a valid amount.' : 'कृपया वैध राशि चुनें या लिखें।' };
    }
    return {
      ok: true as const,
      payload: {
        donorName: trimmedName,
        phone: normalizedPhone,
        email: email.trim() || undefined,
        city: city.trim() || undefined,
        pan: normalizedPan || undefined,
        wants80gReceipt,
        amountInr: effectiveAmount,
        purpose: selectedCause,
        message: message.trim() || undefined,
      },
    };
  };

  const handleRazorpayPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const check = validateFields();
    if (!check.ok) {
      setSubmitError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      const sdkLoaded = await loadRazorpayCheckoutScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error(
          isEnglish
            ? 'Could not load Razorpay Checkout. Please check internet or use QR / UPI tab.'
            : 'Razorpay पेमेंट स्क्रीन लोड नहीं हो सकी। कृपया इंटरनेट जाँचें या QR / UPI विकल्प चुनें।'
        );
      }

      const orderRes = await apiRequest<{
        success: boolean;
        keyId: string;
        orderId: string;
        amountPaise: number;
        currency: string;
        referenceCode: string;
        amountInr: number;
      }>('/api/donations/razorpay/order', {
        method: 'POST',
        body: JSON.stringify(check.payload),
      });

      const rzp = new window.Razorpay({
        key: orderRes.keyId,
        amount: orderRes.amountPaise,
        currency: orderRes.currency || 'INR',
        name: donation.payeeName || 'NEXTGEN DEVBHOOMI FOUNDATION',
        description: `DEO CHHATH SEVA — ${isEnglish ? activeCause.labelEn : activeCause.labelHi}`,
        order_id: orderRes.orderId,
        prefill: {
          name: check.payload.donorName,
          email: check.payload.email || '',
          contact: check.payload.phone,
        },
        notes: {
          referenceCode: orderRes.referenceCode,
          purpose: selectedCause,
        },
        theme: {
          color: '#C85518',
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
        handler: async (response: Record<string, unknown>) => {
          try {
            const verifyRes = await apiRequest<{
              success: boolean;
              referenceCode: string;
              amountInr: number;
              paymentId: string;
              status: string;
              receiptEmailSent?: boolean;
              createdAt: string;
            }>('/api/donations/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                referenceCode: orderRes.referenceCode,
                razorpayOrderId: String(response.razorpay_order_id || ''),
                razorpayPaymentId: String(response.razorpay_payment_id || ''),
                razorpaySignature: String(response.razorpay_signature || ''),
              }),
            });
            setConfirmation({
              referenceCode: verifyRes.referenceCode,
              amountInr: verifyRes.amountInr,
              paymentMode: 'RAZORPAY',
              paymentId: verifyRes.paymentId,
              status: verifyRes.status,
              receiptEmailSent: Boolean(verifyRes.receiptEmailSent),
              createdAt: verifyRes.createdAt,
            });
          } catch (verifyErr) {
            setSubmitError(
              verifyErr instanceof Error
                ? verifyErr.message
                : isEnglish
                  ? 'Payment received but verification failed. Please save your Reference ID.'
                  : 'भुगतान सत्यापन पूरा नहीं हुआ। कृपया संदर्भ क्रमांक सुरक्षित रखें और संस्था से संपर्क करें।'
            );
          } finally {
            setSubmitting(false);
          }
        },
      });

      rzp.on('payment.failed', () => {
        setSubmitError(
          isEnglish
            ? 'Online payment failed or was cancelled. You can retry or use QR / UPI.'
            : 'ऑनलाइन भुगतान पूरा नहीं हुआ। आप पुनः प्रयास कर सकते हैं या QR / UPI विकल्प चुनें।'
        );
        setSubmitting(false);
      });

      rzp.open();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : isEnglish
            ? 'Could not initiate online payment.'
            : 'ऑनलाइन भुगतान प्रारंभ नहीं हो सका।'
      );
      setSubmitting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const check = validateFields();
    if (!check.ok) {
      setSubmitError(check.error);
      return;
    }

    const modeToSend: ManualMode = hasAnyQrOrBank ? manualMode : 'PLEDGE';
    const normalizedUtr = utrRef.trim().replace(/\s+/g, '').slice(0, 80);
    if (modeToSend === 'UPI' || modeToSend === 'BANK_TRANSFER') {
      if (!normalizedUtr || !/^[A-Za-z0-9-]{8,40}$/.test(normalizedUtr)) {
        setSubmitError(
          isEnglish
            ? 'Please enter your valid UTR / Transaction Reference ID (min 8–12 characters) from your PhonePe/GPay/Bank receipt before submitting.'
            : 'कृपया सबमिट करने से पहले अपने PhonePe / GPay / बैंक रसीद का वैध UTR / ट्रांज़ैक्शन नंबर (कम से कम 8–12 अंक/अक्षर) दर्ज करें।'
        );
        return;
      }
      if (!proofFile) {
        setSubmitError(
          isEnglish
            ? 'Please upload your payment screenshot (required for QR / UPI & Bank Transfer).'
            : 'QR / UPI या बैंक ट्रांसफर की पुष्टि के लिए भुगतान स्क्रीनशॉट अपलोड करना अनिवार्य है।'
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      let proofToken: string | undefined;
      if (proofFile && (modeToSend === 'UPI' || modeToSend === 'BANK_TRANSFER')) {
        const mime = proofFile.type.toLowerCase() === 'image/jpg' ? 'image/jpeg' : proofFile.type.toLowerCase();
        const uploadRes = await fetch(apiUrl('/api/donations/proof-upload'), {
          method: 'POST',
          headers: { 'Content-Type': mime || 'image/jpeg' },
          body: proofFile,
        });
        const uploadData = (await uploadRes.json().catch(() => null)) as {
          proofToken?: string;
          error?: string;
        } | null;
        if (!uploadRes.ok || !uploadData?.proofToken) {
          throw new Error(
            uploadData?.error ||
              (isEnglish
                ? 'Could not upload payment screenshot. Please try a smaller PNG/JPEG image.'
                : 'भुगतान स्क्रीनशॉट अपलोड नहीं हो सका। कृपया सही PNG/JPEG चित्र चुनें।')
          );
        }
        proofToken = uploadData.proofToken;
      }

      const res = await apiRequest<SubmissionConfirmation & { success: boolean }>('/api/donations', {
        method: 'POST',
        body: JSON.stringify({
          ...check.payload,
          paymentMode: modeToSend,
          utrReference: normalizedUtr || undefined,
          proofToken,
        }),
      });
      clearProofFile();
      setConfirmation({
        referenceCode: res.referenceCode,
        amountInr: res.amountInr,
        paymentMode: res.paymentMode,
        status: res.status,
        createdAt: res.createdAt,
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : isEnglish
            ? 'Could not save donation details.'
            : 'दान विवरण सहेजा नहीं जा सका। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const receiptSubject = encodeURIComponent(
    `Donation Receipt - DEO CHHATH SEVA${confirmation ? ` (${confirmation.referenceCode})` : ''}`
  );
  const receiptBodyText = isEnglish
    ? `Namaste NEXTGEN DEVBHOOMI FOUNDATION,\n\nSeva contribution details:\nReference ID: ${confirmation?.referenceCode || '-'}\nDonor Name: ${donorName.trim() || '-'}\nMobile: ${phone.trim() || '-'}\nAmount: INR ${confirmation?.amountInr || effectiveAmount}\nPurpose: ${activeCause.labelEn}\nMode: ${confirmation?.paymentMode || manualMode}\nPayment/UTR Ref: ${confirmation?.paymentId || utrRef.trim() || 'Pending'}\nStatus: ${confirmation?.status || 'PENDING_VERIFICATION'}`
    : `नमस्ते NEXTGEN DEVBHOOMI FOUNDATION,\n\nसेवा सहयोग विवरण:\nसंदर्भ क्रमांक: ${confirmation?.referenceCode || '-'}\nदाता का नाम: ${donorName.trim() || '-'}\nमोबाइल: ${phone.trim() || '-'}\nराशि: ₹${confirmation?.amountInr || effectiveAmount}\nउद्देश्य: ${activeCause.labelHi}\nमाध्यम: ${confirmation?.paymentMode || manualMode}\nभुगतान/UTR: ${confirmation?.paymentId || utrRef.trim() || 'लंबित'}\nस्थिति: ${confirmation?.status === 'VERIFIED' ? 'सत्यापित' : 'सत्यापन लंबित'}`;

  const mailtoUrl = `mailto:${donation.contactEmail || 'nextgendevbhoomi@gmail.com'}?subject=${receiptSubject}&body=${encodeURIComponent(receiptBodyText)}`;
  const cleanWaPhone = donation.contactPhone.replace(/[^0-9]/g, '');
  const whatsappUrl =
    cleanWaPhone.length >= 10
      ? `https://wa.me/${cleanWaPhone.length === 10 ? `91${cleanWaPhone}` : cleanWaPhone}?text=${encodeURIComponent(receiptBodyText)}`
      : '';

  const isVerifiedReceipt =
    confirmation?.status === 'VERIFIED' || confirmation?.status === 'RECEIPT_SENT';

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] pb-[calc(10rem+env(safe-area-inset-bottom))]">
      <TopBar title={isEnglish ? 'Seva Sahyog & Donation' : 'सेवा सहयोग एवं दान'} showBack />

      <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
        {/* ======================== 1. PREMIUM HERITAGE HERO ======================== */}
        <section
          style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
          className="relative overflow-hidden rounded-[2rem] border p-5 sm:p-8 text-[#FFFDF9] shadow-[0_18px_48px_rgba(23,29,56,0.28)]"
        >
          {/* Ambient golden sunrise glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(231,194,102,0.34),transparent_68%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(200,85,24,0.25),transparent_70%)]"
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3.5 flex-1">
              <div className="rounded-2xl bg-white p-1.5 border border-[#E7C266]/70 shadow-md shrink-0">
                <DeoChhathSevaLogo size={56} className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7C266]/55 bg-white/10 px-3 py-0.5 text-[10px] sm:text-[11px] font-bold tracking-wider text-[#F3DC9B]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>NEXTGEN DEVBHOOMI FOUNDATION</span>
                </span>
                <h1 className="text-xl sm:text-[1.7rem] font-bold leading-snug text-white">
                  {isEnglish
                    ? 'Offer Your Seva Sahyog for Deo Chhath'
                    : 'देव छठ महापर्व की निःशुल्क जनसेवा में सहभागी बनें'}
                </h1>
              </div>
            </div>
          </div>

          <p className="relative z-10 mt-3 text-xs sm:text-sm text-[#FAF4EA]/90 leading-relaxed max-w-2xl">
            {isEnglish
              ? 'Every contribution directly supports free Mahaprasad, clean drinking water, medical camps, and ghat assistance for lakhs of devotees visiting Deo Surya Mandir.'
              : 'आपका पावन स्वैच्छिक सहयोग देव सूर्य मंदिर व सूर्य कुंड आने वाले लाखों श्रद्धालुओं के लिए निःशुल्क महाप्रसाद, स्वच्छ पेयजल, चिकित्सा शिविर और घाट सहायता में समर्पित है।'}
          </p>

          <div className="relative z-10 mt-4 grid grid-cols-3 gap-2 text-center text-[10px] sm:text-xs">
            <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xs px-2 py-2.5">
              <ShieldCheck className="mx-auto h-4 w-4 text-[#F3DC9B] mb-1" aria-hidden="true" />
              <span className="font-bold text-white block leading-tight">
                {isEnglish ? '100% Voluntary' : '100% स्वैच्छिक'}
              </span>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xs px-2 py-2.5">
              <Lock className="mx-auto h-4 w-4 text-[#F3DC9B] mb-1" aria-hidden="true" />
              <span className="font-bold text-white block leading-tight">
                {isEnglish ? 'Secure Checkout' : 'सुरक्षित भुगतान'}
              </span>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xs px-2 py-2.5">
              <CheckCircle2 className="mx-auto h-4 w-4 text-[#F3DC9B] mb-1" aria-hidden="true" />
              <span className="font-bold text-white block leading-tight">
                {isEnglish ? 'Official Receipt' : 'संदर्भ रसीद'}
              </span>
            </div>
          </div>
        </section>

        {!donation.enabled ? (
          <section className="rounded-3xl border border-stone-300 bg-white p-8 text-center shadow-sm space-y-3">
            <AlertCircle className="mx-auto h-10 w-10 text-amber-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-stone-900">
              {isEnglish ? 'Donations Are Currently Paused' : 'दान संग्रह वर्तमान में बंद है'}
            </h2>
            <p className="text-sm text-stone-600">
              {isEnglish
                ? 'Online donation collection is currently paused by the foundation admin.'
                : 'संस्था व्यवस्थापक द्वारा अभी ऑनलाइन दान संग्रह बंद रखा गया है।'}
            </p>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="min-h-11 rounded-2xl border border-stone-300 bg-stone-50 px-6 text-sm font-bold text-stone-800 hover:bg-stone-100"
            >
              {isEnglish ? 'Back to Home' : 'होम पर वापस जाएँ'}
            </button>
          </section>
        ) : confirmation ? (
          /* ======================== CONFIRMATION RECEIPT CARD ======================== */
          <section className="rounded-[2rem] border-2 border-[#E7C266] bg-white p-6 sm:p-8 shadow-lg space-y-5 text-center">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full shadow-inner ${
                isVerifiedReceipt ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}
            >
              {isVerifiedReceipt ? (
                <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
              ) : (
                <Sparkles className="h-8 w-8" aria-hidden="true" />
              )}
            </div>

            <div className="space-y-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold border ${
                  isVerifiedReceipt
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-amber-50 text-amber-900 border-amber-300'
                }`}
              >
                {isVerifiedReceipt
                  ? isEnglish ? 'PAYMENT VERIFIED' : 'भुगतान सत्यापित'
                  : isEnglish ? 'PENDING VERIFICATION' : 'सत्यापन लंबित'}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
                {isEnglish ? 'Thank You for Your Seva!' : 'आपकी सेवा व सहयोग हेतु हार्दिक धन्यवाद!'}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto">
                {isVerifiedReceipt
                  ? isEnglish
                    ? 'Your Razorpay payment has been cryptographically verified and recorded.'
                    : 'आपका ऑनलाइन Razorpay भुगतान सुरक्षित रूप से सत्यापित व दर्ज हो गया है।'
                  : isEnglish
                    ? 'Your donor record is saved securely. The foundation will verify and issue the official receipt.'
                    : 'आपका दान विवरण सुरक्षित रूप से दर्ज हो गया है। सत्यापन उपरांत आधिकारिक रसीद जारी होगी।'}
              </p>
            </div>

            <div className="rounded-3xl bg-[var(--theme-canvas)] border border-[#E7C266]/70 p-5 text-left text-xs sm:text-sm space-y-2.5 max-w-md mx-auto">
              <div className="flex justify-between gap-2 border-b border-stone-200 pb-2">
                <span className="text-stone-500 font-bold">{isEnglish ? 'Reference ID' : 'संदर्भ क्रमांक'}</span>
                <span className="font-mono font-bold text-stone-900">{confirmation.referenceCode}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 font-bold">{isEnglish ? 'Donor' : 'दाता नाम'}</span>
                <span className="font-bold text-stone-900 text-right">{donorName || '-'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 font-bold">{isEnglish ? 'Amount' : 'सहयोग राशि'}</span>
                <span className="font-bold text-emerald-800 text-base">
                  ₹{confirmation.amountInr.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 font-bold">{isEnglish ? 'Purpose' : 'उद्देश्य'}</span>
                <span className="font-bold text-stone-900 text-right">
                  {isEnglish ? activeCause.labelEn : activeCause.labelHi}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500 font-bold">{isEnglish ? 'Payment Mode' : 'माध्यम'}</span>
                <span className="font-bold text-stone-900">{confirmation.paymentMode}</span>
              </div>
              {confirmation.paymentId && (
                <div className="flex justify-between gap-2">
                  <span className="text-stone-500 font-bold">Payment ID</span>
                  <span className="font-mono text-xs font-bold text-stone-800 break-all">
                    {confirmation.paymentId}
                  </span>
                </div>
              )}
            </div>

            {isVerifiedReceipt && confirmation.receiptEmailSent && (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-center text-xs font-bold text-emerald-900 max-w-md mx-auto flex items-center justify-center gap-2">
                <Mail className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>
                  {isEnglish
                    ? `Official PDF receipt has been emailed to ${email.trim()}!`
                    : `आधिकारिक PDF रसीद आपके ईमेल ${email.trim()} पर भेज दी गई है!`}
                </span>
              </div>
            )}

            {!isVerifiedReceipt && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-left text-xs text-amber-950 max-w-md mx-auto flex items-start gap-2.5 leading-relaxed">
                <Clock className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {isEnglish
                    ? 'No official receipt PDF is issued yet. Once the foundation verifies your UTR / bank credit in the Admin Panel, your verified 1-page official PDF receipt will be issued.'
                    : 'अभी आधिकारिक PDF रसीद जारी नहीं हुई है। संस्था द्वारा आपके UTR / बैंक स्टेटमेंट के मिलान व सत्यापन के बाद ही पक्की आधिकारिक 1-पेज PDF रसीद जारी की जाएगी।'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              {isVerifiedReceipt && (
                <button
                  type="button"
                  onClick={() =>
                    printDonationReceipt({
                      referenceCode: confirmation.referenceCode,
                      donorName: donorName.trim() || '-',
                      phone: phone.trim(),
                      email: email.trim() || undefined,
                      city: city.trim() || undefined,
                      pan: pan.trim().toUpperCase() || undefined,
                      amountInr: confirmation.amountInr,
                      purposeLabelHi: activeCause.labelHi,
                      purposeLabelEn: activeCause.labelEn,
                      paymentMode: confirmation.paymentMode,
                      paymentId: confirmation.paymentId,
                      utrReference: utrRef.trim() || undefined,
                      message: message.trim() || undefined,
                      status: confirmation.status,
                      createdAt: confirmation.createdAt,
                      organizationName: donation.payeeName || 'NEXTGEN DEVBHOOMI FOUNDATION',
                      contactEmail: donation.contactEmail,
                      contactPhone: donation.contactPhone,
                      bankAccountSummary: hasBankDetails
                        ? `Account Name: ${donation.accountHolder || donation.payeeName || 'NEXTGEN DEVBHOOMI FOUNDATION'} • ${donation.bankName || 'Bank'} • A/C: ${donation.accountNumber} • IFSC: ${donation.ifscCode}`
                        : undefined,
                      cinNumber: donation.cinNumber || undefined,
                      registeredAddress: donation.registeredAddress || undefined,
                      signatoryName: donation.signatoryName || undefined,
                      signatoryTitle: donation.signatoryTitle || undefined,
                      noteHi: donation.taxBenefitNoteHi,
                      noteEn: donation.taxBenefitNoteEn,
                      reg80gNumber: donation.reg80gNumber || undefined,
                    })
                  }
                  style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl border px-4 text-xs sm:text-sm font-bold text-[#F3DC9B] shadow-md hover:brightness-110 transition-all"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>{isEnglish ? 'Download / Print PDF (1 Page)' : 'आधिकारिक PDF रसीद (1 पेज)'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleCopy('ref', confirmation.referenceCode)}
                className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-[#E7C266] bg-amber-50 hover:bg-amber-100 px-4 text-xs sm:text-sm font-bold text-amber-950 transition-colors"
              >
                {copiedKey === 'ref' ? (
                  <><Check className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {isEnglish ? 'Ref Copied' : 'ID कॉपी हो गई'}</>
                ) : (
                  <><Copy className="h-4 w-4" aria-hidden="true" /> {isEnglish ? 'Copy Ref ID' : 'संदर्भ ID कॉपी करें'}</>
                )}
              </button>
              <a
                href={mailtoUrl}
                className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-[var(--theme-primary)] px-4 text-xs sm:text-sm font-bold text-white"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>{isEnglish ? 'Email Copy' : 'ईमेल कॉपी'}</span>
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-emerald-700 px-4 text-xs sm:text-sm font-bold text-white"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{isEnglish ? 'WhatsApp' : 'WhatsApp'}</span>
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setUtrRef('');
                setMessage('');
                setWants80gReceipt(false);
                setSubmitError('');
              }}
              className="text-xs font-bold text-[var(--theme-secondary)] underline underline-offset-4"
            >
              {isEnglish ? 'Make another contribution' : 'एक और सेवा सहयोग दर्ज करें'}
            </button>
          </section>
        ) : (
          <>
            {/* ======================== 2. SEVA CAUSE & AMOUNT ======================== */}
            <section className="rounded-[1.75rem] border border-[#E7C266]/60 bg-white p-5 sm:p-6 shadow-sm space-y-5">
              {/* Cause Grid */}
              <div className="space-y-2.5">
                <h2 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--theme-primary)] text-[11px] font-bold text-white">1</span>
                  <span>{isEnglish ? 'Choose Your Seva Cause' : 'सेवा का उद्देश्य चुनें'}</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SEVA_CAUSES.map((cause) => {
                    const active = cause.id === selectedCause;
                    return (
                      <button
                        key={cause.id}
                        type="button"
                        onClick={() => setSelectedCause(cause.id)}
                        className={`flex items-start gap-3 rounded-2xl border-2 p-3 text-left transition-all ${
                          active
                            ? 'border-[var(--theme-secondary)] bg-[var(--theme-canvas)] shadow-xs ring-1 ring-[#E7C266]/60'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <span className="text-xl leading-none mt-0.5" aria-hidden="true">{cause.emoji}</span>
                        <span className="min-w-0">
                          <span className="block text-xs sm:text-sm font-bold text-stone-900 leading-snug">
                            {isEnglish ? cause.labelEn : cause.labelHi}
                          </span>
                          <span className="block text-[11px] text-stone-500 mt-0.5">
                            {isEnglish ? cause.descEn : cause.descHi}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Amount Selection */}
              <div className="space-y-3 border-t border-stone-100 pt-5">
                <h2 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--theme-primary)] text-[11px] font-bold text-white">2</span>
                  <span>{isEnglish ? 'Select Seva Amount (INR)' : 'सहयोग राशि चुनें (₹)'}</span>
                </h2>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PRESET_AMOUNTS.map((amt) => {
                    const active = customAmount.trim() === '' && selectedAmount === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setSelectedAmount(amt);
                          setCustomAmount('');
                        }}
                        className={`min-h-12 rounded-2xl border-2 px-2 text-sm font-bold transition-all ${
                          active
                            ? 'border-[var(--theme-secondary)] bg-[var(--theme-secondary)] text-white shadow-md scale-[1.02]'
                            : 'border-stone-200 bg-stone-50 text-stone-900 hover:border-[#E7C266]'
                        }`}
                      >
                        ₹{amt.toLocaleString('en-IN')}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <div className="relative sm:w-52">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-stone-500">₹</span>
                    <input
                      type="number"
                      min={1}
                      max={10000000}
                      inputMode="numeric"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      placeholder={isEnglish ? 'Custom amount' : 'अन्य राशि लिखें'}
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 pl-8 pr-3.5 py-2.5 text-sm font-bold text-stone-900 focus:border-[var(--theme-secondary)] focus:outline-none"
                    />
                  </div>
                  <div className="flex-1 rounded-xl bg-amber-50/80 border border-amber-200 px-3.5 py-2 text-[11px] sm:text-xs font-medium text-amber-950 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                    <span>{impactLabel}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* ======================== 3. PREMIUM 2-MODE PAYMENT SWITCHER ======================== */}
            <section className="rounded-[1.75rem] border border-[#E7C266]/70 bg-white p-5 sm:p-6 shadow-md space-y-5">
              <div className="space-y-2.5">
                <h2 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--theme-primary)] text-[11px] font-bold text-white">3</span>
                  <span>{isEnglish ? 'Choose Payment Method' : 'भुगतान का माध्यम चुनें'}</span>
                </h2>

                {/* Segmented Pill Tabs */}
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-stone-100 p-1.5 border border-stone-200">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePaymentTab('RAZORPAY');
                      setSubmitError('');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs sm:text-sm font-bold transition-all ${
                      activePaymentTab === 'RAZORPAY'
                        ? 'bg-white text-stone-950 shadow-sm border border-[#E7C266]/80'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <Zap className={`h-4 w-4 ${activePaymentTab === 'RAZORPAY' ? 'text-[var(--theme-secondary)]' : ''}`} aria-hidden="true" />
                    <span>{isEnglish ? 'Online (Razorpay)' : 'ऑनलाइन (Razorpay)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActivePaymentTab('QR_UPI');
                      setSubmitError('');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs sm:text-sm font-bold transition-all ${
                      activePaymentTab === 'QR_UPI'
                        ? 'bg-white text-stone-950 shadow-sm border border-[#E7C266]/80'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <QrCode className={`h-4 w-4 ${activePaymentTab === 'QR_UPI' ? 'text-[var(--theme-secondary)]' : ''}`} aria-hidden="true" />
                    <span>{isEnglish ? 'QR Code / UPI' : 'QR कोड / UPI'}</span>
                  </button>
                </div>
              </div>

              {/* ---------------- TAB A: RAZORPAY ONLINE ---------------- */}
              {activePaymentTab === 'RAZORPAY' && (
                <form onSubmit={(e) => void handleRazorpayPay(e)} className="space-y-4">
                  <div className="rounded-2xl border border-stone-200 bg-gradient-to-br from-[var(--theme-canvas)] to-[var(--chhath-card-bg)] p-4 space-y-2.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                        <CreditCard className="h-5 w-5 text-[var(--theme-secondary)]" aria-hidden="true" />
                        <span>{isEnglish ? 'Instant Online Payment via Razorpay' : 'Razorpay द्वारा सुरक्षित ऑनलाइन भुगतान'}</span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          rzpConfig.razorpayEnabled
                            ? rzpConfig.mode === 'LIVE'
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : 'bg-sky-100 text-sky-900 border-sky-300'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                      >
                        {rzpConfig.razorpayEnabled
                          ? rzpConfig.mode === 'LIVE' ? '● LIVE' : '● TEST MODE'
                          : isEnglish ? 'API KEYS PENDING' : 'API KEY लंबित'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-stone-600">
                      <span className="rounded-lg border border-stone-200 bg-white px-2.5 py-1">UPI</span>
                      <span className="rounded-lg border border-stone-200 bg-white px-2.5 py-1">GPay / PhonePe</span>
                      <span className="rounded-lg border border-stone-200 bg-white px-2.5 py-1">Debit / Credit Card</span>
                      <span className="rounded-lg border border-stone-200 bg-white px-2.5 py-1">NetBanking</span>
                      <span className="rounded-lg border border-stone-200 bg-white px-2.5 py-1">Wallets</span>
                    </div>

                    {!rzpConfig.razorpayEnabled && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] sm:text-xs text-amber-950 leading-relaxed flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
                        <span>
                          {isEnglish
                            ? 'Online card/UPI checkout is temporarily unavailable. Please use the "QR Code / UPI" or Bank Transfer tab to support our seva.'
                            : 'ऑनलाइन पेमेंट सेवा अभी अस्थायी रूप से उपलब्ध नहीं है। तब तक कृपया "QR कोड / UPI" या बैंक ट्रांसफर टैब का उपयोग करें।'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Donor Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                    <div>
                      <label className="font-bold text-stone-700 block mb-1">
                        {isEnglish ? 'Full Name *' : 'पूरा नाम *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder={isEnglish ? 'Enter full name' : 'अपना पूरा नाम लिखें'}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-stone-700 block mb-1">
                        {isEnglish ? 'Mobile Number (10 digits) *' : 'मोबाइल नंबर (10 अंक) *'}
                      </label>
                      <input
                        type="tel"
                        required
                        inputMode="numeric"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="98XXXXXXXX"
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-stone-700 block mb-1">
                        {isEnglish ? 'Email (required for receipt) *' : 'ईमेल (रसीद हेतु अनिवार्य) *'}
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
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
                        placeholder={isEnglish ? 'e.g. Deo, Aurangabad' : 'जैसे: देव, औरंगाबाद'}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                          wants80gReceipt
                            ? 'border-amber-400 bg-amber-50/90'
                            : 'border-stone-200 bg-stone-50 hover:bg-stone-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={wants80gReceipt}
                          onChange={(e) => {
                            setWants80gReceipt(e.target.checked);
                            setSubmitError('');
                          }}
                          className="mt-0.5 h-4 w-4 accent-[#C85518] shrink-0"
                        />
                        <span className="space-y-0.5">
                          <span className="block text-xs sm:text-sm font-bold text-stone-900">
                            {isEnglish
                              ? 'I need an 80G tax-exemption receipt (PAN required)'
                              : 'मुझे 80G टैक्स-छूट रसीद चाहिए (PAN अनिवार्य होगा)'}
                          </span>
                          <span className="block text-[11px] text-stone-600">
                            {donation.reg80gNumber
                              ? isEnglish
                                ? `80G Reg.: ${donation.reg80gNumber} (subject to Income Tax rules & eligibility).`
                                : `80G पंजीकरण: ${donation.reg80gNumber} (आयकर नियमों एवं पात्रता के अधीन)`
                              : isEnglish
                                ? 'Leave unchecked for a standard seva receipt. Check this box to provide your mandatory PAN number.'
                                : 'सामान्य रसीद के लिए इसे खाली छोड़ दें। 80G रसीद के लिए इसे चुनकर PAN नंबर भरना अनिवार्य है।'}
                          </span>
                        </span>
                      </label>
                    </div>
                    <div>
                      <label className="font-bold text-stone-700 block mb-1">
                        {wants80gReceipt
                          ? isEnglish ? 'PAN Number (Required for 80G) *' : 'PAN नंबर (80G रसीद हेतु अनिवार्य) *'
                          : isEnglish ? 'PAN Number (optional)' : 'PAN नंबर (वैकल्पिक)'}
                      </label>
                      <input
                        type="text"
                        maxLength={10}
                        required={wants80gReceipt}
                        value={pan}
                        onChange={(e) => {
                          setPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10));
                          setSubmitError('');
                        }}
                        placeholder="ABCDE1234F"
                        aria-invalid={wants80gReceipt && !isPanFormatValid}
                        className={`w-full rounded-xl border px-3.5 py-2.5 font-mono uppercase font-medium text-stone-900 ${
                          wants80gReceipt
                            ? isPanFormatValid
                              ? 'border-emerald-500 bg-emerald-50/40'
                              : 'border-amber-500 bg-amber-50/50 ring-1 ring-amber-400/50'
                            : 'border-stone-300 bg-stone-50'
                        }`}
                      />
                      {wants80gReceipt && (
                        <p
                          className={`mt-1 text-[11px] font-bold ${
                            isPanFormatValid ? 'text-emerald-700' : 'text-amber-800'
                          }`}
                        >
                          {isPanFormatValid
                            ? isEnglish ? '✓ Valid PAN format' : '✓ वैध PAN फ़ॉर्मेट'
                            : isEnglish
                              ? 'Enter valid 10-character PAN (e.g. ABCDE1234F)'
                              : 'वैध 10-अक्षर PAN दर्ज करें (जैसे: ABCDE1234F)'}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="font-bold text-stone-700 block mb-1">
                        {isEnglish ? 'Note / Sankalp (optional)' : 'संदेश / संकल्प (वैकल्पिक)'}
                      </label>
                      <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={isEnglish ? 'Optional dedication' : 'वैकल्पिक संदेश'}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                    </div>
                  </div>

                  {submitError && (
                    <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-800 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {rzpConfig.razorpayEnabled ? (
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
                      className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl border px-5 text-sm sm:text-base font-bold text-[#FFFDF9] shadow-[0_10px_28px_rgba(23,29,56,0.28)] transition-all hover:brightness-110 disabled:opacity-60"
                    >
                      {submitting ? (
                        <><Loader2 className="h-5 w-5 animate-spin" /> {isEnglish ? 'Opening Secure Checkout…' : 'सुरक्षित भुगतान खुल रहा है…'}</>
                      ) : (
                        <><Lock className="h-4 w-4 text-[#F3DC9B]" /> {isEnglish ? `Pay ₹${effectiveAmount.toLocaleString('en-IN')} Securely` : `₹${effectiveAmount.toLocaleString('en-IN')} सुरक्षित भुगतान करें`}</>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActivePaymentTab('QR_UPI')}
                      style={{ background: 'var(--theme-secondary)' }}
                      className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold text-white shadow-md hover:brightness-110 transition-all"
                    >
                      <QrCode className="h-5 w-5" aria-hidden="true" />
                      <span>{isEnglish ? 'Continue with QR Code / UPI Tab' : 'QR कोड / UPI से सहयोग करें →'}</span>
                    </button>
                  )}
                </form>
              )}

              {/* ---------------- TAB B: QR CODE / DIRECT UPI / BANK ---------------- */}
              {activePaymentTab === 'QR_UPI' && (
                <div className="space-y-5">
                  {/* Auto-Verification Tip when Razorpay is Live */}
                  {rzpConfig.razorpayEnabled && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-emerald-300/80 bg-emerald-50/90 px-4 py-3 text-xs text-emerald-950">
                      <div className="flex items-start gap-2">
                        <Zap className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong>{isEnglish ? 'Want instant verified PDF receipt?' : 'तुरंत ऑटो-वेरिफ़ाई व पक्की PDF रसीद चाहिए?'}</strong>{' '}
                          {isEnglish
                            ? 'Use Online (Razorpay) — it also supports PhonePe, GPay & UPI QR with automatic tracking.'
                            : 'ऑनलाइन (Razorpay) चुनें — वहाँ भी PhonePe / GPay / UPI QR उपलब्ध है और पेमेंट तुरंत वेरिफ़ाई होता है।'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActivePaymentTab('RAZORPAY')}
                        className="shrink-0 cursor-pointer rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white transition-colors"
                      >
                        {isEnglish ? 'Switch to Instant Pay' : 'तुरंत ऑटो पे चुनें'}
                      </button>
                    </div>
                  )}

                  {/* Premium QR Showcase Pedestal */}
                  <div className="rounded-3xl border border-[#E7C266]/70 bg-gradient-to-b from-[var(--theme-canvas)] to-[var(--chhath-card-bg)] p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
                    <div
                      className="relative shrink-0 rounded-2xl bg-white p-3.5 shadow-[0_10px_30px_rgba(23,29,56,0.12)] border border-stone-200 flex flex-col items-center gap-2"
                      data-theme-preserve-light="true"
                    >
                      {/* Decorative golden corners */}
                      <span aria-hidden="true" className="absolute top-1.5 left-1.5 h-3.5 w-3.5 border-t-2 border-l-2 border-[#C85518] rounded-tl-md" />
                      <span aria-hidden="true" className="absolute top-1.5 right-1.5 h-3.5 w-3.5 border-t-2 border-r-2 border-[#C85518] rounded-tr-md" />
                      <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 h-3.5 w-3.5 border-b-2 border-l-2 border-[#C85518] rounded-bl-md" />
                      <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 h-3.5 w-3.5 border-b-2 border-r-2 border-[#C85518] rounded-br-md" />

                      {hasQr ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setQrZoomOpen(true)}
                            aria-label={isEnglish ? 'Zoom QR code full screen' : 'QR कोड बड़ा करके देखें'}
                            className="group relative cursor-zoom-in overflow-hidden rounded-lg bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85518]"
                          >
                            <img
                              src={donation.qrImageUrl}
                              alt={isEnglish ? 'Official NEXTGEN DEVBHOOMI FOUNDATION Donation QR Code' : 'आधिकारिक NEXTGEN DEVBHOOMI FOUNDATION दान QR कोड'}
                              className="h-44 w-44 object-contain rounded-lg bg-white transition-transform duration-200 group-hover:scale-[1.03]"
                              onError={() => setQrFailed(true)}
                            />
                          </button>
                          <div className="grid w-full grid-cols-3 gap-1">
                            <button
                              type="button"
                              onClick={() => setQrZoomOpen(true)}
                              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-stone-100 hover:bg-stone-200 px-1.5 py-1.5 text-[10px] font-bold text-stone-800 transition-colors"
                            >
                              <Maximize2 className="h-3 w-3 text-[#C85518]" aria-hidden="true" />
                              <span>{isEnglish ? 'Zoom' : 'बड़ा'}</span>
                            </button>
                            <a
                              href={donation.qrImageUrl}
                              download="NEXTGEN-DEVBHOOMI-UPI-QR.png"
                              className="inline-flex items-center justify-center gap-1 rounded-xl bg-stone-100 hover:bg-stone-200 px-1.5 py-1.5 text-[10px] font-bold text-stone-800 transition-colors"
                            >
                              <Download className="h-3 w-3 text-[#C85518]" aria-hidden="true" />
                              <span>{isEnglish ? 'Save QR' : 'सेव'}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                printDonationQrPoster({
                                  organizationName: donation.payeeName || 'NEXTGEN DEVBHOOMI FOUNDATION',
                                  qrImageUrl: donation.qrImageUrl,
                                  upiId: hasValidUpi ? donation.upiId : undefined,
                                  bankName: donation.bankName,
                                  accountHolder: donation.accountHolder,
                                  accountNumber: donation.accountNumber,
                                  ifscCode: donation.ifscCode,
                                  branchName: donation.branchName,
                                  contactEmail: donation.contactEmail,
                                  contactPhone: donation.contactPhone,
                                })
                              }
                              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#171D38] hover:brightness-110 px-1.5 py-1.5 text-[10px] font-bold text-[#F3DC9B] transition-all"
                            >
                              <Printer className="h-3 w-3" aria-hidden="true" />
                              <span>{isEnglish ? 'Poster' : 'पोस्टर'}</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="h-44 w-44 rounded-xl bg-stone-50 border border-dashed border-stone-300 flex flex-col items-center justify-center p-4 text-center gap-2">
                          <QrCode className="h-12 w-12 text-stone-300" aria-hidden="true" />
                          <span className="text-[11px] font-bold text-stone-500 leading-snug">
                            {isEnglish
                              ? 'Admin can upload/link the verified QR code here'
                              : 'एडमिन पैनल से सत्यापित QR कोड यहाँ जुड़ेगा'}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                      <div>
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C85518]">
                            {isEnglish ? 'Scan & Pay Any Amount' : 'स्कैन करें एवं सहयोग करें'}
                          </p>
                          {hasQr && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              {isEnglish ? 'Official QR' : 'आधिकारिक QR'}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-stone-900 mt-0.5">
                          {donation.payeeName}
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {isEnglish
                            ? 'Works with PhonePe, Google Pay, Paytm, BHIM & all UPI apps.'
                            : 'PhonePe, Google Pay, Paytm, BHIM एवं सभी UPI ऐप्स से मान्य।'}
                        </p>
                      </div>

                      {hasValidUpi ? (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-stone-200 px-3 py-2">
                            <span className="font-mono text-xs font-bold text-stone-900 break-all">
                              {donation.upiId}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopy('upi', donation.upiId)}
                              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-stone-100 hover:bg-stone-200 px-2.5 py-1 text-[11px] font-bold text-stone-800"
                            >
                              {copiedKey === 'upi' ? (
                                <><Check className="h-3.5 w-3.5 text-emerald-600" /> {isEnglish ? 'Copied' : 'कॉपी'}</>
                              ) : (
                                <><Copy className="h-3.5 w-3.5" /> {isEnglish ? 'Copy' : 'कॉपी'}</>
                              )}
                            </button>
                          </div>
                          <a
                            href={upiDeepLink}
                            style={{ background: 'var(--theme-secondary)' }}
                            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold text-white shadow-md hover:brightness-110 transition-all"
                          >
                            <Smartphone className="h-4 w-4" aria-hidden="true" />
                            <span>
                              {isEnglish
                                ? `Open UPI App (₹${effectiveAmount.toLocaleString('en-IN')})`
                                : `UPI ऐप खोलें (₹${effectiveAmount.toLocaleString('en-IN')})`}
                            </span>
                          </a>
                        </div>
                      ) : hasQr ? (
                        <div className="rounded-2xl bg-white border border-[#E7C266]/60 p-3.5 text-[11px] sm:text-xs text-stone-700 text-left space-y-1.5 shadow-xs">
                          <p className="font-bold text-stone-900 flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                            <span>{isEnglish ? 'Quick 3-Step Payment:' : 'आसान 3-चरणीय भुगतान:'}</span>
                          </p>
                          <ol className="list-decimal list-inside space-y-1 text-stone-600 leading-snug pl-0.5">
                            <li>{isEnglish ? 'Scan the QR or tap "Save QR" to pay from gallery.' : 'QR स्कैन करें या "सेव" दबाकर गैलरी से भुगतान करें।'}</li>
                            <li>{isEnglish ? `Pay ₹${effectiveAmount.toLocaleString('en-IN')} using PhonePe, GPay, Paytm or BHIM.` : `PhonePe, GPay, Paytm या BHIM से ₹${effectiveAmount.toLocaleString('en-IN')} भेजें।`}</li>
                            <li>{isEnglish ? 'Enter your UTR / Reference ID below to get your receipt.' : 'नीचे अपना UTR / संदर्भ नंबर भरकर रसीद प्राप्त करें।'}</li>
                          </ol>
                        </div>
                      ) : (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900 font-medium">
                          {isEnglish
                            ? 'Verified UPI ID is not added yet. You can still use the bank account details below.'
                            : 'सत्यापित UPI ID अभी उपलब्ध नहीं है। आप नीचे दिए गए बैंक खाते से सहयोग कर सकते हैं।'}
                        </div>
                      )}

                      {/* #4 Receipt Verification Timeline Trust Badge */}
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/85 px-3 py-2 text-[11px] font-bold text-emerald-900">
                        <Clock className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                        <span>
                          {isEnglish
                            ? 'Official receipt verified within 24 hours of payment.'
                            : 'भुगतान के 24 घंटे के भीतर आधिकारिक रसीद सत्यापित की जाती है।'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Official Bank Transfer Details (NEFT / IMPS / RTGS) */}
                  {hasBankDetails && (
                    <div className="rounded-3xl border-2 border-[#E7C266]/70 bg-gradient-to-br from-[var(--chhath-card-bg)] via-[var(--theme-canvas)] to-[var(--chhath-card-bg)] p-4 sm:p-5 space-y-3.5 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--theme-primary)] text-[#F3DC9B] shadow-xs">
                            <Building2 className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div>
                            <h3 className="text-xs sm:text-sm font-black text-stone-900 leading-tight">
                              {isEnglish ? 'Direct Bank Transfer (NEFT / IMPS / RTGS)' : 'सीधा बैंक ट्रांसफर (NEFT / IMPS / RTGS)'}
                            </h3>
                            <p className="text-[10px] sm:text-[11px] font-semibold text-stone-500">
                              {isEnglish ? 'Official Foundation Bank Account' : 'संस्था का आधिकारिक बैंक खाता'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              'bank-all',
                              [
                                `Account Holder: ${donation.accountHolder}`,
                                donation.bankName ? `Bank: ${donation.bankName}` : '',
                                donation.accountNumber ? `Account No: ${donation.accountNumber}` : '',
                                donation.ifscCode ? `IFSC Code: ${donation.ifscCode}` : '',
                                donation.branchName ? `Branch: ${donation.branchName}` : '',
                              ]
                                .filter(Boolean)
                                .join('\n')
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--theme-primary)] hover:brightness-110 px-3 py-1.5 text-[11px] font-bold text-[#F3DC9B] shadow-xs transition-all"
                        >
                          {copiedKey === 'bank-all' ? (
                            <><Check className="h-3.5 w-3.5" /> {isEnglish ? 'All Copied!' : 'सब कॉपी!'}</>
                          ) : (
                            <><Copy className="h-3.5 w-3.5" /> {isEnglish ? 'Copy All' : 'सब कॉपी करें'}</>
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-stone-200 p-3">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                              {isEnglish ? 'Account Holder' : 'खाताधारक का नाम'}
                            </span>
                            <span className="font-black text-stone-900 break-words">{donation.accountHolder}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopy('holder', donation.accountHolder)}
                            aria-label="Copy account holder name"
                            className="shrink-0 p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700"
                          >
                            {copiedKey === 'holder' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>

                        {donation.bankName && (
                          <div className="rounded-xl bg-white border border-stone-200 p-3">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                              {isEnglish ? 'Bank Name' : 'बैंक का नाम'}
                            </span>
                            <span className="font-black text-stone-900">{donation.bankName}</span>
                            {donation.branchName && (
                              <span className="block text-[10px] text-stone-500 mt-0.5">{donation.branchName}</span>
                            )}
                          </div>
                        )}

                        {donation.accountNumber && (
                          <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-[#E7C266]/80 p-3 shadow-2xs">
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#C85518] block">
                                {isEnglish ? 'Account Number' : 'खाता संख्या (Account No.)'}
                              </span>
                              <span className="font-mono text-sm font-black text-stone-900 tracking-wide">
                                {donation.accountNumber}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleCopy('acc', donation.accountNumber)}
                              aria-label="Copy account number"
                              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-[10px] font-bold text-amber-950"
                            >
                              {copiedKey === 'acc' ? <><Check className="h-3.5 w-3.5 text-emerald-600" /> {isEnglish ? 'Copied' : 'कॉपी'}</> : <><Copy className="h-3.5 w-3.5" /> {isEnglish ? 'Copy' : 'कॉपी'}</>}
                            </button>
                          </div>
                        )}

                        {donation.ifscCode && (
                          <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-[#E7C266]/80 p-3 shadow-2xs">
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#C85518] block">
                                {isEnglish ? 'IFSC Code' : 'IFSC कोड'}
                              </span>
                              <span className="font-mono text-sm font-black text-stone-900 tracking-wider">
                                {donation.ifscCode}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleCopy('ifsc', donation.ifscCode)}
                              aria-label="Copy IFSC code"
                              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-[10px] font-bold text-amber-950"
                            >
                              {copiedKey === 'ifsc' ? <><Check className="h-3.5 w-3.5 text-emerald-600" /> {isEnglish ? 'Copied' : 'कॉपी'}</> : <><Copy className="h-3.5 w-3.5" /> {isEnglish ? 'Copy' : 'कॉपी'}</>}
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-[10px] sm:text-[11px] text-stone-600 leading-relaxed">
                        {isEnglish
                          ? 'After completing your bank transfer, enter your UTR / Transaction Reference number in the form below to generate your official receipt.'
                          : 'बैंक ट्रांसफर पूरा होने के बाद नीचे दिए गए फ़ॉर्म में अपना UTR / ट्रांज़ैक्शन नंबर भरकर अपनी आधिकारिक रसीद प्राप्त करें।'}
                      </p>
                    </div>
                  )}

                  {/* Donor Record / UTR Form */}
                  <form onSubmit={(e) => void handleManualSubmit(e)} className="space-y-3 border-t border-stone-200 pt-4 text-xs sm:text-sm">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">
                        {hasAnyQrOrBank
                          ? isEnglish ? 'After Paying, Save Your Details for Receipt' : 'भुगतान के बाद रसीद हेतु अपना विवरण दर्ज करें'
                          : isEnglish ? 'Register Your Donation Pledge' : 'अपना दान संकल्प सुरक्षित दर्ज करें'}
                      </h3>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        {isEnglish
                          ? 'Saved securely for foundation verification and official receipt.'
                          : 'यह डेटा केवल अधिकृत एडमिन पैनल में सत्यापन व रसीद के लिए दिखता है।'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder={isEnglish ? 'Full Name *' : 'पूरा नाम *'}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                      <input
                        type="tel"
                        required
                        inputMode="numeric"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={isEnglish ? '10-digit Mobile Number *' : '10-अंकों का मोबाइल नंबर *'}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={isEnglish ? 'Email (required for receipt) *' : 'ईमेल (रसीद हेतु अनिवार्य) *'}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder={isEnglish ? 'City / Village (optional)' : 'शहर / गाँव (वैकल्पिक)'}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                      <select
                        value={hasAnyQrOrBank ? manualMode : 'PLEDGE'}
                        onChange={(e) => {
                          setManualMode(e.target.value as ManualMode);
                          setSubmitError('');
                        }}
                        className="sm:col-span-2 w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-bold text-stone-900"
                      >
                        {hasAnyQrOrBank && <option value="UPI">QR / UPI Payment</option>}
                        {hasAnyQrOrBank && (
                          <option value="BANK_TRANSFER">
                            {isEnglish ? 'Bank Transfer' : 'बैंक ट्रांसफर'}
                          </option>
                        )}
                        <option value="PLEDGE">
                          {isEnglish ? 'Seva Pledge (Pay Later)' : 'दान संकल्प (संपर्क के बाद दूँगा)'}
                        </option>
                        <option value="CASH">
                          {isEnglish ? 'At Seva Camp (Cash)' : 'शिविर में प्रत्यक्ष सहयोग'}
                        </option>
                      </select>

                      {/* Verification Box: Required UTR + Required Screenshot Upload for QR / UPI & Bank Transfer */}
                      {hasAnyQrOrBank && (manualMode === 'UPI' || manualMode === 'BANK_TRANSFER') && (
                        <div className="sm:col-span-2 rounded-2xl border border-amber-300/90 bg-amber-50/70 p-4 space-y-3">
                          <div>
                            <h4 className="text-xs sm:text-sm font-black text-stone-900">
                              {isEnglish ? 'QR Code / Bank Transfer Verification' : 'QR कोड / बैंक ट्रांसफर सत्यापन'}
                            </h4>
                            <p className="text-[11px] text-stone-600 mt-0.5">
                              {isEnglish
                                ? 'If you have paid via UPI or Bank Transfer, enter the transaction ID and upload your payment screenshot below.'
                                : 'यदि आपने UPI या बैंक ट्रांसफर द्वारा दान भेज दिया है, तो सत्यापन हेतु नीचे ट्रांज़ैक्शन विवरण और स्क्रीनशॉट अपलोड करें।'}
                            </p>
                          </div>

                          <div>
                            <label className="block text-[11px] sm:text-xs font-bold text-stone-800 mb-1">
                              {isEnglish ? 'UTR / Transaction ID *' : 'UTR / ट्रांज़ैक्शन आईडी *'}
                            </label>
                            <input
                              type="text"
                              required
                              value={utrRef}
                              onChange={(e) => {
                                setUtrRef(e.target.value.replace(/[^A-Za-z0-9-]/g, '').slice(0, 40));
                                setSubmitError('');
                              }}
                              placeholder={
                                isEnglish
                                  ? 'Enter UPI / Bank UTR Transaction ID'
                                  : 'UPI / बैंक UTR ट्रांज़ैक्शन आईडी दर्ज करें'
                              }
                              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 font-mono font-medium text-stone-900 ${
                                utrRef.trim().length >= 8
                                  ? 'border-emerald-500'
                                  : 'border-amber-400 ring-1 ring-amber-300/50'
                              }`}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] sm:text-xs font-bold text-stone-800 mb-1">
                              {isEnglish
                                ? 'Upload Payment Screenshot *'
                                : 'भुगतान स्क्रीनशॉट अपलोड करें *'}
                            </label>
                            {proofFile && proofPreviewUrl ? (
                              <div className="flex items-center gap-3 rounded-xl border border-emerald-400 bg-white p-2.5">
                                <img
                                  src={proofPreviewUrl}
                                  alt={isEnglish ? 'Payment screenshot preview' : 'भुगतान स्क्रीनशॉट प्रीव्यू'}
                                  className="h-14 w-14 shrink-0 rounded-lg object-cover border border-stone-200"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold text-stone-900">{proofFile.name}</p>
                                  <p className="text-[11px] font-medium text-emerald-700">
                                    {(proofFile.size / 1024).toFixed(0)} KB • {isEnglish ? 'Ready (Admin-only private storage)' : 'तैयार (केवल एडमिन हेतु सुरक्षित)'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={clearProofFile}
                                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1.5 text-[11px] font-bold text-rose-800"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{isEnglish ? 'Remove' : 'हटाएँ'}</span>
                                </button>
                              </div>
                            ) : (
                              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-amber-500 bg-white hover:bg-amber-50/50 px-3.5 py-3 text-xs font-bold text-stone-700 transition-colors">
                                <Upload className="h-4 w-4 text-[#C85518] shrink-0" aria-hidden="true" />
                                <span>
                                  {isEnglish
                                    ? 'Choose Screenshot (PNG / JPG / WebP, max 5 MB)'
                                    : 'स्क्रीनशॉट चुनें (PNG / JPG / WebP, अधिकतम 5 MB)'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/jpg,image/png,image/webp"
                                  onChange={handleProofSelect}
                                  className="sr-only"
                                />
                              </label>
                            )}
                            <p className="mt-1 text-[10px] text-stone-500 font-medium">
                              {isEnglish
                                ? 'Stored privately on the server — visible only to authorized foundation administrators for verification.'
                                : 'यह स्क्रीनशॉट सर्वर पर निजी रूप से सुरक्षित रहता है और केवल सत्यापन हेतु अधिकृत व्यवस्थापक को ही दिखता है।'}
                            </p>
                          </div>
                        </div>
                      )}
                      <label
                        className={`sm:col-span-2 flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                          wants80gReceipt
                            ? 'border-amber-400 bg-amber-50/90'
                            : 'border-stone-200 bg-stone-50 hover:bg-stone-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={wants80gReceipt}
                          onChange={(e) => {
                            setWants80gReceipt(e.target.checked);
                            setSubmitError('');
                          }}
                          className="mt-0.5 h-4 w-4 accent-[#C85518] shrink-0"
                        />
                        <span className="space-y-0.5">
                          <span className="block text-xs sm:text-sm font-bold text-stone-900">
                            {isEnglish
                              ? 'I need an 80G tax-exemption receipt (PAN required)'
                              : 'मुझे 80G टैक्स-छूट रसीद चाहिए (PAN अनिवार्य होगा)'}
                          </span>
                          <span className="block text-[11px] text-stone-600">
                            {donation.reg80gNumber
                              ? isEnglish
                                ? `80G Reg.: ${donation.reg80gNumber} (subject to Income Tax rules & eligibility).`
                                : `80G पंजीकरण: ${donation.reg80gNumber} (आयकर नियमों एवं पात्रता के अधीन)`
                              : isEnglish
                                ? 'Leave unchecked for a standard seva receipt.'
                                : 'सामान्य रसीद के लिए इसे खाली छोड़ दें।'}
                          </span>
                        </span>
                      </label>
                      <div>
                        <input
                          type="text"
                          maxLength={10}
                          required={wants80gReceipt}
                          value={pan}
                          onChange={(e) => {
                            setPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10));
                            setSubmitError('');
                          }}
                          placeholder={
                            wants80gReceipt
                              ? isEnglish ? 'PAN Number * (Required for 80G)' : 'PAN नंबर * (80G हेतु अनिवार्य)'
                              : isEnglish ? 'PAN (optional)' : 'PAN नंबर (वैकल्पिक)'
                          }
                          aria-invalid={wants80gReceipt && !isPanFormatValid}
                          className={`w-full rounded-xl border px-3.5 py-2.5 font-mono uppercase font-medium text-stone-900 ${
                            wants80gReceipt
                              ? isPanFormatValid
                                ? 'border-emerald-500 bg-emerald-50/40'
                                : 'border-amber-500 bg-amber-50/50 ring-1 ring-amber-400/50'
                              : 'border-stone-300 bg-stone-50'
                          }`}
                        />
                        {wants80gReceipt && (
                          <p
                            className={`mt-1 text-[11px] font-bold ${
                              isPanFormatValid ? 'text-emerald-700' : 'text-amber-800'
                            }`}
                          >
                            {isPanFormatValid
                              ? isEnglish ? '✓ Valid PAN format' : '✓ वैध PAN फ़ॉर्मेट'
                              : isEnglish
                                ? 'Enter valid 10-character PAN (e.g. ABCDE1234F)'
                                : 'वैध 10-अक्षर PAN दर्ज करें (जैसे: ABCDE1234F)'}
                          </p>
                        )}
                      </div>
                      <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={isEnglish ? 'Message / Sankalp (optional)' : 'संदेश / संकल्प (वैकल्पिक)'}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 font-medium text-stone-900"
                      />
                    </div>

                    {submitError && (
                      <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-800 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      style={{ background: 'var(--theme-hero-bg)', borderColor: 'var(--theme-border-accent)' }}
                      className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border px-5 text-sm font-bold text-[#FFFDF9] shadow-md transition-all hover:brightness-110 disabled:opacity-60"
                    >
                      {submitting ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> {isEnglish ? 'Saving…' : 'सहेजा जा रहा है…'}</>
                      ) : (
                        <><Send className="h-4 w-4" /> {isEnglish ? `Submit Details (₹${effectiveAmount.toLocaleString('en-IN')})` : `विवरण दर्ज करें (₹${effectiveAmount.toLocaleString('en-IN')})`}</>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </section>
          </>
        )}

        {/* Transparency Note */}
        <section className="rounded-3xl border border-stone-200 bg-white/90 p-4 sm:p-5 text-xs text-stone-700 space-y-1.5 leading-relaxed">
          <p className="font-bold text-stone-900 flex items-center gap-1.5">
            <HeartHandshake className="h-4 w-4 text-[var(--theme-secondary)] shrink-0" aria-hidden="true" />
            <span>{isEnglish ? 'Transparency & Tax Note' : 'पारदर्शिता व रसीद सूचना'}</span>
          </p>
          <p>{isEnglish ? donation.taxBenefitNoteEn : donation.taxBenefitNoteHi}</p>
        </section>

        <BrandFooter language={language} />
      </main>

      {/* Full-Screen QR Zoom Lightbox */}
      {qrZoomOpen && hasQr && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={isEnglish ? 'Enlarged donation QR code' : 'बड़ा दान QR कोड'}
          onClick={() => setQrZoomOpen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-[2rem] border-2 border-[#E7C266] bg-white p-5 sm:p-6 text-center shadow-[0_28px_80px_rgba(0,0,0,0.6)] space-y-3"
            data-theme-preserve-light="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrZoomOpen(false)}
              aria-label={isEnglish ? 'Close QR zoom' : 'QR बंद करें'}
              className="absolute right-3.5 top-3.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="space-y-0.5 pt-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {isEnglish ? 'Official Verified QR' : 'आधिकारिक सत्यापित QR'}
              </span>
              <h3 className="text-base font-black text-stone-900 pt-1">
                {donation.payeeName}
              </h3>
              <p className="text-xs font-semibold text-[#C85518]">
                {isEnglish
                  ? `Selected Amount: ₹${effectiveAmount.toLocaleString('en-IN')}`
                  : `चयनित राशि: ₹${effectiveAmount.toLocaleString('en-IN')}`}
              </p>
            </div>

            <div className="relative mx-auto w-fit rounded-2xl border border-stone-200 bg-white p-3 shadow-inner">
              <span aria-hidden="true" className="absolute top-1.5 left-1.5 h-4 w-4 border-t-2 border-l-2 border-[#C85518] rounded-tl-md" />
              <span aria-hidden="true" className="absolute top-1.5 right-1.5 h-4 w-4 border-t-2 border-r-2 border-[#C85518] rounded-tr-md" />
              <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 h-4 w-4 border-b-2 border-l-2 border-[#C85518] rounded-bl-md" />
              <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 h-4 w-4 border-b-2 border-r-2 border-[#C85518] rounded-br-md" />
              <img
                src={donation.qrImageUrl}
                alt={isEnglish ? 'Full-screen NEXTGEN DEVBHOOMI FOUNDATION QR Code' : 'बड़ा आधिकारिक दान QR कोड'}
                className="h-[min(70vw,280px)] w-[min(70vw,280px)] object-contain bg-white"
              />
            </div>

            <p className="text-[11px] font-medium text-stone-500">
              {isEnglish
                ? 'Scan with PhonePe, Google Pay, Paytm, BHIM or any UPI app.'
                : 'PhonePe, Google Pay, Paytm, BHIM या किसी भी UPI ऐप से स्कैन करें।'}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={donation.qrImageUrl}
                download="NEXTGEN-DEVBHOOMI-UPI-QR.png"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#C85518] hover:brightness-110 px-3 text-xs font-bold text-white transition-all"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEnglish ? 'Save QR' : 'QR सेव करें'}</span>
              </a>
              <button
                type="button"
                onClick={() => setQrZoomOpen(false)}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 px-3 text-xs font-bold text-stone-800 transition-colors"
              >
                {isEnglish ? 'Close' : 'बंद करें'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
