/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { repository } from '../db/repository';
import { DbFacilityCategory } from '../db/types';
import { AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { requirePersistentDatabase } from '../middleware/requirePersistentDatabase';
import {
  extractCoordsFromGoogleMapsInput,
  isAllowedGoogleMapsUrl,
} from '../../utils/googleMapsLink';

export const facilitiesRouter = Router();

const FACILITY_CATEGORIES: DbFacilityCategory[] = [
  'PARKING',
  'SHUTTLE',
  'MEDICAL',
  'TOILET',
  'WATER',
  'HELP',
  'RELIGIOUS',
  'POLICE',
  'ENTRY_GATE',
  'EXIT_GATE',
  'PEDESTRIAN',
  'VEHICLE',
  'RESTRICTED',
  'EMERGENCY',
  'LOST_FOUND',
];

function isFacilityCategory(value: unknown): value is DbFacilityCategory {
  return typeof value === 'string' && FACILITY_CATEGORIES.includes(value as DbFacilityCategory);
}

// Admin helper: securely resolve Google Maps links (including maps.app.goo.gl short links) into exact coordinates.
// Strict SSRF protection: HTTPS only, Google Maps hostname allowlist verified on every redirect hop.
facilitiesRouter.post(
  '/resolve-google-link',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'FACILITY_ADMIN'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const rawInput = req.body?.input;
    if (typeof rawInput !== 'string' || !rawInput.trim() || rawInput.length > 2048) {
      return res.status(400).json({ error: 'कृपया वैध Google Maps लिंक या निर्देशांक दर्ज करें।' });
    }

    const input = rawInput.trim();
    const direct = extractCoordsFromGoogleMapsInput(input);
    if (direct) {
      return res.json({
        success: true,
        latitude: direct.latitude,
        longitude: direct.longitude,
        resolvedUrl: input,
      });
    }

    if (!isAllowedGoogleMapsUrl(input)) {
      return res.status(400).json({
        error: 'केवल वैध Google Maps लिंक (maps.app.goo.gl / google.com/maps) या latitude, longitude ही स्वीकार्य हैं।',
      });
    }

    let currentUrl = input;
    const maxHops = 5;
    for (let hop = 0; hop < maxHops; hop++) {
      if (!isAllowedGoogleMapsUrl(currentUrl)) {
        return res.status(400).json({ error: 'लिंक किसी गैर-Google पते पर रीडायरेक्ट हुआ।' });
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      let resp: Response;
      try {
        resp = await fetch(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: { 'User-Agent': 'DeoChhathSevaApp/1.5' },
        });
      } catch {
        return res.status(502).json({
          error: 'Google Maps शॉर्ट लिंक खोला नहीं जा सका। कृपया ब्राउज़र में खोलकर पूरा लिंक पेस्ट करें।',
        });
      } finally {
        clearTimeout(timeout);
      }

      const location = resp.headers.get('location');
      if (resp.status >= 300 && resp.status < 400 && location) {
        try {
          currentUrl = new URL(location, currentUrl).toString();
        } catch {
          return res.status(400).json({ error: 'अमान्य रीडायरेक्ट लिंक प्राप्त हुआ।' });
        }
        const fromRedirect = extractCoordsFromGoogleMapsInput(currentUrl);
        if (fromRedirect) {
          return res.json({
            success: true,
            latitude: fromRedirect.latitude,
            longitude: fromRedirect.longitude,
            resolvedUrl: currentUrl,
          });
        }
        continue;
      }

      const finalCoords = extractCoordsFromGoogleMapsInput(currentUrl);
      if (finalCoords) {
        return res.json({
          success: true,
          latitude: finalCoords.latitude,
          longitude: finalCoords.longitude,
          resolvedUrl: currentUrl,
        });
      }

      const bodyText = await resp.text().catch(() => '');
      const bodyCoords = extractCoordsFromGoogleMapsInput(bodyText.slice(0, 80000));
      if (bodyCoords) {
        return res.json({
          success: true,
          latitude: bodyCoords.latitude,
          longitude: bodyCoords.longitude,
          resolvedUrl: currentUrl,
        });
      }

      break;
    }

    return res.status(400).json({
      error: 'इस लिंक में सटीक GPS निर्देशांक नहीं मिले। Google Maps पर पिन दबाकर Share → Copy link या "24.65871, 84.43698" पेस्ट करें।',
    });
  })
);

