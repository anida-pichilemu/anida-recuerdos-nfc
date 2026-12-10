# MANUAL TÉCNICO Y DE ARQUITECTURA · ANIDA RECUERDOS (FRONTEND & BACKEND)
Versión documental: 2026.12.10 · Cloud D1 Sync

## 1. STACK TECNOLÓGICO
* **Frontend**: React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Vite 8.
* **Iconografía**: `lucide-react`.
* **Mapas & Geoinformación**: `leaflet` + Esri World Street Map + Esri World Imagery (Satélite), encapsulados con contextos de apilamiento `isolate z-0` para coexistir con modales `z-[1200]` / `z-[1250]`.
* **Procesamiento Multimedia en Cliente**:
  * `exifreader`: Extracción automática de GPS (`GPSLatitude`, `GPSLongitude`) y fecha (`DateTimeOriginal`) al subir fotos.
  * Canvas API HTML5: Detección de orientación (`landscape`, `portrait`, `square`) y compresión progresiva a máx. 1400px JPEG.
* **Códigos QR & Empaquetado**: `qrcode` (PNG vectorial para vitrina y tarjetas 9:16), `jszip` (empaquetado completo en tiempo real del proyecto y documentación).
* **Backend en Producción (Cloudflare Pages Functions + D1)**: Router serverless en `/functions/api/[[path]].ts` conectado automáticamente a cualquier binding **Cloudflare D1** configurado (`DB` u otro nombre en `Settings -> Bindings / Functions`), con esquema inicial en `schema.sql` y plantilla CLI opcional en `wrangler.toml.example`.
* **Backend en Desarrollo / Self-Hosted**: Node.js + Express + Vite Middleware (`server.ts`, puerto `3000`), ejecutado con `tsx server.ts`.

## 2. ARQUITECTURA FRONTEND (COMPONENTES PRINCIPALES)
* `src/App.tsx`: Enrutador de parámetros URL (`?lugar=`, `?guia=`, `?rincon=`, `?checkin=1`, `?portal=1`, `?configurador=1`, `?owner=1`, `?orden=`), gestor de estado global, álbum multimedia, verificación de salud del backend (`checkBackendHealth`), migración no destructiva hacia la nube (`syncLocalDataToCloud`), persistencia de `chosenNextSpotId` por cápsula (`anida_next_spot:<capsuleId>`) y desbloqueos (`anida_unlocked_spots:<capsuleId>`).
* `src/utils/apiFallback.ts`: Capa de resiliencia y sincronización. Mantiene caché en `localStorage` para lectura offline/fallback y provee `checkBackendHealth()` + `syncLocalDataToCloud()` para fusionar automáticamente o bajo demanda (botón **"Sincronizar todo a la nube"**) cualquier cambio creado localmente antes de conectar la base de datos D1.
* `src/components/SimpleGuideView.tsx`: Vista de Guía Simple y Pasaporte sin subida de fotos. Coordina el banner de próximo destino elegido/sugerido, filtros (`all`, `unlocked`, `locked`), mapa interactivo y tarjetas con todos los datos del rincón visibles previo a la visita.
* `src/components/GuideSpotsMap.tsx`: Mapa interactivo Leaflet + Inspector lateral de datos completos del rincón (foto, categoría, GPS, descripción, mejor horario, tip de foto, recompensa QR, contacto del local, TikTok, Maps/Waze y botón de elección de próximo destino).
* `src/components/VisitorPassportModal.tsx`: Registro e identificación del visitante con segmentación explícita `VisitorSegmentType` (`guia_visitante` | `comprador_album`) y código de álbum opcional; sincroniza visitas previas, destino elegido y guía de paradas pendientes.
* `src/components/SpotMiniSiteModal.tsx`: Modal dual (**Vista Turista** con celebración de check-in QR + **Panel Dueño & QR** con métricas en vivo, log de visitas segmentado, edición en vivo y descarga QR). Solo disponible para rincones con `hasMiniSite: true`.
* `src/components/HiddenSpotsConfigurator.tsx` & `SpotLocationPickerMap.tsx`: CRUD de rincones, diferenciador `hasMiniSite`, campos de contacto/recompensa, gestor de categorías dinámicas, mapa interactivo con geocodificación inversa y aviso explícito cuando se guarda en modo local sin D1.
* `src/components/NfcLinkCreator.tsx`: Creador de cápsulas con enriquecimiento OpenData, generador de links (NFC, Guía Pasaporte, Configurador, Portal Dueño), grabador Web NFC, QR por sitio, exportador CSV y botón de descarga de código fuente ZIP.
* `src/components/AnalyticsDashboard.tsx`: Observatorio territorial con filtros por destino y por segmento de visitante, KPIs diferenciados (`guideOnlyVisitorsCount`, `albumBuyersCount`, `totalGuideCheckins`), mapa Leaflet de orígenes/calor y tabla exportable.
* `src/components/AdminManualAndPitch.tsx` + `src/data/documentationContent.ts`: Fuente única de verdad para Pitch CORFO, Manual de Uso, Manual Técnico y Guía Operacional.

