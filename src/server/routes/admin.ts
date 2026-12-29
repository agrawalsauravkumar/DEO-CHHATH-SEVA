/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { repository, DonationStatus } from '../db/repository';
import { readDonationProof } from '../donationProof';
import { sendDonationReceiptEmail } from '../services/donationEmail';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { getDatabaseStatus } from '../db/connection';
import { requirePersistentDatabase } from '../middleware/requirePersistentDatabase';
import {
  DEFAULT_FESTIVAL_CONFIG,
  isValidAppTheme,
  isValidFestivalConfig,
  sanitizeCrowdSpots,
  sanitizeDonationConfig,
  sanitizeFestivalStreamUrl,
  sanitizeSevaImpact,
} from '../../config/festivalConfig';

export const adminRouter = Router();

adminRouter.get(
  '/stats',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN', 'FACILITY_ADMIN', 'HELP_ADMIN'),
  asyncHandler(async (_req, res) => {
    const [users, volunteers, helpRequests, lostFound, parkings, facilities, announcements, familySummary] =
      await Promise.all([
        repository.getAllUsers(),
        repository.getVolunteers(true),
        repository.getHelpRequests('RECEIVED'),
        repository.getLostFoundReports(),
        repository.getParkings(),
        repository.getFacilities(),
        repository.getAnnouncements(true),
        repository.getFamilyGroupSummary(),
      ]);
    return res.json({
      totalUsers: users.length,
      verifiedVolunteers: volunteers.length,
      activeHelpRequests: helpRequests.length,
      activeLostFound: lostFound.filter((report) =>
        report.status === 'UNDER_REVIEW' || report.status === 'SUBMITTED'
      ).length,
      parkingLocations: parkings.length,
      shuttlePoints: facilities.filter((facility) => facility.category === 'SHUTTLE').length,
      medicalFacilities: facilities.filter((facility) => facility.category === 'MEDICAL').length,
      toilets: facilities.filter((facility) => facility.category === 'TOILET').length,
      waterPoints: facilities.filter((facility) => facility.category === 'WATER').length,
      activeAnnouncements: announcements.length,
      familyGroupsCount: familySummary.activeGroups,
      familyMembersCount: familySummary.totalMembers,
      isDemoData: getDatabaseStatus().connectionState !== 'CONNECTED',
      lastUpdated: new Date().toISOString(),
    });
  })
);

adminRouter.get(
  '/festival-config',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  asyncHandler(async (_req, res) => {
    const stored = await repository.getFestivalConfig();
    return res.json({
      config: stored || DEFAULT_FESTIVAL_CONFIG,
      isDefault: !stored,
    });
  })
);

adminRouter.put(
  '/festival-config',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const candidate = req.body?.config ?? req.body;
    if (!isValidFestivalConfig(candidate)) {
      return res.status(400).json({
        error: 'वैध महोत्सव वर्ष (2025–2050) और चारों दिवसों की सही तिथियाँ आवश्यक हैं।',
      });
    }
    const sanitized = {
      ...candidate,
      liveStreamUrl: sanitizeFestivalStreamUrl(String(candidate.liveStreamUrl || '')),
      controlRoomPhone: String(candidate.controlRoomPhone || '06186-224200').trim().slice(0, 32),
      editionLabelHi: String(candidate.editionLabelHi || `देव छठ महापर्व सेवा ${candidate.year}`).trim().slice(0, 120),
      editionLabelEn: String(candidate.editionLabelEn || `Deo Chhath Mahaparv Seva ${candidate.year}`).trim().slice(0, 120),
      verificationNoteHi: String(candidate.verificationNoteHi || '').trim().slice(0, 600),
      isTimingsVerified: Boolean(candidate.isTimingsVerified),
      activeTheme: isValidAppTheme(candidate.activeTheme) ? candidate.activeTheme : 'sandstone-dawn',
      autoThemeByTime: Boolean(candidate.autoThemeByTime),
      showLiveDarshanBanner: candidate.showLiveDarshanBanner !== false,
      noticeTickerHi: String(candidate.noticeTickerHi || '').trim().slice(0, 260),
      noticeTickerEn: String(candidate.noticeTickerEn || '').trim().slice(0, 260),
      heroWelcomeHi: String(candidate.heroWelcomeHi || '').trim().slice(0, 360),
      heroWelcomeEn: String(candidate.heroWelcomeEn || '').trim().slice(0, 360),
      donation: sanitizeDonationConfig(candidate.donation),
      crowdSpots: sanitizeCrowdSpots(candidate.crowdSpots),
      sevaImpact: sanitizeSevaImpact(candidate.sevaImpact),
    };
    const saved = await repository.saveFestivalConfig(sanitized, req.user?.id);
    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'UPDATE_FESTIVAL_CONFIG',
      entity: 'FestivalConfig',
      entityId: String(saved.year),
      newValueSummary: `Year ${saved.year}, verified=${saved.isTimingsVerified}`,
      ipAddress: req.ip,
    });
    return res.json({ success: true, config: saved });
  })
);

