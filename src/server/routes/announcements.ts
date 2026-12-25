/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { repository } from '../db/repository';
import { DbAnnouncementCategory, DbAnnouncementPriority, DbAnnouncementStatus } from '../db/types';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { requirePersistentDatabase } from '../middleware/requirePersistentDatabase';

export const announcementsRouter = Router();

const categories: DbAnnouncementCategory[] = [
  'EMERGENCY', 'ROUTE', 'PARKING', 'SHUTTLE', 'MEDICAL', 'HELP', 'GENERAL', 'CHHATH_INFO', 'SAFETY',
];
const priorities: DbAnnouncementPriority[] = ['NORMAL', 'IMPORTANT', 'URGENT', 'EMERGENCY'];
const statuses: DbAnnouncementStatus[] = [
  'DRAFT', 'PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'REJECTED', 'EXPIRED',
];
const ISO_TIMESTAMP_WITH_TIMEZONE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

announcementsRouter.get('/', asyncHandler(async (_req, res) => {
  const announcements = await repository.getAnnouncements(true);
  return res.json({ total: announcements.length, announcements });
}));

announcementsRouter.get(
  '/admin',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  asyncHandler(async (_req, res) => {
    const announcements = await repository.getAnnouncements(false);
    return res.json({ total: announcements.length, announcements });
  })
);

announcementsRouter.post(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { title, shortDescription, details, category, priority, expiresAt } = req.body;
    const expiryTimestamp =
      typeof expiresAt === 'string' && ISO_TIMESTAMP_WITH_TIMEZONE.test(expiresAt)
        ? Date.parse(expiresAt)
        : NaN;
    if (
      typeof title !== 'string' || !title.trim() || title.length > 255 ||
      typeof shortDescription !== 'string' || !shortDescription.trim() || shortDescription.length > 4000 ||
      (details !== undefined && (typeof details !== 'string' || details.length > 10000)) ||
      (category !== undefined && !categories.includes(category)) ||
      (priority !== undefined && !priorities.includes(priority)) ||
      !Number.isFinite(expiryTimestamp) ||
      expiryTimestamp <= Date.now()
    ) {
      return res.status(400).json({
        error: 'Valid announcement fields and a future timezone-aware expiry timestamp are required',
      });
    }

    const announcement = await repository.createAnnouncement({
      id: randomUUID(),
      title: title.trim(),
      shortDescription: shortDescription.trim(),
      details,
      category: category || 'GENERAL',
      priority: priority || 'NORMAL',
      status: 'PUBLISHED',
      isVerifiedOfficial: true,
      source: req.user?.fullName || 'मेला नियंत्रण कक्ष',
      publishedAt: new Date().toISOString(),
      expiresAt: new Date(expiryTimestamp).toISOString(),
      createdBy: req.user?.id,
    });
    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'PUBLISH_ANNOUNCEMENT',
      entity: 'Announcement',
      entityId: announcement.id,
      newValueSummary: `Title: ${announcement.title} (${announcement.priority})`,
      ipAddress: req.ip,
    });
    return res.status(201).json({ success: true, announcement });
  })
);

announcementsRouter.patch(
  '/:id/status',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const status = req.body.status;
    if (typeof status !== 'string' || !statuses.includes(status as DbAnnouncementStatus)) {
      return res.status(400).json({ error: 'Valid announcement status required' });
    }
    if (status === 'PUBLISHED') {
      const existing = await repository.getAnnouncements(false);
      const announcement = existing.find((item) => item.id === req.params.id);
      if (!announcement) return res.status(404).json({ error: 'Announcement not found' });
      if (!announcement.expiresAt || Date.parse(announcement.expiresAt) <= Date.now()) {
        return res.status(400).json({ error: 'An explicit future expiry is required to publish this announcement' });
      }
    }
    const announcement = await repository.updateAnnouncementStatus(req.params.id, status as DbAnnouncementStatus);
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });
    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'UPDATE_ANNOUNCEMENT_STATUS',
      entity: 'Announcement',
      entityId: announcement.id,
      newValueSummary: `Status set to ${announcement.status}`,
      ipAddress: req.ip,
    });
    return res.json({ success: true, announcement });
  })
);

