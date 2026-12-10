import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Crosshair,
  Layers,
  Loader2,
  MapPin,
  Navigation,
  Search,
  X,
} from 'lucide-react';
import { HiddenSpot, MemoryItem } from '../types';
import { browserSearchPlaces, fetchApiJson } from '../utils/apiFallback';

interface SearchResultItem {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  type?: string;
}

interface SpotLocationPickerMapProps {
  capsuleId: string;
  locationName: string;
  centerLat: number;
  centerLng: number;
  selectedLat: number;
  selectedLng: number;
  selectedName?: string;
  selectedCategory?: string;
  editingSpotId?: string | null;
  existingSpots: HiddenSpot[];
  sectorMemories?: MemoryItem[];
  onPickLocation: (lat: number, lng: number) => void;
  onSelectExistingSpot?: (spot: HiddenSpot) => void;
  isDetecting?: boolean;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const SpotLocationPickerMap: React.FC<SpotLocationPickerMapProps> = ({
  capsuleId,
  locationName,
  centerLat,
  centerLng,
  selectedLat,
  selectedLng,
  selectedName,
  selectedCategory,
  editingSpotId = null,
  existingSpots,
  sectorMemories = [],
  onPickLocation,
  onSelectExistingSpot,
  isDetecting = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const draftMarkerRef = useRef<L.Marker | null>(null);
  const existingGroupRef = useRef<L.LayerGroup | null>(null);
  const memoriesGroupRef = useRef<L.LayerGroup | null>(null);
  const callbacksRef = useRef({ onPickLocation, onSelectExistingSpot });

  const [mapStyle, setMapStyle] = useState<'street' | 'satellite'>('satellite');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<string>('');

  useEffect(() => {
    callbacksRef.current.onPickLocation = onPickLocation;
    callbacksRef.current.onSelectExistingSpot = onSelectExistingSpot;
  }, [onPickLocation, onSelectExistingSpot]);

  // Initialize Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialLat = Number.isFinite(selectedLat) ? selectedLat : centerLat;
    const initialLng = Number.isFinite(selectedLng) ? selectedLng : centerLng;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const layer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri &mdash; World Imagery',
        maxZoom: 19,
      }
    ).addTo(map);
    tileLayerRef.current = layer;

    const memoriesGroup = L.layerGroup().addTo(map);
    memoriesGroupRef.current = memoriesGroup;

    const existingGroup = L.layerGroup().addTo(map);
    existingGroupRef.current = existingGroup;

