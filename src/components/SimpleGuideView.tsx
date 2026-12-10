/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Film,
  Globe,
  Lock,
  MapPin,
  Navigation,
  QrCode,
  Sparkles,
  Camera,
  Star,
  UserCheck,
  UserPlus,
  Map as MapIcon,
} from 'lucide-react';
import {
  HiddenSpot,
  MagnetCapsule,
  VisitorPassportProfile,
  sanitizeHttpUrl,
} from '../types';
import GuideSpotsMap from './GuideSpotsMap';

interface SimpleGuideViewProps {
  capsule: MagnetCapsule;
  spots: HiddenSpot[];
  unlockedSpotIds: string[];
  chosenNextSpotId?: string | null;
  visitorProfile?: VisitorPassportProfile | null;
  onChooseNextSpot?: (spotId: string) => void;
  onOpenRegisterModal?: () => void;
  onOpenMiniSite: (spot: HiddenSpot) => void;
}

export default function SimpleGuideView({
  capsule,
  spots,
  unlockedSpotIds,
  chosenNextSpotId,
  visitorProfile = null,
  onChooseNextSpot,
  onOpenRegisterModal,
  onOpenMiniSite,
}: SimpleGuideViewProps) {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [internalChosenNextId, setInternalChosenNextId] = useState<string | null>(null);
  const [inspectedSpotId, setInspectedSpotId] = useState<string | null>(null);
  const [showMap, setShowMap] = useState<boolean>(true);
  const mapSectionRef = useRef<HTMLDivElement | null>(null);

  const effectiveChosenNextId =
    onChooseNextSpot !== undefined ? chosenNextSpotId ?? null : internalChosenNextId;

  const handleChooseNext = (spotId: string) => {
    setInspectedSpotId(spotId);
    if (onChooseNextSpot) {
      onChooseNextSpot(spotId);
    } else {
      setInternalChosenNextId((prev) => (prev === spotId ? null : spotId));
    }
  };

  const unlockedSet = useMemo(() => new Set(unlockedSpotIds), [unlockedSpotIds]);
  const unlockedCount = useMemo(
    () => spots.filter((s) => unlockedSet.has(s.id)).length,
    [spots, unlockedSet]
  );
  const pendingSpots = useMemo(
    () => spots.filter((s) => !unlockedSet.has(s.id)),
    [spots, unlockedSet]
  );

  const chosenSpot = useMemo(
    () =>
      effectiveChosenNextId
        ? spots.find((s) => s.id === effectiveChosenNextId) || null
        : null,
    [spots, effectiveChosenNextId]
  );

  const nextTargetSpot = chosenSpot || pendingSpots[0] || null;
  const isUserChosen = Boolean(chosenSpot && nextTargetSpot?.id === chosenSpot.id);

  useEffect(() => {
    setInspectedSpotId(
      effectiveChosenNextId || pendingSpots[0]?.id || spots[0]?.id || null
    );
  }, [capsule.id, spots.length]);

  const handleFocusSpotOnMap = (spotId: string) => {
    setShowMap(true);
    setInspectedSpotId(spotId);
    setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const totalCount = spots.length;
  const progressPercent =
    totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  const filteredSpots = useMemo(() => {
    if (filter === 'unlocked') return spots.filter((s) => unlockedSet.has(s.id));
    if (filter === 'locked') return spots.filter((s) => !unlockedSet.has(s.id));
    return spots;
  }, [spots, filter, unlockedSet]);

  return (
    <main className="flex-1 flex flex-col animate-fadeIn bg-[#faf9f6]">
      {/* Hero / Passport Header */}
      <section className="bg-white border-b border-stone-200 px-4 md:px-8 py-6 md:py-8">
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                  <Compass className="w-3.5 h-3.5 text-teal-700" />
                  <span>Guía de Lugares · {capsule.locationName}</span>
                </span>
                <span className="text-stone-400">·</span>
                {visitorProfile ? (
                  visitorProfile.visitorType === 'comprador_album' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-950 bg-amber-100 px-2.5 py-0.5 rounded-lg border border-amber-300 text-[11px]">
                      <Camera className="w-3 h-3 text-amber-700" />
                      <span>
                        Comprador Álbum · {visitorProfile.name}
                        {visitorProfile.albumCode ? ` (${visitorProfile.albumCode})` : ''}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200 text-[11px]">
                      <UserCheck className="w-3 h-3" />
                      <span>Visitante Guía · {visitorProfile.name}</span>
                    </span>
                  )
                ) : (
                  <span className="font-mono text-stone-600 text-[11px]">
                    Guía interactiva de ruta
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-stone-950 font-display">
                Descubre y desbloquea los rincones de {capsule.locationName}
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">
                {capsule.infographic.summary}
              </p>
            </div>

            {/* Passport Progress Card */}
            <div className="bg-stone-950 text-white rounded-2xl p-4 sm:p-5 min-w-[260px] lg:max-w-xs w-full space-y-2.5 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>
                    {visitorProfile
                      ? `Pasaporte de ${visitorProfile.name.split(' ')[0]}`
                      : 'Tu Pasaporte Local'}
                  </span>
                </span>
                <span className="font-mono text-xs font-bold text-white">
                  {unlockedCount}/{totalCount}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-stone-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-stone-300 leading-snug">
                {unlockedCount === 0
                  ? 'Escanea el código QR en cada comercio o mirador para desbloquear tu sello de visita.'
                  : unlockedCount === totalCount && totalCount > 0
                  ? '¡Completaste todos los rincones de esta guía!'
                  : `Llevas ${unlockedCount} ${
                      unlockedCount === 1 ? 'lugar visitado' : 'lugares visitados'
                    }. Te faltan ${pendingSpots.length} por descubrir.`}
              </p>
              {onOpenRegisterModal && (
                <button
                  type="button"
                  onClick={onOpenRegisterModal}
                  className={`w-full py-2 px-3 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    visitorProfile
                      ? 'bg-stone-800 hover:bg-stone-700 text-emerald-300 border border-stone-700'
                      : 'bg-amber-600 hover:bg-amber-500 text-white'
                  }`}
                >
                  {visitorProfile ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Ver mi avance y ruta ({unlockedCount}/{totalCount})</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Ingresar mis datos para guiar mi ruta</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Chosen or Next Suggested Unvisited Spot Guidance Banner */}
          {nextTargetSpot && (
            <div
              className={`rounded-2xl p-4 sm:p-5 border flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm text-white ${
                isUserChosen
                  ? 'bg-gradient-to-r from-amber-950 via-stone-900 to-stone-950 border-amber-500/60'
                  : 'bg-gradient-to-r from-teal-950 via-stone-900 to-stone-950 border-teal-800/70'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={nextTargetSpot.imageUrl}
                  alt={nextTargetSpot.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-20 sm:h-16 rounded-xl object-cover shrink-0 border border-white/15"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    <span
                      className={`font-bold uppercase tracking-wider inline-flex items-center gap-1 ${
                        isUserChosen ? 'text-amber-300' : 'text-teal-300'
                      }`}
                    >
                      {isUserChosen ? (
                        <Star className="w-3 h-3 fill-amber-300" />
                      ) : (
                        <Navigation className="w-3 h-3" />
                      )}
                      <span>
                        {isUserChosen
                          ? visitorProfile
                            ? `Próximo destino elegido por ${visitorProfile.name.split(' ')[0]}`
                            : 'Tu próximo destino elegido'
                          : visitorProfile
                          ? `Siguiente parada sugerida para ${visitorProfile.name.split(' ')[0]}`
                          : 'Siguiente parada sugerida'}
                      </span>
                    </span>
                    <span className="text-stone-400">·</span>
                    <span className="text-amber-300 font-mono">
                      Te faltan {pendingSpots.length}{' '}
                      {pendingSpots.length === 1 ? 'lugar' : 'lugares'}
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                    {nextTargetSpot.name}
                  </h2>
                  <p className="text-[11px] text-stone-300 line-clamp-1">
                    {nextTargetSpot.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleFocusSpotOnMap(nextTargetSpot.id)}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isUserChosen ? 'Cambiar en mapa' : 'Elegir en mapa'}</span>
                </button>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${nextTargetSpot.gps.lat},${nextTargetSpot.gps.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Guiarme con Maps</span>
                </a>
                <a
                  href={`https://waze.com/ul?ll=${nextTargetSpot.gps.lat},${nextTargetSpot.gps.lng}&navigate=yes`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 transition"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Waze</span>
                </a>
                {nextTargetSpot.hasMiniSite && (
                  <button
                    type="button"
                    onClick={() => onOpenMiniSite(nextTargetSpot)}
                    className="px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Ver detalle</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Content: Interactive Map + Spots Grid */}
      <section className="flex-1 px-4 md:px-8 py-6 md:py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Interactive Map & Spot Data Inspector */}
          {spots.length > 0 && (
            <div ref={mapSectionRef} id="guide-map-section" className="space-y-3 scroll-mt-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-700 inline-flex items-center gap-1.5">
                  <MapIcon className="w-3.5 h-3.5 text-teal-700" />
                  <span>Explora los lugares en el mapa y elige tu próxima parada</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowMap((v) => !v)}
                  className="px-3 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-700 text-[11px] font-semibold transition cursor-pointer"
                >
                  {showMap ? 'Ocultar mapa' : 'Mostrar mapa interactivo'}
                </button>
              </div>

              {showMap && (
                <GuideSpotsMap
                  capsule={capsule}
                  spots={spots}
                  unlockedSpotIds={unlockedSpotIds}
                  inspectedSpotId={inspectedSpotId}
                  chosenNextSpotId={effectiveChosenNextId}
                  onSelectInspectedSpot={(id) => setInspectedSpotId(id)}
                  onChooseNextSpot={handleChooseNext}
                  onOpenMiniSite={onOpenMiniSite}
                />
              )}
            </div>
          )}

          {/* Filter Tabs */}
          {totalCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    filter === 'all'
                      ? 'bg-stone-950 text-white'
                      : 'bg-white border border-stone-200 hover:bg-stone-100 text-stone-700'
                  }`}
                >
                  Todos ({totalCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('unlocked')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer ${
                    filter === 'unlocked'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Visitados ({unlockedCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('locked')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer ${
                    filter === 'locked'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Por descubrir ({Math.max(0, totalCount - unlockedCount)})</span>
                </button>
              </div>
              {effectiveChosenNextId && (
                <span className="text-[11px] font-semibold text-amber-800 inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
                  <span>
                    Próximo elegido: {chosenSpot?.name || 'Destino seleccionado'}
                  </span>
                </span>
              )}
            </div>
          )}

          {filteredSpots.length === 0 ? (
            <div className="bg-white border border-dashed border-stone-300 rounded-2xl p-10 text-center space-y-2">
              <Compass className="w-9 h-9 text-stone-400 mx-auto" />
              <p className="text-sm font-bold text-stone-800">
                {totalCount === 0
                  ? `Pronto habrá rincones cargados en la guía de ${capsule.locationName}`
                  : 'No hay lugares en esta categoría por ahora'}
              </p>
              <p className="text-xs text-stone-500">
                Explora la pestaña "Todos" o visita otro destino en ANIDA Web.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredSpots.map((spot) => {
                const isUnlocked = unlockedSet.has(spot.id);
                const isChosen = effectiveChosenNextId === spot.id;
                return (
                  <article
                    key={spot.id}
                    className={`rounded-2xl overflow-hidden border transition flex flex-col justify-between shadow-sm ${
                      isChosen
                        ? 'bg-white border-amber-500 ring-2 ring-amber-400/50'
                        : isUnlocked
                        ? 'bg-white border-emerald-300 ring-1 ring-emerald-200/70'
                        : 'bg-white border-stone-200'
                    }`}
                  >
                    <div>
                      {/* Spot Header Image */}
                      <div className="relative aspect-[16/9] bg-stone-900 overflow-hidden">
                        <img
                          src={spot.imageUrl}
                          alt={spot.name}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover transition duration-500 ${
                            isUnlocked || isChosen ? '' : 'brightness-85 saturate-90'
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-between p-4 text-white">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-amber-300">
                              {spot.category || 'Rincón local'}
                            </span>

                            <div className="flex items-center gap-1.5">
                              {isChosen && (
                                <span className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[10px] font-bold inline-flex items-center gap-1 shadow">
                                  <Star className="w-3 h-3 fill-white" />
                                  <span>Próximo elegido</span>
                                </span>
                              )}
                              {isUnlocked ? (
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-600/95 text-white text-[10px] font-bold inline-flex items-center gap-1 shadow">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Visitado</span>
                                </span>
                              ) : spot.hasMiniSite ? (
                                <span className="px-2.5 py-1 rounded-lg bg-stone-900/85 border border-white/20 text-stone-200 text-[10px] font-semibold inline-flex items-center gap-1">
                                  <QrCode className="w-3 h-3 text-amber-400" />
                                  <span>QR disponible</span>
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-lg bg-stone-900/75 text-stone-200 text-[10px] font-semibold inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-teal-400" />
                                  <span>Punto sugerido</span>
                                </span>
                              )}
                            </div>
                          </div>

                          <div>
                            <h2 className="text-lg font-extrabold leading-tight">
                              {spot.name}
                            </h2>
                            <p className="text-[11px] font-mono text-stone-300 mt-0.5">
                              {spot.gps.lat.toFixed(4)}, {spot.gps.lng.toFixed(4)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Spot Details — all entered info visible to help choose next stop */}
                      <div className="p-4 space-y-3">
                        <p className="text-xs text-stone-700 leading-relaxed">
                          {spot.description}
                        </p>

                        {spot.checkinReward && (spot.hasMiniSite || isUnlocked) && (
                          <div
                            className={`p-2.5 rounded-xl border text-[11px] font-medium ${
                              isUnlocked
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                                : 'bg-amber-50/70 border-amber-200 text-amber-950'
                            }`}
                          >
                            <span
                              className={`font-bold block ${
                                isUnlocked ? 'text-emerald-800' : 'text-amber-800'
                              }`}
                            >
                              {isUnlocked
                                ? 'Beneficio desbloqueado:'
                                : 'Beneficio al visitar y escanear QR:'}
                            </span>
                            {spot.checkinReward}
                          </div>
                        )}

                        <div className="flex flex-col gap-1.5 text-[11px] text-stone-600">
                          {spot.bestTime && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                              <span>
                                <strong className="text-stone-800">Mejor hora:</strong>{' '}
                                {spot.bestTime}
                              </span>
                            </span>
                          )}
                          {spot.photoTip && (
                            <span className="inline-flex items-start gap-1.5">
                              <Camera className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>
                                <strong className="text-stone-800">Tip / qué mirar:</strong>{' '}
                                {spot.photoTip}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="px-4 pb-4 pt-2.5 flex flex-wrap items-center gap-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => handleChooseNext(spot.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer ${
                          isChosen
                            ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                            : 'bg-amber-600 hover:bg-amber-700 text-white'
                        }`}
                      >
                        {isChosen ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Próximo elegido</span>
                          </>
                        ) : (
                          <>
                            <Star className="w-3.5 h-3.5" />
                            <span>Elegir próximo</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFocusSpotOnMap(spot.id)}
                        className="px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold transition inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-teal-700" />
                        <span>Ver en mapa</span>
                      </button>

                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${spot.gps.lat},${spot.gps.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold transition inline-flex items-center gap-1.5 min-h-[38px]"
                      >
                        <Navigation className="w-3.5 h-3.5 text-amber-600" />
                        <span>Maps</span>
                      </a>

                      <a
                        href={`https://waze.com/ul?ll=${spot.gps.lat},${spot.gps.lng}&navigate=yes`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl border border-cyan-200 bg-cyan-50/80 hover:bg-cyan-100 text-cyan-900 text-xs font-semibold transition inline-flex items-center gap-1 min-h-[38px]"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Waze</span>
                      </a>

                      {sanitizeHttpUrl(spot.tiktokUrl) && (
                        <a
                          href={sanitizeHttpUrl(spot.tiktokUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl border border-stone-300 bg-stone-950 hover:bg-stone-800 text-white text-xs font-semibold transition inline-flex items-center gap-1 min-h-[38px]"
                        >
                          <Film className="w-3 h-3 text-cyan-400" />
                          <span>TikTok</span>
                        </a>
                      )}

                      {spot.hasMiniSite && (
                        <button
                          type="button"
                          onClick={() => onOpenMiniSite(spot)}
                          className={`ml-auto px-3.5 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer ${
                            isUnlocked
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300'
                          }`}
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>{isUnlocked ? 'Ver mi sello y contacto' : 'Ver Mini Sitio'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* ANIDA Ecosystem Discovery Showcase (ANIDA Recuerdos + ANIDA Web) */}
          <div
            id="conoce-anida"
            className="bg-stone-950 text-stone-100 rounded-3xl p-6 md:p-8 border border-stone-800 shadow-xl space-y-5"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Conoce la experiencia completa ANIDA</span>
                </span>
                <h2 className="text-xl md:text-2xl font-extrabold text-white font-display">
                  ¿Escaneaste este QR de visita? Conoce ANIDA Recuerdos y ANIDA Web
                </h2>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  Esta guía te acompaña mientras recorres los rincones locales. Si quieres llevar tus propios recuerdos del viaje o descubrir más destinos:
                </p>
              </div>
              <img
                src="/assets/aistudio/Anida_Recuerdos_b0f50b4b.webp"
                alt="ANIDA Recuerdos"
                className="h-12 w-auto object-contain self-start md:self-center brightness-110"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* ANIDA Recuerdos Card */}
              <div className="bg-stone-900/90 border border-amber-500/30 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                    <Camera className="w-4 h-4" />
                    <span>¿Qué es ANIDA Recuerdos? · Imán Inteligente NFC</span>
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    Es un imán artesanal con microchip NFC donde tú y tu grupo guardan sus propias fotos, videos y mapa del viaje. Solo acercas tu celular al imán en tu refrigerador para revivirlo, sin instalar aplicaciones.
                  </p>
                </div>
                <a
                  href="https://anida-web.anida-pichilemu.workers.dev/"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Dónde conseguir mi imán ANIDA</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* ANIDA Web Card */}
              <div className="bg-stone-900/90 border border-teal-500/30 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-teal-300 font-bold text-xs">
                    <Globe className="w-4 h-4" />
                    <span>ANIDA Web · Turismo y Comercio Local</span>
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    Explora más destinos, emprendimientos locales, rutas patrimoniales y puntos donde adquirir tu imán ANIDA en todo el territorio.
                  </p>
                </div>
                <a
                  href="https://anida-web.anida-pichilemu.workers.dev/"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition"
                >
                  <span>Ir a ANIDA Web</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
