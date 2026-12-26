/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { repository } from '../db/repository';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { getDatabaseStatus } from '../db/connection';
import { requirePersistentDatabase } from '../middleware/requirePersistentDatabase';
import {
  DEFAULT_FESTIVAL_CONFIG,
  isValidFestivalConfig,
  sanitizeFestivalStreamUrl,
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
      controlRoomPhone: String(candidate.controlRoomPhone || '112').trim().slice(0, 32),
      editionLabelHi: String(candidate.editionLabelHi || `देव छठ महापर्व सेवा ${candidate.year}`).trim().slice(0, 120),
      editionLabelEn: String(candidate.editionLabelEn || `Deo Chhath Mahaparv Seva ${candidate.year}`).trim().slice(0, 120),
      verificationNoteHi: String(candidate.verificationNoteHi || '').trim().slice(0, 600),
      isTimingsVerified: Boolean(candidate.isTimingsVerified),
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
