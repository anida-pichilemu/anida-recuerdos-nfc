import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Globe2,
  Link2,
  Loader2,
  MapPin,
  Music,
  Plus,
  QrCode,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_MAX_PHOTOS,
  DEFAULT_MAX_VIDEOS,
  MagnetCapsule,
  VerticalMode,
} from '../types';
import {
  browserEnrichLocation,
  deleteLocalCapsule,
  fetchApiDetailed,
  fetchApiJson,
  markLocalDirty,
  upsertLocalCapsule,
} from '../utils/apiFallback';

export interface CoverPresetOption {
  label: string;
  url: string;
}

interface NfcLinkCreatorProps {
  capsules: MagnetCapsule[];
  activeCapsuleId?: string;
  coverPresets: CoverPresetOption[];
  theme?: 'dark' | 'light';
  onCapsuleCreated: (capsule: MagnetCapsule) => void;
  onCapsuleDeleted: (capsuleId: string) => void;
  onOpenCapsule: (capsuleId: string) => void;
}

function slugifyPlace(raw: string): string {
  return (
    raw
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'nuevo-sitio'
  );
}

function suggestCode(name: string, count: number): string {
  const letters = slugifyPlace(name)
    .replace(/-/g, '')
    .slice(0, 4)
    .toUpperCase()
    .padEnd(3, 'X');
  const num = String(count + 1).padStart(3, '0');
  return `${letters}-${num}`;
}

