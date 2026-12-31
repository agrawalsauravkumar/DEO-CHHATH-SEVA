/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ParsedCoordinates {
  latitude: number;
  longitude: number;
}

const ALLOWED_GOOGLE_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'maps.google.com',
  'www.google.com',
  'google.com',
  'www.google.co.in',
  'google.co.in',
]);

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function isAllowedGoogleMapsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_GOOGLE_HOSTS.has(host)) return false;
    if (host === 'goo.gl' && !parsed.pathname.startsWith('/maps')) return false;
    return true;
  } catch {
    return false;
  }
}

export function isGoogleShortMapsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'maps.app.goo.gl' || (host === 'goo.gl' && parsed.pathname.startsWith('/maps'));
  } catch {
    return false;
  }
}

/**
 * Extracts exact latitude & longitude from a Google Maps URL or raw "lat, lng" pair.
 * Priority: exact pin (!3d/!4d) > query params (q/query/ll/center/destination/daddr) > @lat,lng > plain pair.
 */
export function extractCoordsFromGoogleMapsInput(input: string): ParsedCoordinates | null {
  if (!input || typeof input !== 'string') return null;
  const text = input.trim();
  if (!text) return null;

  // 1. Plain "lat, lng" or "lat lng"
  const plainMatch = text.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (plainMatch) {
    const lat = Number(plainMatch[1]);
    const lng = Number(plainMatch[2]);
    if (isValidLatLng(lat, lng)) return { latitude: lat, longitude: lng };
  }

  let decoded = text;
  try {
    decoded = decodeURIComponent(text);
  } catch {
    // Keep original if malformed encoding
  }

  // 2. Exact Google Maps pin (!3dLAT!4dLNG) — most accurate, beats camera center @lat,lng
  const pinMatches = [...decoded.matchAll(/!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/g)];
  if (pinMatches.length > 0) {
    const last = pinMatches[pinMatches.length - 1];
    const lat = Number(last[1]);
    const lng = Number(last[2]);
    if (isValidLatLng(lat, lng)) return { latitude: lat, longitude: lng };
  }

  // 3. Query parameters (?q=lat,lng, &query=..., ?ll=..., &center=..., ?destination=..., ?daddr=...)
  const queryMatch = decoded.match(
    /[?&](?:q|query|ll|center|destination|daddr|saddr|loc)=(?:loc:)?(-?\d{1,2}(?:\.\d+)?)\s*[+, ]\s*(-?\d{1,3}(?:\.\d+)?)/i
  );
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (isValidLatLng(lat, lng)) return { latitude: lat, longitude: lng };
  }

  // 4. Viewport URL format (/@24.65871,84.436984,17z)
  const atMatch = decoded.match(/@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)(?:[,/z]|$)/i);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidLatLng(lat, lng)) return { latitude: lat, longitude: lng };
  }

  // 5. Fallback /place/24.65871,84.436984 or search/24.65871,84.436984
  const pathMatch = decoded.match(/\/(?:place|search|dir)\/[^/?]*?(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/i);
  if (pathMatch) {
    const lat = Number(pathMatch[1]);
    const lng = Number(pathMatch[2]);
    if (isValidLatLng(lat, lng)) return { latitude: lat, longitude: lng };
  }

  return null;
}
