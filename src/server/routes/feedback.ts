/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { repository } from '../db/repository';
import { asyncHandler } from '../middleware/asyncHandler';
import { LoginAttemptLimiter } from '../auth/loginRateLimit';

export const feedbackRouter = Router();

const feedbackLimiter = new LoginAttemptLimiter(10, 15 * 60 * 1000, 10000);
const ALLOWED_CATEGORIES = new Set(['EXPERIENCE', 'SUGGESTION', 'GHAT_ISSUE', 'APP_HELP', 'APPRECIATION']);

feedbackRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    if (!feedbackLimiter.consume(req.ip || 'unknown').allowed) {
      return res.status(429).json({
        error: 'बहुत अधिक संदेश भेजे गए हैं। कृपया कुछ मिनट बाद प्रयास करें।',
      });
    }

    const body = req.body || {};
    const name = String(body.name || '').trim().slice(0, 120);
    const phoneRaw = String(body.phone || '').replace(/[^\d]/g, '').slice(0, 12);
    const city = String(body.city || '').trim().slice(0, 120);
    const categoryRaw = String(body.category || 'EXPERIENCE').toUpperCase();
    const category = ALLOWED_CATEGORIES.has(categoryRaw) ? categoryRaw : 'EXPERIENCE';
    const ratingNum = Number(body.rating);
    const rating = Number.isInteger(ratingNum) && ratingNum >= 1 && ratingNum <= 5 ? ratingNum : 0;
    const message = String(body.message || '').trim().slice(0, 1000);

    if (!rating) {
      return res.status(400).json({ error: 'कृपया 1 से 5 स्टार रेटिंग चुनें।' });
    }
    if (message.length < 5) {
      return res.status(400).json({ error: 'कृपया कम से कम 5 अक्षरों का सुझाव या अनुभव लिखें।' });
    }

    const saved = await repository.createFeedback({
      name: name || undefined,
      phone: phoneRaw.length >= 10 ? phoneRaw : undefined,
      city: city || undefined,
      category,
      rating,
      message,
    });

    await repository.logAudit({
      userName: name || 'Pilgrim',
      action: 'FEEDBACK_SUBMITTED',
      entity: 'PilgrimFeedback',
      entityId: saved.referenceCode,
      newValueSummary: `${category}, rating=${rating}/5`,
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      referenceCode: saved.referenceCode,
      createdAt: saved.createdAt,
    });
  })
);