function suggestSlug(name: string, count: number): string {
  const base = slugifyPlace(name);
  const num = String(count + 1).padStart(3, '0');
  return `${base}-${num}`;
}

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return typeof window !== 'undefined' ? window.location.origin : '';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export default function NfcLinkCreator({
  capsules,
  activeCapsuleId,
  coverPresets,
  theme = 'dark',
  onCapsuleCreated,
  onCapsuleDeleted,
  onOpenCapsule,
}: NfcLinkCreatorProps) {
  const isDark = theme === 'dark';

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://anida.cl';
  const hasPublicSwap = currentOrigin.includes('ais-dev-');
  const publicOrigin = hasPublicSwap
    ? currentOrigin.replace('ais-dev-', 'ais-pre-')
    : currentOrigin;

  const [baseUrl, setBaseUrl] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('anida_nfc_base_url');
      if (saved) return saved;
    } catch {
      // ignore storage failure
    }
    return currentOrigin;
  });

  useEffect(() => {
    try {
      localStorage.setItem('anida_nfc_base_url', baseUrl);
    } catch {
      // ignore storage failure
    }
  }, [baseUrl]);

  // Create new site form state
  const [siteName, setSiteName] = useState<string>('');
  const [geographyContext, setGeographyContext] = useState<string>(
    "Región de O'Higgins, Chile"
  );
  const [siteMode, setSiteMode] = useState<VerticalMode>('turismo');
  const [siteSlug, setSiteSlug] = useState<string>('');
  const [slugTouched, setSlugTouched] = useState<boolean>(false);
  const [siteCode, setSiteCode] = useState<string>('');
  const [codeTouched, setCodeTouched] = useState<boolean>(false);
  const [siteTitle, setSiteTitle] = useState<string>('');
  const [siteSummary, setSiteSummary] = useState<string>('');
  const [siteHistory, setSiteHistory] = useState<string>('');
  const [siteHeritage, setSiteHeritage] = useState<string>('');
  const [siteLat, setSiteLat] = useState<string>('-34.3900');
  const [siteLng, setSiteLng] = useState<string>('-72.0100');
  const [siteCover, setSiteCover] = useState<string>(
    coverPresets[0]?.url || '/src/assets/images/pichilemu_punta_lobos_1796838162273.jpg'
  );
  const [siteSpotifyUrl, setSiteSpotifyUrl] = useState<string>('');
  const [siteOwnerName, setSiteOwnerName] = useState<string>('');
  const [siteOwnerPhone, setSiteOwnerPhone] = useState<string>('');
  const [siteOwnerEmail, setSiteOwnerEmail] = useState<string>('');
  const [siteOwnerWebsite, setSiteOwnerWebsite] = useState<string>('');
  const [includeStarterMemory, setIncludeStarterMemory] = useState<boolean>(true);
  const [enrichedSources, setEnrichedSources] = useState<
    Array<{ title: string; uri: string }>
  >([]);
  const [enrichedHighlights, setEnrichedHighlights] = useState<
    Array<{ label: string; detail: string }>
  >([]);
  const [enrichedCoordinatesLabel, setEnrichedCoordinatesLabel] = useState<string>('');

  const [isEnriching, setIsEnriching] = useState<boolean>(false);
  const [enrichFeedback, setEnrichFeedback] = useState<string>('');
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string>('');
  const [createdBanner, setCreatedBanner] = useState<{
    id: string;
    name: string;
    nfcUrl: string;
    ownerUrl: string;
  } | null>(null);

  // Links list & QR state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [nfcWriteStatus, setNfcWriteStatus] = useState<string>('');
  const [nfcWritingId, setNfcWritingId] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);
  const [activeQrSite, setActiveQrSite] = useState<{
    id: string;
    name: string;
    code: string;
    url: string;
    dataUrl: string;
  } | null>(null);

  const webNfcSupported =
    typeof window !== 'undefined' && 'NDEFReader' in (window as unknown as Record<string, unknown>);

  const normalizedBase = normalizeBaseUrl(baseUrl);
  const buildNfcUrl = (id: string) =>
    `${normalizedBase}/?lugar=${encodeURIComponent(id)}`;
  const buildGuideUrl = (id: string) =>
    `${normalizedBase}/?guia=${encodeURIComponent(id)}`;
  const buildOwnerUrl = (id: string) =>
    `${normalizedBase}/?lugar=${encodeURIComponent(id)}&configurador=1`;
  const buildPortalUrl = (id: string) =>
    `${normalizedBase}/?lugar=${encodeURIComponent(id)}&portal=1`;

  const resolvedPreviewSlug = siteSlug.trim()
    ? slugifyPlace(siteSlug)
    : siteName.trim()
    ? suggestSlug(siteName, capsules.length)
    : 'tu-sitio';

  const resolvedPreviewCode = siteCode.trim()
    ? siteCode.trim().toUpperCase()
    : siteName.trim()
    ? suggestCode(siteName, capsules.length)
    : 'ANIDA-001';

  const duplicateSlug = capsules.some((c) => c.id === resolvedPreviewSlug);

  const handleNameChange = (value: string) => {
    setSiteName(value);
    setCreateError('');
    if (!slugTouched) {
      setSiteSlug(value.trim() ? suggestSlug(value, capsules.length) : '');
    }
    if (!codeTouched) {
      setSiteCode(value.trim() ? suggestCode(value, capsules.length) : '');
    }
  };

  const handleEnrichFromOpenData = async () => {
    if (!siteName.trim()) {
      setEnrichFeedback('Escribe primero el nombre del sitio o localidad.');
      return;
    }
    setIsEnriching(true);
    setEnrichFeedback('');
    setCreateError('');

    try {
      let data = await fetchApiJson<any>('/api/enrich-location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationName: siteName.trim(),
          geographyContext: geographyContext.trim(),
        }),
      });
      if (!data) {
        data = await browserEnrichLocation(siteName.trim(), geographyContext.trim());
      }
      if (!data) {
        setEnrichFeedback(
          'No se encontró coincidencia automática. Puedes completar los datos manualmente.'
        );
        return;
      }

      if (data.title && !siteTitle.trim()) setSiteTitle(data.title);
      if (data.fullGeography) setGeographyContext(data.fullGeography);
      if (data.summary) setSiteSummary(data.summary);
      if (data.history) setSiteHistory(data.history);
      if (data.heritageAndTraditions) setSiteHeritage(data.heritageAndTraditions);
      if (typeof data.latitude === 'number') setSiteLat(String(data.latitude.toFixed(4)));
      if (typeof data.longitude === 'number') setSiteLng(String(data.longitude.toFixed(4)));
      if (data.coordinatesLabel) setEnrichedCoordinatesLabel(data.coordinatesLabel);
      if (Array.isArray(data.highlights)) setEnrichedHighlights(data.highlights);
      if (Array.isArray(data.sources)) setEnrichedSources(data.sources);
      if (data.recommendedCoverImage) setSiteCover(data.recommendedCoverImage);

      setEnrichFeedback(
        `Datos cargados para "${data.cleanLocationName || siteName.trim()}" (${Number(
          data.latitude
        ).toFixed(4)}, ${Number(data.longitude).toFixed(4)}).`
      );
    } catch {
      setEnrichFeedback(
        'No se pudo consultar OpenStreetMap/Wikipedia. Puedes crear el sitio manualmente.'
      );
    } finally {
      setIsEnriching(false);
    }
  };

  const handleUploadCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSiteCover(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!siteName.trim()) {
      setCreateError('Ingresa el nombre del sitio.');
      return;
    }
    if (duplicateSlug) {
      setCreateError(
        `Ya existe un sitio con el identificador "${resolvedPreviewSlug}". Cambia el slug para generar un link único.`
      );
      return;
    }

    setIsCreating(true);
    const lat = Number.isFinite(parseFloat(siteLat)) ? parseFloat(siteLat) : -34.39;
    const lng = Number.isFinite(parseFloat(siteLng)) ? parseFloat(siteLng) : -72.01;
    const cleanName = siteName.trim();
    const cleanTitle = siteTitle.trim() || cleanName;
    const nowIso = new Date().toISOString();
    const dateLabel = new Date().toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const newCapsule: MagnetCapsule = {
      id: resolvedPreviewSlug,
      tagUrl: `anida.cl/r/${resolvedPreviewSlug}`,
      mode: siteMode,
      code: resolvedPreviewCode,
      title: cleanTitle,
      subtitle:
        siteMode === 'evento'
          ? `Álbum compartido · ${cleanName}`
          : `ANIDA Recuerdos · ${cleanName}`,
      batch: `${cleanName} • Lote ${resolvedPreviewCode}`,
      locationName: cleanName,
      coverImage: siteCover,
      ...(siteSpotifyUrl.trim() ? { spotifyUrl: siteSpotifyUrl.trim() } : {}),
      ...(siteOwnerName.trim() ? { ownerName: siteOwnerName.trim() } : {}),
      ...(siteOwnerPhone.trim() ? { ownerPhone: siteOwnerPhone.trim() } : {}),
      ...(siteOwnerEmail.trim() ? { ownerEmail: siteOwnerEmail.trim() } : {}),
      ...(siteOwnerWebsite.trim() ? { ownerWebsite: siteOwnerWebsite.trim() } : {}),
      pin: String(Math.floor(1000 + Math.random() * 9000)),
      maxSlots: DEFAULT_MAX_PHOTOS + DEFAULT_MAX_VIDEOS,
      maxPhotos: DEFAULT_MAX_PHOTOS,
      maxVideos: DEFAULT_MAX_VIDEOS,
      infographic: {
        fullGeography: geographyContext.trim() || `${cleanName}, Chile`,
        summary:
          siteSummary.trim() ||
          `Álbum físico-digital de recuerdos en ${cleanName}, activado al acercar el imán NFC ANIDA.`,
        history:
          siteHistory.trim() ||
          `Colección de fotografías y videos de ${cleanName} preservada en su imán NFC.`,
        heritageAndTraditions:
          siteHeritage.trim() ||
          `${cleanName} · Coordenadas ${lat.toFixed(4)}, ${lng.toFixed(4)}.`,
        highlights:
          enrichedHighlights.length > 0
            ? enrichedHighlights
            : [
                {
                  label: cleanName,
                  detail: `Punto central del álbum (${lat.toFixed(4)}, ${lng.toFixed(4)}).`,
                },
              ],
        coordinatesLabel:
          enrichedCoordinatesLabel || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        latitude: lat,
        longitude: lng,
        sources: enrichedSources,
      },
      memories: includeStarterMemory
        ? [
            {
              id: `mem-${Date.now()}`,
              type: 'image',
              orientation: 'landscape',
              featured: true,
              url: siteCover,
              caption: `Primer recuerdo en ${cleanName}.`,
              date: dateLabel,
              timestamp: nowIso,
              dayLabel: 'Día 1',
              location: cleanName,
              gps: { lat, lng },
            },
          ]
        : [],
    };

    try {
      const apiRes = await fetchApiDetailed('/api/capsules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCapsule),
      });
      upsertLocalCapsule(newCapsule);
      if (!apiRes.ok) {
        markLocalDirty();
      }

      onCapsuleCreated(newCapsule);
      const nfcUrl = buildNfcUrl(newCapsule.id);
      const ownerUrl = buildOwnerUrl(newCapsule.id);
      setCreatedBanner({
        id: newCapsule.id,
        name: newCapsule.locationName,
        nfcUrl,
        ownerUrl,
      });

      // Reset form cleanly
      setSiteName('');
      setSiteSlug('');
      setSlugTouched(false);
      setSiteCode('');
      setCodeTouched(false);
      setSiteTitle('');
      setSiteSummary('');
      setSiteHistory('');
      setSiteHeritage('');
      setSiteSpotifyUrl('');
      setEnrichFeedback('');
      setEnrichedSources([]);
      setEnrichedHighlights([]);
      setEnrichedCoordinatesLabel('');
    } catch {
      setCreateError('Error de conexión al guardar el sitio.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? '' : prev));
      }, 2200);
    } catch {
      setNfcWriteStatus('No se pudo copiar automáticamente. Selecciona el link manualmente.');
    }
  };

  const handleWriteWebNfc = async (capsule: MagnetCapsule) => {
    const nfcUrl = buildNfcUrl(capsule.id);
    if (!webNfcSupported) {
      setNfcWriteStatus(
        `Tu navegador no permite grabar NFC directo (disponible en Chrome para Android). Copia el link "${nfcUrl}" y pégalo en NFC Tools o TagWriter.`
      );
      return;
    }

    setNfcWritingId(capsule.id);
    setNfcWriteStatus(
      `Acerca el chip NFC físico de "${capsule.locationName}" a la antena trasera del teléfono...`
    );

    try {
      const NDEFReaderCtor = (window as unknown as {
        NDEFReader: new () => {
          write: (message: {
            records: Array<{ recordType: string; data: string }>;
          }) => Promise<void>;
        };
      }).NDEFReader;
      const ndef = new NDEFReaderCtor();
      await ndef.write({
        records: [{ recordType: 'url', data: nfcUrl }],
      });
      setNfcWriteStatus(
        `¡Chip NFC grabado correctamente con ${nfcUrl}! Ya puedes probar acercando el teléfono.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setNfcWriteStatus(
        msg
          ? `No se pudo grabar el chip NFC (${msg}). Puedes copiar el link y usar NFC Tools.`
          : 'Grabación cancelada o chip bloqueado. Copia el link y usa NFC Tools si es necesario.'
      );
    } finally {
      setNfcWritingId('');
    }
  };

  const handleToggleQrForSite = async (cap: {
    id: string;
    locationName: string;
    code: string;
  }) => {
    if (activeQrSite?.id === cap.id) {
      setActiveQrSite(null);
      return;
    }
    const url = buildNfcUrl(cap.id);
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 512,
        margin: 2,
        color: { dark: '#0c0a09', light: '#ffffff' },
      });
      setActiveQrSite({
        id: cap.id,
        name: cap.locationName,
        code: cap.code,
        url,
        dataUrl,
      });
    } catch {
      setNfcWriteStatus('No se pudo generar el código QR para este enlace.');
    }
  };

  const handleConfirmDelete = async (capsuleId: string) => {
    if (capsules.length <= 1) return;
    setDeletingId(capsuleId);
    try {
      await fetchApiJson(`/api/capsules/${encodeURIComponent(capsuleId)}`, {
        method: 'DELETE',
      });
      deleteLocalCapsule(capsuleId);
      onCapsuleDeleted(capsuleId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    const esc = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = [
      'Sitio,Titulo,Codigo,Slug,Modo,Link_Chip_NFC,Link_Guia_Pasaporte,Link_Configurador_Dueno,Link_Portal_Dueno_QR',
      ...capsules.map((c) =>
        [
          esc(c.locationName),
          esc(c.title),
          esc(c.code),
          esc(c.id),
          esc(c.mode),
          esc(buildNfcUrl(c.id)),
          esc(buildGuideUrl(c.id)),
          esc(buildOwnerUrl(c.id)),
          esc(buildPortalUrl(c.id)),
        ].join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + rows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anida-links-chips-nfc.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const [copiedZipUrl, setCopiedZipUrl] = useState(false);

  const handleDownloadSourceZip = async () => {
    setIsDownloadingZip(true);
    setNfcWriteStatus('Preparando descarga de anida-recuerdos-source.zip (8.4 MB)...');
    try {
      const res = await fetch('/api/export-source-zip');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'anida-recuerdos-source.zip';
      document.body.appendChild(a);
      a.click();
      setNfcWriteStatus('¡Descarga de anida-recuerdos-source.zip completada!');
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setNfcWriteStatus('');
      }, 5000);
    } catch (err: any) {
      console.error('Download error:', err);
      const directUrl = `${window.location.origin}/anida-recuerdos-source.zip`;
      try {
        await navigator.clipboard.writeText(directUrl);
        setNfcWriteStatus(`Descarga bloqueada en este marco. Se copió el enlace directo al portapapeles: ${directUrl}`);
      } catch {
        setNfcWriteStatus('Usa el botón "Copiar link ZIP" para descargarlo desde una pestaña nueva.');
      }
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const handleCopyDirectZipUrl = async () => {
    const directUrl = `${window.location.origin}/anida-recuerdos-source.zip`;
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopiedZipUrl(true);
      setNfcWriteStatus('¡Enlace directo copiado! Pégalo en la barra de direcciones de tu navegador para descargarlo.');
      setTimeout(() => setCopiedZipUrl(false), 4000);
    } catch {
      setNfcWriteStatus(`Copia manualmente: ${directUrl}`);
    }
  };

  const filteredCapsules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return capsules;
    return capsules.filter(
      (c) =>
        c.locationName.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [capsules, searchQuery]);

  // Surface tokens aligned with theme
  const cardCls = isDark
    ? 'bg-neutral-950/70 border border-neutral-800 rounded-xl'
    : 'bg-white border border-stone-200 rounded-2xl';
  const subSurfaceCls = isDark
    ? 'bg-neutral-900 border border-neutral-700 text-white'
    : 'bg-stone-50 border border-stone-300 text-stone-900';
  const headingCls = isDark ? 'text-white' : 'text-stone-950';
  const mutedCls = isDark ? 'text-neutral-400' : 'text-stone-600';
  const labelCls = isDark ? 'text-neutral-300' : 'text-stone-700';
  const dividerCls = isDark ? 'divide-neutral-800/80' : 'divide-stone-200';

  return (
    <div className="space-y-4 text-xs">
      {/* Base URL / Domain Bar for Physical NFC Recording */}
      <div className={`${cardCls} p-4 space-y-3`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 p-1 rounded-xl border border-white/10 shrink-0">
              <img
                src="/assets/aistudio/Anida_Recuerdos_b0f50b4b.webp"
                alt="ANIDA Recuerdos"
                className="h-8 w-auto object-contain brightness-110"
              />
            </div>
            <div>
              <h2 className={`text-sm font-bold flex items-center gap-2 ${headingCls}`}>
                <Link2 className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Creador de Sitios y Links para Chips NFC</span>
              </h2>
              <p className={`text-[11px] mt-0.5 ${mutedCls}`}>
                Genera links únicos por sitio para grabar en tus chips NTAG213/NTAG215 (cada escaneo físico abre el álbum y registra métricas reales).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar links CSV</span>
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSourceZip}
              disabled={isDownloadingZip}
              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer shadow-sm"
              title="Descarga el ZIP con todo el código fuente y las funciones de Cloudflare corregidas"
            >
              {isDownloadingZip ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isDownloadingZip ? 'Descargando (8.4 MB)...' : 'Descargar ZIP Fuente'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyDirectZipUrl}
              className="px-3 py-2 rounded-lg bg-stone-700 hover:bg-stone-600 text-white font-semibold inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              title="Copia el enlace directo para descargarlo desde cualquier navegador o pestaña externa"
            >
              {copiedZipUrl ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedZipUrl ? '¡Link copiado!' : 'Copiar link ZIP'}</span>
            </button>

            <a
              href="/anida-recuerdos-source.zip"
              download="anida-recuerdos-source.zip"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-semibold inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0"
              title="Abre la descarga directa en una pestaña nueva"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir link</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-end pt-1">
          <div className="lg:col-span-7">
            <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
              Dominio base para grabar en el chip NFC
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Globe2
                  className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedCls}`}
                />
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://tudominio.com"
                  className={`w-full pl-8 pr-3 py-2 rounded-lg text-xs font-mono ${subSurfaceCls}`}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBaseUrl(currentOrigin)}
              className={`px-3 py-2 rounded-lg text-xs font-medium min-h-[36px] whitespace-nowrap ${
                normalizedBase === currentOrigin
                  ? 'bg-amber-600 text-white'
                  : isDark
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-800'
              }`}
            >
              URL actual
            </button>
            {hasPublicSwap && (
              <button
                type="button"
                onClick={() => setBaseUrl(publicOrigin)}
                className={`px-3 py-2 rounded-lg text-xs font-medium min-h-[36px] whitespace-nowrap ${
                  normalizedBase === publicOrigin
                    ? 'bg-emerald-600 text-white'
                    : isDark
                    ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-800'
                }`}
              >
                URL pública (ais-pre)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Create New Site + Existing Site Links Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: Create New Site & Link */}
        <form
          onSubmit={handleCreateSite}
          className={`lg:col-span-5 ${cardCls} p-4 space-y-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className={`text-sm font-bold flex items-center gap-1.5 ${headingCls}`}>
                <Plus className="w-4 h-4 text-amber-500" />
                <span>Nuevo sitio y link NFC</span>
              </h3>
              <p className={`text-[11px] ${mutedCls}`}>
                Crea un lugar o evento y obtén de inmediato su URL lista para grabar.
              </p>
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-black/10 border border-black/10">
            <button
              type="button"
              onClick={() => setSiteMode('turismo')}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                siteMode === 'turismo'
                  ? 'bg-amber-600 text-white'
                  : isDark
                  ? 'text-neutral-300 hover:text-white'
                  : 'text-stone-700 hover:text-stone-950'
              }`}
            >
              Turismo / Lugar
            </button>
            <button
              type="button"
              onClick={() => setSiteMode('evento')}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                siteMode === 'evento'
                  ? 'bg-indigo-600 text-white'
                  : isDark
                  ? 'text-neutral-300 hover:text-white'
                  : 'text-stone-700 hover:text-stone-950'
              }`}
            >
              Evento / Grupal
            </button>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                Nombre del sitio o evento
              </label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder={
                  siteMode === 'evento'
                    ? 'Ej. Matrimonio Sofía y Diego'
                    : 'Ej. Matanza, Bucalemu, Lago Rapel...'
                }
                className={`w-full rounded-lg px-2.5 py-2 text-xs ${subSurfaceCls}`}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-7">
                <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                  Ubicación / contexto
                </label>
                <input
                  type="text"
                  value={geographyContext}
                  onChange={(e) => setGeographyContext(e.target.value)}
                  placeholder="Comuna, región, país"
                  className={`w-full rounded-lg px-2.5 py-2 text-xs ${subSurfaceCls}`}
                />
              </div>
              <div className="sm:col-span-5">
                <button
                  type="button"
                  onClick={handleEnrichFromOpenData}
                  disabled={isEnriching || !siteName.trim()}
                  className={`w-full py-2 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 min-h-[34px] whitespace-nowrap disabled:opacity-50 ${
                    isDark
                      ? 'bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-neutral-700'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                  }`}
                >
                  {isEnriching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isEnriching ? 'Buscando...' : 'Autocompletar'}</span>
                </button>
              </div>
            </div>

            {enrichFeedback && (
              <p
                className={`text-[11px] leading-snug ${
                  isDark ? 'text-emerald-400' : 'text-emerald-700'
                }`}
              >
                {enrichFeedback}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                  Identificador del link (slug)
                </label>
                <input
                  type="text"
                  value={siteSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSiteSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                  }}
                  placeholder={resolvedPreviewSlug}
                  className={`w-full rounded-lg px-2.5 py-2 text-xs font-mono ${subSurfaceCls}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                  Código de lote / imán
                </label>
                <input
                  type="text"
                  value={siteCode}
                  onChange={(e) => {
                    setCodeTouched(true);
                    setSiteCode(e.target.value.toUpperCase());
                  }}
                  placeholder={resolvedPreviewCode}
                  className={`w-full rounded-lg px-2.5 py-2 text-xs font-mono ${subSurfaceCls}`}
                />
              </div>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                Título del álbum
              </label>
              <input
                type="text"
                value={siteTitle}
                onChange={(e) => setSiteTitle(e.target.value)}
                placeholder={siteName.trim() ? `${siteName.trim()} · Recuerdos` : 'Título visible al escanear'}
                className={`w-full rounded-lg px-2.5 py-2 text-xs ${subSurfaceCls}`}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                Resumen o reseña del sitio
              </label>
              <textarea
                rows={2}
                value={siteSummary}
                onChange={(e) => setSiteSummary(e.target.value)}
                placeholder="Breve historia o bienvenida para quienes escanean el chip..."
                className={`w-full rounded-lg px-2.5 py-1.5 text-xs ${subSurfaceCls}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                  Latitud
                </label>
                <input
                  type="text"
                  value={siteLat}
                  onChange={(e) => setSiteLat(e.target.value)}
                  className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-mono ${subSurfaceCls}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                  Longitud
                </label>
                <input
                  type="text"
                  value={siteLng}
                  onChange={(e) => setSiteLng(e.target.value)}
                  className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-mono ${subSurfaceCls}`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <select
                value={
                  coverPresets.some((p) => p.url === siteCover) ? siteCover : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') setSiteCover(e.target.value);
                }}
                className={`flex-1 min-w-[160px] rounded-lg px-2.5 py-1.5 text-xs ${subSurfaceCls}`}
              >
                {coverPresets.map((opt) => (
                  <option key={opt.url} value={opt.url}>
                    {opt.label}
                  </option>
                ))}
                {!coverPresets.some((p) => p.url === siteCover) && (
                  <option value="custom">Portada personalizada</option>
                )}
              </select>

              <label
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                  isDark
                    ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Subir portada</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadCover}
                />
              </label>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${labelCls}`}>
                Playlist o canción de Spotify (opcional)
              </label>
              <div className="relative flex items-center">
                <Music className={`w-3.5 h-3.5 absolute left-2.5 pointer-events-none ${mutedCls}`} />
                <input
                  type="url"
                  value={siteSpotifyUrl}
                  onChange={(e) => setSiteSpotifyUrl(e.target.value)}
                  placeholder="https://open.spotify.com/playlist/..."
                  className={`w-full rounded-lg pl-8 pr-2.5 py-1.5 text-xs ${subSurfaceCls}`}
                />
              </div>
            </div>

            <div className="space-y-2 pt-1 border-t border-neutral-800/40">
              <span className={`block text-[11px] font-bold ${labelCls}`}>
                Datos de contacto y web del dueño / administrador (opcional)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={siteOwnerName}
                  onChange={(e) => setSiteOwnerName(e.target.value)}
                  placeholder="Nombre del dueño / negocio"
                  className={`w-full rounded-lg px-2.5 py-1.5 text-xs ${subSurfaceCls}`}
                />
                <input
                  type="text"
                  value={siteOwnerPhone}
                  onChange={(e) => setSiteOwnerPhone(e.target.value)}
                  placeholder="Teléfono / WhatsApp"
                  className={`w-full rounded-lg px-2.5 py-1.5 text-xs ${subSurfaceCls}`}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  value={siteOwnerEmail}
                  onChange={(e) => setSiteOwnerEmail(e.target.value)}
                  placeholder="Correo electrónico"
                  className={`w-full rounded-lg px-2.5 py-1.5 text-xs ${subSurfaceCls}`}
                />
                <input
                  type="url"
                  value={siteOwnerWebsite}
                  onChange={(e) => setSiteOwnerWebsite(e.target.value)}
                  placeholder="Página web (https://...)"
                  className={`w-full rounded-lg px-2.5 py-1.5 text-xs ${subSurfaceCls}`}
                />
              </div>
            </div>

            <label className={`flex items-center gap-2 text-[11px] cursor-pointer ${labelCls}`}>
              <input
                type="checkbox"
                checked={includeStarterMemory}
                onChange={(e) => setIncludeStarterMemory(e.target.checked)}
                className="rounded border-stone-400 text-amber-600 focus:ring-amber-600"
              />
              <span>Incluir portada como primer recuerdo del álbum</span>
            </label>

            {/* Live Resulting Link Preview */}
            <div
              className={`rounded-lg p-2.5 space-y-1 ${
                isDark
                  ? 'bg-neutral-900 border border-neutral-800'
                  : 'bg-stone-50 border border-stone-200'
              }`}
            >
              <span className={`text-[11px] font-medium block ${mutedCls}`}>
                Vista previa del link para el chip NFC:
              </span>
              <code
                className={`text-[11px] font-mono break-all block ${
                  duplicateSlug
                    ? 'text-red-400'
                    : isDark
                    ? 'text-amber-400'
                    : 'text-amber-800'
                }`}
              >
                {buildNfcUrl(resolvedPreviewSlug)}
              </code>
            </div>

            {createError && (
              <p className="text-[11px] text-red-400 font-medium">{createError}</p>
            )}

            <button
              type="submit"
              disabled={isCreating || !siteName.trim() || duplicateSlug}
              className="w-full py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs disabled:opacity-50 transition flex items-center justify-center gap-1.5 min-h-[40px]"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Creando sitio...</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Crear sitio y generar link NFC</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* RIGHT: All Sites & Ready-to-Write NFC Links */}
        <div className={`lg:col-span-7 ${cardCls} p-4 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className={`text-sm font-bold ${headingCls}`}>
                Links NFC listos para grabar ({capsules.length})
              </h3>
              <p className={`text-[11px] ${mutedCls}`}>
                Copia la URL de cada sitio para grabarla en el chip NFC o usa grabación directa en Android Chrome.
              </p>
            </div>

            <div className="relative min-w-[190px] flex-1 sm:flex-initial">
              <Search
                className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedCls}`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar sitio o código..."
                className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs ${subSurfaceCls}`}
              />
            </div>
          </div>

          {createdBanner && (
            <div
              className={`p-3 rounded-lg border space-y-2 ${
                isDark
                  ? 'bg-emerald-950/50 border-emerald-800 text-emerald-100'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-xs">
                  Sitio "{createdBanner.name}" creado con link NFC listo:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(createdBanner.nfcUrl, `banner-${createdBanner.id}`)
                  }
                  className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs inline-flex items-center gap-1 whitespace-nowrap"
                >
                  {copiedKey === `banner-${createdBanner.id}` ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>¡Link copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar link NFC</span>
                    </>
                  )}
                </button>
              </div>
              <code className="block text-[11px] font-mono break-all opacity-90">
                {createdBanner.nfcUrl}
              </code>
            </div>
          )}

          {activeQrSite && (
            <div
              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
                isDark
                  ? 'bg-neutral-900 border-amber-700/60 text-white'
                  : 'bg-amber-50/70 border-amber-200 text-stone-950'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="bg-white p-1.5 rounded-lg border border-black/10 shrink-0">
                  <img
                    src={activeQrSite.dataUrl}
                    alt={`QR ${activeQrSite.name}`}
                    className="w-24 h-24 object-contain"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-bold truncate">
                    Código QR · {activeQrSite.name} ({activeQrSite.code})
                  </p>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Descárgalo para imprimir en tarjetas, empaques o mesas como respaldo del chip NFC.
                  </p>
                  <code className="block text-[10px] font-mono break-all opacity-80">
                    {activeQrSite.url}
                  </code>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeQrSite.dataUrl}
                  download={`anida-qr-${activeQrSite.id}.png`}
                  className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar QR</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActiveQrSite(null)}
                  className={`p-2 rounded-lg ${
                    isDark
                      ? 'hover:bg-neutral-800 text-neutral-400'
                      : 'hover:bg-stone-200 text-stone-500'
                  }`}
                  title="Cerrar QR"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {nfcWriteStatus && (
            <div
              className={`p-3 rounded-lg border text-[11px] leading-relaxed ${
                isDark
                  ? 'bg-neutral-900 border-amber-700/60 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              {nfcWriteStatus}
            </div>
          )}

          <div className={`divide-y ${dividerCls} max-h-[540px] overflow-y-auto pr-1`}>
            {filteredCapsules.length === 0 ? (
              <div className="py-8 text-center space-y-1">
                <Compass className={`w-6 h-6 mx-auto ${mutedCls}`} />
                <p className={`text-xs font-medium ${headingCls}`}>
                  No hay sitios que coincidan con "{searchQuery}"
                </p>
              </div>
            ) : (
              filteredCapsules.map((cap) => {
                const nfcUrl = buildNfcUrl(cap.id);
                const ownerUrl = buildOwnerUrl(cap.id);
                const isActive = activeCapsuleId === cap.id;
                const isConfirmingDelete = confirmDeleteId === cap.id;

                return (
                  <div key={cap.id} className="py-3 first:pt-1 last:pb-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-stone-800 shrink-0 border border-black/10 flex items-center justify-center">
                          <img
                            src={cap.coverImage}
                            alt={cap.locationName}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`font-bold text-xs truncate ${headingCls}`}>
                              {cap.locationName}
                            </span>
                            {isActive && (
                              <span
                                className={`text-[11px] font-semibold ${
                                  isDark ? 'text-amber-400' : 'text-amber-700'
                                }`}
                              >
                                · Abierto ahora
                              </span>
                            )}
                          </div>
                          <p className={`text-[11px] truncate ${mutedCls}`}>
                            {cap.title}
                          </p>
                          <div
                            className={`flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums mt-0.5 ${mutedCls}`}
                          >
                            <span>{cap.code}</span>
                            <span aria-hidden="true">·</span>
                            <span>{cap.mode === 'evento' ? 'Evento' : 'Turismo'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{cap.memories.length} recuerdos</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenCapsule(cap.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap ${
                            isDark
                              ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
                              : 'bg-stone-100 hover:bg-stone-200 text-stone-800'
                          }`}
                        >
                          Ver álbum
                        </button>
                        {capsules.length > 1 && (
                          <>
                            {isConfirmingDelete ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={deletingId === cap.id}
                                  onClick={() => handleConfirmDelete(cap.id)}
                                  className="px-2 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold whitespace-nowrap"
                                >
                                  Sí
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className={`px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                                    isDark
                                      ? 'bg-neutral-800 text-neutral-300'
                                      : 'bg-stone-200 text-stone-700'
                                  }`}
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(cap.id)}
                                title="Eliminar sitio"
                                className={`p-1.5 rounded-lg transition ${
                                  isDark
                                    ? 'text-neutral-400 hover:text-red-400 hover:bg-neutral-800'
                                    : 'text-stone-400 hover:text-red-600 hover:bg-stone-100'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* NFC Chip URL row + action buttons */}
                    <div
                      className={`rounded-lg p-3 flex flex-col gap-2.5 ${
                        isDark
                          ? 'bg-neutral-900 border border-neutral-800'
                          : 'bg-stone-50 border border-stone-200'
                      }`}
                    >
                      <div className="min-w-0 w-full space-y-1">
                        <div>
                          <span className={`text-[10px] font-semibold block ${mutedCls}`}>
                            Link para grabar en chip NFC
                          </span>
                          <code
                            className={`text-[11px] font-mono break-all select-all block leading-relaxed ${
                              isDark ? 'text-amber-300' : 'text-stone-900'
                            }`}
                          >
                            {nfcUrl}
                          </code>
                        </div>
                        <div>
                          <span className={`text-[10px] font-semibold block ${mutedCls}`}>
                            Link Guía Simple Pasaporte (sin subida de fotos)
                          </span>
                          <code
                            className={`text-[11px] font-mono break-all select-all block leading-relaxed ${
                              isDark ? 'text-teal-300' : 'text-teal-800'
                            }`}
                          >
                            {buildGuideUrl(cap.id)}
                          </code>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(nfcUrl, `nfc-${cap.id}`)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 min-h-[32px] whitespace-nowrap transition ${
                            copiedKey === `nfc-${cap.id}`
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-600 hover:bg-amber-500 text-white'
                          }`}
                        >
                          {copiedKey === `nfc-${cap.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar link NFC</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleWriteWebNfc(cap)}
                          disabled={nfcWritingId === cap.id}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 min-h-[32px] whitespace-nowrap ${
                            isDark
                              ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-100 border border-neutral-700'
                              : 'bg-white hover:bg-stone-100 text-stone-800 border border-stone-300'
                          }`}
                        >
                          <Radio
                            className={`w-3.5 h-3.5 ${
                              nfcWritingId === cap.id
                                ? 'text-amber-400'
                                : 'text-emerald-500'
                            }`}
                          />
                          <span>
                            {nfcWritingId === cap.id ? 'Acerca chip...' : 'Grabar NFC'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(ownerUrl, `owner-${cap.id}`)}
                          title="Copiar link directo de dueño (configurador sin sumar escaneos)"
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 min-h-[32px] whitespace-nowrap ${
                            copiedKey === `owner-${cap.id}`
                              ? 'bg-emerald-600 text-white'
                              : isDark
                              ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
                              : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-300'
                          }`}
                        >
                          {copiedKey === `owner-${cap.id}` ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Dueño copiado</span>
                            </>
                          ) : (
                            <>
                              <MapPin className="w-3 h-3" />
                              <span>Link dueño</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(buildGuideUrl(cap.id), `guide-${cap.id}`)}
                          title="Copiar link de la Guía Simple Pasaporte (sin subida de fotos)"
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 min-h-[32px] whitespace-nowrap ${
                            copiedKey === `guide-${cap.id}`
                              ? 'bg-emerald-600 text-white'
                              : isDark
                              ? 'bg-teal-950/70 hover:bg-teal-900/80 text-teal-200 border border-teal-700/60'
                              : 'bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300'
                          }`}
                        >
                          {copiedKey === `guide-${cap.id}` ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-300" />
                              <span>Guía copiada</span>
                            </>
                          ) : (
                            <>
                              <Compass className="w-3 h-3" />
                              <span>Guía Pasaporte</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(buildPortalUrl(cap.id), `portal-${cap.id}`)}
                          title="Copiar link directo del portal de visitantes y QR para el dueño"
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 min-h-[32px] whitespace-nowrap ${
                            copiedKey === `portal-${cap.id}`
                              ? 'bg-emerald-600 text-white'
                              : isDark
                              ? 'bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40'
                              : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          {copiedKey === `portal-${cap.id}` ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span>Portal copiado</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3 h-3" />
                              <span>Portal & QR</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleQrForSite(cap)}
                          title="Generar y descargar código QR de respaldo"
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 min-h-[32px] whitespace-nowrap ${
                            activeQrSite?.id === cap.id
                              ? 'bg-amber-600 text-white'
                              : isDark
                              ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700'
                              : 'bg-white hover:bg-stone-100 text-stone-800 border border-stone-300'
                          }`}
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>QR</span>
                        </button>

                        <a
                          href={nfcUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Probar link NFC en pestaña nueva"
                          className={`p-1.5 rounded-lg inline-flex items-center justify-center min-h-[32px] min-w-[32px] ${
                            isDark
                              ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
                              : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-300'
                          }`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
