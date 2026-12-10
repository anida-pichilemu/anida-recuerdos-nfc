import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  MessageCircle,
  Instagram,
  Copy,
  Check,
  Download,
  Share2,
  ExternalLink,
  QrCode,
  Film,
} from 'lucide-react';
import { MagnetCapsule, MemoryItem, StorySortMode } from '../types';

interface ShareStoryModalProps {
  capsule: MagnetCapsule;
  orderedMemories: MemoryItem[];
  sortMode: StorySortMode;
  onClose: () => void;
}

function sortLabel(mode: StorySortMode): string {
  switch (mode) {
    case 'chronological':
      return 'Cronología por día';
    case 'geographic':
      return 'Ruta geográfica';
    case 'fun':
      return 'Recorrido destacado';
    case 'custom':
      return 'Orden personalizado';
  }
}

async function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let drawX = x;
  let drawY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    drawX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    drawY = y - (drawH - h) / 2;
  }
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

export default function ShareStoryModal({
  capsule,
  orderedMemories,
  sortMode,
  onClose,
}: ShareStoryModalProps) {
  const [copiedType, setCopiedType] = useState<'wa' | 'ig' | 'tt' | 'qr' | null>(null);
  const [storyCardUrl, setStoryCardUrl] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [shareNote, setShareNote] = useState<string>('');

  const shareLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?lugar=${encodeURIComponent(
          capsule.id
        )}&orden=${encodeURIComponent(sortMode)}`
      : '';

  const timelineLines = orderedMemories
    .slice(0, 6)
    .map(
      (m, i) =>
        `${i + 1}. ${m.location} (${m.dayLabel || m.date}): ${m.caption}`
    )
    .join('\n');

  const whatsappText = [
    `*${capsule.title}* — ${capsule.locationName}`,
    `_${sortLabel(sortMode)}_`,
    '',
    timelineLines,
    orderedMemories.length > 6
      ? `...y ${orderedMemories.length - 6} recuerdos más.`
      : '',
    '',
    `Mira la historia completa y su mapa aquí:`,
    shareLink,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const igTag =
    capsule.locationName.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/g, '') || 'ANIDA';
  const instagramCaption = `${capsule.title} 📍 ${capsule.locationName}\n\n${orderedMemories
    .slice(0, 4)
    .map((m, i) => `${i + 1}. ${m.location} — ${m.caption}`)
    .join('\n')}\n\nHistoria creada en ANIDA Recuerdos ✨\n#${igTag} #ANIDARecuerdos #RecuerdosEnMapa`;

  const tiktokCaption = `Mi imán NFC de ${capsule.locationName} guarda toda esta ruta 📍✨\n${orderedMemories
    .slice(0, 3)
    .map((m, i) => `${i + 1}. ${m.location}: ${m.caption}`)
    .join('\n')}\n\nEscanea o entra al mapa: ${shareLink}\n#${igTag} #ANIDARecuerdos #ImanNFC #TurismoChile #TikTokTravel`;

  // Generate QR code PNG for this album link
  useEffect(() => {
    if (!shareLink) return;
    let cancelled = false;
    QRCode.toDataURL(shareLink, {
      width: 512,
      margin: 2,
      color: { dark: '#0c0a09', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [shareLink]);

  // Generate 1080x1920 (9:16) vertical card PNG for Instagram & TikTok
  useEffect(() => {
    let cancelled = false;
    const renderCard = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const grad = ctx.createLinearGradient(0, 0, 0, 1920);
      grad.addColorStop(0, '#141416');
      grad.addColorStop(1, '#09090b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1920);

      const logoImg = await loadCanvasImage('/assets/aistudio/Anida_Recuerdos_b0f50b4b.webp');
      if (logoImg) {
        const logoAspect = logoImg.width / logoImg.height;
        const logoH = 72;
        const logoW = logoH * logoAspect;
        ctx.drawImage(logoImg, 72, 70, logoW, logoH);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(
          `ANIDA RECUERDOS  ·  ${capsule.locationName.toUpperCase()}`,
          72,
          120
        );
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px sans-serif';
      ctx.fillText(capsule.title.slice(0, 28), 72, 195);

      ctx.fillStyle = '#a8a29e';
      ctx.font = '500 30px sans-serif';
      ctx.fillText(
        `${sortLabel(sortMode)} · ${orderedMemories.length} momentos`,
        72,
        255
      );

      const imageCandidates = orderedMemories
        .filter((m) => m.type === 'image')
        .slice(0, 4);
      const imgs = await Promise.all(
        imageCandidates.map((m) => loadCanvasImage(m.url))
      );
      if (cancelled) return;

      const slots = [
        { x: 72, y: 320, w: 590, h: 460 },
        { x: 686, y: 320, w: 322, h: 460 },
        { x: 72, y: 804, w: 456, h: 400 },
        { x: 552, y: 804, w: 456, h: 400 },
      ];

      slots.forEach((slot, idx) => {
        const img = imgs[idx];
        if (img) {
          drawCoverImage(ctx, img, slot.x, slot.y, slot.w, slot.h, 28);
        } else {
          ctx.fillStyle = '#27272a';
          ctx.beginPath();
          ctx.roundRect(slot.x, slot.y, slot.w, slot.h, 28);
          ctx.fill();
        }
      });

      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('CRONOLOGÍA DEL RECORRIDO', 72, 1290);

      let yCursor = 1355;
      orderedMemories.slice(0, 5).forEach((m, idx) => {
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(92, yCursor - 10, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(String(idx + 1), 85, yCursor - 2);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(`${m.location} · ${m.date}`.slice(0, 44), 132, yCursor - 4);

        ctx.fillStyle = '#d6d3d1';
        ctx.font = '400 25px sans-serif';
        ctx.fillText(m.caption.slice(0, 58), 132, yCursor + 32);

        yCursor += 96;
      });

      ctx.fillStyle = '#78716c';
      ctx.font = '500 24px sans-serif';
      ctx.fillText('anida-web · Álbum NFC de recuerdos', 72, 1850);

      try {
        setStoryCardUrl(canvas.toDataURL('image/png'));
      } catch {
        setStoryCardUrl('');
      }
    };
    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [capsule, orderedMemories, sortMode]);

  const handleCopy = async (text: string, type: 'wa' | 'ig' | 'tt' | 'qr') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2200);
    } catch {
      setShareNote('No se pudo copiar automáticamente; selecciona el texto manualmente.');
    }
  };

  const handleShareVerticalCard = async (channel: 'ig' | 'tt') => {
    setShareNote('');
    const caption = channel === 'tt' ? tiktokCaption : instagramCaption;
    const filename =
      channel === 'tt' ? `tiktok-${capsule.id}.png` : `story-${capsule.id}.png`;

    if (storyCardUrl && navigator.share) {
      try {
        const res = await fetch(storyCardUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: capsule.title,
            text: caption,
            files: [file],
          });
          return;
        }
      } catch {
        // Fallback to download + copy caption
      }
    }

    if (storyCardUrl) {
      const a = document.createElement('a');
      a.href = storyCardUrl;
      a.download = filename;
      a.click();
    }
    await handleCopy(caption, channel);
    setShareNote(
      channel === 'tt'
        ? 'Tarjeta vertical 9:16 descargada y descripción copiada. Súbela en TikTok usando modo Foto o Historia.'
        : 'Imagen Story descargada y texto copiado. Súbela directamente a tu Historia o Reel en Instagram.'
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white text-stone-900 rounded-3xl max-w-4xl w-full p-5 md:p-7 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/Anida_Recuerdos_b0f50b4b.webp"
              alt="ANIDA Recuerdos"
              className="h-10 w-auto object-contain shrink-0"
            />
            <div>
              <h3 className="text-lg md:text-xl font-extrabold text-stone-950">
                Compartir historia
              </h3>
              <p className="text-xs text-stone-500">
                Envía "{capsule.title}" en orden de{' '}
                <span className="font-semibold text-stone-800">
                  {sortLabel(sortMode).toLowerCase()}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* 1. WHATSAPP PANEL */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-3 bg-stone-50 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Comparte la cronología completa con tus amigos o familia y un enlace directo al mapa interactivo.
              </p>

              <pre className="bg-white border border-stone-200 rounded-xl p-3 text-[11px] text-stone-700 whitespace-pre-wrap font-sans max-h-36 overflow-y-auto leading-relaxed">
                {whatsappText}
              </pre>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 min-h-[42px] transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Abrir y enviar en WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>

              <button
                type="button"
                onClick={() => handleCopy(whatsappText, 'wa')}
                className="w-full py-2 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[38px]"
              >
                {copiedType === 'wa' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>¡Mensaje copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar texto y enlace</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 2. QR CODE PANEL */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-3 bg-stone-50 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                <QrCode className="w-4 h-4 text-amber-600" />
                <span>Código QR de respaldo</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Escanea con cualquier cámara si alguien no tiene NFC activado, o descárgalo para imprimir junto al imán.
              </p>

              <div className="flex items-center justify-center bg-white border border-stone-200 rounded-xl p-3">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR de ${capsule.title}`}
                    className="w-36 h-36 object-contain"
                  />
                ) : (
                  <div className="w-36 h-36 flex items-center justify-center text-xs text-stone-400">
                    Generando QR...
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`anida-qr-${capsule.id}.png`}
                  className="w-full py-2.5 px-4 rounded-xl bg-stone-950 hover:bg-stone-800 text-white text-xs font-bold flex items-center justify-center gap-2 min-h-[42px] transition"
                >
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>Descargar QR (PNG)</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => handleCopy(shareLink, 'qr')}
                className="w-full py-2 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[38px]"
              >
                {copiedType === 'qr' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>¡Enlace copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar enlace directo</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 3. INSTAGRAM PANEL */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-3 bg-stone-50 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                <Instagram className="w-4 h-4" />
                <span>Instagram Stories / Reels</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Tarjeta vertical (9:16) con el collage de fotos y ruta lista para subir a tu historia.
              </p>

              {storyCardUrl && (
                <div className="mx-auto w-28 aspect-[9/16] rounded-xl overflow-hidden border border-stone-300 shadow-sm bg-stone-950">
                  <img
                    src={storyCardUrl}
                    alt="Vista previa Story"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleShareVerticalCard('ig')}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 via-rose-600 to-purple-600 hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 min-h-[42px] transition"
              >
                <Share2 className="w-4 h-4" />
                <span>Compartir / Descargar Story</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                {storyCardUrl && (
                  <a
                    href={storyCardUrl}
                    download={`story-${capsule.id}.png`}
                    className="py-2 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Bajar PNG</span>
                  </a>
                )}
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>Ir a Instagram</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(instagramCaption, 'ig')}
                className="w-full py-1.5 px-3 rounded-xl text-stone-700 hover:bg-stone-200/70 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                {copiedType === 'ig' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>¡Descripción copiada!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar descripción y hashtags</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 4. TIKTOK PANEL */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-3 bg-stone-50 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-stone-950 font-bold text-sm">
                <Film className="w-4 h-4 text-cyan-600" />
                <span>TikTok</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Descarga la lámina vertical 9:16 y copia el texto viral para publicar tu imán NFC en TikTok.
              </p>

              <pre className="bg-white border border-stone-200 rounded-xl p-3 text-[11px] text-stone-700 whitespace-pre-wrap font-sans max-h-36 overflow-y-auto leading-relaxed">
                {tiktokCaption}
              </pre>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleShareVerticalCard('tt')}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-950 hover:bg-stone-800 text-white text-xs font-bold flex items-center justify-center gap-2 min-h-[42px] transition"
              >
                <Share2 className="w-4 h-4 text-cyan-400" />
                <span>Compartir / Descargar para TikTok</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(tiktokCaption, 'tt')}
                  className="py-2 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                >
                  {copiedType === 'tt' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar texto</span>
                    </>
                  )}
                </button>
                <a
                  href="https://www.tiktok.com/upload"
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Ir a TikTok</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {shareNote && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 text-center">
            {shareNote}
          </div>
        )}
      </div>
    </div>
  );
}
