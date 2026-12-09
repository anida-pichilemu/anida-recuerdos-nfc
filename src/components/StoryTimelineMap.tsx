import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Play,
  Pause,
  ArrowUp,
  ArrowDown,
  Maximize2,
  Shuffle,
  Calendar,
  Compass,
  Move,
  Sparkles,
  ListOrdered,
  Layers,
  Eye,
  Plus,
  Trash2,
  Navigation,
  ExternalLink,
  X,
  Film,
} from 'lucide-react';
import {
  MagnetCapsule,
  MemoryItem,
  HiddenSpot,
  StorySortMode,
  haversineKm,
  sanitizeHttpUrl,
} from '../types';

interface StoryTimelineMapProps {
  capsule: MagnetCapsule;
  orderedMemories: MemoryItem[];
  hiddenSpots?: HiddenSpot[];
  focusedSpotId?: string | null;
  sortMode: StorySortMode;
  onChangeSortMode: (mode: StorySortMode) => void;
  onShuffleFun: () => void;
  onReorderCustom: (memId: string, direction: 'up' | 'down') => void;
  onMoveMemoryPin: (memId: string, gps: { lat: number; lng: number }) => void;
  onOpenMemoryModal: (memId: string) => void;
  onCreateMemoryAtSpot?: (spot: HiddenSpot) => void;
  onDeleteMemory?: (memId: string) => void;
  onDeleteSpot?: (spotId: string) => void;
  isOwner: boolean;
}

type MapTileStyle = 'street' | 'satellite';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

function getWazeDirectionsUrl(lat: number, lng: number): string {
  return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
}

function getEffectivePosition(
  mem: MemoryItem,
  idx: number,
  fallbackCenter: { lat: number; lng: number }
): { lat: number; lng: number } {
  if (mem.gps && Number.isFinite(mem.gps.lat) && Number.isFinite(mem.gps.lng)) {
    return mem.gps;
  }
  const angle = (idx * 65 * Math.PI) / 180;
  const radius = 0.0025 + idx * 0.0008;
  return {
    lat: fallbackCenter.lat + Math.sin(angle) * radius,
    lng: fallbackCenter.lng + Math.cos(angle) * radius,
  };
}