## 3. CONTRATO DE BACKEND & API REST (`server.ts` y `functions/api/[[path]].ts`)
Ambos backends exponen exactamente el mismo contrato `/api/*`; si el despliegue en Cloudflare aún no tiene D1 enlazado, `functions/api/[[path]].ts` responde `503 D1_NOT_BOUND` y `src/utils/apiFallback.ts` resguarda temporalmente en `localStorage`:
* **Salud y Conectividad**:
  * `GET /api/health`: Retorna `{ ok: true, backend: 'cloudflare-d1' | 'express', dbBound: boolean, bindingName?: string }` para validar sincronización multiusuario real.
* **Cápsulas / Destinos**:
  * `GET /api/capsules`, `POST /api/capsules`, `DELETE /api/capsules/:id`
* **Rincones Ocultos & Mini Sitios**:
  * `GET /api/hidden-spots`, `POST /api/hidden-spots`, `DELETE /api/hidden-spots/:id`
  * `POST /api/hidden-spots/:id/checkin`: Incrementa `checkinsCount`, registra entrada en `recentCheckins` (incluyendo `visitorLabel` y `visitorType`), actualiza `visitedSpotIds` del visitante registrado si existe y emite evento `magnet_checkin`.
  * `GET /api/spot-categories`, `POST /api/spot-categories`, `DELETE /api/spot-categories/:category`
* **Visitantes de Guía y Pasaporte**:
  * `GET /api/guide-visitors`, `POST /api/guide-visitors`: Registra/actualiza `VisitorPassportProfile` (`visitorId`, `name`, `email`, `phone`, `originCity`, `visitorType`, `albumCode`, `capsuleId`, `visitedSpotIds`) fusionando visitas por `visitorId` o `email`.
* **Geocodificación & Enriquecimiento OpenData (Nominatim + Wikipedia ES)**:
  * `GET /api/geocode/spot-lookup`, `GET /api/geocode/search`
  * `POST /api/enrich-location`, `POST /api/enrich-capsule-ai/:id`
* **Analíticas y Exportaciones**:
  * `GET /api/analytics/summary`, `POST /api/analytics/event`, `POST /api/analytics/magnet-location`
  * `GET /api/analytics/export.csv`: CSV UTF-8 BOM con sectores, orígenes y visitantes segmentados (`TipoUsuario`, `CodigoAlbum`).
  * `GET /api/export-source-zip`: Empaqueta todo el proyecto actualizado (incluyendo `functions/`, `schema.sql` y `wrangler.toml.example`) e inyecta automáticamente la carpeta `docs/` con los manuales vigentes, `README.md` y `CLOUDFLARE_DEPLOY.md`.

## 4. PERSISTENCIA MULTI-CUENTA (CLOUDFLARE D1) & DESARROLLO
* **Producción Multiusuario (`functions/api/[[path]].ts` + `schema.sql`)**:
  * Tablas en Cloudflare D1: `meta_flags`, `capsules`, `hidden_spots`, `spot_categories`, `guide_visitors` y `analytics_state`.
  * Las tablas y semillas iniciales (`seeded_v1`) se auto-inicializan en el primer request sin pasos manuales obligatorios, aunque también se incluye `schema.sql` en la raíz del proyecto.
  * **Importante sobre Cloudflare Pages**: NO incluyas un archivo `wrangler.toml` en el repo salvo que declares explícitamente `[[d1_databases]]` con tu `database_id`; de lo contrario, Cloudflare Pages anula o bloquea los bindings del panel web (**Settings -> Bindings -> D1 database**).
  * **Enlace requerido en Cloudflare Pages**: `Workers & Pages -> tu proyecto -> Settings -> Bindings (o Functions) -> Add -> D1 database -> Variable name: DB` (y aplica en **Production** + ejecuta **Retry deployment**).
* **Persistencia Local en Desarrollo (`server.ts`)**:
  * `.anida-spots.json`, `.anida-visitors.json` y `.anida-analytics.json`.
* **Esquema SQL vigente (`schema.sql` para Cloudflare D1)**:
```sql
CREATE TABLE IF NOT EXISTS meta_flags (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS capsules (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'turismo',
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  location_name TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hidden_spots (
  id TEXT PRIMARY KEY,
  capsule_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  has_mini_site INTEGER NOT NULL DEFAULT 0,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS spot_categories (
  category TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  best_time TEXT NOT NULL,
  photo_tip TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS guide_visitors (
  visitor_id TEXT PRIMARY KEY,
  email TEXT NOT NULL DEFAULT '',
  visitor_type TEXT NOT NULL DEFAULT 'guia_visitante',
  capsule_id TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analytics_state (
  id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

## 5. SEGURIDAD, ROLES Y CONTEXTO DE APILAMIENTO
* **Clave Maestra del Panel Backend**: `ANIDA2026` (activación manteniendo presionado el logo 1,2s o doble clic).
* **Sanitización**: Todas las URLs externas (Web del dueño, TikTok, Spotify) pasan por `sanitizeHttpUrl()` / `parseSpotifyEmbedUrl()` permitiendo solo protocolos `http:`/`https:`.
* **Control de Acceso Mini Sitio**: El botón de administración **"Panel Dueño & QR"** dentro de un mini sitio solo se habilita en sesiones de dueño/portal (`?portal=1` o rol propietario fuera de la vista walk-in).