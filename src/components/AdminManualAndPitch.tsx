import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronRight,
  Code2,
  Compass,
  Copy,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Globe2,
  Layers,
  Lightbulb,
  MapPin,
  QrCode,
  Radio,
  Server,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';

interface AdminManualAndPitchProps {
  theme?: 'dark' | 'light';
}

export default function AdminManualAndPitch({
  theme = 'dark',
}: AdminManualAndPitchProps) {
  const isDark = theme === 'dark';
  const [activeSection, setActiveSection] = useState<'pitch' | 'technical' | 'operations'>(
    'pitch'
  );
  const [copiedKey, setCopiedKey] = useState<string>('');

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

  const cardCls = isDark
    ? 'bg-neutral-950/70 border border-neutral-800 rounded-xl'
    : 'bg-white border border-stone-200 rounded-2xl';
  const subCls = isDark
    ? 'bg-neutral-900 border border-neutral-700 text-white'
    : 'bg-stone-50 border border-stone-300 text-stone-900';
  const textMain = isDark ? 'text-white' : 'text-stone-950';
  const textMuted = isDark ? 'text-neutral-400' : 'text-stone-600';

  const PITCH_TEXT_CORFO = `# DOSSIER DE PROYECTO · ANIDA RECUERDOS (TURISMO INTELIGENTE & MERCHANDISING IOT)
Postulación Fondos Públicos / Alianzas Municipales (CORFO · SERNATUR · Gobiernos Regionales)

## 1. RESUMEN EJECUTIVO (ONE-PAGER)
ANIDA Recuerdos es una plataforma de **turismo inteligente físico-digital (Phygital IoT)** que transforma los tradicionales imanes y recuerdos turísticos de nevera en **cápsulas de memoria interactivas con tecnología NFC y geolocalización**.
A través de un microchip incorporado en piezas de diseño y artesanía local, el visitante revive sus fotos, videos y relatos con solo acercar su smartphone —sin necesidad de descargar aplicaciones—. A su vez, el ecosistema funciona como un **observatorio municipal de turismo inteligente**, recopilando métricas agregadas de procedencia territorial y promocionando la economía circular mediante un catálogo curado de "Rincones Ocultos" (artesanos, gastronomía típica y patrimonio local).

## 2. PROBLEMA TERRITORIAL & OPORTUNIDAD DE MERCADO
* **Souvenirs obsoletos y estáticos**: La industria del recuerdo turístico global genera millones de unidades de plástico desechable sin valor funcional ni tecnológico posterior.
* **Pérdida del vínculo con el destino**: Al regresar a casa, el viajero dispersa sus fotografías en la galería de su teléfono y pierde contacto con el territorio visitado.
* **Ceguera de datos turísticos para Municipalidades y SERNATUR**: Los municipios carecen de herramientas asequibles en tiempo real para conocer de qué ciudades provienen sus visitantes, cuántos días permanecen y qué sectores patrimoniales despiertan mayor interés post-visita.
* **Invisibilidad del comercio campesino y artesanal**: Los pequeños productores alejados del centro urbano (alfarería de Pañul, salineros de Cáhuil, artesanos rurales) tienen escasa vitrina digital directa hacia el turista.

## 3. SOLUCIÓN TECNOLÓGICA "ANIDA"
* **Interacción Zero-Friction (Web NFC)**: No requiere descargar apps de tiendas. El turista acerca su teléfono al imán y el navegador abre instantáneamente su cápsula personalizada.
* **Álbum Multimedia con Extracción EXIF**: Reconoce automáticamente coordenadas GPS y fechas de disparo de las fotos subidas por los usuarios para trazar el mapa cronológico del viaje.
* **Curaduría de Rincones Ocultos**: Cada cápsula vincula al visitante con miradores secretos, datos históricos y rutas gastronómicas/artesanales sugeridas con vista satelital y enlaces a TikTok.
* **Observatorio Municipal de Datos Turísticos**: Módulo de analítica para administradores comunales que procesa escaneos por sector, orígenes de procedencia y tasas de recomendación comunitaria.

## 4. PROPUESTA DE VALOR PARA ENTIDADES PÚBLICAS (MUNICIPALIDADES / SERNATUR)
1. **Fomento Productivo y Economía Circular**: Integración directa de artesanos locales (madera reciclada, greda, sal marina) como soporte físico de los chips.
2. **Descentralización del Gasto Turístico**: Redirige al turista hacia localidades rurales y rincones poco concurridos.
3. **Métricas Territoriales en Tiempo Real**: Generación de reportes de estacionalidad, procedencia y engagement sin invadir la privacidad del usuario.
4. **Marca Comunal de Vanguardia**: Posiciona a la comuna como un destino turístico inteligente y pionero a nivel nacional.

## 5. MODELO DE NEGOCIO & ESCALABILIDAD
* **B2G (Gobiernos Locales / Corporaciones Culturales)**: Venta de lotes personalizados con identidad comunal para campañas de promoción y ferias de turismo.
* **B2B (Hotelería, Cabañas y Viñas)**: Llaveros e imanes de bienvenida personalizados para huéspedes como regalo premium y guía interactiva del establecimiento.
* **B2C (Venta Directa a Turistas)**: Venta en puntos neurálgicos (centros de información turística, tiendas de souvenirs, aeropuertos).

## 6. ALINEACIÓN CON LÍNEAS DE FINANCIAMIENTO CORFO
* **CORFO Semilla Inicia / Semilla Expande**: Validación comercial de hardware IoT liviano + software SaaS territorial.
* **CORFO Innova Región**: Desarrollo de soluciones tecnológicas con impacto económico local en regiones (O'Higgins, Maule, Los Lagos, etc.).
* **Bienes Públicos Estratégicos para la Competitividad**: Creación de observatorios comunales abiertos de flujo turístico para gremios y cámaras de comercio.`;

  const TECHNICAL_MANUAL = `# MANUAL TÉCNICO Y DE ARQUITECTURA · ANIDA RECUERDOS
Documentación de Frontend, Backend, Integraciones y Bases de Datos

## 1. STACK TECNOLÓGICO
* **Frontend**: React 18 / 19, TypeScript, Tailwind CSS (@tailwindcss/vite).
* **Iconografía**: Lucide React.
* **Mapas & Geoinformación**: Leaflet + Esri World Imagery (Satélite de alta resolución) + OpenStreetMap tiles.
* **Procesamiento Multimedia**:
  * \`exifreader\`: Extracción en cliente de metadatos EXIF (coordenadas GPS lat/lng y marcas de tiempo DateTimeOriginal).
  * Canvas API HTML5: Detección automática de relación de aspecto (Horizontal / Vertical / Cuadrada) y compresión inteligente a 1400px JPEG para carga ultrarrápida.
* **Códigos QR & Compartir**: \`qrcode\` para renderizado vectorial PNG y modal de exportación para Instagram/TikTok (tarjetas 9:16).
* **Integración de Audio**: Embeds de Spotify mediante reproductor seguro iFrame con sanitización de URL.
* **Backend & Despliegue**:
  * Modo Desarrollo: Node.js + Express + Vite Middleware (\`server.ts\`).
  * Modo Producción: Cloudflare Pages + Workers.
  * Base de Datos Cloudflare: Cloudflare D1 (SQLite en el Edge).
  * Almacenamiento Multimedia Cloudflare: Cloudflare R2 Bucket.
  * Sistema de Respaldo Local: Sincronización automática con \`localStorage\` ante pérdida de red.

## 2. ESTRUCTURA DE DATOS (ESQUEMA SQL / D1)
\`\`\`sql
-- Cápsulas / Álbumes de imanes
CREATE TABLE IF NOT EXISTS capsules (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'turismo',
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  location_name TEXT NOT NULL,
  cover_image TEXT,
  spotify_url TEXT,
  pin TEXT NOT NULL DEFAULT '1234',
  max_photos INTEGER DEFAULT 30,
  max_videos INTEGER DEFAULT 5,
  infographic_json TEXT,
  memories_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Rincones ocultos recomendados
CREATE TABLE IF NOT EXISTS hidden_spots (
  id TEXT PRIMARY KEY,
  capsule_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  photo_tip TEXT,
  image_url TEXT,
  tiktok_url TEXT,
  latitude REAL,
  longitude REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Métricas y analíticas de escaneo
CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  capsule_id TEXT NOT NULL,
  spot_id TEXT,
  visitor_id TEXT,
  client_tz TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
\`\`\`

## 3. SEGURIDAD Y ACCESO DE ADMINISTRACIÓN
* **Clave Maestra del Panel**: \`ANIDA2026\`.
* **Activación del Panel**: Mantener presionado el título "ANIDA Recuerdos" durante 1.2 segundos o doble clic en el encabezado.
* **Acceso Directo para Dueños de Cabaña / Negocio**: Parámetro \`?configurador=1\` o \`?lugar=ID&owner=1\` para editar sin sumar falsos escaneos de NFC.`;

  const OPERATIONS_MANUAL = `# GUÍA OPERACIONAL PASO A PASO (DEL TALLER A LA ENTREGA)
Protocolo de Creación de Lotes, Programación NFC y Soporte Técnico

## PASO 1: CREAR EL SITIO EN EL PANEL DE ADMINISTRACIÓN
1. Ingresa a la plataforma y abre el panel con la clave maestra (\`ANIDA2026\`).
2. Ve a la pestaña **"Links NFC y Sitios"**.
3. Rellena el formulario:
   * **Nombre del sitio**: (ej. Pichilemu, Bucalemu, Cáhuil).
   * Haz clic en **"Autocompletar"** para que el sistema traiga automáticamente la historia patrimonial y coordenadas de OpenStreetMap/Wikipedia.
   * Asigna el slug y código de lote (ej. \`pichilemu-001\`, \`PICH-001\`).
4. Haz clic en **"Crear sitio y generar link NFC"**.

## PASO 2: GRABAR EL CHIP NFC FÍSICO
1. Copia el link generado para el chip (ej. \`https://tu-sitio.pages.dev/?lugar=pichilemu-001\`).
2. En tu smartphone (Android o iPhone), abre la aplicación gratuita **NFC Tools** (o TagWriter de NXP).
3. Selecciona **Escribir / Write** -> **Añadir un registro / Add a record** -> **URL / Enlace web**.
4. Pega la URL y pulsa **Escribir / Write**.
5. Acerca el chip NFC físico (NTAG213 / NTAG215) a la parte posterior del teléfono hasta escuchar el pitido de confirmación.

## PASO 3: ENSAMBLADO EN EL PRODUCTO ARTESANAL
1. Adhiere o encapsula el chip NFC programado en la parte posterior del imán de madera nativa, pieza de greda o llavero.
2. Comprueba con otro teléfono que al acercarlo se abra de inmediato la pantalla del álbum sin pedir instalar ninguna app.

## PASO 4: CONFIGURACIÓN DE RINCONES OCULTOS
1. En el panel, entra a la pestaña **"Configurador de Rincones"**.
2. Selecciona el lugar recién creado.
3. Agrega entre 2 y 4 rincones locales de interés (miradores, talleres de artesanos, restaurantes tradicionales).
4. Puedes agregar un video de TikTok o tip fotográfico para aumentar el valor percibido del souvenir.

## PASO 5: ENTREGA AL CLIENTE O TURISTA
* El cliente recibe el imán y al llegar a su hogar o alojamiento, acerca su teléfono.
* Puede presionar **"Subir recuerdo"** para cargar hasta 30 fotos y 5 microvideos de su estancia.
* El sistema detectará automáticamente la fecha y coordenadas de cada foto mediante EXIF.

## PASO 6: DIAGNÓSTICO Y SOPORTE TÉCNICO
* Si algún usuario reporta una duda o un registro duplicado, entra a **"Visualizador (Soporte)"**.
* Podrás ver el estado en tiempo real, inspeccionar el JSON de respaldo o eliminar sitios de prueba de manera segura.`;

  return (
    <div className="space-y-4 text-xs animate-fadeIn">
      {/* Top Bar with Navigation Tabs */}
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
                <span>Dossier Comercial, Pitch CORFO & Manual Técnico Completo</span>
              </h2>
              <p className={`text-[11px] mt-0.5 ${textMuted}`}>
                Documentación viva del proyecto para postulaciones públicas, reuniones con municipalidades y mantenimiento del sistema.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveSection('pitch')}
              className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition flex items-center gap-1.5 ${
                activeSection === 'pitch'
                  ? 'bg-amber-600 text-white'
                  : isDark
                  ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Pitch CORFO / Municipios</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('technical')}
              className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition flex items-center gap-1.5 ${
                activeSection === 'technical'
                  ? 'bg-amber-600 text-white'
                  : isDark
                  ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Manual Técnico (Front & Back)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('operations')}
              className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition flex items-center gap-1.5 ${
                activeSection === 'operations'
                  ? 'bg-amber-600 text-white'
                  : isDark
                  ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Guía Operacional Paso a Paso</span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: PITCH CORFO & MUNICIPIOS */}
      {activeSection === 'pitch' && (
        <div className="space-y-4">
          {/* Action Header Card */}
          <div className={`${cardCls} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div>
              <span className="font-bold text-sm block text-amber-500">
                Propuesta de Valor & Presentación para Organismos Públicos
              </span>
              <p className={`text-[11px] ${textMuted}`}>
                Formato listo para copiar en formularios CORFO (Semilla, Innova Región) o enviar a alcaldes y directores de turismo.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(PITCH_TEXT_CORFO, 'pitch')}
                className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5"
              >
                {copiedKey === 'pitch' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'pitch' ? '¡Pitch Copiado!' : 'Copiar Pitch'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMarkdown('ANIDA_PITCH_CORFO_MUNICIPIOS.md', PITCH_TEXT_CORFO)}
                className={`px-3 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 ${
                  isDark ? 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700' : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar .md</span>
              </button>
            </div>
          </div>

          {/* Visual Cards of Value Proposition */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className={`${cardCls} p-4 space-y-2 border-l-4 border-l-amber-500`}>
              <div className="flex items-center gap-2 text-amber-500 font-bold">
                <Globe2 className="w-4 h-4" />
                <span>1. El Problema Detectado</span>
              </div>
              <p className={`text-[11px] leading-relaxed ${textMuted}`}>
                Los recuerdos turísticos actuales son estáticos y de escaso valor agregado. Una vez que el turista vuelve a casa, se pierde todo vínculo con la comuna y los municipios no tienen datos sobre quién los visitó.
              </p>
            </div>

            <div className={`${cardCls} p-4 space-y-2 border-l-4 border-l-emerald-500`}>
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <Cpu className="w-4 h-4" />
                <span>2. La Solución ANIDA (IoT Phygital)</span>
              </div>
              <p className={`text-[11px] leading-relaxed ${textMuted}`}>
                Un imán inteligente de manufactura local con microchip NFC que almacena las fotos del viaje mediante mapas interactivos y recomienda rincones de artesanos y productores locales.
              </p>
            </div>

            <div className={`${cardCls} p-4 space-y-2 border-l-4 border-l-teal-500`}>
              <div className="flex items-center gap-2 text-teal-400 font-bold">
                <TrendingUp className="w-4 h-4" />
                <span>3. Beneficio Municipal & CORFO</span>
              </div>
              <p className={`text-[11px] leading-relaxed ${textMuted}`}>
                Genera un **Observatorio Turístico en tiempo real**: permite a la comuna conocer ciudades de procedencia, zonas más visitadas y dinamizar la economía de artesanos rurales sin inversión en infraestructura pesada.
              </p>
            </div>
          </div>

          {/* Formatted Full Document View */}
          <div className={`${cardCls} p-5 space-y-4 leading-relaxed font-sans`}>
            <div className="border-b border-neutral-800 pb-3">
              <h3 className="text-base font-bold text-amber-500">
                Dossier Ejecutivo del Proyecto
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Documento de referencia para memorias de postulación y presentación a consejos municipales.
              </p>
            </div>
            <pre className={`whitespace-pre-wrap font-sans text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-stone-800'}`}>
              {PITCH_TEXT_CORFO}
            </pre>
          </div>
        </div>
      )}

      {/* SECTION 2: TECHNICAL MANUAL */}
      {activeSection === 'technical' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div>
              <span className="font-bold text-sm block text-amber-500">
                Manual Técnico de Arquitectura y Persistencia
              </span>
              <p className={`text-[11px] ${textMuted}`}>
                Detalles sobre la integración de Cloudflare D1, R2, EXIF reader y motor de geolocalización.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(TECHNICAL_MANUAL, 'tech')}
                className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5"
              >
                {copiedKey === 'tech' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'tech' ? '¡Manual Copiado!' : 'Copiar Manual'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMarkdown('ANIDA_MANUAL_TECNICO.md', TECHNICAL_MANUAL)}
                className={`px-3 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 ${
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
                <span>Arquitectura Frontend & PWA</span>
              </div>
              <ul className={`space-y-1.5 text-[11px] list-disc list-inside ${textMuted}`}>
                <li><strong className={textMain}>React + Vite</strong>: Carga en milisegundos sin latencia.</li>
                <li><strong className={textMain}>ExifReader</strong>: Extrae latitud, longitud y fecha del sensor fotográfico del celular.</li>
                <li><strong className={textMain}>Esri World Imagery</strong>: Mapas satelitales nítidos para visualizar acantilados y playas.</li>
                <li><strong className={textMain}>Ordenamiento Cinemático</strong>: Haversine distance, cronológico y mix dinámico.</li>
              </ul>
            </div>

            <div className={`${cardCls} p-4 space-y-2`}>
              <div className="flex items-center gap-2 text-teal-400 font-bold">
                <Database className="w-4 h-4" />
                <span>Persistencia Cloudflare (D1 + R2)</span>
              </div>
              <ul className={`space-y-1.5 text-[11px] list-disc list-inside ${textMuted}`}>
                <li><strong className={textMain}>Cloudflare D1</strong>: Base de datos SQL relacional ultrarrápida en el Edge.</li>
                <li><strong className={textMain}>Cloudflare R2</strong>: Almacenamiento sin costos de egreso para fotos y videos.</li>
                <li><strong className={textMain}>Fallback Offline</strong>: Persistencia local garantizada si no hay conexión a API.</li>
                <li><strong className={textMain}>Web NFC</strong>: Compatibilidad directa con chips NTAG213 / NTAG215.</li>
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

      {/* SECTION 3: OPERATIONS PROTOCOL */}
      {activeSection === 'operations' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div>
              <span className="font-bold text-sm block text-amber-500">
                Guía Operacional para el Taller y Fabricación
              </span>
              <p className={`text-[11px] ${textMuted}`}>
                Protocolo paso a paso para programar chips, ensamblar imanes y dar soporte técnico.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(OPERATIONS_MANUAL, 'ops')}
                className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5"
              >
                {copiedKey === 'ops' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'ops' ? '¡Guía Copiada!' : 'Copiar Guía'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadMarkdown('ANIDA_GUIA_OPERACIONAL.md', OPERATIONS_MANUAL)}
                className={`px-3 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 ${
                  isDark ? 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700' : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar .md</span>
              </button>
            </div>
          </div>

          {/* Step by Step Visual Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className={`${cardCls} p-3.5 space-y-1.5`}>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 font-bold">
                PASO 1 & 2
              </span>
              <h4 className={`font-bold text-xs ${textMain}`}>Crear Sitio & Grabar Chip</h4>
              <p className={`text-[11px] ${textMuted}`}>
                Genera el slug único en el panel. Con la app móvil <em>NFC Tools</em>, escribe el link en el chip NTAG213 físico.
              </p>
            </div>

            <div className={`${cardCls} p-3.5 space-y-1.5`}>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold">
                PASO 3 & 4
              </span>
              <h4 className={`font-bold text-xs ${textMain}`}>Ensamblado & Rincones</h4>
              <p className={`text-[11px] ${textMuted}`}>
                Fija el chip dentro del imán artesanal y carga de 2 a 4 rincones ocultos para orientar y sorprender al visitante.
              </p>
            </div>

            <div className={`${cardCls} p-3.5 space-y-1.5`}>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 font-bold">
                PASO 5 & 6
              </span>
              <h4 className={`font-bold text-xs ${textMain}`}>Entrega & Soporte</h4>
              <p className={`text-[11px] ${textMuted}`}>
                El turista acerca su teléfono y sube sus fotos. Ante cualquier duda, usa el "Inspector de JSON" para diagnóstico instantáneo.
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
