/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Lock,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Sparkles,
  Star,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  HiddenSpot,
  MagnetCapsule,
  VisitorPassportProfile,
  VisitorSegmentType,
} from '../types';
import {
  clearVisitorProfile,
  fetchApiJson,
  saveVisitorProfile,
  upsertLocalGuideVisitor,
} from '../utils/apiFallback';

interface VisitorPassportModalProps {
  capsule: MagnetCapsule;
  spots: HiddenSpot[];
  unlockedSpotIds: string[];
  chosenNextSpotId?: string | null;
  visitorId: string;
  defaultVisitorType?: VisitorSegmentType;
  existingProfile: VisitorPassportProfile | null;
  onChooseNextSpot?: (spotId: string) => void;
  onProfileSaved: (profile: VisitorPassportProfile, mergedSpotIds: string[]) => void;
  onProfileCleared: () => void;
  onClose: () => void;
}

export default function VisitorPassportModal({
  capsule,
  spots,
  unlockedSpotIds,
  chosenNextSpotId = null,
  visitorId,
  defaultVisitorType = 'guia_visitante',
  existingProfile,
  onChooseNextSpot,
  onProfileSaved,
  onProfileCleared,
  onClose,
}: VisitorPassportModalProps) {
  const [name, setName] = useState(existingProfile?.name || '');
  const [email, setEmail] = useState(existingProfile?.email || '');
  const [phone, setPhone] = useState(existingProfile?.phone || '');
  const [originCity, setOriginCity] = useState(existingProfile?.originCity || '');
  const [visitorType, setVisitorType] = useState<VisitorSegmentType>(
    existingProfile?.visitorType || defaultVisitorType
  );
  const [albumCode, setAlbumCode] = useState(
    existingProfile?.albumCode || (defaultVisitorType === 'comprador_album' ? capsule.code : '')
  );
  const [isEditing, setIsEditing] = useState(!existingProfile);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const unlockedSet = useMemo(() => new Set(unlockedSpotIds), [unlockedSpotIds]);
  const visitedSpots = useMemo(
    () => spots.filter((s) => unlockedSet.has(s.id)),
    [spots, unlockedSet]
  );
  const pendingSpots = useMemo(
    () => spots.filter((s) => !unlockedSet.has(s.id)),
    [spots, unlockedSet]
  );
  const chosenSpot = useMemo(
    () => (chosenNextSpotId ? spots.find((s) => s.id === chosenNextSpotId) || null : null),
    [spots, chosenNextSpotId]
  );
  const nextSuggestedSpot = chosenSpot || pendingSpots[0] || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanCity = originCity.trim();
    const cleanAlbumCode =
      visitorType === 'comprador_album' ? albumCode.trim().toUpperCase() : '';

    if (!cleanName) {
      setErrorMsg('Ingresa tu nombre para identificar tu pasaporte de ruta.');
      return;
    }
    if (!cleanEmail && !cleanPhone) {
      setErrorMsg('Ingresa tu correo electrónico o WhatsApp para guardar tu progreso.');
      return;
    }

    setSubmitting(true);
    const nowIso = new Date().toISOString();
    const localCandidate: VisitorPassportProfile = {
      visitorId: existingProfile?.visitorId || visitorId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone || undefined,
      originCity: cleanCity || undefined,
      visitorType,
      albumCode: cleanAlbumCode || undefined,
      capsuleId: capsule.id,
      visitedSpotIds: Array.from(
        new Set([...(existingProfile?.visitedSpotIds || []), ...unlockedSpotIds])
      ),
      registeredAt: existingProfile?.registeredAt || nowIso,
      updatedAt: nowIso,
    };

    try {
      const apiResp = await fetchApiJson<{
        success: boolean;
        profile?: VisitorPassportProfile;
      }>('/api/guide-visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localCandidate),
      });

      const finalProfile = apiResp?.profile || localCandidate;
      const mergedSpots = Array.from(
        new Set([...unlockedSpotIds, ...(finalProfile.visitedSpotIds || [])])
      );
      const profileWithMerged: VisitorPassportProfile = {
        ...finalProfile,
        visitedSpotIds: mergedSpots,
      };

      saveVisitorProfile(profileWithMerged);
      upsertLocalGuideVisitor(profileWithMerged);
      onProfileSaved(profileWithMerged, mergedSpots);
      setIsEditing(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch {
      saveVisitorProfile(localCandidate);
      upsertLocalGuideVisitor(localCandidate);
      onProfileSaved(localCandidate, localCandidate.visitedSpotIds);
      setIsEditing(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchVisitor = () => {
    clearVisitorProfile();
    setName('');
    setEmail('');
    setPhone('');
    setOriginCity('');
    setVisitorType(defaultVisitorType);
    setAlbumCode(defaultVisitorType === 'comprador_album' ? capsule.code : '');
    setIsEditing(true);
    onProfileCleared();
  };

  const isBuyer = (existingProfile?.visitorType || visitorType) === 'comprador_album';

  return (
    <div className="fixed inset-0 z-[1250] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div className="bg-white text-stone-900 rounded-3xl max-w-xl w-full border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-stone-950 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              {existingProfile && !isEditing ? (
                <UserCheck className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                Pasaporte y Ruta · {capsule.locationName}
              </span>
              <h2 className="text-sm sm:text-base font-extrabold truncate">
                {existingProfile && !isEditing
                  ? `Hola, ${existingProfile.name}`
                  : 'Registra tus datos para guiarte en tu ruta'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-5 space-y-5 text-xs">
          {/* Progress Overview Strip */}
          <div className="bg-[#faf9f6] border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-stone-900">
                <Award className="w-4 h-4 text-amber-600" />
                <span>Tu avance en {capsule.locationName}</span>
              </div>
              <p className="text-[11px] text-stone-600 leading-snug">
                {pendingSpots.length === 0 && spots.length > 0
                  ? '¡Completaste todos los rincones de esta guía!'
                  : `Llevas ${visitedSpots.length} de ${spots.length} lugares visitados. Te quedan ${pendingSpots.length} por descubrir.`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]">
                {visitedSpots.length} visitados
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[11px]">
                {pendingSpots.length} pendientes
              </span>
            </div>
          </div>

          {savedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                ¡Tus datos quedaron guardados! Ahora la guía recordará tus visitas y te recomendará los próximos sitios.
              </span>
            </div>
          )}

          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 space-y-1.5 text-stone-700">
                <p className="font-bold text-amber-950 flex items-center gap-1.5 text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>¿Para qué sirven tus datos de contacto?</span>
                </p>
                <ul className="text-[11px] text-stone-700 space-y-1 list-disc list-inside">
                  <li>Guardar qué lugares ya visitaste y cuáles te faltan por conocer.</li>
                  <li>Guiarte hacia el siguiente rincón disponible según tu avance.</li>
                  <li>Diferenciar tu pasaporte de visitante de quienes ya tienen un álbum de fotos ANIDA.</li>
                </ul>
              </div>

              {/* Segment Selector: Guide Visitor vs Album Buyer */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-stone-800">
                  ¿Cómo usas ANIDA en este viaje? *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setVisitorType('guia_visitante')}
                    className={`p-3 rounded-2xl border text-left transition flex flex-col gap-1 cursor-pointer ${
                      visitorType === 'guia_visitante'
                        ? 'bg-teal-50 border-teal-600 ring-1 ring-teal-500'
                        : 'bg-white border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <span className="font-bold text-xs flex items-center gap-1.5 text-teal-900">
                      <Compass className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                      <span>Solo Guía de Ruta (Sin álbum)</span>
                    </span>
                    <span className="text-[11px] text-stone-600 leading-snug">
                      Recorro los rincones locales y colecciono sellos de visita sin álbum de fotos.
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVisitorType('comprador_album');
                      if (!albumCode) setAlbumCode(capsule.code);
                    }}
                    className={`p-3 rounded-2xl border text-left transition flex flex-col gap-1 cursor-pointer ${
                      visitorType === 'comprador_album'
                        ? 'bg-amber-50 border-amber-600 ring-1 ring-amber-500'
                        : 'bg-white border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <span className="font-bold text-xs flex items-center gap-1.5 text-amber-950">
                      <Camera className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>Compré Álbum / Imán ANIDA</span>
                    </span>
                    <span className="text-[11px] text-stone-600 leading-snug">
                      Tengo mi imán físico NFC para guardar fotos, videos y recuerdos del viaje.
                    </span>
                  </button>
                </div>
              </div>

              {visitorType === 'comprador_album' && (
                <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-3">
                  <label className="block text-[11px] font-bold text-amber-950 mb-1">
                    Código de tu Imán / Álbum ANIDA (opcional)
                  </label>
                  <input
                    type="text"
                    value={albumCode}
                    onChange={(e) => setAlbumCode(e.target.value)}
                    placeholder={`Ej. ${capsule.code}`}
                    className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-mono text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Nombre y apellido *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Camila Torres"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="camila@correo.cl"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    WhatsApp o teléfono (opcional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+56 9 1234 5678"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    ¿Desde qué ciudad nos visitas? (opcional)
                  </label>
                  <input
                    type="text"
                    value={originCity}
                    onChange={(e) => setOriginCity(e.target.value)}
                    placeholder="Ej. Santiago, Rancagua, Viña del Mar, Concepción..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {existingProfile && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold hover:bg-stone-50 transition"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Guardando...'
                      : existingProfile
                      ? 'Actualizar mis datos'
                      : 'Guardar datos y activar guía'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Active Visitor Profile Card */}
              <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-extrabold text-sm text-stone-950">
                        {existingProfile?.name}
                      </p>
                      {isBuyer ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-950 font-bold text-[10px] inline-flex items-center gap-1">
                          <Camera className="w-3 h-3 text-amber-700" />
                          <span>
                            Comprador Álbum ANIDA
                            {existingProfile?.albumCode ? ` · ${existingProfile.albumCode}` : ''}
                          </span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-900 font-bold text-[10px] inline-flex items-center gap-1">
                          <Compass className="w-3 h-3 text-teal-700" />
                          <span>Visitante Guía (Sin álbum)</span>
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-600">
                      {existingProfile?.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-stone-400" />
                          <span>{existingProfile.email}</span>
                        </span>
                      )}
                      {existingProfile?.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-stone-400" />
                          <span>{existingProfile.phone}</span>
                        </span>
                      )}
                      {existingProfile?.originCity && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-amber-600" />
                          <span>Desde {existingProfile.originCity}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="px-3 py-1.5 rounded-lg border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-800 font-semibold text-[11px]"
                    >
                      Editar datos
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchVisitor}
                      className="px-3 py-1.5 rounded-lg text-stone-500 hover:text-stone-900 font-medium text-[11px]"
                    >
                      Cambiar persona
                    </button>
                  </div>
                </div>
              </div>

              {/* Next Recommended or Chosen Spot Guidance */}
              {nextSuggestedSpot && (
                <div
                  className={`text-white rounded-2xl p-4 space-y-3 border ${
                    chosenSpot ? 'bg-amber-950/90 border-amber-600/70' : 'bg-teal-950 border-teal-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 ${
                        chosenSpot ? 'text-amber-300' : 'text-teal-300'
                      }`}
                    >
                      {chosenSpot ? (
                        <Star className="w-3.5 h-3.5 fill-amber-300" />
                      ) : (
                        <Compass className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {chosenSpot
                          ? 'Tu próximo destino elegido'
                          : 'Siguiente parada sugerida para ti'}
                      </span>
                    </span>
                    <span className="text-[10px] font-mono text-amber-300">
                      {chosenSpot ? 'Elegido por ti' : 'Por visitar'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={nextSuggestedSpot.imageUrl}
                      alt={nextSuggestedSpot.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/10"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="font-extrabold text-sm leading-tight truncate">
                        {nextSuggestedSpot.name}
                      </h3>
                      <p className="text-[11px] text-stone-300 line-clamp-2">
                        {nextSuggestedSpot.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${nextSuggestedSpot.gps.lat},${nextSuggestedSpot.gps.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Guiarme con Google Maps</span>
                    </a>
                    <a
                      href={`https://waze.com/ul?ll=${nextSuggestedSpot.gps.lat},${nextSuggestedSpot.gps.lng}&navigate=yes`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs inline-flex items-center gap-1 transition"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Ir con Waze</span>
                    </a>
                  </div>
                </div>
              )}

              {/* Visited vs Pending Checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 space-y-2">
                  <h4 className="font-bold text-emerald-900 flex items-center gap-1.5 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Lugares ya visitados ({visitedSpots.length})</span>
                  </h4>
                  {visitedSpots.length === 0 ? (
                    <p className="text-[11px] text-emerald-800/75">
                      Aún no escaneas el QR en un rincón. Al escanearlo en terreno se marcará aquí.
                    </p>
                  ) : (
                    <ul className="space-y-1 text-[11px] text-emerald-950">
                      {visitedSpots.map((sp) => (
                        <li key={sp.id} className="flex items-center gap-1.5 truncate">
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span className="truncate font-medium">{sp.name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-2">
                  <h4 className="font-bold text-amber-950 flex items-center gap-1.5 text-[11px]">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    <span>Por descubrir ({pendingSpots.length})</span>
                  </h4>
                  {pendingSpots.length === 0 ? (
                    <p className="text-[11px] text-amber-900">
                      ¡Ya visitaste todos los puntos de esta ruta!
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-[11px] text-stone-800">
                      {pendingSpots.map((sp) => {
                        const isChosen = chosenNextSpotId === sp.id;
                        return (
                          <li key={sp.id} className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium">{sp.name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              {onChooseNextSpot && (
                                <button
                                  type="button"
                                  onClick={() => onChooseNextSpot(sp.id)}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                                    isChosen
                                      ? 'bg-amber-600 text-white'
                                      : 'bg-white border border-amber-300 text-amber-800 hover:bg-amber-100'
                                  }`}
                                >
                                  {isChosen ? 'Elegido ★' : 'Elegir'}
                                </button>
                              )}
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${sp.gps.lat},${sp.gps.lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] font-bold text-amber-700 hover:underline shrink-0"
                              >
                                Ir
                              </a>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
