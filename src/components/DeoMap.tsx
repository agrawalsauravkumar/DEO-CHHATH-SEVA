import React, { useEffect, useRef, useState, useMemo } from 'react';
import '../services/leafletSafePatch';
import L from 'leaflet';
import { useApp } from '../context/AppContext';
import { POIService, POIItem, POICategory, DEO_DEFAULT_CENTER } from '../services/POIService';
import { MapFacilityService } from '../services/MapFacilityService';
import { LocationService } from '../services/LocationService';
import { MapService } from '../services/MapService';
import { OfflineMapService } from '../services/OfflineMapService';
import { LocationItem, MapFacility } from '../types';
import {
  ZoomIn,
  ZoomOut,
  Navigation,
  Check,
  Filter,
  X,
  Loader2,
  RefreshCw,
  WifiOff,
  Info as InfoIcon,
  Layers,
  LocateFixed,
  ArrowLeft,
  Search,
  ExternalLink,
} from 'lucide-react';

interface Props {
  heightClass?: string;
  showRouteLine?: boolean;
  routeGeometry?: [number, number][];
  onNavigateToPreview?: (item: LocationItem) => void;
  centerOnUserByDefault?: boolean;
  followUser?: boolean;
  hidePoiCard?: boolean;
  cleanRouteView?: boolean;
  googleMapsUi?: boolean;
  onBack?: () => void;
}