facilitiesRouter.get('/', asyncHandler(async (req, res) => {
  const category = req.query.category as string | undefined;
  if (category && !isFacilityCategory(category)) {
    return res.status(400).json({ error: 'Valid facility category required' });
  }
  const facilities = await repository.getFacilities(category);
  return res.json({ total: facilities.length, facilities });
}));

facilitiesRouter.get('/nearby', asyncHandler(async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const radius = Number(req.query.radius || 2000);
  const category = req.query.category as string | undefined;
  if (
    !Number.isFinite(lat) || lat < -90 || lat > 90 ||
    !Number.isFinite(lon) || lon < -180 || lon > 180 ||
    !Number.isFinite(radius) || radius < 1 || radius > 50000 ||
    (category !== undefined && !isFacilityCategory(category))
  ) {
    return res.status(400).json({ error: 'Valid coordinates, radius, and category required' });
  }

  const results = await repository.getNearbyFacilities(lat, lon, radius, category);
  return res.json({
    userLocation: { latitude: lat, longitude: lon },
    radiusMeters: radius,
    count: results.length,
    results,
  });
}));

facilitiesRouter.get('/:id', asyncHandler(async (req, res) => {
  const facility = await repository.getFacilityById(req.params.id);
  if (!facility) return res.status(404).json({ error: 'Facility not found' });
  return res.json(facility);
}));

facilitiesRouter.post(
  '/',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'FACILITY_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { name, nameEn, category, latitude, longitude, address, description, phone } = req.body;
    if (
      typeof name !== 'string' || !name.trim() || name.length > 200 ||
      (nameEn !== undefined && (typeof nameEn !== 'string' || nameEn.length > 200)) ||
      !isFacilityCategory(category) ||
      typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      typeof longitude !== 'number' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
      (address !== undefined && (typeof address !== 'string' || address.length > 500)) ||
      (description !== undefined && (typeof description !== 'string' || description.length > 4000)) ||
      (phone !== undefined && (typeof phone !== 'string' || phone.length > 50))
    ) {
      return res.status(400).json({ error: 'Valid name, category, coordinates, and optional details required' });
    }

    const now = new Date().toISOString();
    const facility = await repository.createFacility({
      id: randomUUID(),
      name: name.trim(),
      nameEn,
      category,
      latitude,
      longitude,
      address,
      description,
      phone,
      isVerified: true,
      isActive: true,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    });
    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'CREATE_FACILITY',
      entity: 'Facility',
      entityId: facility.id,
      newValueSummary: `Created facility ${facility.name} (${facility.category})`,
      ipAddress: req.ip,
    });
    return res.status(201).json(facility);
  })
);

facilitiesRouter.put(
  '/:id',
  requireAuth,
  requireRole('SUPER_ADMIN', 'ADMIN', 'FACILITY_ADMIN'),
  requirePersistentDatabase,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const allowedKeys = [
      'name', 'nameEn', 'category', 'latitude', 'longitude', 'address', 'description', 'phone',
      'isVerified', 'isActive', 'isArchived',
    ];
    if (Object.keys(req.body).some((key) => !allowedKeys.includes(key))) {
      return res.status(400).json({ error: 'Unsupported facility field' });
    }
    const updated = await repository.updateFacility(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Facility not found' });
    await repository.logAudit({
      userId: req.user?.id,
      userName: req.user?.fullName,
      action: 'UPDATE_FACILITY',
      entity: 'Facility',
      entityId: updated.id,
      newValueSummary: `Updated facility ${updated.name}`,
      ipAddress: req.ip,
    });
    return res.json(updated);
  })
);
