import React, { useState } from 'react';
import {
  Compass,
  Database,
  ExternalLink,
  Eye,
  FileText,
  Globe2,
  Lock,
  MapPin,
  Music,
  Radio,
  Search,
  ShieldCheck,
  Terminal,
  Trash2,
  Check,
  Copy,
  Layers,
  QrCode,
  Users,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { MagnetCapsule, HiddenSpot } from '../types';
import OwnerVisitorPortal from './OwnerVisitorPortal';

interface SiteSupportViewerProps {
  capsules: MagnetCapsule[];
  hiddenSpots: HiddenSpot[];
  theme?: 'dark' | 'light';
  onOpenCapsule: (id: string) => void;
  onDeleteCapsule: (id: string) => void;
  onUpdateCapsule?: (cap: MagnetCapsule) => void;
}

export default function SiteSupportViewer({
  capsules,
  hiddenSpots,
  theme = 'dark',
  onOpenCapsule,
  onDeleteCapsule,
  onUpdateCapsule,
}: SiteSupportViewerProps) {
  const isDark = theme === 'dark';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInspectCapsule, setSelectedInspectCapsule] = useState<MagnetCapsule | null>(
    null
  );
  const [selectedPortalCapsule, setSelectedPortalCapsule] = useState<MagnetCapsule | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string>('');

  const filtered = capsules.filter(
    (c) =>
      c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.locationName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyJson = async (cap: MagnetCapsule) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(cap, null, 2));
      setCopiedId(cap.id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyPortalLink = async (cap: MagnetCapsule) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://anida.cl';
    const portalUrl = `${origin}/?lugar=${encodeURIComponent(cap.id)}&portal=1`;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedId(`portal-${cap.id}`);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {}
  };

  const cardCls = isDark
    ? 'bg-neutral-950/70 border border-neutral-800 rounded-xl'
    : 'bg-white border border-stone-200 rounded-2xl';
  const subCls = isDark
    ? 'bg-neutral-900 border border-neutral-700 text-white'
    : 'bg-stone-50 border border-stone-300 text-stone-900';
  const textMain = isDark ? 'text-white' : 'text-stone-950';
  const textMuted = isDark ? 'text-neutral-400' : 'text-stone-600';

  return (
    <div className="space-y-4 text-xs animate-fadeIn">
      {/* Header Bar */}
      <div className={`${cardCls} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={`text-sm font-bold flex items-center gap-2 ${textMain}`}>
              <Eye className="w-4 h-4 text-amber-500" />
              <span>Visualizador de Mini Sitios y Portal de Administradores</span>
            </h2>
            <p className={`text-[11px] mt-0.5 ${textMuted}`}>
              Revisa el estado de cada mini sitio, genera el QR de visitas físicas para los negocios y accede a sus métricas en vivo.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold ${
                isDark ? 'bg-neutral-900 text-teal-300' : 'bg-teal-50 text-teal-800'
              }`}
            >
              Total Sitios: {capsules.length}
            </span>
            <span
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold ${
                isDark ? 'bg-neutral-900 text-amber-300' : 'bg-amber-50 text-amber-800'
              }`}
            >
              Rincones Ocultos: {hiddenSpots.length}
            </span>
          </div>
        </div>

        <div className="relative">
          <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${textMuted}`} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar por nombre de sitio, ID, código de lote o título..."
            className={`w-full pl-9 pr-3 py-2 rounded-lg text-xs ${subCls}`}
          />
        </div>
      </div>

      {/* Grid of Site Diagnostic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((cap) => {
          const spotsForCap = hiddenSpots.filter((s) => s.capsuleId === cap.id);
          const photoCount = cap.memories.filter((m) => m.type === 'image').length;
          const videoCount = cap.memories.filter((m) => m.type === 'video').length;
          const isConfirming = confirmDeleteId === cap.id;
          const hasOwner = Boolean(cap.ownerName || cap.ownerPhone || cap.ownerEmail || cap.ownerWebsite);

          return (
            <div key={cap.id} className={`${cardCls} p-3.5 flex flex-col justify-between space-y-3`}>
              <div className="space-y-2.5">
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-neutral-900 shrink-0 border border-black/10">
                    <img
                      src={cap.coverImage}
                      alt={cap.locationName}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`font-bold text-xs truncate ${textMain}`}>
                        {cap.locationName}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 font-semibold">
                        {cap.code}
                      </span>
                    </div>
                    <p className={`text-[11px] truncate ${textMuted}`}>{cap.title}</p>
                    <div className={`flex items-center gap-2 text-[10px] font-mono mt-1 ${textMuted}`}>
                      <span>Slug: <strong className={textMain}>{cap.id}</strong></span>
                      <span>·</span>
                      <span>{cap.mode}</span>
                    </div>
                  </div>
                </div>

                {/* Diagnostics stats bar */}
                <div className={`grid grid-cols-3 gap-1 p-2 rounded-lg text-center ${subCls}`}>
                  <div>
                    <span className="block text-[10px] opacity-75">Recuerdos</span>
                    <span className="font-bold font-mono text-xs">{cap.memories.length}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] opacity-75">Fotos / Videos</span>
                    <span className="font-bold font-mono text-xs">{photoCount} / {videoCount}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] opacity-75">Rincones</span>
                    <span className="font-bold font-mono text-xs">{spotsForCap.length}</span>
                  </div>
                </div>

                {/* Owner Info Tag */}
                {hasOwner ? (
                  <div className="p-2 rounded-lg bg-amber-950/30 border border-amber-800/40 text-[11px] text-amber-200 flex items-center justify-between">
                    <span className="truncate">
                      <strong>Admin:</strong> {cap.ownerName || 'Configurado'}
                    </span>
                    {cap.ownerPhone && (
                      <span className="font-mono text-[10px] opacity-90">{cap.ownerPhone}</span>
                    )}
                  </div>
                ) : (
                  <div className="p-2 rounded-lg bg-neutral-900 border border-neutral-800 text-[10px] text-neutral-400">
                    Sin administrador asignado todavía
                  </div>
                )}

                <div className="space-y-1 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className={textMuted}>Coordenadas GPS:</span>
                    <span className="font-mono">
                      {cap.infographic?.latitude?.toFixed(4)}, {cap.infographic?.longitude?.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={textMuted}>Soundtrack Spotify:</span>
                    <span className={cap.spotifyUrl ? 'text-emerald-400 font-medium' : textMuted}>
                      {cap.spotifyUrl ? 'Configurado' : 'Sin música'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="space-y-2 pt-2 border-t border-neutral-800/60">
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenCapsule(cap.id)}
                    className="py-1.5 px-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-white font-semibold text-xs inline-flex items-center justify-center gap-1"
                    title="Ver mini sitio como visitante"
                  >
                    <Eye className="w-3.5 h-3.5 text-stone-300" />
                    <span>Álbum</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPortalCapsule(cap)}
                    className="py-1.5 px-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs inline-flex items-center justify-center gap-1"
                    title="Abrir portal de administración y generador QR"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Portal & QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyPortalLink(cap)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 ${
                      isDark
                        ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-800'
                    }`}
                    title="Copiar link directo del portal para el dueño"
                  >
                    {copiedId === `portal-${cap.id}` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>¡Link!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Link Dueño</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Delete button or confirmation */}
                {capsules.length > 1 && (
                  <div>
                    {isConfirming ? (
                      <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-red-950/60 border border-red-800 text-red-200 text-[11px]">
                        <span>¿Eliminar este sitio?</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCapsule(cap.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white font-bold"
                          >
                            Sí, eliminar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded bg-neutral-800 text-neutral-300"
                          >
                            No
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(cap.id)}
                        className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1 transition ${
                          isDark
                            ? 'bg-neutral-900 hover:bg-red-950/40 text-neutral-400 hover:text-red-400 border border-neutral-800'
                            : 'bg-stone-50 hover:bg-red-50 text-stone-500 hover:text-red-700 border border-stone-200'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar sitio de prueba</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Owner Visitor Portal & QR Generator Modal */}
      {selectedPortalCapsule && (
        <OwnerVisitorPortal
          capsule={selectedPortalCapsule}
          hiddenSpots={hiddenSpots}
          onUpdateCapsule={(updated) => {
            if (onUpdateCapsule) onUpdateCapsule(updated);
            setSelectedPortalCapsule(updated);
          }}
          onClose={() => setSelectedPortalCapsule(null)}
        />
      )}

      {/* JSON Inspection Modal */}
      {selectedInspectCapsule && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden text-neutral-100">
            <div className="p-4 border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-teal-400" />
                <h3 className="font-bold text-sm">
                  Inspector de Estado · {selectedInspectCapsule.locationName} ({selectedInspectCapsule.id})
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyJson(selectedInspectCapsule)}
                  className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs inline-flex items-center gap-1"
                >
                  {copiedId === selectedInspectCapsule.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar JSON</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedInspectCapsule(null)}
                  className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs bg-neutral-950 text-teal-300/90 rounded-b-2xl">
              <pre className="whitespace-pre-wrap break-all">
                {JSON.stringify(selectedInspectCapsule, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