export const DeoMap: React.FC<Props> = ({
  heightClass = 'h-[500px]',
  showRouteLine = false,
  routeGeometry,
  onNavigateToPreview,
  centerOnUserByDefault = true,
  followUser = false,
  hidePoiCard = false,
  cleanRouteView = false,
  googleMapsUi = false,
  onBack,
}) => {
  const {
    selectedMapItem,
    setSelectedMapItem,
    deviceLocation,
    locationStatus,
    locationErrorMessage,
    requestDeviceLocation,
    isOnline,
    navigate,
    language,
  } = useApp();
  const isEnglish = language === 'en';

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const userAccuracyCircleRef = useRef<L.Circle | null>(null);
  const routeLineRef = useRef<L.LayerGroup | L.Polyline | null>(null);
  const offlineRoutesLayerRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const satelliteLayerRef = useRef<L.TileLayer | null>(null);
  const centerOnNextLocationRef = useRef(false);
  const previousOnlineRef = useRef(isOnline);
  const hasCenteredRouteRef = useRef(false);
  const lastFittedRouteKeyRef = useRef<string>('');
  const [isFollowPausedByDrag, setIsFollowPausedByDrag] = useState(false);
  const isFollowActiveRef = useRef(false);
  isFollowActiveRef.current = followUser && !isFollowPausedByDrag;

  const [mapStyle, setMapStyle] = useState<'STREET' | 'SATELLITE'>('STREET');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeQuickCat, setActiveQuickCat] = useState<'ALL' | POICategory>('ALL');

  const [tileError, setTileError] = useState<boolean>(false);
  const [tilesFromCache, setTilesFromCache] = useState<boolean>(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState<boolean>(false);
  const [infoModalOpen, setInfoModalOpen] = useState<boolean>(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [facilities, setFacilities] = useState<MapFacility[]>([]);
  const [facilityLoadStatus, setFacilityLoadStatus] = useState<'loading' | 'loaded' | 'bundled' | 'cached' | 'unavailable' | 'error'>('loading');
  const [facilityCacheTimestamp, setFacilityCacheTimestamp] = useState<number | null>(null);
  const [facilityReload, setFacilityReload] = useState(0);

  // Category filter state
  const [enabledCategories, setEnabledCategories] = useState<Record<POICategory, boolean>>({
    RELIGIOUS: true,
    PARKING: true,
    SHUTTLE: true,
    MEDICAL: true,
    TOILET: true,
    WATER: true,
    HELP: true,
    POLICE: true,
    ENTRY_GATE: true,
    EXIT_GATE: true,
    PEDESTRIAN: true,
    VEHICLE: true,
    RESTRICTED: true,
    EMERGENCY: true,
    LOST_FOUND: true,
  });

  // Selected POI item
  const verifiedPOIs = useMemo<POIItem[]>(
    () =>
      facilities.map((facility) => ({
        id: facility.id,
        name: facility.name,
        nameEn: facility.nameEn || facility.name,
        category: facility.category,
        latitude: facility.latitude,
        longitude: facility.longitude,
        description: facility.description,
        landmark: facility.landmark || '',
        isDemo: false,
        source: facility.source,
        lastUpdated: facility.lastUpdated,
        accessibilityInfo: facility.accessibilityInfo,
        isWheelchairAccessible: Boolean(facility.accessibilityInfo),
      })),
    [facilities]
  );
  const [selectedPOI, setSelectedPOI] = useState<POIItem | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setFacilityLoadStatus('loading');
    MapFacilityService.getVerifiedFacilities(controller.signal)
      .then((result) => {
        setFacilities(result.facilities);
        setFacilityCacheTimestamp(result.source === 'CACHE' ? result.syncedAt ?? null : null);
        setFacilityLoadStatus(
          result.facilities.length === 0
            ? 'unavailable'
            : result.source === 'CACHE'
              ? 'cached'
              : result.source === 'BUNDLED'
                ? 'bundled'
                : 'loaded'
        );
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error('Verified map facilities could not be loaded:', error);
        setFacilityLoadStatus('error');
      });
    return () => controller.abort();
  }, [facilityReload, isOnline]);

  // Sync selectedMapItem changes from outside (e.g., Destination Search selection)
  useEffect(() => {
    if (selectedMapItem) {
      const match = verifiedPOIs.find(
        (p) => p.id === selectedMapItem.id || p.name === selectedMapItem.name
      );
      if (match) setSelectedPOI(match);
      const map = mapInstanceRef.current;
      if (
        !selectedMapItem.isDemo &&
        selectedMapItem.latitude !== undefined &&
        selectedMapItem.longitude !== undefined &&
        map &&
        (map as any)._mapPane
      ) {
        map.flyTo([selectedMapItem.latitude, selectedMapItem.longitude], 16, { duration: 0.8 });
      }
    }
  }, [selectedMapItem, verifiedPOIs]);

  // 1. Initialize Real Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Reset any dangling leaflet identifier on the DOM element
    if ((mapContainerRef.current as any)._leaflet_id) {
      delete (mapContainerRef.current as any)._leaflet_id;
    }

    // Determine initial center: if device location available and centerOnUserByDefault, start there; else Deo center
    const initialCenter: [number, number] =
      centerOnUserByDefault && deviceLocation
        ? [deviceLocation.latitude, deviceLocation.longitude]
        : [DEO_DEFAULT_CENTER.latitude, DEO_DEFAULT_CENTER.longitude];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: DEO_DEFAULT_CENTER.zoom,
      zoomControl: false, // We use custom large touch controls
      attributionControl: true,
    });

    const tileLayer = MapService.createCachedTileLayer({
      onTileStatus: ({ servedFromCache, networkError }) => {
        if (networkError) {
          setTileError(true);
        } else {
          setTileError(false);
          if (servedFromCache) setTilesFromCache(true);
        }
      },
    });

    tileLayer.on('load', () => {
      // Clear transient banner once viewport finishes resolving
    });

    tileLayerRef.current = tileLayer;
    // Always keep CachedTileLayer mounted so downloaded/cached tiles render offline too!
    tileLayer.addTo(map);

    // Layer group for POI markers
    const markersLayer = L.layerGroup().addTo(map);
    markersLayerRef.current = markersLayer;

    // Pause live camera follow cleanly whenever the user manually pans the map
    map.on('dragstart', () => {
      setIsFollowPausedByDrag(true);
    });

    mapInstanceRef.current = map;

    // 1. Setup ResizeObserver for responsive container resizing on mobile
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
          try {
            mapInstanceRef.current.invalidateSize();
          } catch {
            // Container not ready
          }
        }
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    const handleWindowResize = () => {
      if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
        try {
          mapInstanceRef.current.invalidateSize();
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('resize', handleWindowResize);
    window.addEventListener('orientationchange', handleWindowResize);

    // Invalidate size safely after container settles
    const settleTimer = window.setTimeout(() => {
      if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
        try {
          map.invalidateSize();
        } catch {
          // container not ready yet
        }
      }
    }, 200);

    return () => {
      window.clearTimeout(settleTimer);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      window.removeEventListener('resize', handleWindowResize);
      window.removeEventListener('orientationchange', handleWindowResize);
      if (mapInstanceRef.current) {
        try {
          map.scrollWheelZoom?.disable();
          map.doubleClickZoom?.disable();
          map.touchZoom?.disable();
          map.stop();
          map.off();
          map.remove();
        } catch (err) {
          // teardown safety
        }
        mapInstanceRef.current = null;
      }
      tileLayerRef.current = null;
      if (mapContainerRef.current) {
        delete (mapContainerRef.current as any)._leaflet_id;
      }
    };
  }, []);

  // Offline walking routes layer
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (offlineRoutesLayerRef.current) {
      map.removeLayer(offlineRoutesLayerRef.current);
      offlineRoutesLayerRef.current = null;
    }

    if (!isOnline && !showRouteLine && OfflineMapService.isOfflineMapAvailable()) {
      const offlineLayer = L.layerGroup().addTo(map);
      const routes = OfflineMapService.getOfflineRoutes();
      routes.forEach((route) => {
        const line = L.polyline(route.waypoints, {
          color: '#F47B20',
          weight: 4,
          dashArray: '6, 6',
          opacity: 0.85,
        });
        line.bindPopup(`<b>${route.name}</b><br/>दूरी: ${route.distanceMeters} मी (${route.walkingMinutes} मिनट)`);
        line.addTo(offlineLayer);
      });
      offlineRoutesLayerRef.current = offlineLayer;
    }
  }, [isOnline, showRouteLine]);

  useEffect(() => {
    if (previousOnlineRef.current === isOnline) return;
    previousOnlineRef.current = isOnline;
    const map = mapInstanceRef.current;
    if (!map) return;
    // Keep CachedTileLayer attached in both modes; refresh missing tiles when back online.
    if (isOnline) {
      setTileError(false);
      tileLayerRef.current?.redraw();
      map.invalidateSize();
    } else {
      tileLayerRef.current?.redraw();
    }
  }, [isOnline]);

  // 2. Render and Update POI Markers based on active category filters
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    const markersLayer = markersLayerRef.current;
    markersLayer.clearLayers();

    // In clean route preview / live navigation, always hide cluttered POI pins (even while loading route)
    if (cleanRouteView) {
      return;
    }

    const filteredPOIs = verifiedPOIs.filter((poi) => enabledCategories[poi.category]);

    filteredPOIs.forEach((poi) => {
      const isSelected = selectedPOI?.id === poi.id;
      const icon = MapService.createPOIIcon(poi.category, isSelected);

      const marker = L.marker([poi.latitude, poi.longitude], {
        icon,
        title: poi.name,
        zIndexOffset: isSelected ? 1000 : 100,
      });

      marker.on('click', () => {
        setSelectedPOI(poi);
        // Also update app context selectedMapItem for downstream screens
        setSelectedMapItem({
          id: poi.id,
          name: poi.name,
          nameEn: poi.nameEn,
          category:
            poi.category === 'RELIGIOUS'
              ? 'temple'
              : (poi.category.toLowerCase() as any),
          distance: 'रूट सेवा उपलब्ध नहीं',
          walkingTime: 'रूट सेवा उपलब्ध नहीं',
          description: poi.description,
          landmark: poi.landmark,
          latitude: poi.latitude,
          longitude: poi.longitude,
          isDemo: false,
          x: 50,
          y: 50,
          isWheelchairAccessible: poi.isWheelchairAccessible,
        });

        // Pan map smoothly to marker
        const map = mapInstanceRef.current;
        if (map && (map as any)._mapPane) {
          try {
            map.panTo([poi.latitude, poi.longitude], {
              animate: true,
              duration: 0.5,
            });
          } catch {
            // Safe catch
          }
        }
      });

      marker.addTo(markersLayer);
    });
  }, [enabledCategories, selectedPOI, verifiedPOIs, cleanRouteView, showRouteLine]);

  // 3. Render & smoothly update Real Device GPS Marker (in-place updates = zero flicker while walking!)
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (deviceLocation && (locationStatus === 'success' || locationStatus === 'low-accuracy' || locationStatus === 'loading')) {
      const userLatLng: [number, number] = [deviceLocation.latitude, deviceLocation.longitude];
      const isLowAcc = locationStatus === 'low-accuracy';
      const icon = MapService.createUserLocationIcon(isLowAcc, deviceLocation.heading);

      if (userAccuracyCircleRef.current) {
        userAccuracyCircleRef.current.setLatLng(userLatLng);
        userAccuracyCircleRef.current.setRadius(Math.max(1, deviceLocation.accuracy));
      } else {
        userAccuracyCircleRef.current = L.circle(userLatLng, {
          radius: Math.max(1, deviceLocation.accuracy),
          color: isLowAcc ? '#F57C00' : '#0B5E8E',
          fillColor: isLowAcc ? '#F57C00' : '#0B5E8E',
          fillOpacity: 0.12,
          weight: 1.5,
          dashArray: '4, 4',
        }).addTo(map);
      }

      if (userMarkerRef.current) {
        userMarkerRef.current.setLatLng(userLatLng);
        userMarkerRef.current.setIcon(icon);
      } else {
        userMarkerRef.current = L.marker(userLatLng, {
          icon,
          title: isLowAcc
            ? 'आपका अनुमानित डिवाइस स्थान'
            : 'आप यहाँ हैं (लाइव GPS)',
          zIndexOffset: 2000,
        }).addTo(map);
      }

      if (centerOnNextLocationRef.current && (map as any)._mapPane) {
        const zoom =
          deviceLocation.accuracy > 400
            ? Math.max(12, 16 - Math.ceil(Math.log2(deviceLocation.accuracy / 100)))
            : followUser
              ? 17
              : 16;
        map.flyTo(userLatLng, zoom, { duration: 0.65 });
        centerOnNextLocationRef.current = false;
        setStatusToast(null);
      } else if (isFollowActiveRef.current && (map as any)._mapPane) {
        try {
          if (!hasCenteredRouteRef.current) {
            hasCenteredRouteRef.current = true;
            map.setView(userLatLng, Math.max(map.getZoom(), 17), { animate: true, duration: 0.5 });
          } else {
            map.panTo(userLatLng, { animate: true, duration: 0.45 });
          }
        } catch {
          // ignore transient pane transitions
        }
      }
    } else {
      if (userMarkerRef.current) {
        map.removeLayer(userMarkerRef.current);
        userMarkerRef.current = null;
      }
      if (userAccuracyCircleRef.current) {
        map.removeLayer(userAccuracyCircleRef.current);
        userAccuracyCircleRef.current = null;
      }
    }
  }, [deviceLocation, locationStatus, followUser]);

  // 4. Render Google-Maps-style route line (faded gray behind you, vibrant blue ahead of you!)
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
    }

    if (showRouteLine && routeGeometry && routeGeometry.length > 1) {
      const routeGroup = L.layerGroup();

      let traveledPath: [number, number][] = [];
      let remainingPath: [number, number][] = routeGeometry;

      if (followUser && deviceLocation) {
        let closestIdx = 0;
        let minDistM = Infinity;
        for (let i = 0; i < routeGeometry.length; i++) {
          const d =
            LocationService.calculateDistanceKm(
              { latitude: deviceLocation.latitude, longitude: deviceLocation.longitude },
              { latitude: routeGeometry[i][0], longitude: routeGeometry[i][1] }
            ) * 1000;
          if (d < minDistM) {
            minDistM = d;
            closestIdx = i;
          }
        }
        if (minDistM <= 120 && closestIdx > 0 && closestIdx < routeGeometry.length - 1) {
          traveledPath = routeGeometry.slice(0, closestIdx + 1);
          remainingPath = [
            [deviceLocation.latitude, deviceLocation.longitude],
            ...routeGeometry.slice(closestIdx + 1),
          ];
        } else if (minDistM <= 120 && closestIdx === routeGeometry.length - 1) {
          traveledPath = routeGeometry;
          remainingPath = [];
        }
      }

      // Traveled road behind the user (faded slate-gray dashed line like Google Maps)
      if (traveledPath.length > 1) {
        const traveledLine = L.polyline(traveledPath, {
          color: '#64748B',
          weight: 5,
          opacity: 0.6,
          dashArray: '6, 6',
          lineCap: 'round',
          lineJoin: 'round',
        });
        routeGroup.addLayer(traveledLine);
      }

      // Active remaining road ahead of the user (gold border casing + bright river blue core)
      if (remainingPath.length > 1) {
        const casing = L.polyline(remainingPath, {
          color: '#FFD54F',
          weight: 9,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        });
        const core = L.polyline(remainingPath, {
          color: '#0B5E8E',
          weight: 5,
          opacity: 1.0,
          lineCap: 'round',
          lineJoin: 'round',
        });
        routeGroup.addLayer(casing);
        routeGroup.addLayer(core);
      }

      // Start Marker (Green beacon)
      const startMarker = L.circleMarker(routeGeometry[0], {
        radius: 6,
        color: '#FFFFFF',
        fillColor: traveledPath.length > 1 ? '#64748B' : '#16A34A',
        fillOpacity: 1,
        weight: 2.5,
      });

      // Destination Marker (Bright Red beacon)
      const endMarker = L.circleMarker(routeGeometry[routeGeometry.length - 1], {
        radius: 9,
        color: '#FFFFFF',
        fillColor: '#DC2626',
        fillOpacity: 1,
        weight: 3,
      });

      routeGroup.addLayer(startMarker);
      routeGroup.addLayer(endMarker);
      routeGroup.addTo(map);

      routeLineRef.current = routeGroup;

      const routeKey = `${routeGeometry.length}:${routeGeometry[0][0].toFixed(4)},${routeGeometry[0][1].toFixed(4)}:${routeGeometry[routeGeometry.length - 1][0].toFixed(4)},${routeGeometry[routeGeometry.length - 1][1].toFixed(4)}`;
      const isNewRoute = routeKey !== lastFittedRouteKeyRef.current;
      // Fit whole route on preview or initial draw; do NOT hijack camera while live GPS follow is active!
      if (isNewRoute && (!isFollowActiveRef.current || !deviceLocation)) {
        lastFittedRouteKeyRef.current = routeKey;
        const bounds = L.latLngBounds(routeGeometry);
        map.fitBounds(bounds, { padding: [45, 45], maxZoom: 17 });
      }
    }
  }, [routeGeometry, showRouteLine, deviceLocation?.latitude, deviceLocation?.longitude, followUser]);

  // Handlers for Map Controls
  const handleZoomIn = () => {
    const map = mapInstanceRef.current;
    if (map && (map as any)._mapPane) {
      try {
        map.zoomIn();
      } catch {
        // Safe catch
      }
    }
  };

  const handleZoomOut = () => {
    const map = mapInstanceRef.current;
    if (map && (map as any)._mapPane) {
      try {
        map.zoomOut();
      } catch {
        // Safe catch
      }
    }
  };

  // “📍 मेरा स्थान” / Re-center Handler
  const handleMyLocationPress = async () => {
    setIsFollowPausedByDrag(false);
    hasCenteredRouteRef.current = true;
    if (deviceLocation && mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
      mapInstanceRef.current.flyTo(
        [deviceLocation.latitude, deviceLocation.longitude],
        followUser ? 17 : Math.max(mapInstanceRef.current.getZoom(), 16),
        { duration: 0.55 }
      );
      if (followUser) return;
    }
    setStatusToast(isEnglish ? 'Finding your location…' : 'आपका स्थान खोजा जा रहा है…');
    centerOnNextLocationRef.current = true;
    const success = await requestDeviceLocation();
    if (!success) {
      centerOnNextLocationRef.current = false;
      setStatusToast(null);
    }
  };

  const toggleCategory = (cat: POICategory) => {
    setEnabledCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  // Calculate distance from live device location to selected POI
  const distanceText = useMemo(() => {
    if (!deviceLocation || !selectedPOI) {
      return isEnglish
        ? 'Distance appears once GPS is available.'
        : 'GPS उपलब्ध होने पर दूरी दिखाई जाएगी।';
    }
    return LocationService.formatDistanceHindi(
      { latitude: deviceLocation.latitude, longitude: deviceLocation.longitude },
      { latitude: selectedPOI.latitude, longitude: selectedPOI.longitude }
    );
  }, [deviceLocation, selectedPOI, isEnglish]);

  const handleNavigateClick = () => {
    if (!selectedPOI) return;
    const locationItem: LocationItem = {
      id: selectedPOI.id,
      name: selectedPOI.name,
      nameEn: selectedPOI.nameEn,
      category:
        selectedPOI.category === 'RELIGIOUS'
          ? 'temple'
          : (selectedPOI.category.toLowerCase() as any),
      distance: distanceText,
      walkingTime: '',
      description: selectedPOI.description,
      landmark: selectedPOI.landmark,
      latitude: selectedPOI.latitude,
      longitude: selectedPOI.longitude,
      status: selectedPOI.status,
      isDemo: selectedPOI.isDemo,
      x: 50,
      y: 50,
      isWheelchairAccessible: selectedPOI.isWheelchairAccessible,
    };

    setSelectedMapItem(locationItem);

    if (onNavigateToPreview) {
      onNavigateToPreview(locationItem);
    } else {
      navigate('navigation-preview');
    }
  };

  // Switch cleanly between Street (OSM offline-cached) and Satellite (Esri aerial imagery)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (mapStyle === 'SATELLITE' && isOnline) {
      if (!satelliteLayerRef.current) {
        satelliteLayerRef.current = MapService.createSatelliteTileLayer();
      }
      if (tileLayerRef.current && map.hasLayer(tileLayerRef.current)) {
        map.removeLayer(tileLayerRef.current);
      }
      if (!map.hasLayer(satelliteLayerRef.current)) {
        satelliteLayerRef.current.addTo(map);
      }
    } else {
      if (satelliteLayerRef.current && map.hasLayer(satelliteLayerRef.current)) {
        map.removeLayer(satelliteLayerRef.current);
      }
      if (tileLayerRef.current && !map.hasLayer(tileLayerRef.current)) {
        tileLayerRef.current.addTo(map);
      }
    }
  }, [mapStyle, isOnline]);

  // Quick search results directly inside Google-Maps floating pill
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return verifiedPOIs.slice(0, 6);
    return verifiedPOIs
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          (p.landmark || '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, verifiedPOIs]);

  const handleSelectSearchPoi = (poi: POIItem) => {
    setSelectedPOI(poi);
    setSearchQuery(isEnglish ? poi.nameEn || poi.name : poi.name);
    setSearchFocused(false);
    setSelectedMapItem({
      id: poi.id,
      name: poi.name,
      nameEn: poi.nameEn,
      category: poi.category === 'RELIGIOUS' ? 'temple' : (poi.category.toLowerCase() as any),
      distance: '',
      walkingTime: '',
      description: poi.description,
      landmark: poi.landmark,
      latitude: poi.latitude,
      longitude: poi.longitude,
      isDemo: false,
      x: 50,
      y: 50,
      isWheelchairAccessible: poi.isWheelchairAccessible,
    });
    const map = mapInstanceRef.current;
    if (map && (map as any)._mapPane) {
      map.flyTo([poi.latitude, poi.longitude], 17, { duration: 0.7 });
    }
  };

  const handleQuickCategoryChip = (cat: 'ALL' | POICategory) => {
    setActiveQuickCat(cat);
    if (cat === 'ALL') {
      setEnabledCategories({
        RELIGIOUS: true,
        PARKING: true,
        SHUTTLE: true,
        MEDICAL: true,
        TOILET: true,
        WATER: true,
        HELP: true,
        POLICE: true,
        ENTRY_GATE: true,
        EXIT_GATE: true,
        PEDESTRIAN: true,
        VEHICLE: true,
        RESTRICTED: true,
        EMERGENCY: true,
        LOST_FOUND: true,
      });
    } else {
      setEnabledCategories({
        RELIGIOUS: cat === 'RELIGIOUS',
        PARKING: cat === 'PARKING',
        SHUTTLE: cat === 'SHUTTLE',
        MEDICAL: cat === 'MEDICAL',
        TOILET: cat === 'TOILET',
        WATER: cat === 'WATER',
        HELP: cat === 'HELP',
        POLICE: cat === 'POLICE',
        ENTRY_GATE: cat === 'ENTRY_GATE',
        EXIT_GATE: cat === 'EXIT_GATE',
        PEDESTRIAN: cat === 'PEDESTRIAN',
        VEHICLE: cat === 'VEHICLE',
        RESTRICTED: cat === 'RESTRICTED',
        EMERGENCY: cat === 'EMERGENCY',
        LOST_FOUND: cat === 'LOST_FOUND',
      });
    }
  };

  const toggleMapStyle = () => {
    if (mapStyle === 'STREET') {
      if (!isOnline) {
        setStatusToast(
          isEnglish
            ? 'Satellite view needs internet. Showing cached Street map.'
            : 'सैटेलाइट दृश्य के लिए इंटरनेट चाहिए। अभी ऑफलाइन स्ट्रीट मैप दिख रहा है।'
        );
        window.setTimeout(() => setStatusToast(null), 2600);
        return;
      }
      setMapStyle('SATELLITE');
    } else {
      setMapStyle('STREET');
    }
  };

  return (
    <div
      style={{ borderColor: googleMapsUi ? 'transparent' : 'var(--chhath-card-border)' }}
      className={`relative w-full ${googleMapsUi ? 'rounded-none border-0 shadow-none' : 'rounded-2xl border shadow-md'} overflow-hidden bg-stone-100 flex flex-col font-['Noto_Sans_Devanagari','Inter',sans-serif]`}
    >
      {/* ============================================================ */}
      {/* TOP FLOATING STRIP: Google-Maps Pill Search + Quick Chips OR Simple Strip */}
      {/* ============================================================ */}
      {googleMapsUi && !cleanRouteView ? (
        <div className="absolute top-3 left-3 right-3 z-[1010] space-y-2 pointer-events-none">
          {/* Floating white pill search bar */}
          <div className="pointer-events-auto relative mx-auto max-w-xl">
            <div className="flex items-center gap-2 rounded-full bg-white shadow-lg border border-stone-200/90 px-2 py-1.5 min-h-[48px]">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label={isEnglish ? 'Back' : 'वापस'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-700 hover:bg-stone-100 active:scale-95"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <Search className="h-4 w-4 text-stone-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={isEnglish ? 'Search Deo temple, ghats, parking…' : 'देव में मंदिर, घाट, पार्किंग खोजें…'}
                aria-label={isEnglish ? 'Search places on map' : 'मैप पर स्थान खोजें'}
                className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-stone-900 placeholder:text-stone-400 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedPOI(null);
                  }}
                  aria-label={isEnglish ? 'Clear search' : 'खोज साफ़ करें'}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-stone-500 hover:bg-stone-100"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchFocused(false);
                  setFilterMenuOpen(!filterMenuOpen);
                }}
                aria-label={isEnglish ? 'All filters' : 'सभी फ़िल्टर'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-700 hover:bg-amber-100"
              >
                <Filter className="h-4 w-4" />
              </button>
            </div>

            {/* Instant Search Dropdown */}
            {searchFocused && searchResults.length > 0 && (
              <div className="mt-1.5 rounded-2xl bg-white shadow-2xl border border-stone-200 overflow-hidden max-h-64 overflow-y-auto">
                <div className="flex items-center justify-between px-3 py-1.5 bg-stone-50 border-b border-stone-100 text-[10px] font-bold text-stone-500 uppercase">
                  <span>{isEnglish ? 'Places in Deo' : 'देव के सत्यापित स्थान'}</span>
                  <button
                    type="button"
                    onClick={() => setSearchFocused(false)}
                    className="text-stone-600 hover:text-stone-900"
                  >
                    {isEnglish ? 'Close' : 'बंद करें'}
                  </button>
                </div>
                {searchResults.map((poi) => (
                  <button
                    key={poi.id}
                    type="button"
                    onClick={() => handleSelectSearchPoi(poi)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-sky-50 border-b border-stone-100 last:border-0 flex items-center gap-2.5"
                  >
                    <span className="text-base shrink-0">{POIService.getCategoryIcon(poi.category)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-stone-900 truncate">
                        {isEnglish ? poi.nameEn || poi.name : poi.name}
                      </p>
                      <p className="text-[10px] text-stone-500 truncate">
                        {POIService.getCategoryHindiLabel(poi.category)}
                        {poi.landmark ? ` • ${poi.landmark}` : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Horizontal Google-Maps-style quick category filter chips */}
          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar mx-auto max-w-xl">
            {(
              [
                { key: 'ALL', label: isEnglish ? 'All' : 'सभी' },
                { key: 'RELIGIOUS', label: isEnglish ? '☀️ Temple & Ghats' : '☀️ मंदिर व घाट' },
                { key: 'PARKING', label: isEnglish ? '🅿️ Parking' : '🅿️ पार्किंग' },
                { key: 'MEDICAL', label: isEnglish ? '🚑 Hospital' : '🚑 अस्पताल' },
                { key: 'POLICE', label: isEnglish ? '👮 Police' : '👮 पुलिस' },
                { key: 'WATER', label: isEnglish ? '💧 Water' : '💧 पेयजल' },
                { key: 'TOILET', label: isEnglish ? '🚻 Toilet' : '🚻 शौचालय' },
                { key: 'HELP', label: isEnglish ? '🆘 Help' : '🆘 सहायता' },
                { key: 'SHUTTLE', label: isEnglish ? '🛺 Shuttle' : '🛺 शटल' },
              ] as Array<{ key: 'ALL' | POICategory; label: string }>
            ).map((chip) => {
              const active = activeQuickCat === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => handleQuickCategoryChip(chip.key)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md border transition-all active:scale-95 ${
                    active
                      ? 'bg-[#1A73E8] text-white border-[#1A73E8]'
                      : 'bg-white/95 text-stone-800 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="absolute top-3 left-3 right-3 z-[1000] flex items-center justify-between pointer-events-none">
          {/* Internet status is independent of the device GPS status. */}
          <div className="pointer-events-auto bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-stone-300 shadow-sm text-xs font-black flex items-center gap-1.5">
            {isOnline ? (
              <span className="text-emerald-800 flex items-center gap-1">
                <span className="text-sm">🟢</span>
                <span>Online</span>
              </span>
            ) : (
              <span className="text-amber-800 flex items-center gap-1">
                <span className="text-sm">🟠</span>
                <span>{tilesFromCache ? (isEnglish ? 'Offline (Cached)' : 'Offline (कैश्ड)') : 'Offline'}</span>
              </span>
            )}
          </div>

          {/* ☰ सुविधाएँ Filter Button (hidden during clean route preview/navigation) */}
          {!cleanRouteView && (
            <button
              onClick={() => setFilterMenuOpen(!filterMenuOpen)}
              className="pointer-events-auto min-h-[42px] px-3.5 bg-white/95 backdrop-blur-md border border-stone-300 text-stone-900 rounded-xl shadow-sm text-xs font-black flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <span>{isEnglish ? '☰ Filters' : '☰ सुविधाएँ'}</span>
              <Filter className="w-3.5 h-3.5 text-amber-700" />
            </button>
          )}
        </div>
      )}

      {/* Floating Status Toast */}
      {statusToast && (
        <div className="absolute top-16 left-4 right-4 z-[1000] bg-stone-900/95 text-white backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-xl flex items-center justify-between border border-amber-400/40 text-xs">
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
            <span className="font-bold">{statusToast}</span>
          </div>
          <button onClick={() => setStatusToast(null)} className="p-1 text-stone-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Facility Filter Drawer */}
      {filterMenuOpen && (
        <div
          style={{ background: 'var(--chhath-card-bg)', borderColor: 'var(--chhath-card-border)' }}
          className="absolute top-16 right-3 z-[1010] backdrop-blur-md border rounded-2xl p-3 shadow-2xl w-64 max-h-[65%] overflow-y-auto space-y-2 select-none animate-fade-in"
        >
          <div className="flex items-center justify-between border-b border-stone-200/70 pb-1.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-[var(--chhath-text)]">
              {isEnglish ? 'Map Facilities (15)' : 'मानचित्र सुविधाएँ (15)'}
            </h4>
            <button
              onClick={() => setFilterMenuOpen(false)}
              aria-label={isEnglish ? 'Close filters' : 'फ़िल्टर बंद करें'}
              className="p-1 rounded-lg text-[var(--chhath-text-muted)] hover:text-[var(--chhath-text)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1 text-xs font-bold text-[var(--chhath-text)]">
            {[
              { key: 'RELIGIOUS' as POICategory, label: isEnglish ? '☀️ Temple & Ghats' : '☀️ मंदिर व घाट (Ghats)' },
              { key: 'PARKING' as POICategory, label: isEnglish ? '🅿️ Parking Zones' : '🅿️ पार्किंग (Parking)' },
              { key: 'HELP' as POICategory, label: isEnglish ? '🆘 Help Desk' : '🆘 सहायता केंद्र (Help Desk)' },
              { key: 'MEDICAL' as POICategory, label: isEnglish ? '🚑 Hospital & First Aid' : '🚑 अस्पताल व फर्स्ट एड' },
              { key: 'POLICE' as POICategory, label: isEnglish ? '👮 Police & Security' : '👮 पुलिस व सुरक्षा पोस्ट' },
              { key: 'TOILET' as POICategory, label: isEnglish ? '🚻 Public Toilets' : '🚻 सार्वजनिक शौचालय' },
              { key: 'WATER' as POICategory, label: isEnglish ? '💧 Drinking Water' : '💧 शुद्ध पेयजल केंद्र' },
              { key: 'SHUTTLE' as POICategory, label: isEnglish ? '🛺 E-Rickshaw Shuttle' : '🛺 ई-रिक्शा शटल स्टैंड' },
              { key: 'ENTRY_GATE' as POICategory, label: isEnglish ? '⛩️ Main Entry Gate' : '⛩️ मुख्य प्रवेश द्वार' },
              { key: 'EXIT_GATE' as POICategory, label: isEnglish ? '🚪 Exit Gate' : '🚪 निकास द्वार' },
              { key: 'PEDESTRIAN' as POICategory, label: isEnglish ? '🚶 Pedestrian Only' : '🚶 केवल पैदल मार्ग' },
              { key: 'VEHICLE' as POICategory, label: isEnglish ? '🚗 Vehicle Access' : '🚗 अधिकृत वाहन मार्ग' },
              { key: 'RESTRICTED' as POICategory, label: isEnglish ? '⛔ Restricted / Closed' : '⛔ प्रतिबंधित / बंद मार्ग' },
              { key: 'EMERGENCY' as POICategory, label: isEnglish ? '🚨 Emergency Corridor' : '🚨 आपातकालीन निकासी' },
              { key: 'LOST_FOUND' as POICategory, label: isEnglish ? '📢 Lost & Found' : '📢 खोया-पाया केंद्र' },
            ].map((f) => {
              const active = enabledCategories[f.key];
              return (
                <button
                  key={f.key}
                  onClick={() => toggleCategory(f.key)}
                  className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between text-left transition-colors ${
                    active ? 'bg-amber-100 text-stone-900' : 'bg-black/5 text-[var(--chhath-text-muted)] line-through'
                  }`}
                >
                  <span>{f.label}</span>
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center text-[10px] ${
                      active ? 'bg-amber-600 text-white' : 'border border-stone-300'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* REAL LEAFLET MAP CONTAINER                                   */}
      {/* ============================================================ */}
      <div className={`relative w-full ${heightClass} bg-stone-200`}>
        {/* Leaflet DOM Node */}
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Compact non-obstructive bottom-left GPS / area chip anchored INSIDE the map canvas */}
        {!tileError && (
          <div className={`absolute ${googleMapsUi ? (selectedPOI ? 'bottom-[15.5rem]' : 'bottom-[calc(5.6rem+env(safe-area-inset-bottom))]') : 'bottom-3'} left-3 z-[940] pointer-events-none max-w-[calc(100%-6.5rem)] space-y-1 transition-all`}>
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-300/90 bg-white/92 backdrop-blur-sm px-2.5 py-1 text-[10px] font-bold text-stone-800 shadow-sm">
              {deviceLocation ? (
                <span>
                  📍 ±{Math.round(deviceLocation.accuracy)}m
                  {locationStatus === 'low-accuracy' ? (isEnglish ? ' (low)' : ' (कम)') : ''}
                </span>
              ) : locationStatus === 'loading' ? (
                <span>{isEnglish ? 'Finding GPS…' : 'GPS खोज रहे…'}</span>
              ) : (
                <span>{isEnglish ? 'Deo, Bihar' : 'देव, बिहार'}</span>
              )}
              {!isOnline && facilityLoadStatus === 'cached' && (
                <span className="text-amber-800">• {isEnglish ? 'Offline data' : 'ऑफ़लाइन डेटा'}</span>
              )}
            </div>
            {locationErrorMessage && (
              <button
                onClick={() => void requestDeviceLocation()}
                className="pointer-events-auto block min-h-[34px] rounded-lg border border-rose-200 bg-rose-50/95 px-2.5 text-[10px] font-black text-rose-900 shadow-sm"
              >
                {isEnglish ? 'Retry GPS' : 'GPS पुनः प्रयास करें'}
              </button>
            )}
          </div>
        )}

        {/* Show notice only when actual map tiles miss cache/network */}
        {tileError && (
          <div className="absolute bottom-3 left-3 right-16 z-[950] rounded-xl border border-stone-500 bg-stone-950/90 p-3 text-white shadow-lg">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0 text-amber-400" />
              <h4 className="text-xs font-black">
                {isOnline
                  ? isEnglish ? 'Some map tiles could not load.' : 'ऑनलाइन मैप टाइलें लोड नहीं हो पाईं।'
                  : OfflineMapService.isOfflineMapAvailable()
                    ? isEnglish ? 'Some tiles outside saved Deo area are unavailable offline.' : 'सेव क्षेत्र के बाहर की कुछ टाइलें ऑफलाइन उपलब्ध नहीं हैं।'
                    : isEnglish ? 'Offline — map tiles are not downloaded yet.' : 'ऑफलाइन — मैप टाइलें अभी डाउनलोड नहीं हैं।'}
              </h4>
            </div>
            <p className="mt-1 text-[11px] text-stone-200">
              {OfflineMapService.isOfflineMapAvailable()
                ? isEnglish
                  ? 'All verified ghats, temples, parking & Deo street tiles (z13–z17) remain available offline.'
                  : 'देव क्षेत्र की सभी सत्यापित सुविधाएँ और सेव टाइलें (z13–z17) बिना इंटरनेट के भी उपलब्ध हैं।'
                : isEnglish
                  ? 'GPS still works offline. Download the Deo offline map package to save street tiles.'
                  : 'GPS बिना इंटरनेट के भी काम करता है। सड़क वाला नक्शा ऑफलाइन देखने हेतु पैकेज डाउनलोड करें।'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {isOnline && (
                <button
                  onClick={() => {
                    const map = mapInstanceRef.current;
                    if (map && (map as any)._mapPane) {
                      setTileError(false);
                      map.invalidateSize();
                      tileLayerRef.current?.redraw();
                    }
                  }}
                  className="min-h-[40px] px-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 shadow-md active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isEnglish ? 'Reload Tiles' : 'टाइलें फिर से लोड करें'}</span>
                </button>
              )}
              {!OfflineMapService.isOfflineMapAvailable() && (
                <button
                  onClick={() => navigate('offline-map')}
                  className="min-h-[40px] px-3 bg-[#171D38] hover:brightness-110 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 shadow-md active:scale-95"
                >
                  <span>{isEnglish ? 'Download Offline Map' : 'ऑफलाइन मैप डाउनलोड करें'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Crisp Google-Maps-Style Circular Floating Controls (Layers, +, −, GPS Crosshair) */}
        <div className={`absolute ${googleMapsUi ? (selectedPOI ? 'bottom-[15.5rem]' : 'bottom-[calc(5.6rem+env(safe-area-inset-bottom))]') : 'bottom-4'} right-3 flex flex-col items-end gap-2 z-[990] transition-all`}>
          <button
            type="button"
            onClick={toggleMapStyle}
            aria-label={isEnglish ? 'Toggle satellite view' : 'सैटेलाइट दृश्य बदलें'}
            title={mapStyle === 'STREET' ? (isEnglish ? 'Satellite View' : 'सैटेलाइट दृश्य') : (isEnglish ? 'Street Map' : 'सामान्य नक्शा')}
            className={`w-11 h-11 rounded-full shadow-lg flex items-center justify-center active:scale-95 border transition-all ${
              mapStyle === 'SATELLITE'
                ? 'bg-[#1A73E8] text-white border-[#1A73E8]'
                : 'bg-white text-stone-800 hover:bg-stone-50 border-stone-200'
            }`}
          >
            <Layers className="w-5 h-5" />
          </button>

          <div className="flex flex-col rounded-full bg-white shadow-lg border border-stone-200 overflow-hidden">
            <button
              onClick={handleZoomIn}
              aria-label={isEnglish ? 'Zoom in' : 'ज़ूम इन करें'}
              className="w-11 h-10 flex items-center justify-center text-stone-800 hover:bg-stone-50 active:scale-95 border-b border-stone-200"
            >
              <ZoomIn className="w-5 h-5" />
            </button>

            <button
              onClick={handleZoomOut}
              aria-label={isEnglish ? 'Zoom out' : 'ज़ूम आउट करें'}
              className="w-11 h-10 flex items-center justify-center text-stone-800 hover:bg-stone-50 active:scale-95"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={handleMyLocationPress}
            aria-label={isEnglish ? 'My location' : 'मेरा स्थान'}
            disabled={locationStatus === 'loading'}
            className={`min-h-[44px] ${followUser && isFollowPausedByDrag ? 'px-3.5 rounded-full gap-1.5 bg-[#1A73E8] text-white border-[#1A73E8]' : 'w-11 h-11 rounded-full bg-white text-[#1A73E8] hover:bg-sky-50 border-stone-200'} shadow-lg flex items-center justify-center active:scale-95 border text-xs font-black transition-all`}
            title={isEnglish ? 'Show my location' : 'मेरा स्थान दिखाएँ'}
          >
            {locationStatus === 'loading' ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#1A73E8]" />
            ) : (
              <LocateFixed className="w-5 h-5" />
            )}
            {followUser && isFollowPausedByDrag && (
              <span>{isEnglish ? 'Re-center' : 'सेंटर करें'}</span>
            )}
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 6. GOOGLE-MAPS-STYLE BOTTOM PLACE SHEET                      */}
      {/* ============================================================ */}
      {!hidePoiCard && selectedPOI && (
        <div
          style={{ background: 'var(--chhath-card-bg)', borderColor: 'var(--chhath-card-border)' }}
          className={`${googleMapsUi ? 'absolute bottom-0 left-0 right-0 rounded-t-3xl shadow-2xl border-t pb-[calc(5.2rem+env(safe-area-inset-bottom))]' : 'border-t'} p-4 space-y-2.5 z-[1005]`}
        >
          {googleMapsUi && (
            <div className="mx-auto -mt-1.5 mb-1 h-1 w-10 rounded-full bg-stone-300" aria-hidden="true" />
          )}
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-lg">
                  {POIService.getCategoryIcon(selectedPOI.category)}
                </span>
                <h3 className="text-base sm:text-lg font-black text-[var(--chhath-text)] leading-tight truncate">
                  {isEnglish ? selectedPOI.nameEn || selectedPOI.name : selectedPOI.name}
                </h3>
              </div>
              <p className="text-xs text-[var(--chhath-text-secondary)] font-semibold truncate">
                {POIService.getCategoryHindiLabel(selectedPOI.category)}
                {selectedPOI.landmark ? ` • ${selectedPOI.landmark}` : ''}
              </p>
              <p className="text-xs text-[var(--chhath-text-muted)] line-clamp-1">
                {selectedPOI.description}
              </p>
              <div className="flex items-center gap-2 text-xs pt-0.5">
                <span className="font-bold text-[#1A73E8]">{distanceText}</span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {isEnglish ? '✓ Verified' : '✓ सत्यापित'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPOI(null)}
              aria-label={isEnglish ? 'Close place card' : 'कार्ड बंद करें'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Google-Maps-style rounded action pills */}
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleNavigateClick}
              className="flex-1 min-h-[44px] bg-[#1A73E8] hover:bg-[#1557B0] active:scale-95 text-white font-black text-xs sm:text-sm rounded-full shadow-md flex items-center justify-center gap-1.5 transition-all"
            >
              <Navigation className="w-4 h-4 fill-white" />
              <span>{isEnglish ? 'Directions' : 'रास्ता देखें'}</span>
            </button>

            <button
              onClick={() => setInfoModalOpen(true)}
              className="min-h-[44px] px-4 bg-sky-50 hover:bg-sky-100 active:scale-95 text-[#174EA6] font-bold text-xs rounded-full border border-sky-200 flex items-center gap-1 transition-colors"
            >
              <InfoIcon className="w-3.5 h-3.5" />
              <span>{isEnglish ? 'Details' : 'जानकारी'}</span>
            </button>

            <a
              href={`https://www.google.com/maps/search/?api=1&query=${selectedPOI.latitude},${selectedPOI.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3 bg-white hover:bg-stone-50 active:scale-95 text-stone-700 font-bold text-xs rounded-full border border-stone-300 flex items-center gap-1"
              title={isEnglish ? 'Open in Google Maps' : 'Google Maps में खोलें'}
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {!googleMapsUi && !hidePoiCard && !selectedPOI && (
        <section
          style={{ background: 'var(--chhath-card-bg)', borderColor: 'var(--chhath-card-border)' }}
          className="border-t p-4 text-sm text-[var(--chhath-text-secondary)]"
          aria-live="polite"
        >
          <h3 className="font-black text-[var(--chhath-text)]">
            {facilityLoadStatus === 'loading'
              ? isEnglish ? 'Loading verified facilities…' : 'सत्यापित सुविधाएँ लोड हो रही हैं…'
              : facilityLoadStatus === 'error'
                ? isEnglish ? 'Could not load facility data' : 'सुविधा डेटा लोड नहीं हो पाया'
                : facilityLoadStatus === 'cached'
                  ? isEnglish ? 'Saved offline facility data' : 'ऑफ़लाइन सहेजा सत्यापित सुविधा डेटा'
                  : facilityLoadStatus === 'bundled'
                    ? isEnglish
                      ? `${verifiedPOIs.length} Deo locations ready on map`
                      : `मैप पर देव के ${verifiedPOIs.length} सत्यापित स्थल तैयार हैं`
                    : facilityLoadStatus === 'loaded'
                      ? isEnglish
                        ? `Tap any pin to view details (${verifiedPOIs.length} places)`
                        : `विवरण और रास्ता देखने के लिए किसी भी पिन पर टैप करें (${verifiedPOIs.length} स्थान)`
                      : isEnglish ? 'No verified facility data available' : 'सत्यापित सुविधा डेटा उपलब्ध नहीं है'}
          </h3>
          <p className="mt-1 text-xs text-[var(--chhath-text-muted)]">
            {facilityLoadStatus === 'error'
              ? isEnglish ? 'Please check connection and retry.' : 'कनेक्शन जाँचें और फिर से प्रयास करें।'
              : facilityLoadStatus === 'cached'
                ? isEnglish
                  ? `Last synced: ${facilityCacheTimestamp ? new Date(facilityCacheTimestamp).toLocaleString('en-IN') : 'N/A'}`
                  : `अंतिम सफल सिंक: ${facilityCacheTimestamp ? new Date(facilityCacheTimestamp).toLocaleString('hi-IN') : 'समय उपलब्ध नहीं'}`
                : isEnglish
                  ? 'Tap any marker for details, distance, and step-by-step route.'
                  : 'दूरी, विवरण और मार्ग देखने के लिए नक्शे के किसी भी चिह्न पर टैप करें।'}
          </p>
          {facilityLoadStatus === 'error' && (
            <button
              onClick={() => setFacilityReload((count) => count + 1)}
              className="mt-3 min-h-[44px] rounded-xl bg-[#171D38] px-4 text-sm font-bold text-white"
            >
              {isEnglish ? 'Reload Facilities' : 'सुविधाएँ फिर से लोड करें'}
            </button>
          )}
        </section>
      )}

      {/* ℹ️ POI Details Modal */}
      {infoModalOpen && selectedPOI && (
        <div className="fixed inset-0 z-[1050] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            style={{ background: 'var(--chhath-card-bg)', borderColor: 'var(--chhath-card-border)' }}
            className="rounded-3xl max-w-sm w-full p-5 space-y-3 shadow-2xl animate-fade-in border-2"
          >
            <div className="flex items-center justify-between border-b border-stone-200/70 pb-2">
              <h4 className="text-base font-black text-[var(--chhath-text)] flex items-center gap-1.5 truncate">
                <span>{POIService.getCategoryIcon(selectedPOI.category)}</span>
                <span className="truncate">{isEnglish ? selectedPOI.nameEn || selectedPOI.name : selectedPOI.name}</span>
              </h4>
              <button
                onClick={() => setInfoModalOpen(false)}
                className="p-1 rounded-lg text-[var(--chhath-text-muted)] hover:text-[var(--chhath-text)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-[var(--chhath-text-secondary)] space-y-2">
              <p>
                <strong>{isEnglish ? 'Category:' : 'श्रेणी:'}</strong> {POIService.getCategoryHindiLabel(selectedPOI.category)}
              </p>
              <p>
                <strong>{isEnglish ? 'Landmark:' : 'लैंडमार्क:'}</strong> {selectedPOI.landmark}
              </p>
              <p><strong>{isEnglish ? 'Source:' : 'सत्यापन स्रोत:'}</strong> {selectedPOI.source}</p>
              <p><strong>{isEnglish ? 'Updated:' : 'अंतिम अपडेट:'}</strong> {selectedPOI.lastUpdated}</p>
              <p>
                <strong>{isEnglish ? 'Straight Distance:' : 'सीधी दूरी:'}</strong> {distanceText}
              </p>
              <p className="bg-[var(--chhath-page)] p-2 rounded-lg border border-[var(--chhath-card-border)] text-[var(--chhath-text-secondary)]">
                {selectedPOI.description}
              </p>
              {selectedPOI.accessibilityInfo && (
                <p className="text-emerald-700 font-bold">
                  {selectedPOI.accessibilityInfo}
                </p>
              )}
            </div>

            <button
              onClick={() => {
                setInfoModalOpen(false);
                handleNavigateClick();
              }}
              className="w-full min-h-[44px] bg-gradient-to-r from-[#C85518] to-[#A93F0B] hover:brightness-110 text-white font-bold text-xs rounded-xl shadow-xs"
            >
              {isEnglish ? '🧭 Navigate Here' : '🧭 यहाँ का रास्ता दिखाएँ'}
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
