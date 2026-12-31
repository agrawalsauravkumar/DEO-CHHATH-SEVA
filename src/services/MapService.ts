import './leafletSafePatch';
import L from 'leaflet';
import { OnlineMapProvider } from './MapProvider';
import { POICategory } from './POIService';
import { OFFLINE_TILE_CACHE_NAME, getCanonicalTileUrl } from './OfflineMapService';

const tileConfig = new OnlineMapProvider().getTileConfig();

// Transparent 1x1 PNG fallback when a tile is unavailable offline without breaking Leaflet layout
const EMPTY_TILE_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

export interface CachedTileLayerOptions extends L.TileLayerOptions {
  onTileStatus?: (info: { servedFromCache: boolean; networkError: boolean }) => void;
}

class CachedTileLayer extends L.TileLayer {
  private onTileStatus?: CachedTileLayerOptions['onTileStatus'];
  private objectUrls = new WeakMap<HTMLImageElement, string>();
  private okCount = 0;
  private failCount = 0;
  private statusTimer: number | null = null;
  private lastServedCache = false;

  constructor(urlTemplate: string, options: CachedTileLayerOptions = {}) {
    const { onTileStatus, ...leafletOpts } = options;
    super(urlTemplate, leafletOpts);
    this.onTileStatus = onTileStatus;
    this.on('tileunload', (e: L.TileEvent) => {
      const img = e.tile as HTMLImageElement;
      const objUrl = this.objectUrls.get(img);
      if (objUrl) {
        URL.revokeObjectURL(objUrl);
        this.objectUrls.delete(img);
      }
    });
    this.on('loading', () => {
      this.okCount = 0;
      this.failCount = 0;
      this.lastServedCache = false;
    });
  }

  private scheduleStatusReport() {
    if (!this.onTileStatus || typeof window === 'undefined') return;
    if (this.statusTimer !== null) return;
    this.statusTimer = window.setTimeout(() => {
      this.statusTimer = null;
      this.onTileStatus?.({
        servedFromCache: this.lastServedCache,
        // Only warn when tiles actually fail with little/no successful loads
        networkError: this.failCount > 0 && (this.okCount === 0 || this.failCount >= this.okCount),
      });
    }, 350);
  }

  override createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
    const tile = document.createElement('img');
    tile.alt = '';
    tile.setAttribute('role', 'presentation');
    tile.className = 'leaflet-tile';

    const networkUrl = this.getTileUrl(coords);
    const canonicalUrl = getCanonicalTileUrl(coords.z, coords.x, coords.y);

    const finishOk = (fromCache: boolean) => {
      this.okCount++;
      if (fromCache) this.lastServedCache = true;
      this.scheduleStatusReport();
      done(undefined, tile);
    };

    const finishFail = () => {
      this.failCount++;
      this.scheduleStatusReport();
      tile.src = EMPTY_TILE_DATA_URL;
      done(new Error('tile-unavailable'), tile);
    };

    const tryDirectImgFallback = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        finishFail();
        return;
      }
      tile.onload = () => finishOk(false);
      tile.onerror = () => finishFail();
      tile.src = networkUrl;
    };

    const resolveTile = async () => {
      // 1. Check Cache Storage first (works 100% offline in Web, PWA & Android WebView)
      if (typeof window !== 'undefined' && 'caches' in window) {
        try {
          const cache = await caches.open(OFFLINE_TILE_CACHE_NAME);
          const cached = (await cache.match(canonicalUrl)) || (await cache.match(networkUrl));
          if (cached) {
            const blob = await cached.blob();
            if (blob.size > 0) {
              const objUrl = URL.createObjectURL(blob);
              this.objectUrls.set(tile, objUrl);
              tile.onload = () => finishOk(true);
              tile.onerror = () => {
                URL.revokeObjectURL(objUrl);
                this.objectUrls.delete(tile);
                tryDirectImgFallback();
              };
              tile.src = objUrl;
              return;
            }
          }
        } catch {
          // Fall through to network
        }
      }

      // 2. If offline and not in cache, fail gracefully without hanging
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        finishFail();
        return;
      }

      // 3. Fetch via CORS so we can persist a reusable offline copy in Cache Storage
      try {
        const resp = await fetch(networkUrl, { mode: 'cors' });
        if (!resp.ok) {
          tryDirectImgFallback();
          return;
        }
        const blob = await resp.clone().blob();
        if (typeof window !== 'undefined' && 'caches' in window && blob.size > 0) {
          caches
            .open(OFFLINE_TILE_CACHE_NAME)
            .then((cache) => cache.put(canonicalUrl, resp))
            .catch(() => {
              // Ignore quota errors
            });
        }
        if (blob.size === 0) {
          tryDirectImgFallback();
          return;
        }
        const objUrl = URL.createObjectURL(blob);
        this.objectUrls.set(tile, objUrl);
        tile.onload = () => finishOk(false);
        tile.onerror = () => {
          URL.revokeObjectURL(objUrl);
          this.objectUrls.delete(tile);
          tryDirectImgFallback();
        };
        tile.src = objUrl;
      } catch {
        // Fallback to standard browser <img> load if fetch/CORS is blocked
        tryDirectImgFallback();
      }
    };

    void resolveTile();
    return tile;
  }
}