adminRouter.get(
  '/users',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  asyncHandler(async (_req, res) => {
    const users = await repository.getAllUsers();
    return res.json({
      total: users.length,
      users: users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        role: user.role,
        status: user.status,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      })),
    });
  })
);

const VALID_DONATION_STATUSES = new Set<DonationStatus>([
  'PENDING_VERIFICATION',
  'VERIFIED',
  'RECEIPT_SENT',
  'REJECTED',
]);

function csvEscape(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

adminRouter.get(
  '/donations',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  asyncHandler(async (req, res) => {
    const statusParam = String(req.query.status || '').toUpperCase() as DonationStatus;
    const filter = VALID_DONATION_STATUSES.has(statusParam) ? statusParam : undefined;
    const all = await repository.getDonations();
    const donations = filter ? all.filter((d) => d.status === filter) : all;

    const summary = all.reduce(
      (acc, d) => {
        acc.totalCount += 1;
        if (d.status === 'VERIFIED' || d.status === 'RECEIPT_SENT') {
          acc.totalVerifiedAmount += Number(d.amountInr) || 0;
          acc.verifiedCount += 1;
        }
        if (d.status === 'PENDING_VERIFICATION') {
          acc.totalPendingAmount += Number(d.amountInr) || 0;
          acc.pendingCount += 1;
        }
        if (d.status === 'RECEIPT_SENT') acc.receiptSentCount += 1;
        return acc;
      },
      {
        totalCount: 0,
        verifiedCount: 0,
        pendingCount: 0,
        receiptSentCount: 0,
        totalVerifiedAmount: 0,
        totalPendingAmount: 0,
      }
    );

    const rzpKey = (process.env.RAZORPAY_KEY_ID || '').trim();
    const rzpSecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    const isPlaceholder = (v: string) =>
      !v || /placeholder|replace|your_|example|change.?me/i.test(v);
    const razorpayConfigured = !isPlaceholder(rzpKey) && !isPlaceholder(rzpSecret);

    return res.json({
      summary,
      donations,
      razorpayConfigured,
      razorpayMode: razorpayConfigured
        ? (rzpKey.startsWith('rzp_live_') ? 'LIVE' : 'TEST')
        : 'NOT_CONFIGURED',
    });
  })
);

adminRouter.get(
  '/donations/:id/proof',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  asyncHandler(async (req, res) => {
    const record = await repository.getDonationById(req.params.id);
    if (!record || !record.proofFile) {
      return res.status(404).json({ error: 'इस दान के लिए कोई भुगतान स्क्रीनशॉट उपलब्ध नहीं है।' });
    }
    const proof = await readDonationProof(record.proofFile);
    if (!proof) {
      return res.status(404).json({ error: 'भुगतान स्क्रीनशॉट फ़ाइल सर्वर पर नहीं मिली।' });
    }
    res.setHeader('Content-Type', proof.mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.send(proof.data);
  })
);

adminRouter.patch(
  '/donations/:id/status',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const status = String(req.body?.status || '').toUpperCase() as DonationStatus;
    if (!VALID_DONATION_STATUSES.has(status)) {
      return res.status(400).json({ error: 'अमान्य दान स्थिति।' });
    }
    const adminNote = req.body?.adminNote !== undefined
      ? String(req.body.adminNote).trim().slice(0, 400)
      : undefined;

    const previous = await repository.getDonationById(req.params.id);
    if (!previous) {
      return res.status(404).json({ error: 'दान रिकॉर्ड नहीं मिला।' });
    }
    const wasVerified =
      previous.status === 'VERIFIED' || previous.status === 'RECEIPT_SENT';

    const updated = await repository.updateDonationStatus(
      req.params.id,
      status,
      adminNote,
      req.user?.id
    );
    if (!updated) {
      return res.status(404).json({ error: 'दान रिकॉर्ड नहीं मिला।' });
    }

    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'DONATION_STATUS_UPDATED',
      entity: 'Donation',
      entityId: updated.referenceCode,
      newValueSummary: `status=${status}, INR ${updated.amountInr}`,
      ipAddress: req.ip,
    });

    let receiptEmailSent = false;
    let receiptEmailReason: string | undefined;
    let finalDonation = updated;
    if (status === 'VERIFIED' && !wasVerified && updated.email) {
      const emailResult = await sendDonationReceiptEmail(updated);
      receiptEmailSent = emailResult.sent;
      receiptEmailReason = emailResult.reason;
      if (emailResult.sent) {
        const sentRow = await repository.updateDonationStatus(
          updated.id,
          'RECEIPT_SENT',
          adminNote || `Verified & PDF emailed to ${updated.email}`,
          req.user?.id
        );
        if (sentRow) finalDonation = sentRow;
        await repository.logAudit({
          userId: req.user?.id,
          userName: req.user?.fullName,
          action: 'DONATION_RECEIPT_EMAILED',
          entity: 'Donation',
          entityId: updated.referenceCode,
          newValueSummary: `PDF receipt sent to ${updated.email}`,
          ipAddress: req.ip,
        });
      }
    }

    return res.json({
      success: true,
      donation: finalDonation,
      receiptEmailSent,
      receiptEmailReason,
    });
  })
);

