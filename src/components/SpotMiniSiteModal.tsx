/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Globe,
  MapPin,
  Camera,
  Clock,
  Phone,
  Mail,
  ExternalLink,
  ShieldCheck,
  QrCode,
  Download,
  Copy,
  Check,
  X,
  Sparkles,
  MessageCircle,
  Share2,
  Navigation,
  Award,
  Gift,
  Users,
  CheckCircle2,
  UserPlus,
} from 'lucide-react';
import {
  HiddenSpot,
  MagnetCapsule,
  SpotCheckinEntry,
  VisitorPassportProfile,
  sanitizeHttpUrl,
} from '../types';
import { loadVisitorProfile, saveVisitorProfile } from '../utils/apiFallback';

interface SpotMiniSiteModalProps {
  spot: HiddenSpot;
  capsule?: MagnetCapsule | null;
  initialMode?: 'public' | 'owner';
  canAccessOwnerPanel?: boolean;
  isCheckinUnlock?: boolean;
  isWalkinMode?: boolean;
  sectorSpotsCount?: number;
  visitorProfile?: VisitorPassportProfile | null;
  onOpenRegisterModal?: () => void;
  onUpdateSpot?: (updated: HiddenSpot) => void;
  onUploadMemoryAtSpot?: (spot: HiddenSpot) => void;
  onOpenSimpleGuide?: () => void;
  onPassportUpdated?: (spotIds: string[]) => void;
  onClose: () => void;
}

function getPassportStorageKey(capsuleId: string): string {
  return `anida_unlocked_spots:${capsuleId}`;
}