export const MapService = {
  TILE_URL: tileConfig.tileUrl,
  ATTRIBUTION: tileConfig.attribution,
  MAX_ZOOM: tileConfig.maxZoom,
  MIN_ZOOM: tileConfig.minZoom,

  createCachedTileLayer: (options?: CachedTileLayerOptions): L.TileLayer => {
    return new CachedTileLayer(tileConfig.tileUrl, {
      maxZoom: tileConfig.maxZoom,
      minZoom: tileConfig.minZoom,
      attribution: tileConfig.attribution,
      ...options,
    });
  },

  // Create customized high-contrast HTML icons for Leaflet markers
  createPOIIcon: (category: POICategory, isSelected: boolean = false): L.DivIcon => {
    let iconEmoji = '📍';
    let bgColor = '#d97706';
    let ringColor = '#fde68a';

    switch (category) {
      case 'RELIGIOUS':
        iconEmoji = '☀️';
        bgColor = '#b45309';
        ringColor = '#fde68a';
        break;
      case 'PARKING':
        iconEmoji = '🅿️';
        bgColor = '#4338ca';
        ringColor = '#c7d2fe';
        break;
      case 'SHUTTLE':
        iconEmoji = '🛺';
        bgColor = '#c2410c';
        ringColor = '#fed7aa';
        break;
      case 'MEDICAL':
        iconEmoji = '🚑';
        bgColor = '#be123c';
        ringColor = '#fecdd3';
        break;
      case 'TOILET':
        iconEmoji = '🚻';
        bgColor = '#047857';
        ringColor = '#a7f3d0';
        break;
      case 'WATER':
        iconEmoji = '💧';
        bgColor = '#0e7490';
        ringColor = '#a5f3fc';
        break;
      case 'HELP':
        iconEmoji = '🆘';
        bgColor = '#b91c1c';
        ringColor = '#fecaca';
        break;
      case 'POLICE':
        iconEmoji = '👮';
        bgColor = '#0B3B60';
        ringColor = '#bfdbfe';
        break;
      case 'ENTRY_GATE':
        iconEmoji = '⛩️';
        bgColor = '#d97706';
        ringColor = '#fef3c7';
        break;
      case 'EXIT_GATE':
        iconEmoji = '🚪';
        bgColor = '#b45309';
        ringColor = '#fed7aa';
        break;
      case 'PEDESTRIAN':
        iconEmoji = '🚶';
        bgColor = '#059669';
        ringColor = '#a7f3d0';
        break;
      case 'VEHICLE':
        iconEmoji = '🚗';
        bgColor = '#475569';
        ringColor = '#cbd5e1';
        break;
      case 'RESTRICTED':
        iconEmoji = '⛔';
        bgColor = '#dc2626';
        ringColor = '#fecaca';
        break;
      case 'EMERGENCY':
        iconEmoji = '🚨';
        bgColor = '#b91c1c';
        ringColor = '#fecdd3';
        break;
      case 'LOST_FOUND':
        iconEmoji = '📢';
        bgColor = '#7c3aed';
        ringColor = '#ddd6fe';
        break;
    }

    const size = isSelected ? 42 : 36;
    const border = isSelected ? '3px solid #f59e0b' : '2px solid #ffffff';
    const shadow = isSelected ? '0 8px 16px rgba(0,0,0,0.35)' : '0 4px 8px rgba(0,0,0,0.2)';

    const html = `
      <div style="
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        background-color: ${bgColor};
        border: ${border};
        box-shadow: ${shadow};
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${isSelected ? 20 : 18}px;
        color: #ffffff;
        cursor: pointer;
        transition: transform 0.15s ease-in-out;
        transform: ${isSelected ? 'scale(1.15)' : 'scale(1)'};
      ">
        <span>${iconEmoji}</span>
      </div>
    `;

    return L.divIcon({
      html,
      className: 'deo-custom-marker',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  },

  // Create User Location Marker Icon with pulse effect
  createUserLocationIcon: (lowAccuracy = false): L.DivIcon => {
    const pulse = lowAccuracy ? 'rgba(245, 124, 0, 0.16)' : 'rgba(245, 124, 0, 0.35)';
    const animation = lowAccuracy ? 'none' : 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite';
    const html = `
      <div style="position: relative; width: 28px; height: 28px;">
        <div style="
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: ${pulse};
          animation: ${animation};
        "></div>
        <div style="
          position: absolute;
          inset: 2px;
          border-radius: 50%;
          background: #F57C00;
          border: 3px solid #ffffff;
          box-shadow: 0 4px 8px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="width: 8px; height: 8px; border-radius: 50%; background: #ffffff;"></div>
        </div>
      </div>
    `;

    return L.divIcon({
      html,
      className: 'deo-user-marker',
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  },

  // Create Route Alert Marker Icon (Road Closure, Diversion, Route Alert)
  createRouteAlertIcon: (type: 'ROAD_CLOSURE' | 'DIVERSION' | 'ROUTE_ALERT'): L.DivIcon => {
    let emoji = '⚠️';
    let bgColor = '#ea580c';
    let borderColor = '#fed7aa';

    if (type === 'ROAD_CLOSURE') {
      emoji = '🚧';
      bgColor = '#dc2626';
      borderColor = '#fecaca';
    } else if (type === 'DIVERSION') {
      emoji = '↪️';
      bgColor = '#d97706';
      borderColor = '#fde68a';
    }

    const html = `
      <div style="position: relative; width: 38px; height: 38px;">
        <div style="
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: ${bgColor};
          opacity: 0.35;
          animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
        "></div>
        <div style="
          position: absolute;
          inset: 2px;
          border-radius: 50%;
          background: ${bgColor};
          border: 2px solid #ffffff;
          box-shadow: 0 4px 10px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          cursor: pointer;
        ">
          <span>${emoji}</span>
        </div>
      </div>
    `;

    return L.divIcon({
      html,
      className: 'deo-route-alert-marker',
      iconSize: [38, 38],
      iconAnchor: [19, 19],
    });
  },
};
