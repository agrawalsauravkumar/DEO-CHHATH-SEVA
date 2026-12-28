/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import { Router } from 'express';
import { repository, DonationPaymentMode } from '../db/repository';
import { asyncHandler } from '../middleware/asyncHandler';
import { LoginAttemptLimiter } from '../auth/loginRateLimit';

export const donationsRouter = Router();

const donationLimiter = new LoginAttemptLimiter(12, 15 * 60 * 1000, 10000);
const verifyLimiter = new LoginAttemptLimiter(20, 15 * 60 * 1000, 10000);

const ALLOWED_PURPOSES = new Set(['general', 'prasad', 'water', 'medical', 'shelter']);
const ALLOWED_MODES = new Set<DonationPaymentMode>(['RAZORPAY', 'UPI', 'BANK_TRANSFER', 'CASH', 'PLEDGE']);

function getRazorpayCredentials(): { keyId: string; keySecret: string; enabled: boolean } {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const isPlaceholder = (v: string) =>
    !v || /placeholder|replace|your_|example|change.?me/i.test(v);
  const enabled = !isPlaceholder(keyId) && !isPlaceholder(keySecret);
  return {
    keyId: enabled ? keyId : '',
    keySecret: enabled ? keySecret : '',
    enabled,
  };
}

function validateDonorPayload(body: Record<string, unknown>) {
  const donorName = String(body.donorName || '').trim().slice(0, 120);
  const phoneDigits = String(body.phone || '').replace(/[^\d]/g, '');
  const phone =
    phoneDigits.length === 12 && phoneDigits.startsWith('91')
      ? phoneDigits.slice(2)
      : phoneDigits;
  const email = String(body.email || '').trim().slice(0, 160);
  const city = String(body.city || '').trim().slice(0, 120);
  const panRaw = String(body.pan || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  const wants80gReceipt = Boolean(body.wants80gReceipt);
  const amountRaw = Number(body.amountInr);
  const amountInr = Number.isFinite(amountRaw) ? Math.round(amountRaw) : 0;
  const purpose = ALLOWED_PURPOSES.has(String(body.purpose || '')) ? String(body.purpose) : 'general';
  const message = String(body.message || '').trim().slice(0, 400);

  if (donorName.length < 2) {
    return { ok: false as const, error: 'कृपया दाता का सही नाम दर्ज करें।' };
  }
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return { ok: false as const, error: 'कृपया वैध 10-अंकों का मोबाइल नंबर दर्ज करें।' };
  }
  if (amountInr < 1 || amountInr > 10000000) {
    return { ok: false as const, error: 'कृपया ₹1 से अधिक की वैध राशि दर्ज करें।' };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false as const, error: 'कृपया वैध ईमेल पता दर्ज करें या खाली छोड़ दें।' };
  }
  if (wants80gReceipt && !panRaw) {
    return { ok: false as const, error: '80G रसीद के लिए PAN नंबर दर्ज करना अनिवार्य है (उदा. ABCDE1234F)।' };
  }
  if (panRaw && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panRaw)) {
    return { ok: false as const, error: 'PAN नंबर अमान्य है (उदा. ABCDE1234F) या इसे खाली छोड़ दें।' };
  }

  return {
    ok: true as const,
    data: {
      donorName,
      phone,
      email: email || undefined,
      city: city || undefined,
      pan: panRaw || undefined,
      amountInr,
      purpose,
      message: message || undefined,
    },
  };
}

// Public payment configuration status (NEVER exposes secrets!)
donationsRouter.get('/payment-config', (_req, res) => {
  const rzp = getRazorpayCredentials();
  return res.json({
    razorpayEnabled: rzp.enabled,
    razorpayKeyId: rzp.enabled ? rzp.keyId : '',
    mode: rzp.enabled ? (rzp.keyId.startsWith('rzp_live_') ? 'LIVE' : 'TEST') : 'NOT_CONFIGURED',
  });
});

