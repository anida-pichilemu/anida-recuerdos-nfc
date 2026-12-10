/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
  Users,
  Navigation,
} from 'lucide-react';
import { HiddenSpot, MagnetCapsule } from '../types';

interface SpotMiniSiteModalProps {
  spot: HiddenSpot;
  capsule?: MagnetCapsule | null;
  initialMode?: 'public' | 'owner';
  onUpdateSpot?: (updated: HiddenSpot) => void;
  onClose: () => void;
}

export default function SpotMiniSiteModal({
  spot,
  capsule,
  initialMode = 'public',
  onUpdateSpot,
  onClose,
}: SpotMiniSiteModalProps) {
  const [activeTab, setActiveTab] = useState<'public' | 'owner'>(initialMode);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  // Editable owner fields
  const [ownerName, setOwnerName] = useState(spot.ownerName || '');
  const [ownerPhone, setOwnerPhone] = useState(spot.ownerPhone || '');
  const [ownerEmail, setOwnerEmail] = useState(spot.ownerEmail || '');
  const [ownerWebsite, setOwnerWebsite] = useState(spot.ownerWebsite || '');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://anida.cl';
  const spotPublicUrl = `${origin}/?rincon=${encodeURIComponent(spot.id)}`;
  const spotCheckinUrl = `${origin}/?rincon=${encodeURIComponent(spot.id)}&checkin=1`;
  const spotOwnerUrl = `${origin}/?rincon=${encodeURIComponent(spot.id)}&portal=1`;

  useEffect(() => {
    QRCode.toDataURL(spotCheckinUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [spotCheckinUrl]);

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
    };
    if (onUpdateSpot) onUpdateSpot(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const cleanPhoneForWa = ownerPhone.replace(/[^0-9]/g, '');

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div className="bg-stone-900 text-stone-100 rounded-3xl max-w-2xl w-full border border-stone-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Top Control Bar */}
        <div className="p-3.5 sm:p-4 border-b border-stone-800 flex items-center justify-between gap-3 bg-stone-950/80">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-teal-900/60 border border-teal-700/60 text-teal-300 font-bold text-[11px] inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>Mini Sitio del Rincón</span>
            </span>
            <span className="text-xs text-stone-400 font-medium truncate">
              {spot.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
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
          {activeTab === 'public' ? (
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
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    {spot.category || 'Rincón Auténtico'}
                  </span>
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
                {(spot.ownerName || spot.ownerPhone || spot.ownerEmail || spot.ownerWebsite) && (
                  <div className="bg-gradient-to-br from-stone-900 to-stone-950 border border-amber-500/30 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-amber-400" />
                        <span>Contacto Directo con {spot.ownerName || 'el Administrador'}</span>
                      </h4>
                      <span className="text-[10px] text-amber-300 font-mono">Lugar Verificado ANIDA</span>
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

                      {spot.ownerWebsite && (
                        <a
                          href={spot.ownerWebsite}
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
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${spot.gps.lat}&mlon=${spot.gps.lng}#map=16/${spot.gps.lat}/${spot.gps.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-bold text-xs inline-flex items-center gap-1.5 border border-stone-700 transition"
                  >
                    <Navigation className="w-4 h-4 text-teal-400" />
                    <span>Cómo llegar (Mapa)</span>
                  </a>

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
              </div>
            </div>
          ) : (
            /* OWNER / ADMIN TAB */
            <div className="p-5 space-y-6">
              {/* Checkin Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-stone-950/80 border border-stone-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-stone-400 block">Visitas por QR / Check-in</span>
                  <p className="text-2xl font-extrabold font-mono text-amber-400">
                    {spot.checkinsCount || 12}
                  </p>
                  <span className="text-[10px] text-emerald-400 font-medium">Turistas que escanearon</span>
                </div>

                <div className="bg-stone-950/80 border border-stone-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-stone-400 block">Estado del Mini Sitio</span>
                  <p className="text-sm font-extrabold text-teal-300 mt-1 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Activo en ANIDA</span>
                  </p>
                  <span className="text-[10px] text-stone-400">Visible con QR propio</span>
                </div>

                <div className="col-span-2 sm:col-span-1 bg-stone-950/80 border border-stone-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-stone-400 block">Acceso Rápido</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(spotOwnerUrl, 'spotOwnerUrl')}
                    className="mt-1 w-full py-1 px-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-300 font-mono text-[11px] font-semibold truncate text-left"
                  >
                    {copiedKey === 'spotOwnerUrl' ? '¡Link del dueño copiado!' : 'Copiar link administrador'}
                  </button>
                  <span className="text-[10px] text-stone-400 block">Para el dueño del rincón</span>
                </div>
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
                      Imprime este código y colócalo en tu mostrador, mesa o taller. Al escanearlo, el turista registrará su visita en este rincón específico y abrirá tu mini sitio.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-stone-900 border border-stone-800 space-y-1.5">
                    <span className="text-[11px] font-mono text-stone-400 block">Link de Check-in:</span>
                    <input
                      type="text"
                      readOnly
                      value={spotCheckinUrl}
                      className="w-full bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-amber-300 select-all"
                    />
                  </div>

                  <div className="flex items-center gap-2">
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
                      {copiedKey === 'spotCheckinUrl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'spotCheckinUrl' ? '¡Copiado!' : 'Copiar Link'}</span>
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-5 flex flex-col items-center justify-center p-3 bg-white rounded-2xl shadow-xl border border-stone-300 text-stone-950">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    ANIDA RECUERDOS · CHECK-IN
                  </span>
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="QR Rincón" className="w-40 h-40 object-contain" />
                  ) : (
                    <div className="w-40 h-40 flex items-center justify-center text-stone-400">
                      Cargando QR...
                    </div>
                  )}
                  <p className="font-extrabold text-xs text-center mt-1 truncate max-w-[180px]">
                    {spot.name}
                  </p>
                  <p className="text-[9px] text-stone-500 text-center">
                    Escanea para registrar visita
                  </p>
                </div>
              </div>

              {/* Owner Contact Form */}
              <form onSubmit={handleSaveOwnerSettings} className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white">
                      Datos de Contacto del Administrador de este Rincón
                    </h4>
                    <p className="text-[11px] text-stone-400">
                      Aparecerán como botones de llamada, WhatsApp y web en el mini sitio para los visitantes.
                    </p>
                  </div>
                  {saveSuccess && (
                    <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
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
                      placeholder="contacto@rincón.cl"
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

                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Guardar datos de contacto del rincón</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
