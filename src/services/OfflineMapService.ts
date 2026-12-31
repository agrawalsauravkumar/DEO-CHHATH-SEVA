/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { POIItem } from './POIService';
import { DEFAULT_AUTHENTIC_FACILITIES, MapFacilityService } from './MapFacilityService';

export const OFFLINE_TILE_CACHE_NAME = 'deo-map-tiles-v1';

// Bounding box covering real OSM Deo Sun Temple (24.65871), CHC Hospital (24.66107), ponds & parkings
const DEO_TILE_BOUNDS = {
  minLat: 24.645,
  maxLat: 24.670,
  minLng: 84.418,
  maxLng: 84.445,
};
const DEO_TILE_MIN_ZOOM = 13;
const DEO_TILE_MAX_ZOOM = 17;

function lngToTileX(lng: number, zoom: number): number {
  return Math.floor(((lng + 180) / 360) * Math.pow(2, zoom));
}

function latToTileY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return Math.floor(
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * Math.pow(2, zoom)
  );
}

export function getCanonicalTileUrl(z: number, x: number, y: number): string {
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
}

export function getDeoOfflineTileUrls(): string[] {
  const urls: string[] = [];
  for (let z = DEO_TILE_MIN_ZOOM; z <= DEO_TILE_MAX_ZOOM; z++) {
    const xMin = lngToTileX(DEO_TILE_BOUNDS.minLng, z);
    const xMax = lngToTileX(DEO_TILE_BOUNDS.maxLng, z);
    const yMin = latToTileY(DEO_TILE_BOUNDS.maxLat, z);
    const yMax = latToTileY(DEO_TILE_BOUNDS.minLat, z);
    for (let x = xMin; x <= xMax; x++) {
      for (let y = yMin; y <= yMax; y++) {
        urls.push(getCanonicalTileUrl(z, x, y));
      }
    }
  }
  return urls;
}

const ALL_DEO_TILE_URLS = getDeoOfflineTileUrls();

