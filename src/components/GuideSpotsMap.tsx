/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Film,
  Globe,
  Layers,
  Lock,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Navigation,
  Phone,
  QrCode,
  Sparkles,
  Star,
} from 'lucide-react';
import { HiddenSpot, MagnetCapsule, sanitizeHttpUrl } from '../types';

interface GuideSpotsMapProps {
  capsule: MagnetCapsule;
  spots: HiddenSpot[];
  unlockedSpotIds: string[];
  inspectedSpotId: string | null;
  chosenNextSpotId: string | null;
  onSelectInspectedSpot: (spotId: string) => void;
  onChooseNextSpot: (spotId: string) => void;
  onOpenMiniSite: (spot: HiddenSpot) => void;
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

export default function GuideSpotsMap({
  capsule,
  spots,
  unlockedSpotIds,
  inspectedSpotId,
  chosenNextSpotId,
  onSelectInspectedSpot,
  onChooseNextSpot,
  onOpenMiniSite,
}: GuideSpotsMapProps) {
  const [tileStyle, setTileStyle] = useState<MapTileStyle>('street');
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const hasFittedInitialRef = useRef<string>('');

  const unlockedSet = new Set(unlockedSpotIds);
  const inspectedSpot =
    spots.find((s) => s.id === inspectedSpotId) ||
    spots.find((s) => s.id === chosenNextSpotId) ||
    spots[0] ||
    null;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const centerLat = capsule.infographic?.latitude || -34.39;
    const centerLng = capsule.infographic?.longitude || -72.01;

    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const layer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri &mdash; World Street Map',
        maxZoom: 18,
      }
    ).addTo(map);

    const group = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    tileLayerRef.current = layer;
    markerLayerRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  // Switch Street / Satellite tiles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      tileStyle === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

    const attribution =
      tileStyle === 'satellite'
        ? '&copy; Esri &mdash; World Imagery'
        : '&copy; Esri &mdash; World Street Map';

    tileLayerRef.current = L.tileLayer(url, { attribution, maxZoom: 18 }).addTo(map);
  }, [tileStyle]);

  // Fit all spots nicely when capsule changes or first mounts
  const handleFitAllSpots = () => {
    const map = mapInstanceRef.current;
    if (!map || spots.length === 0) return;
    const points: L.LatLngExpression[] = spots.map((sp) => [sp.gps.lat, sp.gps.lng]);
    map.fitBounds(L.latLngBounds(points), { padding: [44, 44], maxZoom: 14 });
  };

  // Render spot pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = markerLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    spots.forEach((spot, idx) => {
      const isUnlocked = unlockedSet.has(spot.id);
      const isChosen = chosenNextSpotId === spot.id;
      const isInspected = inspectedSpot?.id === spot.id;

      const bgColor = isChosen
        ? '#d97706'
        : isUnlocked
        ? '#059669'
        : '#0f766e';
      const borderColor = isInspected ? '#1c1917' : '#ffffff';
      const ringCss = isInspected
        ? 'box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.55), 0 8px 18px rgba(0,0,0,0.4);'
        : 'box-shadow: 0 4px 12px rgba(0,0,0,0.35);';
      const badgeSymbol = isChosen ? '★' : isUnlocked ? '✓' : String(idx + 1);
      const scale = isInspected || isChosen ? 'transform: scale(1.12);' : '';

      const icon = L.divIcon({
        className: 'anida-guide-pin',
        iconSize: [44, 52],
        iconAnchor: [22, 48],
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;${scale}transition:transform 150ms ease;">
            <div style="width:40px;height:40px;border-radius:12px;overflow:hidden;border:2.5px solid ${borderColor};background:#1c1917;${ringCss}">
              <img src="${escapeHtml(spot.imageUrl)}" alt="" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block;${
                isUnlocked || isChosen || isInspected ? '' : 'filter:brightness(0.88);'
              }" />
            </div>
            <span style="margin-top:-8px;padding:1px 7px;border-radius:999px;background:${bgColor};color:#ffffff;font-family:system-ui,sans-serif;font-size:10px;font-weight:800;line-height:1.4;border:1.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);">
              ${badgeSymbol}
            </span>
          </div>
        `,
      });

      const marker = L.marker([spot.gps.lat, spot.gps.lng], {
        icon,
        zIndexOffset: isInspected ? 500 : isChosen ? 400 : 100,
      });

      marker.bindTooltip(
        `<div style="font-family:system-ui,sans-serif;font-size:11px;font-weight:700;">${escapeHtml(
          spot.name
        )}</div>`,
        { direction: 'top', offset: [0, -42] }
      );

      marker.on('click', () => {
        onSelectInspectedSpot(spot.id);
      });

      marker.addTo(group);
    });

    if (hasFittedInitialRef.current !== capsule.id && spots.length > 0) {
      hasFittedInitialRef.current = capsule.id;
      const points: L.LatLngExpression[] = spots.map((sp) => [sp.gps.lat, sp.gps.lng]);
      map.fitBounds(L.latLngBounds(points), { padding: [44, 44], maxZoom: 14 });
    }

    setTimeout(() => map.invalidateSize(), 100);
  }, [spots, unlockedSpotIds, chosenNextSpotId, inspectedSpot?.id, capsule.id]);

  // Smooth pan when inspected spot changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !inspectedSpotId) return;
    const target = spots.find((s) => s.id === inspectedSpotId);
    if (target) {
      map.panTo([target.gps.lat, target.gps.lng], { animate: true, duration: 0.45 });
    }
  }, [inspectedSpotId]);

  if (spots.length === 0) {
    return null;
  }

  const isInspectedUnlocked = inspectedSpot ? unlockedSet.has(inspectedSpot.id) : false;
  const isInspectedChosen = inspectedSpot ? chosenNextSpotId === inspectedSpot.id : false;
  const cleanPhoneForWa = (inspectedSpot?.ownerPhone || '').replace(/[^0-9]/g, '');
  const safeWebsite = sanitizeHttpUrl(inspectedSpot?.ownerWebsite);
  const safeTiktok = sanitizeHttpUrl(inspectedSpot?.tiktokUrl);

  return (
    <div className="relative z-0 isolate bg-white border border-stone-200 rounded-3xl overflow-hidden shadow-sm">
      {/* Top Map Toolbar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 bg-[#faf9f6]">
        <div className="space-y-0.5">
          <h2 className="text-sm font-extrabold text-stone-950 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-teal-700" />
            <span>Mapa Interactivo de {capsule.locationName} · Elige tu próximo destino</span>
          </h2>
          <p className="text-[11px] text-stone-600">
            Toca cualquier punto del mapa para revisar sus detalles y decidir qué rincón visitar a continuación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {/* Legend */}
          <div className="hidden sm:flex items-center gap-2.5 mr-1 text-stone-600 font-medium">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
              Próximo elegido
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
              Visitado
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-700 inline-block" />
              Por descubrir
            </span>
          </div>

          <button
            type="button"
            onClick={handleFitAllSpots}
            className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 font-semibold inline-flex items-center gap-1 transition cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Ver todos</span>
          </button>

          <button
            type="button"
            onClick={() => setTileStyle((t) => (t === 'street' ? 'satellite' : 'street'))}
            className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 font-semibold inline-flex items-center gap-1 transition cursor-pointer"
          >
            <Layers className="w-3 h-3 text-amber-700" />
            <span>{tileStyle === 'street' ? 'Satélite' : 'Calles'}</span>
          </button>
        </div>
      </div>

      {/* Split Map + Spot Details Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Leaflet Map Canvas */}
        <div className="lg:col-span-7 relative min-h-[320px] sm:min-h-[380px] bg-stone-200">
          <div ref={mapContainerRef} className="w-full h-full min-h-[320px] sm:min-h-[380px]" />
        </div>

        {/* Selected Spot Details Inspector */}
        <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-stone-200 bg-white flex flex-col justify-between p-4 sm:p-5 space-y-4">
          {inspectedSpot ? (
            <>
              <div className="space-y-3">
                {/* Preview Banner */}
                <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-stone-900">
                  <img
                    src={inspectedSpot.imageUrl}
                    alt={inspectedSpot.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-between p-3 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        {inspectedSpot.category || 'Rincón local'}
                      </span>
                      {isInspectedChosen ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-bold inline-flex items-center gap-1">
                          <Star className="w-3 h-3 fill-white" />
                          <span>Próximo elegido</span>
                        </span>
                      ) : isInspectedUnlocked ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Ya visitado</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-teal-800/90 text-teal-100 text-[10px] font-semibold inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          <span>Por visitar</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold leading-tight">
                        {inspectedSpot.name}
                      </h3>
                      <p className="text-[10px] font-mono text-stone-300">
                        {inspectedSpot.gps.lat.toFixed(4)}, {inspectedSpot.gps.lng.toFixed(4)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Entered Spot Details */}
                <div className="space-y-2.5 text-xs">
                  <p className="text-stone-700 leading-relaxed">
                    {inspectedSpot.description || 'Lugar recomendado de la ruta local.'}
                  </p>

                  <div className="grid grid-cols-1 gap-2">
                    {inspectedSpot.bestTime && (
                      <div className="p-2.5 rounded-xl bg-teal-50/80 border border-teal-200/80 flex items-start gap-2">
                        <Clock className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[10px] font-bold text-teal-900 uppercase block">
                            Mejor horario para ir
                          </span>
                          <span className="text-[11px] text-teal-950">
                            {inspectedSpot.bestTime}
                          </span>
                        </div>
                      </div>
                    )}

                    {inspectedSpot.photoTip && (
                      <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-2">
                        <Camera className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[10px] font-bold text-amber-900 uppercase block">
                            Tip de foto / qué mirar
                          </span>
                          <span className="text-[11px] text-amber-950">
                            {inspectedSpot.photoTip}
                          </span>
                        </div>
                      </div>
                    )}

                    {inspectedSpot.hasMiniSite && inspectedSpot.checkinReward && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[10px] font-bold text-emerald-900 uppercase block">
                            Beneficio al escanear QR en el lugar
                          </span>
                          <span className="text-[11px] text-emerald-950 font-medium">
                            {inspectedSpot.checkinReward}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Direct Venue Contact Info if configured */}
                  {(inspectedSpot.ownerName ||
                    inspectedSpot.ownerPhone ||
                    inspectedSpot.ownerEmail ||
                    safeWebsite) && (
                    <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
                      <span className="text-[10px] font-bold text-stone-600 uppercase block">
                        Contacto del lugar {inspectedSpot.ownerName ? `· ${inspectedSpot.ownerName}` : ''}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {inspectedSpot.ownerPhone && (
                          <>
                            <a
                              href={`https://wa.me/${cleanPhoneForWa}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>WhatsApp</span>
                            </a>
                            <a
                              href={`tel:${inspectedSpot.ownerPhone}`}
                              className="px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-stone-800 font-semibold text-[11px] inline-flex items-center gap-1"
                            >
                              <Phone className="w-3 h-3" />
                              <span>Llamar</span>
                            </a>
                          </>
                        )}
                        {safeWebsite && (
                          <a
                            href={safeWebsite}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-stone-800 font-semibold text-[11px] inline-flex items-center gap-1"
                          >
                            <Globe className="w-3 h-3 text-amber-700" />
                            <span>Web</span>
                          </a>
                        )}
                        {inspectedSpot.ownerEmail && (
                          <a
                            href={`mailto:${inspectedSpot.ownerEmail}`}
                            className="px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-stone-800 font-semibold text-[11px] inline-flex items-center gap-1"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Correo</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Choice & Navigation CTA Buttons */}
              <div className="pt-3 border-t border-stone-100 space-y-2">
                <button
                  type="button"
                  onClick={() => onChooseNextSpot(inspectedSpot.id)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    isInspectedChosen
                      ? 'bg-emerald-700 text-white'
                      : 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
                  }`}
                >
                  {isInspectedChosen ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Elegido como mi próximo lugar a visitar</span>
                    </>
                  ) : (
                    <>
                      <Compass className="w-4 h-4" />
                      <span>
                        {isInspectedUnlocked
                          ? 'Volver a elegir este lugar como destino'
                          : 'Elegir como próximo lugar a visitar'}
                      </span>
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${inspectedSpot.gps.lat},${inspectedSpot.gps.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Navigation className="w-3.5 h-3.5 text-amber-600" />
                    <span>Google Maps</span>
                  </a>
                  <a
                    href={`https://waze.com/ul?ll=${inspectedSpot.gps.lat},${inspectedSpot.gps.lng}&navigate=yes`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 rounded-xl border border-cyan-200 bg-cyan-50/80 hover:bg-cyan-100 text-cyan-900 text-xs font-bold inline-flex items-center justify-center gap-1 transition"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Waze</span>
                  </a>
                  {safeTiktok && (
                    <a
                      href={safeTiktok}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-xl bg-stone-950 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition"
                    >
                      <Film className="w-3 h-3 text-cyan-400" />
                      <span>TikTok</span>
                    </a>
                  )}
                  {inspectedSpot.hasMiniSite && (
                    <button
                      type="button"
                      onClick={() => onOpenMiniSite(inspectedSpot)}
                      className="py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300 text-xs font-bold inline-flex items-center justify-center gap-1 transition cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Mini Sitio</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