announcementsRouter.post(
  '/route-alerts',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const {
      title,
      type,
      roadName,
      reason,
      affectedArea,
      alternativeRouteAdvice,
      latitude,
      longitude,
      startTime,
      endTime,
    } = req.body ?? {};
    const validTypes = ['ROUTE_ALERT', 'ROAD_CLOSURE', 'DIVERSION'];
    const alertType = (
      typeof type === 'string' && validTypes.includes(type) ? type : 'DIVERSION'
    ) as 'ROUTE_ALERT' | 'ROAD_CLOSURE' | 'DIVERSION';
    const lat = Number(latitude ?? 24.6538);
    const lng = Number(longitude ?? 84.4365);
    if (
      typeof title !== 'string' || !title.trim() || title.length > 200 ||
      typeof roadName !== 'string' || !roadName.trim() || roadName.length > 200 ||
      typeof reason !== 'string' || !reason.trim() || reason.length > 1000 ||
      !Number.isFinite(lat) || lat < -90 || lat > 90 ||
      !Number.isFinite(lng) || lng < -180 || lng > 180
    ) {
      return res.status(400).json({ error: 'Valid route alert title, road name, reason, and coordinates are required.' });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const parentAnnouncement = await repository.createAnnouncement({
      id: randomUUID(),
      title: title.trim(),
      shortDescription: reason.trim(),
      category: 'ROUTE',
      priority: alertType === 'ROAD_CLOSURE' ? 'URGENT' : 'IMPORTANT',
      status: 'PUBLISHED',
      isVerifiedOfficial: true,
      source: req.user?.fullName || 'मेला यातायात नियंत्रण कक्ष',
      publishedAt: now.toISOString(),
      expiresAt,
      createdBy: req.user?.id,
    });

    const alert = await repository.createRouteAlert({
      id: randomUUID(),
      announcementId: parentAnnouncement.id,
      type: alertType,
      title: title.trim(),
      roadName: roadName.trim(),
      reason: reason.trim(),
      affectedArea: typeof affectedArea === 'string' && affectedArea.trim() ? affectedArea.trim() : roadName.trim(),
      latitude: lat,
      longitude: lng,
      radiusMeters: 350,
      startTime: typeof startTime === 'string' && startTime.trim() ? startTime.trim() : '05:00 AM',
      endTime: typeof endTime === 'string' && endTime.trim() ? endTime.trim() : '11:00 PM',
      alternativeRouteAvailable: Boolean(typeof alternativeRouteAdvice === 'string' && alternativeRouteAdvice.trim()),
      alternativeRouteAdvice: typeof alternativeRouteAdvice === 'string' ? alternativeRouteAdvice.trim() : undefined,
      isActive: true,
      isVerified: true,
    });

    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'CREATE_ROUTE_ALERT',
      entity: 'RouteAlert',
      entityId: alert.id,
      newValueSummary: `${alert.title} (${alert.roadName})`,
      ipAddress: req.ip,
    });

    return res.status(201).json({ success: true, alert, announcement: parentAnnouncement });
  })
);

announcementsRouter.patch(
  '/route-alerts/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    if (typeof req.body.isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive boolean flag required' });
    }
    const alert = await repository.toggleRouteAlert(req.params.id, req.body.isActive);
    if (!alert) return res.status(404).json({ error: 'Route alert not found' });
    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'TOGGLE_ROUTE_ALERT',
      entity: 'RouteAlert',
      entityId: alert.id,
      newValueSummary: `Active set to ${alert.isActive}`,
      ipAddress: req.ip,
    });
    return res.json({ success: true, alert });
  })
);
