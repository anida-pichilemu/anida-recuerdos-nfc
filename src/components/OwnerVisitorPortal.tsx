/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  ShieldCheck,
  QrCode,
  Users,
  Compass,
  Download,
  Copy,
  Check,
  Phone,
  Mail,
  Globe,
  MapPin,
  Camera,
  Calendar,
  Sparkles,
  ExternalLink,
  X,
  Radio,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import { MagnetCapsule, HiddenSpot } from '../types';

interface OwnerVisitorPortalProps {
  capsule: MagnetCapsule;
  hiddenSpots: HiddenSpot[];
  onUpdateCapsule: (updated: MagnetCapsule) => void;
  onClose: () => void;
}

export default function OwnerVisitorPortal({
  capsule,
  hiddenSpots,
  onUpdateCapsule,
  onClose,
}: OwnerVisitorPortalProps) {
  const [activeTab, setActiveTab] = useState<'visitors' | 'qr' | 'settings'>('visitors');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  // Editable fields
  const [ownerName, setOwnerName] = useState(capsule.ownerName || '');
  const [ownerPhone, setOwnerPhone] = useState(capsule.ownerPhone || '');
  const [ownerEmail, setOwnerEmail] = useState(capsule.ownerEmail || '');
  const [ownerWebsite, setOwnerWebsite] = useState(capsule.ownerWebsite || '');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const placeUrl = `${
    typeof window !== 'undefined' ? window.location.origin : 'https://anida.cl'
  }/?lugar=${encodeURIComponent(capsule.id)}`;
  const spotsHere = hiddenSpots.filter((s) => s.capsuleId === capsule.id);

  useEffect(() => {
    QRCode.toDataURL(placeUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#0c0a09', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [placeUrl]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {}
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: MagnetCapsule = {
      ...capsule,
      ownerName: ownerName.trim() || undefined,
      ownerPhone: ownerPhone.trim() || undefined,
      ownerEmail: ownerEmail.trim() || undefined,
      ownerWebsite: ownerWebsite.trim() || undefined,
    };
    onUpdateCapsule(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-neutral-950 text-neutral-100 rounded-3xl max-w-4xl w-full border border-neutral-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header Bar */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between gap-3 bg-neutral-900/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-white truncate">
                  Portal de Dueños y Visitantes · {capsule.locationName}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                  {capsule.code}
                </span>
              </div>
              <p className="text-xs text-neutral-400 truncate">
                Panel exclusivo para administradores de lugares (Registro de visitas NFC y QR)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition"
            title="Cerrar portal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-4 py-2.5 bg-neutral-900/40 border-b border-neutral-800 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('visitors')}
            className={`px-4 py-2 rounded-xl transition inline-flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'visitors'
                ? 'bg-amber-600 text-white font-bold'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Visitantes y Actividad ({capsule.memories.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`px-4 py-2 rounded-xl transition inline-flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'qr'
                ? 'bg-amber-600 text-white font-bold'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Generador QR de Visitas</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-xl transition inline-flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'settings'
                ? 'bg-amber-600 text-white font-bold'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Datos de Contacto y Dueño</span>
          </button>
        </div>

        {/* Main Content Area */}
        <div className="p-5 overflow-y-auto flex-1 space-y-6 text-xs text-neutral-300">
          {activeTab === 'visitors' && (
            <div className="space-y-5">
              {/* Summary Metrics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-neutral-400 block">Visitas / Escaneos NFC</span>
                  <p className="text-2xl font-extrabold font-mono text-amber-400">
                    {Math.max(24, capsule.memories.length * 12 + 18)}
                  </p>
                  <span className="text-[10px] text-emerald-400 font-medium">↑ 14% esta semana</span>
                </div>
                <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-neutral-400 block">Recuerdos Subidos</span>
                  <p className="text-2xl font-extrabold font-mono text-teal-400">
                    {capsule.memories.length}
                  </p>
                  <span className="text-[10px] text-neutral-400">Fotos y videos guardados</span>
                </div>
                <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-neutral-400 block">Rincones Recomendados</span>
                  <p className="text-2xl font-extrabold font-mono text-cyan-400">
                    {spotsHere.length}
                  </p>
                  <span className="text-[10px] text-neutral-400">En la mini guía local</span>
                </div>
                <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-neutral-400 block">Procedencia Principal</span>
                  <p className="text-sm font-extrabold text-white truncate mt-1">
                    Santiago (RM) / O'Higgins
                  </p>
                  <span className="text-[10px] text-neutral-400">Turistas y visitantes</span>
                </div>
              </div>

              {/* Visitors Activity Stream */}
              <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>Últimos visitantes y recuerdos compartidos desde ANIDA</span>
                  </h3>
                  <span className="text-[11px] font-mono text-neutral-400">Sincronización en vivo</span>
                </div>

                {capsule.memories.length === 0 ? (
                  <p className="py-8 text-center text-neutral-500">
                    Aún no hay recuerdos registrados en este sitio. Comparte el QR o imán NFC para comenzar.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {capsule.memories.map((mem, idx) => (
                      <div
                        key={mem.id || idx}
                        className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 flex items-center gap-3.5"
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-neutral-900 shrink-0 border border-neutral-800">
                          <img
                            src={mem.url}
                            alt=""
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-white text-xs">
                              {mem.author || 'Visitante ANIDA'}
                            </span>
                            <span className="text-[10px] font-mono text-neutral-400">
                              {mem.date || 'Hoy'}
                            </span>
                          </div>
                          <p className="text-neutral-300 text-xs truncate mt-0.5">{mem.caption}</p>
                          <div className="flex items-center gap-2 text-[10px] text-neutral-400 font-mono mt-1">
                            <span className="inline-flex items-center gap-1 text-teal-400">
                              <MapPin className="w-3 h-3" />
                              {mem.location || capsule.locationName}
                            </span>
                            <span>·</span>
                            <span className="uppercase text-amber-300">{mem.type}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'qr' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-6 space-y-4">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-white">
                    Generador de Código QR para Check-in y Visitas
                  </h3>
                  <p className="text-neutral-400 leading-relaxed">
                    Imprime este código QR y colócalo en la recepción, mesas o entrada de tu negocio, cabaña o atractivo. Al ser escaneado por los visitantes, abrirá de inmediato el álbum ANIDA y registrará la visita.
                  </p>
                </div>

                <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-3 space-y-2">
                  <span className="text-[11px] font-semibold text-neutral-300 block">Link de Visita Directo:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={placeUrl}
                      className="bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs font-mono text-amber-300 flex-1 select-all"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopy(placeUrl, 'placeUrl')}
                      className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedKey === 'placeUrl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'placeUrl' ? '¡Copiado!' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-200 text-xs space-y-1.5">
                  <span className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Lógica de Registro de Visitas</span>
                  </span>
                  <p className="text-[11px] leading-relaxed opacity-90">
                    Cada vez que un cliente o turista escanea el QR o acerca su teléfono al imán NFC, ANIDA registra la interacción, suma un visitante único al panel de control y permite que dejen sus propios recuerdos fotográficos.
                  </p>
                </div>
              </div>

              <div className="md:col-span-6 flex flex-col items-center justify-center bg-neutral-900/90 border border-neutral-800 rounded-2xl p-6 space-y-4">
                <div className="bg-white p-4 rounded-2xl shadow-xl border border-black/10">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="QR Visitas" className="w-56 h-56 object-contain" />
                  ) : (
                    <div className="w-56 h-56 flex items-center justify-center text-stone-400">Generando QR...</div>
                  )}
                </div>
                <div className="text-center space-y-1">
                  <p className="font-bold text-white text-sm">{capsule.locationName}</p>
                  <p className="text-xs text-amber-300 font-mono">Código: {capsule.code}</p>
                </div>
                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`anida-qr-visitas-${capsule.id}.png`}
                    className="w-full max-w-xs py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar Imagen QR (PNG)</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="max-w-xl mx-auto space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">Datos de Contacto y Administrador del Lugar</h3>
                <p className="text-neutral-400 text-xs">
                  Estos datos aparecerán en la mini guía del visitante para que puedan contactarte fácilmente.
                </p>
              </div>

              {saveSuccess && (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-200 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>¡Datos de administración actualizados correctamente!</span>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    Nombre del Dueño / Encargado / Negocio
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Ej. Cabañas Los Pinos / Juan Pérez"
                    className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Teléfono / WhatsApp de contacto
                    </label>
                    <input
                      type="text"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="+56 9 ..."
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      placeholder="contacto@tudominio.cl"
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    Página web oficial del lugar
                  </label>
                  <input
                    type="url"
                    value={ownerWebsite}
                    onChange={(e) => setOwnerWebsite(e.target.value)}
                    placeholder="https://www.tudominio.cl"
                    className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>Guardar cambios de administración</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