export function formatBytesDisplay(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface OfflinePackageMetadata {
  id: string;
  name: string;
  area: string;
  version: string;
  dataSizeBytes: number;
  dataSizeDisplay: string;
  downloadedAt: string | null;
  updatedAt: string | null;
  status: 'not_downloaded' | 'downloading' | 'ready' | 'update_available' | 'error';
  errorMessage?: string;
  poiCount: number;
  routeCount: number;
  cachedTileCount?: number;
  totalTileCount?: number;
  tilePackageFormat: string;
}

export interface OfflineRouteItem {
  id: string;
  name: string;
  fromName: string;
  toName: string;
  fromCoords: [number, number];
  toCoords: [number, number];
  distanceMeters: number;
  walkingMinutes: number;
  waypoints: [number, number][];
  isAccessible: boolean;
  notes: string;
}

const STORAGE_KEY_META = 'deo_offline_map_package_v1';
const STORAGE_KEY_ROUTES = 'deo_offline_map_routes_v1';

export const DEO_OFFLINE_WALKING_ROUTES: OfflineRouteItem[] = [
  {
    id: 'offline-route-1',
    name: 'पार्किंग 1 (हाई स्कूल मैदान) ➔ देव सूर्य मंदिर पैदल मार्ग',
    fromName: 'पार्किंग 1 (राजा जगन्नाथ उच्च विद्यालय)',
    toName: 'देव सूर्य मंदिर मुख्य द्वार',
    fromCoords: [24.6508, 84.4325],
    toCoords: [24.65871, 84.436984],
    distanceMeters: 1277,
    walkingMinutes: 15,
    waypoints: [
      [24.6508, 84.4325],
      [24.6528, 84.4348],
      [24.6552, 84.4362],
      [24.6572, 84.4368],
      [24.65871, 84.436984],
    ],
    isAccessible: true,
    notes: 'मुख्य पक्का मार्ग, प्रकाश व्यवस्था व पेयजल बूथ उपलब्ध।',
  },
  {
    id: 'offline-route-2',
    name: 'देव सूर्य मंदिर ➔ सूर्य कुंड मुख्य अर्घ्य घाट',
    fromName: 'देव सूर्य मंदिर चौक',
    toName: 'सूर्य कुंड अर्घ्य घाट',
    fromCoords: [24.65871, 84.436984],
    toCoords: [24.6538, 84.4375],
    distanceMeters: 560,
    walkingMinutes: 7,
    waypoints: [
      [24.65871, 84.436984],
      [24.6568, 84.4372],
      [24.6552, 84.4374],
      [24.6538, 84.4375],
    ],
    isAccessible: true,
    notes: 'सीधा सुलभ मार्ग, रैंप व स्टील बैरिकेडिंग से सुरक्षित।',
  },
  {
    id: 'offline-route-3',
    name: 'सूर्य मंदिर ➔ रुद्र कुंड घाट संपर्क पथ',
    fromName: 'सूर्य मंदिर परिसर',
    toName: 'रुद्र कुंड घाट',
    fromCoords: [24.65871, 84.436984],
    toCoords: [24.6525, 84.4358],
    distanceMeters: 740,
    walkingMinutes: 9,
    waypoints: [
      [24.65871, 84.436984],
      [24.6564, 84.4366],
      [24.6542, 84.4361],
      [24.6525, 84.4358],
    ],
    isAccessible: false,
    notes: 'रुद्र कुंड संपर्क मार्ग, भीड़ नियंत्रण हेतु वन-वे मार्ग।',
  },
  {
    id: 'offline-route-4',
    name: 'पार्किंग 2 (डिग्री कॉलेज) ➔ मंदिर चौक शटल व पैदल मार्ग',
    fromName: 'पार्किंग 2 (देव डिग्री कॉलेज)',
    toName: 'सूर्य मंदिर चौक',
    fromCoords: [24.6565, 84.4285],
    toCoords: [24.65871, 84.436984],
    distanceMeters: 1050,
    walkingMinutes: 13,
    waypoints: [
      [24.6565, 84.4285],
      [24.6572, 84.4315],
      [24.6581, 84.4345],
      [24.65871, 84.436984],
    ],
    isAccessible: true,
    notes: 'ई-रिक्शा शटल बस सेवा एवं पैदल पथ दोनों उपलब्ध।',
  },
  {
    id: 'offline-route-5',
    name: 'सामुदायिक स्वास्थ्य केंद्र (अस्पताल) ➔ सूर्य कुंड आपातकालीन पथ',
    fromName: 'सामुदायिक स्वास्थ्य केंद्र देव',
    toName: 'सूर्य कुंड प्राथमिक चिकित्सा शिविर',
    fromCoords: [24.661068, 84.432698],
    toCoords: [24.6538, 84.4375],
    distanceMeters: 960,
    walkingMinutes: 12,
    waypoints: [
      [24.661068, 84.432698],
      [24.6588, 84.4342],
      [24.6562, 84.4359],
      [24.6538, 84.4375],
    ],
    isAccessible: true,
    notes: 'आपातकालीन एम्बुलेंस व स्ट्रेचर आरक्षित कॉरिडोर।',
  },
];

let activeAbortController: AbortController | null = null;

export const OfflineMapService = {
  TARGET_AREA: 'देव, औरंगाबाद, बिहार (Deo Shrine Area)',

  cancelDownload: (): void => {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
  },

  getAvailableStorageEstimate: async (): Promise<string> => {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        if (estimate.quota !== undefined && estimate.usage !== undefined) {
          const availableBytes = Math.max(0, estimate.quota - estimate.usage);
          if (availableBytes > 1024 * 1024 * 1024) {
            return (availableBytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB उपलब्ध';
          }
          return Math.round(availableBytes / (1024 * 1024)) + ' MB उपलब्ध';
        }
      } catch {
        // fallback
      }
    }
    return 'पर्याप्त डिस्क स्टोरेज उपलब्ध';
  },

  isOfflineMapAvailable: (): boolean => {
    if (typeof window === 'undefined') return false;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_META);
      if (!stored) return false;
      const parsed: OfflinePackageMetadata = JSON.parse(stored);
      return parsed.status === 'ready';
    } catch {
      return false;
    }
  },

  getStatusMessage: (): string => {
    return OfflineMapService.isOfflineMapAvailable()
      ? 'देव क्षेत्र का ऑफलाइन मैप सक्रिय है (Offline Map Ready)'
      : 'देव क्षेत्र का ऑफलाइन मैप डाउनलोड नहीं है';
  },

  getOfflineDataStatus: (): OfflinePackageMetadata => {
    const defaultMeta: OfflinePackageMetadata = {
      id: 'deo-offline-map-v2',
      name: 'देव सूर्य मंदिर व छठ मेला क्षेत्र',
      area: OfflineMapService.TARGET_AREA,
      version: '2.0.0',
      dataSizeBytes: 0,
      dataSizeDisplay: `~1.5–2.5 MB (${ALL_DEO_TILE_URLS.length} टाइलें)`,
      downloadedAt: null,
      updatedAt: null,
      status: 'not_downloaded',
      poiCount: DEFAULT_AUTHENTIC_FACILITIES.length,
      routeCount: DEO_OFFLINE_WALKING_ROUTES.length,
      cachedTileCount: 0,
      totalTileCount: ALL_DEO_TILE_URLS.length,
      tilePackageFormat: 'Real OpenStreetMap Tiles (Cache Storage z13–z17)',
    };

    if (typeof window === 'undefined') return defaultMeta;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_META);
      if (!stored) return defaultMeta;
      const parsed = JSON.parse(stored);
      return {
        ...defaultMeta,
        ...parsed,
        totalTileCount: ALL_DEO_TILE_URLS.length,
        poiCount: DEFAULT_AUTHENTIC_FACILITIES.length,
        routeCount: DEO_OFFLINE_WALKING_ROUTES.length,
      };
    } catch {
      return defaultMeta;
    }
  },

  getCachedTileStats: async (): Promise<{ count: number; total: number; bytes: number }> => {
    if (typeof window === 'undefined' || !('caches' in window)) {
      return { count: 0, total: ALL_DEO_TILE_URLS.length, bytes: 0 };
    }
    try {
      const cache = await caches.open(OFFLINE_TILE_CACHE_NAME);
      let count = 0;
      let bytes = 0;
      for (const url of ALL_DEO_TILE_URLS) {
        const match = await cache.match(url);
        if (match) {
          count++;
          const cl = Number(match.headers.get('content-length') || 0);
          if (cl > 0) bytes += cl;
        }
      }
      return { count, total: ALL_DEO_TILE_URLS.length, bytes };
    } catch {
      return { count: 0, total: ALL_DEO_TILE_URLS.length, bytes: 0 };
    }
  },

  downloadOfflineData: async (
    onProgress: (percent: number, detail?: string) => void
  ): Promise<{ success: boolean; error?: string; cachedTiles?: number; totalTiles?: number; sizeDisplay?: string }> => {
    if (typeof window === 'undefined') {
      return { success: false, error: 'ऑफ़लाइन डाउनलोड केवल ब्राउज़र या ऐप में उपलब्ध है।' };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        success: false,
        error: 'ऑफ़लाइन मैप डाउनलोड करने के लिए एक बार इंटरनेट कनेक्शन आवश्यक है।',
      };
    }

    activeAbortController = new AbortController();
    const signal = activeAbortController.signal;

    try {
      onProgress(2, 'सत्यापित स्थल और रास्ते सहेजे जा रहे हैं…');

      // 1. Sync & persist verified facilities & offline routes first
      try {
        await MapFacilityService.getVerifiedFacilities(signal);
      } catch (err) {
        if (signal.aborted) throw new Error('डाउनलोड रद्द किया गया।');
        console.warn('Facility sync during offline package download:', err);
      }
      localStorage.setItem(STORAGE_KEY_ROUTES, JSON.stringify(DEO_OFFLINE_WALKING_ROUTES));

      if (!('caches' in window)) {
        throw new Error('इस ब्राउज़र में Cache Storage उपलब्ध नहीं है। HTTPS या आधुनिक ब्राउज़र उपयोग करें।');
      }

      // 2. Real download & cache of Deo Shrine OpenStreetMap tiles (z13–z17, 175 tiles)
      const cache = await caches.open(OFFLINE_TILE_CACHE_NAME);
      const total = ALL_DEO_TILE_URLS.length;
      let completed = 0;
      let cachedCount = 0;
      let failedCount = 0;
      let totalBytes = 0;

      const queue = [...ALL_DEO_TILE_URLS];
      const concurrency = 3; // Polite concurrency for OSM public tile server

      const worker = async () => {
        while (queue.length > 0) {
          if (signal.aborted) return;
          const url = queue.shift();
          if (!url) return;

          try {
            const existing = await cache.match(url);
            if (existing) {
              cachedCount++;
              const blob = await existing.clone().blob().catch(() => null);
              if (blob) totalBytes += blob.size;
            } else {
              const resp = await fetch(url, { mode: 'cors', signal });
              if (resp.ok) {
                const cloneForSize = resp.clone();
                await cache.put(url, resp);
                const blob = await cloneForSize.blob().catch(() => null);
                if (blob) totalBytes += blob.size;
                cachedCount++;
              } else {
                failedCount++;
              }
              // Gentle spacing to respect OSM tile usage policy
              await new Promise((r) => setTimeout(r, 40));
            }
          } catch (err) {
            if (signal.aborted) return;
            failedCount++;
          } finally {
            completed++;
            const pct = Math.min(99, 5 + Math.round((completed / total) * 94));
            onProgress(pct, `${cachedCount}/${total} मैप टाइलें सेव हुईं`);
          }
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => worker()));

      if (signal.aborted) {
        throw new Error('डाउनलोड रद्द किया गया।');
      }

      if (cachedCount < Math.ceil(total * 0.5)) {
        return {
          success: false,
          error: `पर्याप्त मैप टाइलें डाउनलोड नहीं हो सकीं (${cachedCount}/${total})। इंटरनेट जाँचकर पुनः प्रयास करें।`,
          cachedTiles: cachedCount,
          totalTiles: total,
        };
      }

      const sizeDisplay = formatBytesDisplay(totalBytes);
      const now = new Date().toISOString();
      const meta: OfflinePackageMetadata = {
        id: 'deo-offline-map-v2',
        name: 'देव सूर्य मंदिर व छठ मेला क्षेत्र',
        area: OfflineMapService.TARGET_AREA,
        version: '2.0.0',
        dataSizeBytes: totalBytes,
        dataSizeDisplay: `${sizeDisplay} (${cachedCount}/${total} टाइलें)`,
        downloadedAt: now,
        updatedAt: now,
        status: 'ready',
        poiCount: DEFAULT_AUTHENTIC_FACILITIES.length,
        routeCount: DEO_OFFLINE_WALKING_ROUTES.length,
        cachedTileCount: cachedCount,
        totalTileCount: total,
        tilePackageFormat: 'Real OpenStreetMap Tiles (Cache Storage z13–z17)',
      };
      localStorage.setItem(STORAGE_KEY_META, JSON.stringify(meta));
      onProgress(100, failedCount > 0 ? `${cachedCount}/${total} टाइलें सेव (${failedCount} छूटीं)` : `${cachedCount}/${total} टाइलें तैयार`);

      return { success: true, cachedTiles: cachedCount, totalTiles: total, sizeDisplay };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'ऑफलाइन डेटा डाउनलोड विफल हुआ।';
      return { success: false, error: message };
    } finally {
      activeAbortController = null;
    }
  },

  updateOfflineData: async (
    onProgress: (percent: number, detail?: string) => void
  ): Promise<{ success: boolean; error?: string; cachedTiles?: number; totalTiles?: number; sizeDisplay?: string }> => {
    return OfflineMapService.downloadOfflineData(onProgress);
  },

  deleteOfflineData: (): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(STORAGE_KEY_META);
      localStorage.removeItem(STORAGE_KEY_ROUTES);
      localStorage.removeItem('deo_chhath_offline_package_meta');
      localStorage.removeItem('deo_chhath_offline_pois');
      localStorage.removeItem('deo_chhath_offline_routes');
      localStorage.removeItem('deo_chhath_offline_downloaded');
      localStorage.removeItem('deo_chhath_dev_offline_sim');
      if ('caches' in window) {
        void caches.delete(OFFLINE_TILE_CACHE_NAME);
      }
    } catch (err) {
      console.warn('Error clearing offline map data:', err);
    }
  },

  getOfflinePOIs: (): POIItem[] => {
    return DEFAULT_AUTHENTIC_FACILITIES.map((f) => ({
      id: f.id,
      name: f.name,
      nameEn: f.nameEn || f.name,
      category: f.category,
      latitude: f.latitude,
      longitude: f.longitude,
      description: f.description,
      landmark: f.landmark || '',
      isDemo: false,
      source: f.source,
      lastUpdated: f.lastUpdated,
      accessibilityInfo: f.accessibilityInfo,
      isWheelchairAccessible: Boolean(f.accessibilityInfo),
    }));
  },

  getOfflineRoutes: (): OfflineRouteItem[] => {
    if (typeof window === 'undefined') return DEO_OFFLINE_WALKING_ROUTES;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ROUTES);
      if (stored) return JSON.parse(stored);
    } catch {
      // fallback
    }
    return DEO_OFFLINE_WALKING_ROUTES;
  },

  findOfflineRouteForDestination: (destinationPOIId: string): OfflineRouteItem | undefined => {
    const routes = OfflineMapService.getOfflineRoutes();
    return routes.find((r) =>
      r.name.toLowerCase().includes(destinationPOIId.toLowerCase()) ||
      r.toName.toLowerCase().includes(destinationPOIId.toLowerCase())
    ) || routes[0];
  },
};