adminRouter.post(
  '/donations/:id/send-receipt',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const record = await repository.getDonationById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'दान रिकॉर्ड नहीं मिला।' });
    }
    if (record.status !== 'VERIFIED' && record.status !== 'RECEIPT_SENT') {
      return res.status(400).json({ error: 'PDF रसीद ईमेल करने से पहले भुगतान को सत्यापित करें।' });
    }
    if (!record.email) {
      return res.status(400).json({ error: 'इस दाता का ईमेल पता दर्ज नहीं है।' });
    }
    const emailResult = await sendDonationReceiptEmail(record);
    if (!emailResult.sent) {
      return res.status(503).json({
        error: emailResult.reason || 'रसीद ईमेल नहीं भेजी जा सकी। कृपया सर्वर पर SMTP सेटिंग जाँचें।',
      });
    }
    const updated = await repository.updateDonationStatus(
      record.id,
      'RECEIPT_SENT',
      `PDF receipt emailed to ${record.email}`,
      req.user?.id
    );
    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'DONATION_RECEIPT_EMAILED',
      entity: 'Donation',
      entityId: record.referenceCode,
      newValueSummary: `PDF receipt re-sent to ${record.email}`,
      ipAddress: req.ip,
    });
    return res.json({ success: true, donation: updated || record });
  })
);

adminRouter.get(
  '/donations/export.csv',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  asyncHandler(async (_req, res) => {
    const donations = await repository.getDonations();
    const header = [
      'Reference Code',
      'Donor Name',
      'Mobile',
      'Email',
      'City',
      'PAN',
      'Amount (INR)',
      'Purpose',
      'Payment Mode',
      'UTR Reference',
      'Status',
      'Message',
      'Admin Note',
      'Created At',
    ].join(',');
    const lines = donations.map((d) =>
      [
        d.referenceCode,
        d.donorName,
        d.phone,
        d.email || '',
        d.city || '',
        d.pan || '',
        d.amountInr,
        d.purpose,
        d.paymentMode,
        d.utrReference || '',
        d.status,
        d.message || '',
        d.adminNote || '',
        d.createdAt,
      ]
        .map(csvEscape)
        .join(',')
    );

    const csv = `\uFEFF${header}\n${lines.join('\n')}`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="deo-chhath-donations.csv"');
    return res.send(csv);
  })
);

adminRouter.get(
  '/feedback',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  asyncHandler(async (_req, res) => {
    const items = await repository.getFeedbackList();
    const total = items.length;
    const avgRating = total
      ? Number((items.reduce((sum, x) => sum + Number(x.rating || 0), 0) / total).toFixed(1))
      : 0;
    return res.json({ total, avgRating, items });
  })
);