    map.on('click', (e: L.LeafletMouseEvent) => {
      callbacksRef.current.onPickLocation(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6))
      );
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      draftMarkerRef.current = null;
      existingGroupRef.current = null;
      memoriesGroupRef.current = null;
    };
  }, []);

  // Switch between Satellite and Street map tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    const url =
      mapStyle === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
    const attribution =
      mapStyle === 'satellite'
        ? '&copy; Esri &mdash; World Imagery'
        : '&copy; Esri &mdash; World Street Map';

    tileLayerRef.current = L.tileLayer(url, {
      attribution,
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [mapStyle]);

  // Pan to center when capsule changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([centerLat, centerLng], 14, { duration: 0.7 });
    window.setTimeout(() => map.invalidateSize(), 120);
  }, [capsuleId, centerLat, centerLng]);

  // Render reference dots for existing album memories (shows where photos already exist)
  useEffect(() => {
    const group = memoriesGroupRef.current;
    if (!group) return;
    group.clearLayers();

    sectorMemories.forEach((mem, idx) => {
      if (!mem.gps || !Number.isFinite(mem.gps.lat) || !Number.isFinite(mem.gps.lng)) {
        return;
      }
      const safeCap = escapeHtml(mem.location || mem.caption);
      const icon = L.divIcon({
        className: 'spot-picker-memory-ref',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:rgba(28,25,23,0.85);border:1.5px solid #e7e5e4;color:#fafaf9;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.45);transform:translate(-50%,-50%);">${
          idx + 1
        }</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      const marker = L.marker([mem.gps.lat, mem.gps.lng], { icon });
      marker.bindTooltip(`Recuerdo #${idx + 1}: ${safeCap}`, {
        direction: 'top',
        offset: [0, -8],
      });
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        callbacksRef.current.onPickLocation(mem.gps!.lat, mem.gps!.lng);
      });
      marker.addTo(group);
    });
  }, [sectorMemories]);

  // Update existing hidden spots markers
  useEffect(() => {
    const group = existingGroupRef.current;
    if (!group) return;
    group.clearLayers();

    existingSpots.forEach((sp) => {
      if (!Number.isFinite(sp.gps.lat) || !Number.isFinite(sp.gps.lng)) return;
      const isEditingThis = editingSpotId === sp.id;
      const safeName = escapeHtml(sp.name);
      const safeCat = escapeHtml(sp.category);

      const icon = L.divIcon({
        className: 'custom-existing-spot-pin',
        html: `
          <div style="display:flex;align-items:center;gap:5px;background:${
            isEditingThis ? '#0f766e' : '#042f2e'
          };border:2px solid ${
          isEditingThis ? '#5eead4' : '#14b8a6'
        };color:#ffffff;padding:3px 8px;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,0.45);cursor:pointer;transform:translate(-50%, -50%);">
            <span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#2dd4bf;"></span>
            <span>${safeName}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const m = L.marker([sp.gps.lat, sp.gps.lng], { icon });
      m.bindTooltip(`${safeCat}: ${safeName} (clic para editar o reubicar)`, {
        direction: 'top',
        offset: [0, -10],
      });
      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (callbacksRef.current.onSelectExistingSpot) {
          callbacksRef.current.onSelectExistingSpot(sp);
        } else {
          callbacksRef.current.onPickLocation(sp.gps.lat, sp.gps.lng);
        }
      });

      m.addTo(group);
    });
  }, [existingSpots, editingSpotId]);

  // Update draft/active draggable pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!Number.isFinite(selectedLat) || !Number.isFinite(selectedLng)) {
      if (draftMarkerRef.current) {
        draftMarkerRef.current.remove();
        draftMarkerRef.current = null;
      }
      return;
    }

    const safeName = escapeHtml(selectedName || 'Nuevo rincón aquí');
    const draftIcon = L.divIcon({
      className: 'custom-draft-pin',
      html: `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%, -100%);cursor:grab;">
          <div style="display:flex;align-items:center;gap:5px;background:#b45309;border:2px solid #fef3c7;color:#ffffff;padding:4px 9px;border-radius:10px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,0.55);margin-bottom:3px;">
            <span>${safeName}</span>
          </div>
          <div style="width:16px;height:16px;background:#f59e0b;border:2.5px solid #ffffff;border-radius:50%;box-shadow:0 3px 8px rgba(0,0,0,0.5);"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    if (!draftMarkerRef.current) {
      const marker = L.marker([selectedLat, selectedLng], {
        icon: draftIcon,
        zIndexOffset: 1000,
        draggable: true,
      });

      marker.on('dragend', () => {
        const next = marker.getLatLng();
        callbacksRef.current.onPickLocation(
          Number(next.lat.toFixed(6)),
          Number(next.lng.toFixed(6))
        );
      });

      marker.addTo(map);
      draftMarkerRef.current = marker;
    } else {
      draftMarkerRef.current.setLatLng([selectedLat, selectedLng]);
      draftMarkerRef.current.setIcon(draftIcon);
    }
  }, [selectedLat, selectedLng, selectedName, selectedCategory]);

  const handleCenterOnSector = () => {
    if (mapRef.current) {
      mapRef.current.flyTo([centerLat, centerLng], 14, { duration: 0.6 });
    }
  };

  const handleUseMyGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS no disponible en este navegador.');
      return;
    }
    setGpsStatus('Obteniendo ubicación...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setGpsStatus('');
        mapRef.current?.flyTo([lat, lng], 16, { duration: 0.7 });
        onPickLocation(lat, lng);
      },
      () => {
        setGpsStatus('No se pudo obtener permiso GPS.');
        window.setTimeout(() => setGpsStatus(''), 3000);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSearchPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const apiData = await fetchApiJson<{ results?: SearchResultItem[] }>(
        `/api/geocode/search?q=${encodeURIComponent(
          searchQuery.trim()
        )}&capsuleId=${encodeURIComponent(capsuleId)}`
      );
      if (apiData && Array.isArray(apiData.results)) {
        setSearchResults(apiData.results);
      } else {
        const localResults = await browserSearchPlaces(searchQuery.trim(), locationName);
        setSearchResults(localResults);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handlePickSearchResult = (item: SearchResultItem) => {
    setSearchResults([]);
    setSearchQuery(item.name);
    mapRef.current?.flyTo([item.lat, item.lng], 16, { duration: 0.7 });
    onPickLocation(item.lat, item.lng);
  };

  return (
    <div className="space-y-2.5">
      {/* Search + Map Tools Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form
          onSubmit={handleSearchPlace}
          className="relative flex-1 min-w-[220px] flex items-center gap-1.5"
        >
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Buscar playa, calle o mirador en ${locationName}...`}
              className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-8 pr-7 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-100 text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
          >
            {isSearching ? 'Buscando...' : 'Ir'}
          </button>

          {searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-[500] bg-neutral-900 border border-neutral-700 rounded-xl shadow-2xl overflow-hidden divide-y divide-neutral-800">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.lat}-${res.lng}-${idx}`}
                  type="button"
                  onClick={() => handlePickSearchResult(res)}
                  className="w-full text-left px-3 py-2 hover:bg-neutral-800 transition flex items-start gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{res.name}</p>
                    <p className="text-[10px] text-neutral-400 truncate">
                      {res.displayName}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Satellite vs Street Toggle */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-neutral-900 border border-neutral-700">
            <button
              type="button"
              onClick={() => setMapStyle('satellite')}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition inline-flex items-center gap-1 whitespace-nowrap ${
                mapStyle === 'satellite'
                  ? 'bg-amber-600 text-white'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>Satélite</span>
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('street')}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition whitespace-nowrap ${
                mapStyle === 'satellite'
                  ? 'text-neutral-300 hover:text-white'
                  : 'bg-amber-600 text-white'
              }`}
            >
              Calles
            </button>
          </div>

          <button
            type="button"
            onClick={handleUseMyGps}
            className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap min-h-[32px]"
            title="Marcar mi ubicación GPS actual"
          >
            <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
            <span>Mi GPS</span>
          </button>

          <button
            type="button"
            onClick={handleCenterOnSector}
            className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap min-h-[32px]"
            title="Centrar en el sector"
          >
            <Navigation className="w-3 h-3 text-amber-400" />
            <span>Centrar</span>
          </button>
        </div>
      </div>

      {gpsStatus && (
        <p className="text-[11px] text-amber-300 font-medium">{gpsStatus}</p>
      )}

      {/* Interactive Map Canvas */}
      <div className="relative w-full rounded-xl overflow-hidden border border-neutral-700 bg-neutral-900">
        <div className="absolute top-2.5 left-2.5 right-2.5 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 bg-neutral-950/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-neutral-700/80 text-[11px] shadow-md pointer-events-auto">
            <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-neutral-100 font-medium">
              Haz clic o arrastra el pin ámbar para ubicar el rincón
            </span>
          </div>

          {isDetecting && (
            <div className="flex items-center gap-1.5 bg-amber-950/95 border border-amber-600/80 text-amber-200 px-3 py-1.5 rounded-lg text-[11px] font-semibold backdrop-blur-md shadow-md pointer-events-auto">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              <span>Detectando lugar...</span>
            </div>
          )}
        </div>

        <div
          ref={mapContainerRef}
          className="h-[340px] md:h-[390px] w-full cursor-crosshair z-10"
        />

        {/* Map Legend & Coordinates Footer */}
        <div className="bg-neutral-950/95 border-t border-neutral-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white inline-block" />
              <span>Pin nuevo / editado</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500 border border-white inline-block" />
              <span>Rincones guardados ({existingSpots.length})</span>
            </span>
            {sectorMemories.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-800 border border-stone-300 inline-block" />
                <span>Fotos del álbum ({sectorMemories.length})</span>
              </span>
            )}
          </div>
          <span className="font-mono tabular-nums text-amber-300">
            {Number.isFinite(selectedLat) && Number.isFinite(selectedLng)
              ? `${selectedLat.toFixed(5)}, ${selectedLng.toFixed(5)}`
              : 'Sin punto marcado'}
          </span>
        </div>
      </div>
    </div>
  );
};