// Create Razorpay order on server and store pending donation record
donationsRouter.post(
  '/razorpay/order',
  asyncHandler(async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!donationLimiter.consume(clientIp).allowed) {
      return res.status(429).json({
        error: 'बहुत अधिक अनुरोध प्राप्त हुए हैं। कृपया कुछ मिनट बाद पुनः प्रयास करें।',
      });
    }

    const rzp = getRazorpayCredentials();
    if (!rzp.enabled) {
      return res.status(503).json({
        error: 'Razorpay ऑनलाइन भुगतान अभी कॉन्फ़िगर नहीं है। कृपया QR कोड / UPI या दान संकल्प का उपयोग करें।',
      });
    }

    const parsed = validateDonorPayload(req.body || {});
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    const amountPaise = parsed.data.amountInr * 100;
    const authHeader = Buffer.from(`${rzp.keyId}:${rzp.keySecret}`).toString('base64');
    const receiptDraft = `DON-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;

    const orderResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: receiptDraft,
        notes: {
          purpose: parsed.data.purpose,
          donorName: parsed.data.donorName.slice(0, 60),
          city: (parsed.data.city || '').slice(0, 60),
        },
      }),
    });

    if (!orderResponse.ok) {
      const errBody = (await orderResponse.json().catch(() => null)) as {
        error?: { code?: string; description?: string };
      } | null;
      console.error(
        '[Razorpay Order Error]',
        orderResponse.status,
        errBody?.error?.code || '',
        errBody?.error?.description || ''
      );
      return res.status(502).json({
        error:
          orderResponse.status === 401
            ? 'Razorpay API कुंजी अमान्य है। कृपया व्यवस्थापक से जाँच कराएँ।'
            : 'ऑनलाइन भुगतान ऑर्डर तैयार नहीं हो सका। कृपया कुछ देर बाद प्रयास करें या QR कोड से सहयोग करें।',
      });
    }

    const orderData = (await orderResponse.json()) as { id: string; amount: number; currency: string };
    const record = await repository.createDonation({
      ...parsed.data,
      paymentMode: 'RAZORPAY',
      utrReference: orderData.id,
    });

    await repository.logAudit({
      userName: parsed.data.donorName,
      action: 'DONATION_RAZORPAY_ORDER_CREATED',
      entity: 'Donation',
      entityId: record.referenceCode,
      newValueSummary: `INR ${record.amountInr} (order=${orderData.id})`,
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      keyId: rzp.keyId,
      orderId: orderData.id,
      amountPaise: orderData.amount,
      currency: orderData.currency || 'INR',
      referenceCode: record.referenceCode,
      amountInr: record.amountInr,
    });
  })
);

// Cryptographically verify Razorpay payment signature (HMAC-SHA256)
donationsRouter.post(
  '/razorpay/verify',
  asyncHandler(async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!verifyLimiter.consume(clientIp).allowed) {
      return res.status(429).json({
        error: 'बहुत अधिक सत्यापन प्रयास हुए। कृपया कुछ समय बाद प्रयास करें।',
      });
    }

    const rzp = getRazorpayCredentials();
    if (!rzp.enabled) {
      return res.status(503).json({ error: 'Razorpay सत्यापन उपलब्ध नहीं है।' });
    }

    const referenceCode = String(req.body?.referenceCode || '').trim();
    const razorpayOrderId = String(req.body?.razorpayOrderId || '').trim();
    const razorpayPaymentId = String(req.body?.razorpayPaymentId || '').trim();
    const razorpaySignature = String(req.body?.razorpaySignature || '').trim();

    if (!referenceCode || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ error: 'भुगतान सत्यापन विवरण अधूरा है।' });
    }

    const existing = await repository.getDonationByReference(referenceCode);
    if (!existing) {
      return res.status(404).json({ error: 'दान संदर्भ रिकॉर्ड नहीं मिला।' });
    }
    if (existing.utrReference && existing.utrReference !== razorpayOrderId && existing.status !== 'VERIFIED') {
      return res.status(400).json({ error: 'ऑर्डर संदर्भ मेल नहीं खाता।' });
    }

    const expectedHex = crypto
      .createHmac('sha256', rzp.keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const providedBuf = Buffer.from(razorpaySignature, 'utf8');
    const isValid =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!isValid) {
      await repository.logAudit({
        userName: existing.donorName,
        action: 'DONATION_RAZORPAY_VERIFY_FAILED',
        entity: 'Donation',
        entityId: referenceCode,
        newValueSummary: `Signature mismatch for order=${razorpayOrderId}`,
        ipAddress: req.ip,
      });
      return res.status(400).json({ error: 'भुगतान हस्ताक्षर सत्यापन असफल रहा।' });
    }

    const updated = await repository.updateDonationStatus(
      existing.id,
      'VERIFIED',
      `Razorpay verified: ${razorpayPaymentId} (Order: ${razorpayOrderId})`
    );

    await repository.logAudit({
      userName: existing.donorName,
      action: 'DONATION_RAZORPAY_VERIFIED',
      entity: 'Donation',
      entityId: referenceCode,
      newValueSummary: `INR ${existing.amountInr} verified (payment=${razorpayPaymentId})`,
      ipAddress: req.ip,
    });

    return res.json({
      success: true,
      referenceCode,
      amountInr: updated?.amountInr ?? existing.amountInr,
      paymentId: razorpayPaymentId,
      status: 'VERIFIED',
      createdAt: existing.createdAt,
    });
  })
);

// Optional server-to-server Razorpay Webhook (auto-verifies payments even if donor closes tab)
donationsRouter.post(
  '/razorpay/webhook',
  asyncHandler(async (req, res) => {
    const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    if (!webhookSecret) {
      return res.status(503).json({ error: 'Webhook secret not configured' });
    }

    const signature = String(req.headers['x-razorpay-signature'] || '').trim();
    const rawBody = (req as typeof req & { rawBody?: Buffer }).rawBody;
    if (!signature || !rawBody) {
      return res.status(400).json({ error: 'Missing webhook signature or payload' });
    }

    const expectedHex = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');
    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const providedBuf = Buffer.from(signature, 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }

    const event = String(req.body?.event || '');
    const paymentEntity = req.body?.payload?.payment?.entity as
      | { id?: string; order_id?: string; amount?: number; notes?: { referenceCode?: string } }
      | undefined;
    if (event === 'payment.captured' || event === 'order.paid') {
      const refCode = String(paymentEntity?.notes?.referenceCode || '').trim();
      const orderId = String(paymentEntity?.order_id || '').trim();
      const paymentId = String(paymentEntity?.id || '').trim();
      const existing = refCode
        ? await repository.getDonationByReference(refCode)
        : orderId
          ? await repository.getDonationByOrderId(orderId)
          : null;
      const amountMatches =
        paymentEntity?.amount === undefined ||
        existing === null ||
        Number(paymentEntity.amount) === existing.amountInr * 100;
      if (
        existing &&
        amountMatches &&
        existing.status !== 'VERIFIED' &&
        (!orderId || !existing.utrReference || existing.utrReference === orderId)
      ) {
        await repository.updateDonationStatus(
          existing.id,
          'VERIFIED',
          `Razorpay webhook (${event}): ${paymentId || orderId}`
        );
        await repository.logAudit({
          userName: 'Razorpay Webhook',
          action: 'DONATION_RAZORPAY_WEBHOOK_VERIFIED',
          entity: 'Donation',
          entityId: existing.referenceCode,
          newValueSummary: `INR ${existing.amountInr} verified via ${event}`,
        });
      }
    }

    return res.json({ received: true });
  })
);

// Manual QR / UPI / Bank / Cash / Pledge submission
donationsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!donationLimiter.consume(clientIp).allowed) {
      return res.status(429).json({
        error: 'बहुत अधिक अनुरोध प्राप्त हुए हैं। कृपया कुछ मिनट बाद पुनः प्रयास करें।',
      });
    }

    const body = req.body || {};
    const parsed = validateDonorPayload(body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    const paymentModeRaw = String(body.paymentMode || 'UPI').toUpperCase() as DonationPaymentMode;
    // Manual submissions may never claim verified Razorpay status
    const paymentMode: DonationPaymentMode =
      paymentModeRaw !== 'RAZORPAY' && ALLOWED_MODES.has(paymentModeRaw)
        ? paymentModeRaw
        : 'UPI';
    const utrReference = String(body.utrReference || '').trim().slice(0, 80);

    const record = await repository.createDonation({
      ...parsed.data,
      paymentMode,
      utrReference: utrReference || undefined,
    });

    await repository.logAudit({
      userName: parsed.data.donorName,
      action: 'DONATION_SUBMITTED',
      entity: 'Donation',
      entityId: record.referenceCode,
      newValueSummary: `INR ${record.amountInr} (${paymentMode}, purpose=${parsed.data.purpose})`,
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      referenceCode: record.referenceCode,
      amountInr: record.amountInr,
      paymentMode: record.paymentMode,
      status: record.status,
      createdAt: record.createdAt,
    });
  })
);
