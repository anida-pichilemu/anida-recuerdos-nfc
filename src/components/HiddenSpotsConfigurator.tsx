import React, { useState } from 'react';
import {
  Camera,
  Check,
  Clipboard,
  Clock,
  Compass,
  Edit3,
  Eye,
  Film,
  Image as ImageIcon,
  Link2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { HiddenSpot, MagnetCapsule } from '../types';
import { CoverPresetOption } from './NfcLinkCreator';
import { SpotLocationPickerMap } from './SpotLocationPickerMap';
import {
  browserReverseGeocodeSpot,
  deleteLocalSpot,
  fetchApiJson,
  upsertLocalSpot,
} from '../utils/apiFallback';

interface HiddenSpotsConfiguratorProps {
  capsules: MagnetCapsule[];
  hiddenSpots: HiddenSpot[];
  selectedCapsuleId: string;
  coverPresets: CoverPresetOption[];
  onChangeCapsuleId: (capsuleId: string) => void;
  onSpotSaved: (spot: HiddenSpot, isUpdate: boolean) => void;
  onSpotDeleted: (spotId: string) => void;
  onOptimizeImage: (file: File, cb: (dataUrl: string) => void) => void;
}

const CATEGORY_PRESETS = [
  {
    label: 'Mirador',
    category: 'Mirador secreto',
    bestTime: 'Atardecer (18:30 – 20:15)',
    photoTip: 'Aprovecha tomas horizontales con el horizonte despejado al ocaso.',
  },
  {
    label: 'Playa / Caleta',
    category: 'Caleta tradicional',
    bestTime: 'Mañana o atardecer',
    photoTip: 'Captura la espuma del mar contrastando con rocas o botes.',
  },
  {
    label: 'Bosque / Sendero',
    category: 'Bosque y senderos',
    bestTime: 'Media tarde (16:00 – 18:00)',
    photoTip: 'Encuadra en vertical siguiendo la fuga natural de los árboles.',
  },
  {
    label: 'Patrimonio',
    category: 'Patrimonio histórico',
    bestTime: 'Luz suave de media mañana',
    photoTip: 'Destaca detalles arquitectónicos, madera, tejas o adobe.',
  },
  {
    label: 'Humedal',
    category: 'Avifauna y espejos de agua',
    bestTime: 'Amanecer (07:30 – 09:30)',
    photoTip: 'Busca reflejos en el agua quieta a primera hora del día.',
  },
  {
    label: 'Artesanía',
    category: 'Tradición y artesanía',
    bestTime: 'Todo el día',
    photoTip: 'Primer plano a texturas, piezas y taller local.',
  },
];

export default function HiddenSpotsConfigurator({
  capsules,
  hiddenSpots,
  selectedCapsuleId,
  coverPresets,
  onChangeCapsuleId,
  onSpotSaved,
  onSpotDeleted,
  onOptimizeImage,
}: HiddenSpotsConfiguratorProps) {
  const activeCapsule =
    capsules.find((c) => c.id === selectedCapsuleId) || capsules[0] || null;
  const centerLat = activeCapsule?.infographic?.latitude || -34.39;
  const centerLng = activeCapsule?.infographic?.longitude || -72.01;
  const sectorSpots = hiddenSpots.filter((s) => s.capsuleId === selectedCapsuleId);
  const sectorMemoriesWithGps = (activeCapsule?.memories || []).filter(
    (m) => m.gps && Number.isFinite(m.gps.lat) && Number.isFinite(m.gps.lng)
  );

  const [editingSpotId, setEditingSpotId] = useState<string | null>(null);
  const [spotName, setSpotName] = useState<string>('');
  const [spotCategory, setSpotCategory] = useState<string>('Mirador secreto');
  const [spotDescription, setSpotDescription] = useState<string>('');
  const [spotPhotoTip, setSpotPhotoTip] = useState<string>('');
  const [spotBestTime, setSpotBestTime] = useState<string>('Atardecer');
  const [spotLat, setSpotLat] = useState<string>(String(centerLat.toFixed(5)));
  const [spotLng, setSpotLng] = useState<string>(String(centerLng.toFixed(5)));
  const [spotImageUrl, setSpotImageUrl] = useState<string>(
    activeCapsule?.coverImage || coverPresets[0]?.url || ''
  );
  const [spotTiktokUrl, setSpotTiktokUrl] = useState<string>('');

  const [isDetecting, setIsDetecting] = useState<boolean>(false);
  const [detectedBanner, setDetectedBanner] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [showCardPreview, setShowCardPreview] = useState<boolean>(true);
  const [imageFeedback, setImageFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [isDragOverImage, setIsDragOverImage] = useState<boolean>(false);
  const [imagePreviewError, setImagePreviewError] = useState<boolean>(false);
  const pasteZoneRef = React.useRef<HTMLDivElement | null>(null);

  const parsedLat = parseFloat(spotLat);
  const parsedLng = parseFloat(spotLng);

  const handleSectorChange = (nextId: string) => {
    onChangeCapsuleId(nextId);
    const nextCap = capsules.find((c) => c.id === nextId);
    setEditingSpotId(null);
    setSpotName('');
    setSpotDescription('');
    setSpotPhotoTip('');
    setDetectedBanner('');
    setStatusMessage('');
    setImageFeedback(null);
    setImagePreviewError(false);
    setSpotLat(String((nextCap?.infographic?.latitude || -34.39).toFixed(5)));
    setSpotLng(String((nextCap?.infographic?.longitude || -72.01).toFixed(5)));
    setSpotImageUrl(nextCap?.coverImage || '');
    setSpotTiktokUrl('');
  };

  const resetDraft = () => {
    setEditingSpotId(null);
    setSpotName('');
    setSpotCategory('Mirador secreto');
    setSpotDescription('');
    setSpotPhotoTip('');
    setSpotBestTime('Atardecer');
    setSpotLat(String(centerLat.toFixed(5)));
    setSpotLng(String(centerLng.toFixed(5)));
    setSpotImageUrl(activeCapsule?.coverImage || coverPresets[0]?.url || '');
    setSpotTiktokUrl('');
    setDetectedBanner('');
    setStatusMessage('');
    setImageFeedback(null);
    setImagePreviewError(false);
  };

  const applyImageFile = (file: File, successText: string) => {
    setImageFeedback(null);
    onOptimizeImage(file, (optimizedUrl) => {
      setSpotImageUrl(optimizedUrl);
      setImagePreviewError(false);
      setImageFeedback({ type: 'ok', text: successText });
    });
  };

  const applyImageUrlInput = (raw: string, feedbackText?: string) => {
    const trimmed = raw.trim();
    setSpotImageUrl(raw);
    setImagePreviewError(false);
    if (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('data:image/') ||
      trimmed.startsWith('/')
    ) {
      if (feedbackText) {
        setImageFeedback({ type: 'ok', text: feedbackText });
      }
    }
  };

  const handlePasteImageEvent = (
    e: React.ClipboardEvent,
    allowTextUrl: boolean
  ): boolean => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find((item) => item.type.startsWith('image/'));
    if (imageItem) {
      const blob = imageItem.getAsFile();
      if (blob) {
        e.preventDefault();
        const file = new File([blob], 'imagen-pegada.png', {
          type: blob.type || 'image/png',
        });
        applyImageFile(file, 'Imagen pegada desde el portapapeles.');
        return true;
      }
    }

    const files = Array.from(e.clipboardData?.files || []);
    const imageFile = files.find((f) => f.type.startsWith('image/'));
    if (imageFile) {
      e.preventDefault();
      applyImageFile(imageFile, 'Imagen pegada desde el portapapeles.');
      return true;
    }

    if (allowTextUrl) {
      const pastedText = e.clipboardData?.getData('text/plain')?.trim() || '';
      if (
        pastedText.startsWith('http://') ||
        pastedText.startsWith('https://') ||
        pastedText.startsWith('data:image/')
      ) {
        e.preventDefault();
        applyImageUrlInput(pastedText, 'Enlace de imagen pegado.');
        return true;
      }
      if (pastedText) {
        e.preventDefault();
        setImageFeedback({
          type: 'err',
          text: 'El portapapeles tiene texto, no una imagen. Usa "Copiar imagen" o pega una URL válida.',
        });
      }
    }
    return false;
  };

  const handlePasteButtonClick = async () => {
    setImageFeedback(null);
    if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
      try {
        const clipItems = await navigator.clipboard.read();
        for (const item of clipItems) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            const file = new File([blob], 'imagen-pegada.png', { type: imgType });
            applyImageFile(file, 'Imagen pegada desde el portapapeles.');
            return;
          }
        }
        for (const item of clipItems) {
          if (item.types.includes('text/plain')) {
            const textBlob = await item.getType('text/plain');
            const text = (await textBlob.text()).trim();
            if (
              text.startsWith('http://') ||
              text.startsWith('https://') ||
              text.startsWith('data:image/')
            ) {
              applyImageUrlInput(text, 'Enlace de imagen pegado desde el portapapeles.');
              return;
            }
          }
        }
        setImageFeedback({
          type: 'err',
          text: 'No se detectó una imagen en tu portapapeles. Copia una imagen e inténtalo de nuevo.',
        });
        return;
      } catch {
        // Fallback to keyboard paste focus inside drop/paste zone
      }
    }

    pasteZoneRef.current?.focus();
    setImageFeedback({
      type: 'ok',
      text: 'Haz clic en el recuadro punteado y presiona Ctrl+V (o ⌘V en Mac) para pegar tu imagen.',
    });
  };

  const handleDropImage = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverImage(false);
    const files = Array.from(e.dataTransfer?.files || []);
    const imageFile = files.find((f) => f.type.startsWith('image/'));
    if (imageFile) {
      applyImageFile(imageFile, 'Imagen cargada al soltar el archivo.');
      return;
    }
    const uri =
      e.dataTransfer?.getData('text/uri-list') ||
      e.dataTransfer?.getData('text/plain') ||
      '';
    const cleanUri = uri.trim();
    if (
      cleanUri.startsWith('http://') ||
      cleanUri.startsWith('https://') ||
      cleanUri.startsWith('data:image/')
    ) {
      applyImageUrlInput(cleanUri, 'Imagen cargada desde el enlace arrastrado.');
    }
  };

  const handlePickMapPoint = async (lat: number, lng: number) => {
    setSpotLat(String(lat.toFixed(6)));
    setSpotLng(String(lng.toFixed(6)));
    setStatusMessage('');

    // If creating a new spot, auto-fill context from map
    if (!editingSpotId) {
      setIsDetecting(true);
      setDetectedBanner('');
      try {
        let data = await fetchApiJson<{
          name?: string;
          category?: string;
          description?: string;
          photoTip?: string;
          bestTime?: string;
        }>(
          `/api/geocode/spot-lookup?lat=${lat}&lng=${lng}&capsuleId=${encodeURIComponent(
            selectedCapsuleId
          )}`
        );

        if (!data?.name) {
          data = await browserReverseGeocodeSpot(
            lat,
            lng,
            activeCapsule?.locationName || 'este sector',
            activeCapsule?.memories || []
          );
        }

        if (data?.name) {
          setSpotName(data.name);
          if (data.category) setSpotCategory(data.category);
          if (data.description) setSpotDescription(data.description);
          if (data.photoTip) setSpotPhotoTip(data.photoTip);
          if (data.bestTime) setSpotBestTime(data.bestTime);
          setDetectedBanner(
            `Detectado en el mapa: "${data.name}" (${data.category})`
          );
        }
      } catch {
        // silent fallback: coordinates are still updated
      } finally {
        setIsDetecting(false);
      }
    } else {
      setDetectedBanner(
        `Nueva ubicación marcada (${lat.toFixed(5)}, ${lng.toFixed(5)}). Presiona "Actualizar rincón" o "Guardar como nuevo".`
      );
    }
  };

  const handleSelectExistingSpot = (sp: HiddenSpot) => {
    setEditingSpotId(sp.id);
    setSpotName(sp.name);
    setSpotCategory(sp.category);
    setSpotDescription(sp.description);
    setSpotPhotoTip(sp.photoTip);
    setSpotBestTime(sp.bestTime || '');
    setSpotLat(String(sp.gps.lat.toFixed(6)));
    setSpotLng(String(sp.gps.lng.toFixed(6)));
    setSpotImageUrl(sp.imageUrl);
    setSpotTiktokUrl(sp.tiktokUrl || '');
    setImagePreviewError(false);
    setImageFeedback(null);
    setDetectedBanner(`Editando "${sp.name}". Arrastra el pin en el mapa para reubicarlo.`);
    setStatusMessage('');
  };

  const handleImportFromMemory = (memId: string) => {
    const mem = sectorMemoriesWithGps.find((m) => m.id === memId);
    if (!mem || !mem.gps) return;
    setEditingSpotId(null);
    setSpotName(mem.location || `Rincón en ${activeCapsule?.locationName || 'sector'}`);
    setSpotDescription(mem.caption);
    setSpotLat(String(mem.gps.lat.toFixed(6)));
    setSpotLng(String(mem.gps.lng.toFixed(6)));
    if (mem.type === 'image' && mem.url) {
      setSpotImageUrl(mem.url);
    }
    setDetectedBanner(`Ubicación y foto importadas desde "${mem.location}".`);
  };

  const handleApplyCategoryPreset = (preset: (typeof CATEGORY_PRESETS)[number]) => {
    setSpotCategory(preset.category);
    if (!spotBestTime.trim() || CATEGORY_PRESETS.some((p) => p.bestTime === spotBestTime) || spotBestTime === 'Atardecer') {
      setSpotBestTime(preset.bestTime);
    }
    if (!spotPhotoTip.trim() || CATEGORY_PRESETS.some((p) => p.photoTip === spotPhotoTip)) {
      setSpotPhotoTip(preset.photoTip);
    }
  };

  const saveSpotRecord = async (forceAsNew: boolean) => {
    if (!spotName.trim() || !selectedCapsuleId) return;
    setIsSaving(true);
    setStatusMessage('');

    const isUpdate = Boolean(editingSpotId) && !forceAsNew;
    const spotId = isUpdate && editingSpotId ? editingSpotId : `spot-${Date.now()}`;

    const spotRecord: HiddenSpot = {
      id: spotId,
      capsuleId: selectedCapsuleId,
      name: spotName.trim(),
      category: spotCategory.trim() || 'Rincón oculto',
      description:
        spotDescription.trim() ||
        `Lugar poco concurrido recomendado en ${
          activeCapsule?.locationName || 'el sector'
        }.`,
      photoTip: spotPhotoTip.trim(),
      bestTime: spotBestTime.trim(),
      imageUrl: spotImageUrl || activeCapsule?.coverImage || coverPresets[0]?.url || '',
      tiktokUrl: spotTiktokUrl.trim() || undefined,
      gps: {
        lat: Number.isFinite(parsedLat) ? parsedLat : centerLat,
        lng: Number.isFinite(parsedLng) ? parsedLng : centerLng,
      },
    };

    try {
      const apiData = await fetchApiJson<{ spot?: HiddenSpot }>('/api/hidden-spots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(spotRecord),
      });

      const savedSpot = apiData?.spot || spotRecord;
      upsertLocalSpot(savedSpot);
      onSpotSaved(savedSpot, isUpdate);
      resetDraft();
      setStatusMessage(
        isUpdate
          ? `Rincón "${savedSpot.name}" actualizado.`
          : `Rincón "${savedSpot.name}" guardado en la guía.`
      );
    } catch {
      upsertLocalSpot(spotRecord);
      onSpotSaved(spotRecord, isUpdate);
      resetDraft();
      setStatusMessage(
        isUpdate
          ? `Rincón "${spotRecord.name}" actualizado en este navegador.`
          : `Rincón "${spotRecord.name}" guardado en este navegador.`
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSpotRecord(false);
  };

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleDelete = async (spotId: string, spotLabel?: string) => {
    setStatusMessage('');
    try {
      await fetchApiJson<{ success?: boolean }>(
        `/api/hidden-spots/${encodeURIComponent(spotId)}`,
        { method: 'DELETE' }
      );
    } catch {
      // fallback to local storage deletion
    }
    deleteLocalSpot(spotId);
    onSpotDeleted(spotId);
    setConfirmDeleteId(null);
    if (editingSpotId === spotId) {
      resetDraft();
    }
    setStatusMessage(
      spotLabel ? `Rincón "${spotLabel}" eliminado.` : 'Rincón eliminado.'
    );
  };

  return (
    <div
      className="space-y-4 text-xs text-stone-100"
      onPaste={(e) => {
        const target = e.target as HTMLElement | null;
        const isTypingField =
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') &&
          target.getAttribute('data-image-url-input') !== 'true';
        if (isTypingField) {
          // Only hijack paste inside text fields if the clipboard actually carries an image bitmap
          const hasImage = Array.from(e.clipboardData?.items || []).some((it) =>
            it.type.startsWith('image/')
          );
          if (!hasImage) return;
        }
        handlePasteImageEvent(e, target?.getAttribute('data-image-url-input') === 'true');
      }}
    >
      {/* Top Sector Bar & Quick Utilities */}
      <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Compass className="w-4 h-4 text-teal-400" />
            <span>Configurador Visual de Rincones Ocultos</span>
          </h2>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Marca directamente en el mapa satelital o buscador, ajusta la ficha visual y guarda en la guía turística.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCapsuleId}
            onChange={(e) => handleSectorChange(e.target.value)}
            className="bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white min-h-[38px]"
          >
            {capsules.map((c) => (
              <option key={c.id} value={c.id}>
                {c.locationName} ({c.code})
              </option>
            ))}
          </select>

          {sectorMemoriesWithGps.length > 0 && (
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) handleImportFromMemory(e.target.value);
              }}
              className="bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-2 text-xs text-amber-300 min-h-[38px]"
            >
              <option value="">Usar foto del álbum...</option>
              {sectorMemoriesWithGps.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.location} ({m.date})
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setShowCardPreview((v) => !v)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap border ${
              showCardPreview
                ? 'bg-teal-950/70 border-teal-700 text-teal-200'
                : 'bg-neutral-800 border-neutral-700 text-neutral-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Vista previa</span>
          </button>
        </div>
      </div>

      {/* Main Split: LEFT Interactive Map + Card Preview | RIGHT Form + Saved Spots */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN (7 cols): Interactive Visual Map + Live Tourist Preview */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5">
            <SpotLocationPickerMap
              capsuleId={selectedCapsuleId}
              locationName={activeCapsule?.locationName || 'Sector'}
              centerLat={centerLat}
              centerLng={centerLng}
              selectedLat={parsedLat}
              selectedLng={parsedLng}
              selectedName={spotName || 'Nuevo rincón marcado'}
              selectedCategory={spotCategory}
              editingSpotId={editingSpotId}
              existingSpots={sectorSpots}
              sectorMemories={activeCapsule?.memories || []}
              onPickLocation={handlePickMapPoint}
              onSelectExistingSpot={handleSelectExistingSpot}
              isDetecting={isDetecting}
            />
          </div>

          {/* Live Tourist Card Preview */}
          {showCardPreview && (
            <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-neutral-300">
                  Vista previa en la mini guía del visitante
                </span>
                <span className="text-[11px] font-mono tabular-nums text-neutral-400">
                  {Number.isFinite(parsedLat) && Number.isFinite(parsedLng)
                    ? `${parsedLat.toFixed(4)}, ${parsedLng.toFixed(4)}`
                    : ''}
                </span>
              </div>

              <div className="bg-white text-stone-900 rounded-xl overflow-hidden border border-stone-200 grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 relative aspect-[16/10] sm:aspect-auto bg-stone-900 min-h-[130px]">
                  {spotImageUrl && !imagePreviewError ? (
                    <img
                      src={spotImageUrl}
                      alt={spotName || 'Vista previa'}
                      referrerPolicy="no-referrer"
                      onError={() => {
                        setImagePreviewError(true);
                        setImageFeedback({
                          type: 'err',
                          text: 'No se pudo cargar esa URL. Prueba copiar la imagen (Ctrl+V) o subir un archivo.',
                        });
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 p-3 text-center gap-1">
                      <ImageIcon className="w-6 h-6" />
                      {imagePreviewError && (
                        <span className="text-[10px] text-amber-300">
                          Imagen no disponible desde esa URL
                        </span>
                      )}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3 text-white">
                    <span className="text-[10px] font-semibold text-teal-300">
                      {spotCategory || 'Rincón oculto'}
                    </span>
                    <p className="text-sm font-extrabold leading-tight line-clamp-2">
                      {spotName.trim() || 'Haz clic en el mapa para nombrar este rincón'}
                    </p>
                  </div>
                </div>

                <div className="sm:col-span-7 p-3.5 flex flex-col justify-between gap-2 text-xs">
                  <p className="text-stone-700 leading-relaxed line-clamp-3">
                    {spotDescription.trim() ||
                      'Al marcar un punto en el mapa se sugerirá automáticamente el nombre, descripción y tip fotográfico.'}
                  </p>
                  <div className="space-y-1.5">
                    {spotPhotoTip && (
                      <div className="bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1.5 text-[11px] text-stone-800 flex items-start gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{spotPhotoTip}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-500">
                      {spotBestTime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {spotBestTime}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <MapPin className="w-3 h-3" />
                        {Number.isFinite(parsedLat) ? parsedLat.toFixed(3) : '--'},{' '}
                        {Number.isFinite(parsedLng) ? parsedLng.toFixed(3) : '--'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (5 cols): Create/Edit Form + Visual Saved Spots */}
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={handleSave}
            className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                {editingSpotId ? (
                  <>
                    <Edit3 className="w-3.5 h-3.5 text-teal-400" />
                    <span>Editando rincón existente</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5 text-amber-400" />
                    <span>Ficha del rincón marcado</span>
                  </>
                )}
              </h3>
              {editingSpotId && (
                <button
                  type="button"
                  onClick={() => setEditingSpotId(null)}
                  className="px-2.5 py-1 rounded-md bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-[11px] font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1"
                  title="Cambiar a modo crear rincón nuevo conservando los datos actuales"
                >
                  <Plus className="w-3 h-3" />
                  <span>Guardar como nuevo</span>
                </button>
              )}
            </div>

            {detectedBanner && (
              <div className="p-2.5 rounded-lg bg-amber-950/50 border border-amber-700/60 text-[11px] text-amber-200 flex items-start justify-between gap-2">
                <span className="leading-snug flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{detectedBanner}</span>
                </span>
              </div>
            )}

            {/* 1-Click Category Presets */}
            <div className="space-y-1">
              <span className="block text-[11px] font-semibold text-neutral-300">
                Tipo rápido de rincón
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_PRESETS.map((preset) => {
                  const active = spotCategory === preset.category;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleApplyCategoryPreset(preset)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition whitespace-nowrap ${
                        active
                          ? 'bg-teal-600 text-white'
                          : 'bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-white hover:border-neutral-500'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                  Nombre del rincón
                </label>
                <input
                  type="text"
                  value={spotName}
                  onChange={(e) => setSpotName(e.target.value)}
                  placeholder="Marca el mapa o escribe..."
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-2 text-xs text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                  Categoría
                </label>
                <input
                  type="text"
                  value={spotCategory}
                  onChange={(e) => setSpotCategory(e.target.value)}
                  placeholder="Mirador, Caleta..."
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                Por qué ir (relato breve)
              </label>
              <textarea
                rows={2}
                value={spotDescription}
                onChange={(e) => setSpotDescription(e.target.value)}
                placeholder="Qué hace especial este rincón poco conocido..."
                className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                  Tip fotográfico
                </label>
                <input
                  type="text"
                  value={spotPhotoTip}
                  onChange={(e) => setSpotPhotoTip(e.target.value)}
                  placeholder="Ej. Vertical al atardecer"
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                  Mejor hora
                </label>
                <input
                  type="text"
                  value={spotBestTime}
                  onChange={(e) => setSpotBestTime(e.target.value)}
                  placeholder="Atardecer"
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                Video de TikTok del rincón (opcional)
              </label>
              <div className="relative flex items-center">
                <Film className="w-3.5 h-3.5 text-cyan-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="url"
                  value={spotTiktokUrl}
                  onChange={(e) => setSpotTiktokUrl(e.target.value)}
                  placeholder="https://www.tiktok.com/@usuario/video/..."
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            {/* Visual Photo Strip, Paste & Own Upload */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-neutral-300">
                  Foto del rincón
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePasteButtonClick}
                    className="px-2.5 py-1 rounded-md bg-teal-900/60 hover:bg-teal-800/80 border border-teal-700/70 text-teal-100 cursor-pointer inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap transition"
                    title="Pegar imagen copiada del portapapeles"
                  >
                    <Clipboard className="w-3 h-3" />
                    <span>Pegar imagen</span>
                  </button>
                  <label className="px-2.5 py-1 rounded-md bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 cursor-pointer inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap transition">
                    <Upload className="w-3 h-3" />
                    <span>Subir propia</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          applyImageFile(f, 'Imagen propia cargada.');
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Direct Paste (Ctrl+V) or Drag & Drop Box */}
              <div
                ref={pasteZoneRef}
                tabIndex={0}
                onPaste={(e) => {
                  e.stopPropagation();
                  handlePasteImageEvent(e, true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOverImage(true);
                }}
                onDragLeave={() => setIsDragOverImage(false)}
                onDrop={handleDropImage}
                className={`rounded-lg border border-dashed px-3 py-2 flex items-center gap-2.5 cursor-pointer outline-none transition focus:border-teal-400 focus:bg-teal-950/25 ${
                  isDragOverImage
                    ? 'border-amber-400 bg-amber-950/30'
                    : 'border-neutral-700 bg-neutral-900/70 hover:border-neutral-500'
                }`}
              >
                <div className="w-10 h-8 rounded bg-neutral-800 overflow-hidden shrink-0 flex items-center justify-center border border-neutral-700">
                  {spotImageUrl && !imagePreviewError ? (
                    <img
                      src={spotImageUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-neutral-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-neutral-200 leading-tight">
                    Haz clic aquí y pega (<span className="font-mono text-amber-300">Ctrl+V</span> / <span className="font-mono text-amber-300">⌘V</span>) o arrastra una foto
                  </p>
                  <p className="text-[10px] text-neutral-400 truncate">
                    Acepta capturas, imágenes copiadas de la web o archivos propios
                  </p>
                </div>
              </div>

              {/* Image URL Paste Input */}
              <div className="relative flex items-center">
                <Link2 className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  data-image-url-input="true"
                  value={spotImageUrl.startsWith('data:') ? '' : spotImageUrl}
                  onChange={(e) => applyImageUrlInput(e.target.value)}
                  placeholder={
                    spotImageUrl.startsWith('data:')
                      ? 'Imagen propia o pegada lista (escribe URL si prefieres reemplazarla)'
                      : 'O pega aquí la URL de una imagen (https://...)'
                  }
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] text-white placeholder:text-neutral-500"
                />
              </div>

              {imageFeedback && (
                <p
                  className={`text-[11px] font-medium ${
                    imageFeedback.type === 'ok' ? 'text-teal-300' : 'text-amber-300'
                  }`}
                >
                  {imageFeedback.text}
                </p>
              )}

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {coverPresets.slice(0, 7).map((opt) => {
                  const selected = spotImageUrl === opt.url;
                  return (
                    <button
                      key={opt.url}
                      type="button"
                      onClick={() => {
                        setSpotImageUrl(opt.url);
                        setImagePreviewError(false);
                        setImageFeedback(null);
                      }}
                      title={opt.label}
                      className={`relative w-14 h-10 rounded-lg overflow-hidden shrink-0 border-2 transition ${
                        selected
                          ? 'border-amber-500 opacity-100'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={opt.url}
                        alt={opt.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={!spotName.trim() || isSaving}
                className="flex-1 py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs disabled:opacity-50 transition flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {isSaving
                    ? 'Guardando...'
                    : editingSpotId
                    ? 'Actualizar rincón'
                    : 'Guardar rincón sugerido'}
                </span>
              </button>

              {editingSpotId && (
                <>
                  <button
                    type="button"
                    disabled={!spotName.trim() || isSaving}
                    onClick={() => saveSpotRecord(true)}
                    className="py-2.5 px-3.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs disabled:opacity-50 transition inline-flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap"
                    title="Guardar estos datos como un nuevo rincón independiente sin sobrescribir el existente"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Guardar como nuevo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(editingSpotId, spotName)}
                    className="py-2.5 px-3.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white font-bold text-xs transition inline-flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap"
                    title="Eliminar este rincón del mapa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                </>
              )}
            </div>

            {statusMessage && (
              <p className="text-[11px] text-emerald-400 font-medium">
                {statusMessage}
              </p>
            )}
          </form>

          {/* Visual Thumbnail List of Existing Spots (click to focus & edit) */}
          <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-neutral-200">
                Rincones en {activeCapsule?.locationName} ({sectorSpots.length})
              </p>
              <span className="text-[11px] text-neutral-400">
                Clic para editar o eliminar
              </span>
            </div>

            {sectorSpots.length === 0 ? (
              <p className="text-[11px] text-neutral-500 py-2">
                Aún no hay rincones configurados aquí. Haz clic en el mapa satelital para crear el primero.
              </p>
            ) : (
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                {sectorSpots.map((sp) => {
                  const isEditingThis = editingSpotId === sp.id;
                  const isConfirming = confirmDeleteId === sp.id;
                  return (
                    <div
                      key={sp.id}
                      className={`flex items-center justify-between gap-2.5 p-2 rounded-lg border transition ${
                        isEditingThis
                          ? 'bg-teal-950/40 border-teal-600'
                          : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectExistingSpot(sp)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="w-11 h-9 rounded-md overflow-hidden bg-stone-800 shrink-0">
                          <img
                            src={sp.imageUrl}
                            alt={sp.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {sp.name}
                          </p>
                          <p className="text-[11px] text-teal-300 truncate font-mono tabular-nums">
                            {sp.category} · {sp.gps.lat.toFixed(3)}, {sp.gps.lng.toFixed(3)}
                          </p>
                        </div>
                      </button>

                      {isConfirming ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDelete(sp.id, sp.name)}
                            className="px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold whitespace-nowrap"
                          >
                            Sí
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-medium whitespace-nowrap"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(sp.id)}
                          className="px-2 py-1.5 rounded-md bg-neutral-800/80 hover:bg-red-600/20 text-neutral-300 hover:text-red-400 shrink-0 inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap"
                          title="Eliminar rincón"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