function buildPhotoPinIcon(
  mem: MemoryItem,
  stepNumber: number,
  isActive: boolean,
  coverFallback: string
): L.DivIcon {
  const thumb = escapeHtml(mem.type === 'image' ? mem.url : coverFallback);
  const borderCol = isActive ? '#d97706' : '#ffffff';
  const badgeBg = isActive ? '#d97706' : '#0c0a09';
  const scaleCss = isActive ? 'transform: scale(1.14);' : '';
  const ringCss = isActive
    ? 'box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.45), 0 8px 18px rgba(0,0,0,0.35);'
    : 'box-shadow: 0 6px 14px rgba(0,0,0,0.3);';

  const mediaHtml =
    mem.type === 'video'
      ? `<div style="width:100%;height:100%;background:#1c1917;display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;font-weight:bold;">▶</div>`
      : `<img src="${thumb}" alt="" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block;" />`;

  return L.divIcon({
    className: 'anida-photo-pin',
    iconSize: [46, 56],
    iconAnchor: [23, 52],
    popupAnchor: [0, -48],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;${scaleCss}transition:transform 150ms ease;">
        <div style="width:44px;height:44px;border-radius:12px;overflow:hidden;border:2.5px solid ${borderCol};background:#1c1917;${ringCss}">
          ${mediaHtml}
        </div>
        <span style="margin-top:-8px;padding:1px 7px;border-radius:6px;background:${badgeBg};color:#ffffff;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;line-height:1.4;box-shadow:0 2px 6px rgba(0,0,0,0.35);">
          ${stepNumber}
        </span>
      </div>
    `,
  });
}

function buildHiddenSpotIcon(isSelected: boolean): L.DivIcon {
  const bg = isSelected ? '#047857' : '#0f766e';
  const ring = isSelected
    ? 'box-shadow:0 0 0 3px rgba(16,185,129,0.45),0 6px 14px rgba(0,0,0,0.35);transform:scale(1.12);'
    : 'box-shadow:0 4px 10px rgba(0,0,0,0.28);';
  return L.divIcon({
    className: 'anida-hidden-spot-pin',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
    html: `
      <div style="width:34px;height:34px;border-radius:9999px;background:${bg};border:2.5px solid #ffffff;color:#ffffff;display:flex;align-items:center;justify-content:center;font-size:14px;${ring}transition:transform 150ms ease;">
        ✦
      </div>
    `,
  });
}

export default function StoryTimelineMap({
  capsule,
  orderedMemories,
  hiddenSpots = [],
  focusedSpotId = null,
  sortMode,
  onChangeSortMode,
  onShuffleFun,
  onReorderCustom,
  onMoveMemoryPin,
  onOpenMemoryModal,
  onCreateMemoryAtSpot,
  onDeleteMemory,
  onDeleteSpot,
  isOwner,
}: StoryTimelineMapProps) {
  const fallbackCenter = {
    lat: capsule.infographic?.latitude || -34.39,
    lng: capsule.infographic?.longitude || -72.01,
  };

  const [activeMemoryId, setActiveMemoryId] = useState<string | null>(
    orderedMemories[0]?.id || null
  );
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(focusedSpotId);
  const [showHiddenSpotsOnMap, setShowHiddenSpotsOnMap] = useState<boolean>(true);
  const [isPlayingRoute, setIsPlayingRoute] = useState(false);
  const [repositioningId, setRepositioningId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [tileStyle, setTileStyle] = useState<MapTileStyle>('street');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routeGroupRef = useRef<L.LayerGroup | null>(null);
  const spotsGroupRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});

  const callbacksRef = useRef({ onMoveMemoryPin });
  callbacksRef.current = { onMoveMemoryPin };

  useEffect(() => {
    if (orderedMemories.length === 0) {
      if (activeMemoryId !== null) setActiveMemoryId(null);
      return;
    }
    if (selectedSpotId) return;
    if (!activeMemoryId || !orderedMemories.some((m) => m.id === activeMemoryId)) {
      setActiveMemoryId(orderedMemories[0].id);
    }
  }, [orderedMemories, selectedSpotId]);

  // Route playback timer
  useEffect(() => {
    if (!isPlayingRoute || orderedMemories.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveMemoryId((prev) => {
        const idx = orderedMemories.findIndex((m) => m.id === prev);
        const nextIdx = idx >= 0 ? (idx + 1) % orderedMemories.length : 0;
        return orderedMemories[nextIdx].id;
      });
    }, 2800);
    return () => window.clearInterval(timer);
  }, [isPlayingRoute, orderedMemories]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [fallbackCenter.lat, fallbackCenter.lng],
      zoom: 12,
      zoomControl: true,
    });

    const group = L.layerGroup().addTo(map);
    const spotsGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    routeGroupRef.current = group;
    spotsGroupRef.current = spotsGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      routeGroupRef.current = null;
      spotsGroupRef.current = null;
      markersRef.current = {};
    };
  }, []);

  // Switch tile layer freely (Street / Satellite)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
      tileLayerRef.current = null;
    }

    const layer =
      tileStyle === 'satellite'
        ? L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            {
              attribution: '&copy; Esri &mdash; World Imagery',
              maxZoom: 19,
            }
          )
        : L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
            {
              attribution: '&copy; Esri &mdash; World Street Map',
              maxZoom: 19,
            }
          );

    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [tileStyle]);

  const routePoints = orderedMemories.map((m, idx) => ({
    id: m.id,
    pos: getEffectivePosition(m, idx, fallbackCenter),
    mem: m,
  }));
  const routeKey = routePoints
    .map((p) => `${p.id}:${p.pos.lat.toFixed(5)},${p.pos.lng.toFixed(5)}`)
    .join('|');

  // Fetch real road/trail routes via OSRM public API (with graceful fallback to curved road paths)
  useEffect(() => {
    const map = mapRef.current;
    const group = routeGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markersRef.current = {};

    const drawPolylineAndMarkers = (latlngs: L.LatLngExpression[]) => {
      // White halo + Amber dashed road/trail route
      L.polyline(latlngs, {
        color: '#ffffff',
        weight: 6.5,
        opacity: 0.8,
      }).addTo(group);

      L.polyline(latlngs, {
        color: '#d97706',
        weight: 3.5,
        opacity: 0.95,
        dashArray: '8 6',
      }).addTo(group);

      routePoints.forEach((pt, idx) => {
        const isActive = pt.id === activeMemoryId;
        const marker = L.marker([pt.pos.lat, pt.pos.lng], {
          icon: buildPhotoPinIcon(pt.mem, idx + 1, isActive, capsule.coverImage),
          draggable: isOwner,
          zIndexOffset: isActive ? 500 : idx + 1,
        });

        const safeTitle = escapeHtml(pt.mem.location);
        const safeDate = escapeHtml(
          pt.mem.dayLabel ? `${pt.mem.dayLabel} · ${pt.mem.date}` : pt.mem.date
        );
        const safeCaption = escapeHtml(pt.mem.caption);

        const gMapsUrl = getGoogleMapsDirectionsUrl(pt.pos.lat, pt.pos.lng);
        const wazeUrl = getWazeDirectionsUrl(pt.pos.lat, pt.pos.lng);

        marker.bindPopup(
          `<div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:185px;max-width:235px;">
            <p style="margin:0 0 3px;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;color:#b45309;">Parada #${idx + 1} · ${safeDate}</p>
            <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#0c0a09;">${safeTitle}</p>
            <p style="margin:0 0 8px;font-size:11px;color:#57534e;line-height:1.35;">${safeCaption}</p>
            <div style="display:flex;gap:6px;">
              <a href="${gMapsUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;display:inline-flex;align-items:center;justify-content:center;padding:5px 8px;border-radius:7px;background:#0c0a09;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;">Cómo llegar</a>
              <a href="${wazeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;justify-content:center;padding:5px 8px;border-radius:7px;background:#ecfeff;border:1px solid #a5f3fc;color:#0e7490;font-size:11px;font-weight:700;text-decoration:none;">Waze</a>
            </div>
          </div>`
        );

        marker.on('click', () => {
          setSelectedSpotId(null);
          setActiveMemoryId(pt.id);
          setIsPlayingRoute(false);
        });

        if (isOwner) {
          marker.on('dragend', () => {
            const next = marker.getLatLng();
            callbacksRef.current.onMoveMemoryPin(pt.id, {
              lat: Number(next.lat.toFixed(6)),
              lng: Number(next.lng.toFixed(6)),
            });
            setSelectedSpotId(null);
            setActiveMemoryId(pt.id);
          });
        }

        marker.addTo(group);
        markersRef.current[pt.id] = marker;
      });

      if (routePoints.length === 1 && (!showHiddenSpotsOnMap || hiddenSpots.length === 0)) {
        map.setView([routePoints[0].pos.lat, routePoints[0].pos.lng], 14);
      } else if (routePoints.length > 0 && !focusedSpotId) {
        const coords: L.LatLngTuple[] = routePoints.map((p) => [p.pos.lat, p.pos.lng]);
        if (coords.length === 1) {
          map.setView(coords[0], 13);
        } else {
          map.fitBounds(L.latLngBounds(coords), { padding: [52, 52], maxZoom: 15 });
        }
      }
    };

    if (routePoints.length < 2) {
      drawPolylineAndMarkers(routePoints.map((p) => [p.pos.lat, p.pos.lng]));
      return;
    }

    // Request driving/cycling route coordinates from OSRM public routing API
    const coordsStr = routePoints.map((p) => `${p.pos.lng},${p.pos.lat}`).join(';');
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`;

    fetch(osrmUrl)
      .then((res) => res.json())
      .then((data) => {
        if (data && data.routes && data.routes[0]?.geometry?.coordinates) {
          const roadLatlngs = data.routes[0].geometry.coordinates.map(
            (c: [number, number]) => [c[1], c[0]] as [number, number]
          );
          drawPolylineAndMarkers(roadLatlngs);
        } else {
          // Fallback to straight/curved path if OSRM is unreachable
          drawPolylineAndMarkers(routePoints.map((p) => [p.pos.lat, p.pos.lng]));
        }
      })
      .catch(() => {
        drawPolylineAndMarkers(routePoints.map((p) => [p.pos.lat, p.pos.lng]));
      });
  }, [routeKey, isOwner, capsule.id, capsule.coverImage]);

  // Render curated Hidden Spots
  useEffect(() => {
    const map = mapRef.current;
    const spotsGroup = spotsGroupRef.current;
    if (!map || !spotsGroup) return;

    spotsGroup.clearLayers();
    if (!showHiddenSpotsOnMap || hiddenSpots.length === 0) return;

    hiddenSpots.forEach((spot) => {
      const isSelected = spot.id === selectedSpotId;
      const marker = L.marker([spot.gps.lat, spot.gps.lng], {
        icon: buildHiddenSpotIcon(isSelected),
        zIndexOffset: isSelected ? 600 : 120,
      });

      const safeCat = escapeHtml(spot.category);
      const safeName = escapeHtml(spot.name);
      const safeTip = escapeHtml(spot.photoTip || spot.description);
      const gMapsUrl = getGoogleMapsDirectionsUrl(spot.gps.lat, spot.gps.lng);
      const wazeUrl = getWazeDirectionsUrl(spot.gps.lat, spot.gps.lng);
      const tiktokHref = sanitizeHttpUrl(spot.tiktokUrl);
      const safeTiktok = tiktokHref ? escapeHtml(tiktokHref) : '';

      marker.bindPopup(
        `<div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:190px;max-width:240px;">
          <p style="margin:0 0 3px;font-size:10px;font-weight:700;text-transform:uppercase;color:#0f766e;">✦ Rincón sugerido · ${safeCat}</p>
          <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#0c0a09;">${safeName}</p>
          <p style="margin:0 0 8px;font-size:11px;color:#57534e;line-height:1.35;">${safeTip}</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <a href="${gMapsUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;display:inline-flex;align-items:center;justify-content:center;padding:5px 8px;border-radius:7px;background:#0f766e;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;">Cómo llegar</a>
            <a href="${wazeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;justify-content:center;padding:5px 8px;border-radius:7px;background:#ecfeff;border:1px solid #a5f3fc;color:#0e7490;font-size:11px;font-weight:700;text-decoration:none;">Waze</a>
            ${
              safeTiktok
                ? `<a href="${safeTiktok}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;justify-content:center;padding:5px 8px;border-radius:7px;background:#0c0a09;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;">TikTok</a>`
                : ''
            }
          </div>
        </div>`
      );

      marker.on('click', () => {
        setSelectedSpotId(spot.id);
        setActiveMemoryId(null);
        setIsPlayingRoute(false);
        map.panTo([spot.gps.lat, spot.gps.lng], { animate: true });
      });

      marker.addTo(spotsGroup);
    });
  }, [hiddenSpots, showHiddenSpotsOnMap, selectedSpotId]);

  useEffect(() => {
    if (focusedSpotId && mapRef.current) {
      const spot = hiddenSpots.find((s) => s.id === focusedSpotId);
      if (spot) {
        setSelectedSpotId(spot.id);
        setActiveMemoryId(null);
        setShowHiddenSpotsOnMap(true);
        mapRef.current.setView([spot.gps.lat, spot.gps.lng], 14, { animate: true });
      }
    }
  }, [focusedSpotId, hiddenSpots]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    routePoints.forEach((pt, idx) => {
      const marker = markersRef.current[pt.id];
      if (!marker) return;
      const isActive = pt.id === activeMemoryId;
      marker.setIcon(
        buildPhotoPinIcon(pt.mem, idx + 1, isActive, capsule.coverImage)
      );
      marker.setZIndexOffset(isActive ? 500 : idx + 1);
      if (isActive) {
        map.panTo([pt.pos.lat, pt.pos.lng], { animate: true });
      }
    });
  }, [activeMemoryId]);

  useEffect(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) return;

    if (!repositioningId) {
      container.style.cursor = '';
      return;
    }

    container.style.cursor = 'crosshair';
    const onMapClick = (e: L.LeafletMouseEvent) => {
      callbacksRef.current.onMoveMemoryPin(repositioningId, {
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
      setActiveMemoryId(repositioningId);
      setRepositioningId(null);
    };

    map.on('click', onMapClick);
    return () => {
      container.style.cursor = '';
      map.off('click', onMapClick);
    };
  }, [repositioningId]);

  let totalKm = 0;
  for (let i = 1; i < orderedMemories.length; i++) {
    const prevPos = getEffectivePosition(
      orderedMemories[i - 1],
      i - 1,
      fallbackCenter
    );
    const currPos = getEffectivePosition(
      orderedMemories[i],
      i,
      fallbackCenter
    );
    totalKm += haversineKm(prevPos, currPos);
  }

  const activeIdx = orderedMemories.findIndex((m) => m.id === activeMemoryId);
  const activeMem = activeIdx >= 0 ? orderedMemories[activeIdx] : null;
  const activeSpot =
    !activeMem && selectedSpotId
      ? hiddenSpots.find((s) => s.id === selectedSpotId) || null
      : null;

  return (
    <div className="space-y-4">
      {/* Ordering & Playback Controls */}
      <div className="bg-white border border-stone-200 rounded-2xl p-3.5 md:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-stone-500 mr-1">
            Ordenar historia:
          </span>
          {(
            [
              ['chronological', 'Por día', Calendar],
              ['geographic', 'Ruta geográfica', Compass],
              ['fun', 'Modo divertido', Sparkles],
              ['custom', 'Mi orden', ListOrdered],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeSortMode(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 min-h-[36px] ${
                sortMode === key
                  ? 'bg-stone-950 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}

          {sortMode === 'fun' && (
            <button
              type="button"
              onClick={onShuffleFun}
              className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-semibold flex items-center gap-1 min-h-[36px]"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Mezclar</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 text-xs">
          <span className="font-mono text-stone-500">
            {orderedMemories.length} paradas · {totalKm.toFixed(1)} km por ruta vial
          </span>
          {hiddenSpots.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHiddenSpotsOnMap((v) => !v)}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 min-h-[38px] transition ${
                showHiddenSpotsOnMap
                  ? 'bg-teal-50 border-teal-300 text-teal-900'
                  : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Rincones ({hiddenSpots.length})</span>
            </button>
          )}
          {orderedMemories.length > 1 && (
            <button
              type="button"
              onClick={() => setIsPlayingRoute(!isPlayingRoute)}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1.5 min-h-[38px]"
            >
              {isPlayingRoute ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pausar ruta</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Recorrer historia</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {repositioningId && (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between gap-2">
          <span>
            Haz clic en cualquier punto del mapa (o arrastra el pin directamente) para ubicar ahí esta parada.
          </span>
          <button
            type="button"
            onClick={() => setRepositioningId(null)}
            className="font-bold underline shrink-0"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Split Map + Chronology Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Interactive OpenStreetMap / Leaflet Map */}
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 relative">
          <div
            ref={mapContainerRef}
            className="w-full h-[360px] sm:h-[420px] lg:h-[520px] z-0"
          />

          {/* Map Layer Switcher: Street vs Satellite */}
          <div className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1 p-1 rounded-xl bg-white/95 backdrop-blur-md border border-stone-200 shadow-sm text-[11px] font-semibold">
            <Layers className="w-3.5 h-3.5 text-stone-500 ml-1.5 mr-0.5" />
            <button
              type="button"
              onClick={() => setTileStyle('street')}
              className={`px-2.5 py-1 rounded-lg transition ${
                tileStyle === 'street'
                  ? 'bg-stone-950 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              Mapa
            </button>
            <button
              type="button"
              onClick={() => setTileStyle('satellite')}
              className={`px-2.5 py-1 rounded-lg transition ${
                tileStyle === 'satellite'
                  ? 'bg-stone-950 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              Satélite
            </button>
          </div>

          {/* Active stop OR suggested hidden spot floating preview card */}
          {activeMem && (
            <div className="absolute bottom-3 left-3 right-3 z-[400] bg-white/95 backdrop-blur-md border border-stone-200 rounded-xl p-2.5 shadow-lg flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={
                    activeMem.type === 'image'
                      ? activeMem.url
                      : capsule.coverImage
                  }
                  alt={activeMem.caption}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-lg object-cover shrink-0 bg-stone-900"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-amber-700 font-bold">
                    #{activeIdx + 1} ·{' '}
                    {activeMem.dayLabel ? `${activeMem.dayLabel} · ` : ''}
                    {activeMem.date}
                  </p>
                  <p className="text-xs font-bold text-stone-950 truncate">
                    {activeMem.location}
                  </p>
                  <p className="text-[11px] text-stone-600 truncate">
                    {activeMem.caption}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isOwner && onDeleteMemory && (
                  confirmDeleteId === activeMem.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMemory(activeMem.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold min-h-[36px]"
                      >
                        Sí
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-2 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-medium min-h-[36px]"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeMem.id)}
                      className="p-2 rounded-lg border border-stone-300 bg-white hover:bg-red-50 hover:border-red-300 text-stone-600 hover:text-red-700 min-h-[36px] min-w-[36px] flex items-center justify-center"
                      title="Eliminar punto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )
                )}
                {activeMem.gps && (
                  <a
                    href={getGoogleMapsDirectionsUrl(
                      activeMem.gps.lat,
                      activeMem.gps.lng
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold shrink-0 flex items-center gap-1 min-h-[36px] whitespace-nowrap"
                    title="Abrir ruta en Google Maps"
                  >
                    <Navigation className="w-3.5 h-3.5 text-amber-600" />
                    <span className="hidden sm:inline">Cómo llegar</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onOpenMemoryModal(activeMem.id)}
                  className="px-3 py-2 rounded-lg bg-stone-950 hover:bg-stone-800 text-white text-xs font-semibold shrink-0 flex items-center gap-1 min-h-[36px]"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Abrir</span>
                </button>
              </div>
            </div>
          )}

          {activeSpot && (
            <div className="absolute bottom-3 left-3 right-3 z-[400] bg-white/95 backdrop-blur-md border border-teal-200 rounded-xl p-2.5 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={activeSpot.imageUrl}
                  alt={activeSpot.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-lg object-cover shrink-0 bg-stone-900"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-teal-700">
                    ✦ Rincón sugerido · {activeSpot.category}
                  </p>
                  <p className="text-xs font-bold text-stone-950 truncate">
                    {activeSpot.name}
                  </p>
                  <p className="text-[11px] text-stone-600 truncate">
                    {activeSpot.photoTip || activeSpot.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSpotId(null);
                    if (orderedMemories[0]) setActiveMemoryId(orderedMemories[0].id);
                  }}
                  className="sm:hidden p-1.5 rounded-lg text-stone-400 hover:text-stone-700 shrink-0"
                  title="Cerrar tarjeta"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <a
                  href={getGoogleMapsDirectionsUrl(
                    activeSpot.gps.lat,
                    activeSpot.gps.lng
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 rounded-lg bg-stone-950 hover:bg-stone-800 text-white text-xs font-semibold shrink-0 inline-flex items-center gap-1 min-h-[36px] whitespace-nowrap"
                  title="Ver ruta en Google Maps"
                >
                  <Navigation className="w-3.5 h-3.5 text-amber-400" />
                  <span>Cómo llegar</span>
                </a>
                <a
                  href={getWazeDirectionsUrl(activeSpot.gps.lat, activeSpot.gps.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 rounded-lg border border-cyan-300 bg-cyan-50 hover:bg-cyan-100 text-cyan-900 text-xs font-semibold shrink-0 inline-flex items-center gap-1 min-h-[36px] whitespace-nowrap"
                  title="Abrir en Waze"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Waze</span>
                </a>
                {sanitizeHttpUrl(activeSpot.tiktokUrl) && (
                  <a
                    href={sanitizeHttpUrl(activeSpot.tiktokUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-900 text-xs font-semibold shrink-0 inline-flex items-center gap-1 min-h-[36px] whitespace-nowrap"
                    title="Ver video en TikTok"
                  >
                    <Film className="w-3.5 h-3.5 text-cyan-600" />
                    <span>TikTok</span>
                  </a>
                )}
                {isOwner && onDeleteSpot && (
                  confirmDeleteId === activeSpot.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSpot(activeSpot.id);
                          setSelectedSpotId(null);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold min-h-[36px]"
                      >
                        Sí
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-2 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-medium min-h-[36px]"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeSpot.id)}
                      className="p-2 rounded-lg border border-stone-300 bg-white hover:bg-red-50 hover:border-red-300 text-stone-600 hover:text-red-700 min-h-[36px] min-w-[36px] flex items-center justify-center"
                      title="Eliminar rincón sugerido"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )
                )}
                {isOwner && onCreateMemoryAtSpot && (
                  <button
                    type="button"
                    onClick={() => onCreateMemoryAtSpot(activeSpot)}
                    className="px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shrink-0 flex items-center gap-1 min-h-[36px] whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Crear recuerdo</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Chronological Chapter List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 flex flex-col max-h-[520px]">
          <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-stone-950">
              Cronología de tu historia
            </h2>
            <span className="text-[11px] text-stone-500">
              {isOwner ? 'Arrastra o toca un pin' : 'Toca para ubicar'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
            {orderedMemories.length === 0 && (
              <div className="p-6 text-center text-xs text-stone-500">
                No hay recuerdos en el mapa todavía. Toca un rincón turquesa o sube una foto para comenzar la ruta.
              </div>
            )}
            {orderedMemories.map((mem, idx) => {
              const isSelected = mem.id === activeMemoryId;
              return (
                <div
                  key={mem.id}
                  onClick={() => {
                    setSelectedSpotId(null);
                    setActiveMemoryId(mem.id);
                    setIsPlayingRoute(false);
                  }}
                  className={`p-3.5 flex items-start gap-3 cursor-pointer transition ${
                    isSelected ? 'bg-amber-50/75' : 'hover:bg-stone-50'
                  }`}
                >
                  <div className="flex flex-col items-center shrink-0 pt-0.5">
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-mono font-bold flex items-center justify-center ${
                        isSelected
                          ? 'bg-amber-600 text-white'
                          : 'bg-stone-200 text-stone-800'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </div>

                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-stone-900 shrink-0">
                    <img
                      src={mem.type === 'image' ? mem.url : capsule.coverImage}
                      alt={mem.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-stone-500">
                        {mem.dayLabel ? `${mem.dayLabel} · ` : ''}
                        {mem.date}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-stone-950 truncate mt-0.5">
                      {mem.location}
                    </p>
                    <p className="text-xs text-stone-600 line-clamp-2 mt-0.5">
                      {mem.caption}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 mt-2">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRepositioningId(
                              repositioningId === mem.id ? null : mem.id
                            );
                          }}
                          className="text-[11px] font-semibold text-amber-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Move className="w-3 h-3" />
                          <span>
                            {repositioningId === mem.id
                              ? 'Haz clic en el mapa...'
                              : 'Mover pin'}
                          </span>
                        </button>
                      )}
                      {isOwner && onDeleteMemory && (
                        confirmDeleteId === mem.id ? (
                          <span
                            className="inline-flex items-center gap-1.5 text-[11px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-stone-600">¿Eliminar?</span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteMemory(mem.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-0.5 rounded bg-red-600 text-white font-bold"
                            >
                              Sí
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-0.5 rounded bg-stone-200 text-stone-800 font-medium"
                            >
                              No
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(mem.id);
                            }}
                            className="text-[11px] font-semibold text-stone-500 hover:text-red-600 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Eliminar</span>
                          </button>
                        )
                      )}
                      {isOwner && sortMode === 'custom' && (
                        <div className="flex items-center gap-1 ml-auto">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              onReorderCustom(mem.id, 'up');
                            }}
                            className="p-1 rounded bg-stone-100 hover:bg-stone-200 disabled:opacity-30 text-stone-700"
                            title="Subir paso"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === orderedMemories.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              onReorderCustom(mem.id, 'down');
                            }}
                            className="p-1 rounded bg-stone-100 hover:bg-stone-200 disabled:opacity-30 text-stone-700"
                            title="Bajar paso"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