function readPassportSpots(capsuleId: string): string[] {
  try {
    const raw = localStorage.getItem(getPassportStorageKey(capsuleId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function addSpotToPassport(capsuleId: string, spotId: string): string[] {
  const current = readPassportSpots(capsuleId);
  if (current.includes(spotId)) return current;
  const next = [...current, spotId];
  try {
    localStorage.setItem(getPassportStorageKey(capsuleId), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

function formatCheckinDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-CL', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function SpotMiniSiteModal({
  spot,
  capsule,
  initialMode = 'public',
  canAccessOwnerPanel = false,
  isCheckinUnlock = false,
  isWalkinMode = false,
  sectorSpotsCount = 1,
  visitorProfile = null,
  onOpenRegisterModal,
  onUpdateSpot,
  onUploadMemoryAtSpot,
  onOpenSimpleGuide,
  onPassportUpdated,
  onClose,
}: SpotMiniSiteModalProps) {
  const effectiveInitialTab: 'public' | 'owner' =
    canAccessOwnerPanel && initialMode === 'owner' ? 'owner' : 'public';

  const [activeTab, setActiveTab] = useState<'public' | 'owner'>(effectiveInitialTab);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  // Passport / Check-in unlock state
  const [passportIds, setPassportIds] = useState<string[]>(() =>
    readPassportSpots(spot.capsuleId)
  );
  const [justUnlocked, setJustUnlocked] = useState<boolean>(isCheckinUnlock);
  const checkinTriggeredRef = useRef<string>('');

  // Editable owner fields
  const [ownerName, setOwnerName] = useState(spot.ownerName || '');
  const [ownerPhone, setOwnerPhone] = useState(spot.ownerPhone || '');
  const [ownerEmail, setOwnerEmail] = useState(spot.ownerEmail || '');
  const [ownerWebsite, setOwnerWebsite] = useState(spot.ownerWebsite || '');
  const [checkinReward, setCheckinReward] = useState(spot.checkinReward || '');
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setOwnerName(spot.ownerName || '');
    setOwnerPhone(spot.ownerPhone || '');
    setOwnerEmail(spot.ownerEmail || '');
    setOwnerWebsite(spot.ownerWebsite || '');
    setCheckinReward(spot.checkinReward || '');
  }, [spot.id, spot.ownerName, spot.ownerPhone, spot.ownerEmail, spot.ownerWebsite, spot.checkinReward]);

  useEffect(() => {
    if (!canAccessOwnerPanel && activeTab === 'owner') {
      setActiveTab('public');
    }
  }, [canAccessOwnerPanel, activeTab]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://anida.cl';
  const spotPublicUrl = `${origin}/?rincon=${encodeURIComponent(spot.id)}`;
  const spotCheckinUrl = `${origin}/?rincon=${encodeURIComponent(spot.id)}&checkin=1`;
  const spotOwnerUrl = `${origin}/?rincon=${encodeURIComponent(spot.id)}&portal=1`;

  // Generate QR for Owner Panel
  useEffect(() => {
    if (!canAccessOwnerPanel) return;
    QRCode.toDataURL(spotCheckinUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [spotCheckinUrl, canAccessOwnerPanel]);

  // Register QR check-in when arriving via ?checkin=1
  useEffect(() => {
    if (!isCheckinUnlock) return;
    setJustUnlocked(true);

    if (checkinTriggeredRef.current === spot.id) return;
    checkinTriggeredRef.current = spot.id;

    const updatedPassport = addSpotToPassport(spot.capsuleId, spot.id);
    setPassportIds(updatedPassport);
    onPassportUpdated?.(updatedPassport);

    const sessionKey = `anida_checked_in_${spot.id}`;
    let alreadyCountedInSession = false;
    try {
      alreadyCountedInSession = sessionStorage.getItem(sessionKey) === '1';
      if (!alreadyCountedInSession) {
        sessionStorage.setItem(sessionKey, '1');
      }
    } catch {
      // ignore sessionStorage errors
    }

    if (alreadyCountedInSession) return;

    const activeProfile = visitorProfile || loadVisitorProfile();
    if (activeProfile) {
      const mergedProfileSpots = Array.from(
        new Set([...(activeProfile.visitedSpotIds || []), spot.id])
      );
      saveVisitorProfile({
        ...activeProfile,
        visitedSpotIds: mergedProfileSpots,
        updatedAt: new Date().toISOString(),
      });
    }

    const effectiveVisitorType =
      activeProfile?.visitorType || (isWalkinMode ? 'guia_visitante' : 'comprador_album');

    const labelForCheckin = activeProfile
      ? activeProfile.originCity
        ? `${activeProfile.name} (${activeProfile.originCity})`
        : activeProfile.name
      : 'Visitante QR';

    const applyLocalFallbackCheckin = () => {
      const entry: SpotCheckinEntry = {
        id: `chk-${Date.now()}`,
        timestamp: new Date().toISOString(),
        visitorLabel: labelForCheckin,
        visitorType: effectiveVisitorType,
      };
      const updatedSpot: HiddenSpot = {
        ...spot,
        checkinsCount: (spot.checkinsCount || 0) + 1,
        recentCheckins: [entry, ...(spot.recentCheckins || [])].slice(0, 30),
      };
      onUpdateSpot?.(updatedSpot);
    };

    fetch(`/api/hidden-spots/${encodeURIComponent(spot.id)}/checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId: activeProfile?.visitorId,
        visitorEmail: activeProfile?.email,
        visitorLabel: labelForCheckin,
        visitorType: effectiveVisitorType,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          applyLocalFallbackCheckin();
          return;
        }
        const data = await res.json();
        if (data?.spot) {
          onUpdateSpot?.(data.spot);
        } else {
          applyLocalFallbackCheckin();
        }
      })
      .catch(() => {
        applyLocalFallbackCheckin();
      });
  }, [isCheckinUnlock, spot.id]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {}
  };

  const handleSaveOwnerSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: HiddenSpot = {
      ...spot,
      ownerName: ownerName.trim() || undefined,
      ownerPhone: ownerPhone.trim() || undefined,
      ownerEmail: ownerEmail.trim() || undefined,
      ownerWebsite: ownerWebsite.trim() || undefined,
      checkinReward: checkinReward.trim() || undefined,
    };
    if (onUpdateSpot) onUpdateSpot(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const cleanPhoneForWa = ownerPhone.replace(/[^0-9]/g, '');
  const safeWebsite = sanitizeHttpUrl(spot.ownerWebsite);
  const isVisitedInPassport = passportIds.includes(spot.id);
  const totalCheckins = spot.checkinsCount ?? 0;
  const recentCheckins = spot.recentCheckins || [];
  const totalSectorSpots = Math.max(sectorSpotsCount, passportIds.length, 1);

  return (
    <div className="fixed inset-0 z-[1200] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div className="bg-stone-900 text-stone-100 rounded-3xl max-w-2xl w-full border border-stone-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Top Control Bar */}
        <div className="p-3.5 sm:p-4 border-b border-stone-800 flex items-center justify-between gap-3 bg-stone-950/80">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-teal-900/60 border border-teal-700/60 text-teal-300 font-bold text-[11px] inline-flex items-center gap-1.5 shrink-0">
              <Globe className="w-3.5 h-3.5" />
              <span>Mini Sitio del Rincón</span>
            </span>
            <span className="text-xs text-stone-300 font-semibold truncate">
              {spot.name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canAccessOwnerPanel && (
              <div className="bg-stone-900 border border-stone-700 rounded-lg p-0.5 flex items-center text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab('public')}
                  className={`px-2.5 py-1 rounded-md transition ${
                    activeTab === 'public'
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  Vista Turista
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('owner')}
                  className={`px-2.5 py-1 rounded-md transition inline-flex items-center gap-1 ${
                    activeTab === 'owner'
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>Panel Dueño & QR</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Container */}
        <div className="overflow-y-auto flex-1 text-xs">
          {activeTab === 'public' || !canAccessOwnerPanel ? (
            <div className="space-y-4">
              {/* Hero Image & Headline */}
              <div className="relative aspect-[16/9] sm:aspect-[21/9] bg-stone-950 overflow-hidden">
                <img
                  src={spot.imageUrl}
                  alt={spot.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-5 text-white">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      {spot.category || 'Rincón Auténtico'}
                    </span>
                    {isVisitedInPassport && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Visita registrada</span>
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                    {spot.name}
                  </h2>
                  <p className="text-xs text-stone-300 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <span>{capsule?.locationName || 'Zona turística'}</span>
                    <span className="opacity-60">·</span>
                    <span className="font-mono text-[11px] opacity-80">
                      {spot.gps.lat.toFixed(4)}, {spot.gps.lng.toFixed(4)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Main Content Info */}
              <div className="p-5 space-y-4 text-stone-200">
                {/* Check-in Celebration Card when scanning QR */}
                {justUnlocked && (
                  <div className="bg-gradient-to-br from-amber-950/75 via-stone-900 to-teal-950/60 border border-amber-500/50 rounded-2xl p-4 space-y-3 shadow-lg">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                        <Award className="w-6 h-6" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                            Sello Desbloqueado · Visita #{Math.max(1, totalCheckins)}
                          </span>
                          <span className="text-[10px] font-mono text-teal-300">
                            {passportIds.length} de {totalSectorSpots} rincones en{' '}
                            {capsule?.locationName || 'la zona'}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                          ¡Felicidades! Desbloqueaste tu visita a {spot.name}
                        </h3>
                        <p className="text-[11px] text-stone-300 leading-relaxed">
                          {isWalkinMode
                            ? `Tu paso por este rincón quedó registrado en tu pasaporte de ${
                                capsule?.locationName || 'la zona'
                              }. Sigue explorando la guía para desbloquear los demás lugares.`
                            : 'Tu paso por este rincón quedó registrado en el álbum del imán. Puedes guardar tu propia foto aquí o explorar sus datos de contacto.'}
                        </p>
                      </div>
                    </div>

                    {spot.checkinReward && (
                      <div className="bg-stone-950/80 border border-emerald-500/40 rounded-xl p-3 flex items-start gap-2.5">
                        <Gift className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
                            Beneficio / Sorpresa para visitantes con QR
                          </span>
                          <p className="text-xs font-semibold text-white">
                            {spot.checkinReward}
                          </p>
                          <span className="text-[10px] text-stone-400 block font-mono">
                            Muestra esta pantalla al encargado ·{' '}
                            {new Date().toLocaleDateString('es-CL', {
                              day: '2-digit',
                              month: 'short',
                            })}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {isWalkinMode && onOpenSimpleGuide ? (
                        <>
                          <button
                            type="button"
                            onClick={onOpenSimpleGuide}
                            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>
                              Ver Guía y Pasaporte ({passportIds.length}/{totalSectorSpots})
                            </span>
                          </button>
                          {!visitorProfile && onOpenRegisterModal && (
                            <button
                              type="button"
                              onClick={onOpenRegisterModal}
                              className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-emerald-300 border border-emerald-500/40 font-bold text-xs inline-flex items-center gap-1.5 transition"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Guardar mi ruta con mis datos</span>
                            </button>
                          )}
                        </>
                      ) : (
                        onUploadMemoryAtSpot && (
                          <button
                            type="button"
                            onClick={() => onUploadMemoryAtSpot(spot)}
                            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Dejar mi foto en este rincón</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}

                <div className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-2">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Sobre este lugar
                  </h3>
                  <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
                    {spot.description}
                  </p>
                </div>

                {/* Practical Tips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {spot.photoTip && (
                    <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/40 space-y-1">
                      <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-amber-400" />
                        <span>Tip para tu foto o video</span>
                      </span>
                      <p className="text-[11px] text-stone-300 leading-relaxed">
                        {spot.photoTip}
                      </p>
                    </div>
                  )}

                  {spot.bestTime && (
                    <div className="p-3.5 rounded-xl bg-teal-950/30 border border-teal-800/40 space-y-1">
                      <span className="text-[11px] font-bold text-teal-300 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-teal-400" />
                        <span>Mejor hora para visitar</span>
                      </span>
                      <p className="text-[11px] text-stone-300 leading-relaxed">
                        {spot.bestTime}
                      </p>
                    </div>
                  )}
                </div>

                {/* Direct Owner / Venue Contact for Visitors */}
                {(spot.ownerName || spot.ownerPhone || spot.ownerEmail || safeWebsite) && (
                  <div className="bg-gradient-to-br from-stone-900 to-stone-950 border border-amber-500/30 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          Contacto Directo con {spot.ownerName || 'el Administrador'}
                        </span>
                      </h4>
                      <span className="text-[10px] text-amber-300 font-mono shrink-0">
                        Lugar Verificado ANIDA
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {spot.ownerPhone && (
                        <>
                          <a
                            href={`https://wa.me/${cleanPhoneForWa}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                          <a
                            href={`tel:${spot.ownerPhone}`}
                            className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-xs inline-flex items-center gap-1.5 border border-stone-700 transition"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Llamar</span>
                          </a>
                        </>
                      )}

                      {safeWebsite && (
                        <a
                          href={safeWebsite}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>Página Web</span>
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      )}

                      {spot.ownerEmail && (
                        <a
                          href={`mailto:${spot.ownerEmail}`}
                          className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium text-xs inline-flex items-center gap-1.5 border border-stone-700 transition"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Correo</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Action Buttons for Tourist */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${spot.gps.lat},${spot.gps.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-bold text-xs inline-flex items-center gap-1.5 border border-stone-700 transition"
                    >
                      <Navigation className="w-4 h-4 text-teal-400" />
                      <span>Cómo llegar (Mapa)</span>
                    </a>

                    {!justUnlocked && !isWalkinMode && onUploadMemoryAtSpot && (
                      <button
                        type="button"
                        onClick={() => onUploadMemoryAtSpot(spot)}
                        className="px-3.5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 font-bold text-xs inline-flex items-center gap-1.5 border border-stone-700 transition"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Subir foto aquí</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(spotPublicUrl, 'spotPublic')}
                    className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                  >
                    {copiedKey === 'spotPublic' ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>¡Enlace copiado!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4" />
                        <span>Compartir rincón</span>
                      </>
                    )}
                  </button>
                </div>

                {/* ANIDA Ecosystem Discovery Banner for QR Walk-in Visitors */}
                {isWalkinMode && (
                  <div className="bg-stone-950 border border-stone-800 rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>¿No conoces ANIDA? Lleva tus viajes en un imán NFC</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 leading-relaxed">
                      Con <strong className="text-stone-200">ANIDA Recuerdos</strong> guardas tus fotos y ruta del viaje en un imán físico inteligente, y en <strong className="text-stone-200">ANIDA Web</strong> descubres más destinos locales.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {onOpenSimpleGuide && (
                        <button
                          type="button"
                          onClick={onOpenSimpleGuide}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] inline-flex items-center gap-1 transition"
                        >
                          <Award className="w-3 h-3" />
                          <span>Ir a Guía de {capsule?.locationName || 'la zona'}</span>
                        </button>
                      )}
                      <a
                        href="https://anida-web.anida-pichilemu.workers.dev/"
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-teal-300 font-semibold text-[11px] inline-flex items-center gap-1 border border-stone-700 transition"
                      >
                        <Globe className="w-3 h-3" />
                        <span>Explorar ANIDA Web</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* OWNER / ADMIN TAB */
            <div className="p-5 space-y-5">
              {/* Checkin Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-stone-950/80 border border-stone-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-stone-400 block">
                    Visitas por QR / Check-in
                  </span>
                  <p className="text-2xl font-extrabold font-mono text-amber-400">
                    {totalCheckins}
                  </p>
                  <span className="text-[10px] text-emerald-400 font-medium">
                    Turistas que escanearon
                  </span>
                </div>

                <div className="bg-stone-950/80 border border-stone-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-stone-400 block">
                    Estado del Mini Sitio
                  </span>
                  <p className="text-sm font-extrabold text-teal-300 mt-1 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Activo en ANIDA</span>
                  </p>
                  <span className="text-[10px] text-stone-400">
                    Visible con QR propio
                  </span>
                </div>

                <div className="col-span-2 sm:col-span-1 bg-stone-950/80 border border-stone-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-stone-400 block">
                    Acceso del Dueño
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(spotOwnerUrl, 'spotOwnerUrl')}
                    className="mt-1 w-full py-1.5 px-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-300 font-mono text-[11px] font-semibold truncate text-left"
                  >
                    {copiedKey === 'spotOwnerUrl'
                      ? '¡Link del dueño copiado!'
                      : 'Copiar link administrador'}
                  </button>
                  <span className="text-[10px] text-stone-400 block">
                    Link privado para el comercio
                  </span>
                </div>
              </div>

              {/* Recent QR Check-in Activity */}
              <div className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-teal-400" />
                    <span>Registro de visitas que escanearon tu QR</span>
                  </h4>
                  <span className="text-[10px] font-mono text-stone-400">
                    Total acumulado: {totalCheckins}
                  </span>
                </div>

                {recentCheckins.length === 0 ? (
                  <p className="text-[11px] text-stone-400 py-2 leading-relaxed">
                    Aún no hay escaneos registrados desde el código QR de check-in. Cuando un visitante escanee el QR de tu mostrador o mesa, aparecerá aquí con fecha y hora.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {recentCheckins.map((entry, idx) => (
                      <div
                        key={entry.id || idx}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-stone-900 border border-stone-800 text-[11px]"
                      >
                        <span className="font-semibold text-stone-200 flex items-center gap-1.5 min-w-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="truncate">
                            {entry.visitorLabel || 'Visitante QR'}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                              entry.visitorType === 'comprador_album'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                            }`}
                          >
                            {entry.visitorType === 'comprador_album'
                              ? 'Comprador Álbum'
                              : 'Guía'}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] text-stone-400 shrink-0">
                          {formatCheckinDate(entry.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* QR Code Check-in Generator Card */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center bg-stone-950/60 border border-stone-800 rounded-2xl p-5">
                <div className="sm:col-span-7 space-y-3">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-amber-400" />
                      <span>Código QR de Check-in para el Rincón</span>
                    </h3>
                    <p className="text-stone-400 text-xs leading-relaxed">
                      Imprime este código y colócalo en tu mostrador, mesa o taller. Al escanearlo, el turista verá su visita desbloqueada (sin acceso a este panel privado) y sumará un check-in real.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-stone-900 border border-stone-800 space-y-1.5">
                    <span className="text-[11px] font-mono text-stone-400 block">
                      Link de Check-in (Vista Visita):
                    </span>
                    <input
                      type="text"
                      readOnly
                      value={spotCheckinUrl}
                      className="w-full bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-amber-300 select-all"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {qrDataUrl && (
                      <a
                        href={qrDataUrl}
                        download={`anida-qr-rincon-${spot.id}.png`}
                        className="py-2 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar QR (PNG)</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy(spotCheckinUrl, 'spotCheckinUrl')}
                      className="py-2 px-3.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-xs inline-flex items-center gap-1.5 border border-stone-700 transition"
                    >
                      {copiedKey === 'spotCheckinUrl' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedKey === 'spotCheckinUrl' ? '¡Copiado!' : 'Copiar Link'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-5 flex flex-col items-center justify-center p-3 bg-white rounded-2xl shadow-xl border border-stone-300 text-stone-950">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    ANIDA RECUERDOS · CHECK-IN
                  </span>
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QR Rincón"
                      className="w-40 h-40 object-contain"
                    />
                  ) : (
                    <div className="w-40 h-40 flex items-center justify-center text-stone-400">
                      Cargando QR...
                    </div>
                  )}
                  <p className="font-extrabold text-xs text-center mt-1 truncate max-w-[180px]">
                    {spot.name}
                  </p>
                  <p className="text-[9px] text-stone-500 text-center">
                    Escanea para desbloquear visita
                  </p>
                </div>
              </div>

              {/* Owner Contact & Reward Form */}
              <form
                onSubmit={handleSaveOwnerSettings}
                className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-white">
                      Datos de Contacto y Recompensa por Check-in QR
                    </h4>
                    <p className="text-[11px] text-stone-400">
                      Aparecerán en la Vista Turista cuando escaneen tu QR o abran el mini sitio.
                    </p>
                  </div>
                  {saveSuccess && (
                    <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>¡Guardado!</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                      Nombre del Encargado / Negocio
                    </label>
                    <input
                      type="text"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Ej. Taller Alfarería Pañul"
                      className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                      Teléfono / WhatsApp (+56 9 ...)
                    </label>
                    <input
                      type="text"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="+56 9 1234 5678"
                      className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      placeholder="contacto@rincon.cl"
                      className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-300 mb-1">
                      Sitio Web o Instagram (https://...)
                    </label>
                    <input
                      type="url"
                      value={ownerWebsite}
                      onChange={(e) => setOwnerWebsite(e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-emerald-300 mb-1">
                    Beneficio o mensaje especial al escanear el QR (opcional)
                  </label>
                  <input
                    type="text"
                    value={checkinReward}
                    onChange={(e) => setCheckinReward(e.target.value)}
                    placeholder="Ej. 10% de descuento en tu pedido o café de cortesía mostrando esta pantalla"
                    className="w-full bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Guardar configuración del mini sitio</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
