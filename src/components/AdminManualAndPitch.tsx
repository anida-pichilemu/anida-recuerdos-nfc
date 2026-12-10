import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  Code2,
  Compass,
  Copy,
  Cpu,
  Database,
  Download,
  FileArchive,
  Globe2,
  Loader2,
  MapPin,
  QrCode,
  Server,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  DOCS_VERSION,
  OPERATIONS_MANUAL,
  PITCH_TEXT_CORFO,
  TECHNICAL_MANUAL,
  USER_MANUAL,
} from '../data/documentationContent';

interface AdminManualAndPitchProps {
  theme?: 'dark' | 'light';
}

export default function AdminManualAndPitch({
  theme = 'dark',
}: AdminManualAndPitchProps) {
  const isDark = theme === 'dark';
  const [activeSection, setActiveSection] = useState<
    'pitch' | 'user' | 'technical' | 'operations'
  >('pitch');
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2500);
    } catch {
      // ignore
    }
  };

  const handleDownloadMarkdown = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSourceZip = async () => {
    setIsDownloadingZip(true);
    try {
      const res = await fetch('/api/export-source-zip');
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'anida-recuerdos-source.zip';
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch {
      // ignore
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const cardCls = isDark
    ? 'bg-neutral-950/70 border border-neutral-800 rounded-xl'
    : 'bg-white border border-stone-200 rounded-2xl';
  const textMain = isDark ? 'text-white' : 'text-stone-950';
  const textMuted = isDark ? 'text-neutral-400' : 'text-stone-600';

  const tabBtnCls = (isActive: boolean) =>
    `px-3 py-1.5 rounded-lg font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer ${
      isActive
        ? 'bg-amber-600 text-white'
        : isDark
        ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
    }`;

  return (
    <div className="space-y-4 text-xs animate-fadeIn">
      {/* Top Bar with Navigation Tabs + Full ZIP Export */}
      <div className={`${cardCls} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 p-1 rounded-xl border border-white/10 shrink-0">
              <img
                src="/assets/aistudio/Anida_Recuerdos_b0f50b4b.webp"
                alt="ANIDA Recuerdos"
                className="h-9 w-auto object-contain brightness-110"
              />
            </div>
            <div>
              <h2 className={`text-sm font-bold flex items-center gap-2 ${textMain}`}>
                <Briefcase className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Dossier CORFO, Manuales (Uso / Front & Back) & Guía Operacional</span>
              </h2>
              <p className={`text-[11px] mt-0.5 ${textMuted}`}>
                Documentación viva sincronizada con la última versión del código ({DOCS_VERSION}) y empaquetada automáticamente en el ZIP fuente.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadSourceZip}
            disabled={isDownloadingZip}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {isDownloadingZip ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileArchive className="w-3.5 h-3.5" />
            )}
            <span>
              {isDownloadingZip
                ? 'Generando ZIP...'
                : 'Descargar ZIP (Código + Manuales)'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <button
            type="button"
            onClick={() => setActiveSection('pitch')}
            className={tabBtnCls(activeSection === 'pitch')}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Pitch CORFO / Municipios</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('user')}
            className={tabBtnCls(activeSection === 'user')}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Manual de Uso</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('technical')}
            className={tabBtnCls(activeSection === 'technical')}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Manual Técnico (Front & Back)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('operations')}
            className={tabBtnCls(activeSection === 'operations')}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Guía Operacional Paso a Paso</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: PITCH CORFO & MUNICIPIOS */}
      {activeSection === 'pitch' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div>
              <span className="font-bold text-sm block text-amber-500">
                Propuesta de Valor & Presentación para Organismos Públicos
              </span>
              <p className={`text-[11px] ${textMuted}`}>
                Actualizado con Guía Pasaporte QR, Mini Sitios comerciales, mapa de elección libre y analítica segmentada de visitantes.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(PITCH_TEXT_CORFO, 'pitch')}
                className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'pitch' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'pitch' ? '¡Pitch Copiado!' : 'Copiar Pitch'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMarkdown('ANIDA_PITCH_CORFO_MUNICIPIOS.md', PITCH_TEXT_CORFO)}
                className={`px-3 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  isDark ? 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700' : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar .md</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className={`${cardCls} p-4 space-y-2 border-l-4 border-l-amber-500`}>
              <div className="flex items-center gap-2 text-amber-500 font-bold">
                <Globe2 className="w-4 h-4" />
                <span>1. El Problema Detectado</span>
              </div>
              <p className={`text-[11px] leading-relaxed ${textMuted}`}>
                Los souvenirs tradicionales son pasivos y los comercios rurales carecen de visibilidad en terreno. Además, los municipios no tienen datos reales de procedencia ni del recorrido de quienes visitan la comuna.
              </p>
            </div>

            <div className={`${cardCls} p-4 space-y-2 border-l-4 border-l-emerald-500`}>
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <Cpu className="w-4 h-4" />
                <span>2. Doble Puerta Phygital (NFC + QR)</span>
              </div>
              <p className={`text-[11px] leading-relaxed ${textMuted}`}>
                Imán NFC con álbum vivo (fotos/videos EXIF) sumado a una Guía Pasaporte QR con mapa interactivo, elección libre de paradas y Mini Sitios con beneficios locales.
              </p>
            </div>

            <div className={`${cardCls} p-4 space-y-2 border-l-4 border-l-teal-500`}>
              <div className="flex items-center gap-2 text-teal-400 font-bold">
                <TrendingUp className="w-4 h-4" />
                <span>3. Observatorio Segmentado</span>
              </div>
              <p className={`text-[11px] leading-relaxed ${textMuted}`}>
                Mide en tiempo real escaneos, check-ins QR en locales, ciudades de origen y diferencia visitantes gratuitos de Guía frente a compradores de Álbum NFC.
              </p>
            </div>
          </div>

          <div className={`${cardCls} p-5 space-y-4 leading-relaxed font-sans`}>
            <div className={`border-b pb-3 ${isDark ? 'border-neutral-800' : 'border-stone-200'}`}>
              <h3 className="text-base font-bold text-amber-500">
                Dossier Ejecutivo del Proyecto
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Documento de referencia para memorias de postulación CORFO y presentación a consejos municipales.
              </p>
            </div>
            <pre className={`whitespace-pre-wrap font-sans text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-stone-800'}`}>
              {PITCH_TEXT_CORFO}
            </pre>
          </div>
        </div>
      )}

      {/* SECTION 2: USER MANUAL */}
      {activeSection === 'user' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div>
              <span className="font-bold text-sm block text-amber-500">
                Manual de Uso por Perfil (Turista Guía, Comercio Local, Comprador NFC y Admin)
              </span>
              <p className={`text-[11px] ${textMuted}`}>
                Incluye el flujo completo de Guía Pasaporte, Mapa de elección de destino, Mini Sitios QR y registro diferenciado.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(USER_MANUAL, 'user')}
                className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'user' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'user' ? '¡Manual Copiado!' : 'Copiar Manual'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMarkdown('ANIDA_MANUAL_DE_USO.md', USER_MANUAL)}
                className={`px-3 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  isDark ? 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700' : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar .md</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className={`${cardCls} p-4 space-y-1.5`}>
              <div className="flex items-center gap-2 text-teal-400 font-bold">
                <MapPin className="w-4 h-4" />
                <span>Guía Simple y Mapa Libre</span>
              </div>
              <p className={`text-[11px] ${textMuted}`}>
                El visitante revisa horarios, tips, beneficios QR y contacto de cada rincón en el mapa interactivo y decide cuál visitar después (sin subida de fotos).
              </p>
            </div>
            <div className={`${cardCls} p-4 space-y-1.5`}>
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <QrCode className="w-4 h-4" />
                <span>Mini Sitios & Panel Dueño</span>
              </div>
              <p className={`text-[11px] ${textMuted}`}>
                Solo los rincones marcados como Mini Sitio activan QR de desbloqueo, vista de celebración para el turista y panel propio de métricas para el comercio.
              </p>
            </div>
            <div className={`${cardCls} p-4 space-y-1.5`}>
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <Compass className="w-4 h-4" />
                <span>Pasaporte Segmentado</span>
              </div>
              <p className={`text-[11px] ${textMuted}`}>
                Registro en el encabezado (&ldquo;Registrar mi ruta&rdquo;) que separa turistas de Solo Guía frente a quienes ya compraron su Imán/Álbum ANIDA.
              </p>
            </div>
          </div>

          <div className={`${cardCls} p-5 space-y-4`}>
            <pre className={`whitespace-pre-wrap font-sans text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-stone-800'}`}>
              {USER_MANUAL}
            </pre>
          </div>
        </div>
      )}

      {/* SECTION 3: TECHNICAL MANUAL */}
      {activeSection === 'technical' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div>
              <span className="font-bold text-sm block text-amber-500">
                Manual Técnico de Arquitectura Frontend & Backend
              </span>
              <p className={`text-[11px] ${textMuted}`}>
                Componentes actuales, endpoints Express reales, esquemas SQL/D1, persistencia local y empaquetado ZIP.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(TECHNICAL_MANUAL, 'tech')}
                className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'tech' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'tech' ? '¡Manual Copiado!' : 'Copiar Manual'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMarkdown('ANIDA_MANUAL_TECNICO_FRONT_BACK.md', TECHNICAL_MANUAL)}
                className={`px-3 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  isDark ? 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700' : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar .md</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className={`${cardCls} p-4 space-y-2`}>
              <div className="flex items-center gap-2 text-sky-400 font-bold">
                <Server className="w-4 h-4" />
                <span>Arquitectura Frontend</span>
              </div>
              <ul className={`space-y-1.5 text-[11px] list-disc list-inside ${textMuted}`}>
                <li><strong className={textMain}>React 19 + Vite + Tailwind</strong>: SPA modular con enrutamiento por query params.</li>
                <li><strong className={textMain}>Leaflet + Esri Tiles</strong>: Mapas de Timeline, Selector de Rincones y Guía Interactiva (<code className="text-[10px]">isolate z-0</code>).</li>
                <li><strong className={textMain}>ExifReader & Canvas API</strong>: Extracción GPS/fecha y compresión progresiva hasta 1400px.</li>
                <li><strong className={textMain}>Fallback Resiliente</strong>: Respaldo automático en <code className="text-[10px]">localStorage</code> vía <code className="text-[10px]">apiFallback.ts</code>.</li>
              </ul>
            </div>

            <div className={`${cardCls} p-4 space-y-2`}>
              <div className="flex items-center gap-2 text-teal-400 font-bold">
                <Database className="w-4 h-4" />
                <span>Backend Express & Persistencia</span>
              </div>
              <ul className={`space-y-1.5 text-[11px] list-disc list-inside ${textMuted}`}>
                <li><strong className={textMain}>API REST (<code className="text-[10px]">server.ts</code>)</strong>: Cápsulas, Rincones, Check-ins QR, Visitantes de Guía y OpenData.</li>
                <li><strong className={textMain}>Persistencia JSON Dev / D1 Prod</strong>: <code className="text-[10px]">.anida-spots.json</code>, <code className="text-[10px]">.anida-visitors.json</code>, <code className="text-[10px]">.anida-analytics.json</code>.</li>
                <li><strong className={textMain}>Exportaciones CSV & ZIP</strong>: <code className="text-[10px]">JSZip</code> incluye código fuente + carpeta <code className="text-[10px]">docs/</code> actualizada.</li>
                <li><strong className={textMain}>Seguridad</strong>: Sanitización HTTP/Spotify, control de vista dueño y exclusión de <code className="text-[10px]">.env*</code> en ZIP.</li>
              </ul>
            </div>
          </div>

          <div className={`${cardCls} p-5 space-y-4`}>
            <pre className={`whitespace-pre-wrap font-sans text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-stone-800'}`}>
              {TECHNICAL_MANUAL}
            </pre>
          </div>
        </div>
      )}

      {/* SECTION 4: OPERATIONS PROTOCOL */}
      {activeSection === 'operations' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div>
              <span className="font-bold text-sm block text-amber-500">
                Guía Operacional Paso a Paso (Del Taller al Territorio)
              </span>
              <p className={`text-[11px] ${textMuted}`}>
                Protocolo actualizado para crear sitios, grabar chips NFC, habilitar Mini Sitios QR, operar la Guía Pasaporte y exportar el ZIP.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(OPERATIONS_MANUAL, 'ops')}
                className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'ops' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'ops' ? '¡Guía Copiada!' : 'Copiar Guía'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMarkdown('ANIDA_GUIA_OPERACIONAL.md', OPERATIONS_MANUAL)}
                className={`px-3 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  isDark ? 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700' : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar .md</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className={`${cardCls} p-3.5 space-y-1.5`}>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 font-bold">
                PASO 1 & 2
              </span>
              <h4 className={`font-bold text-xs ${textMain}`}>Crear Destino & Grabar NFC</h4>
              <p className={`text-[11px] ${textMuted}`}>
                Crea el sitio con OpenStreetMap/Wikipedia, obtén los 4 enlaces operativos y graba el link NFC directo en el chip físico NTAG213/215.
              </p>
            </div>

            <div className={`${cardCls} p-3.5 space-y-1.5`}>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold">
                PASO 3 & 4
              </span>
              <h4 className={`font-bold text-xs ${textMain}`}>Rincones, Mini Sitios & QR</h4>
              <p className={`text-[11px] ${textMuted}`}>
                Ubica rincones en el mapa, habilita el diferenciador Mini Sitio en comercios adheridos y entrega su QR imprimible + enlace de dueño.
              </p>
            </div>

            <div className={`${cardCls} p-3.5 space-y-1.5`}>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 font-bold">
                PASO 5
              </span>
              <h4 className={`font-bold text-xs ${textMain}`}>Métricas & Respaldo ZIP</h4>
              <p className={`text-[11px] ${textMuted}`}>
                Analiza visitantes de Guía vs Compradores de Álbum, exporta reportes CSV y descarga el ZIP actualizado con código y carpeta <code className="text-[10px]">docs/</code>.
              </p>
            </div>
          </div>

          <div className={`${cardCls} p-5 space-y-4`}>
            <pre className={`whitespace-pre-wrap font-sans text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-stone-800'}`}>
              {OPERATIONS_MANUAL}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
