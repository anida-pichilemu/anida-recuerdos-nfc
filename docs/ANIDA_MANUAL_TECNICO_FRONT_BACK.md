# MANUAL TÉCNICO Y DE ARQUITECTURA · ANIDA RECUERDOS (FRONTEND & BACKEND)
Versión documental: 2026.12.10

## 1. STACK TECNOLÓGICO
* **Frontend**: React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Vite 8.
* **Iconografía**: `lucide-react`.
* **Mapas & Geoinformación**: `leaflet` + Esri World Street Map + Esri World Imagery (Satélite), encapsulados con contextos de apilamiento `isolate z-0` para coexistir con modales `z-[1200]` / `z-[1250]`.
* **Procesamiento Multimedia en Cliente**:
  * `exifreader`: Extracción automática de GPS (`GPSLatitude`, `GPSLongitude`) y fecha (`DateTimeOriginal`) al subir fotos.
  * Canvas API HTML5: Detección de orientación (`landscape`, `portrait`, `square`) y compresión progresiva a máx. 1400px JPEG.
* **Códigos QR & Empaquetado**: `qrcode` (PNG vectorial para vitrina y tarjetas 9:16), `jszip` (empaquetado completo en tiempo real del proyecto y documentación).
* **Backend en Desarrollo / Self-Hosted**: Node.js + Express + Vite Middleware (`server.ts`, puerto `3000`), ejecutado con `tsx server.ts`.

## 2. ARQUITECTURA FRONTEND (COMPONENTES PRINCIPALES)
* `src/App.tsx`: Enrutador de parámetros URL (`?lugar=`, `?guia=`, `?rincon=`, `?checkin=1`, `?portal=1`, `?configurador=1`, `?owner=1`, `?orden=`), gestor de estado global, álbum multimedia, persistencia de `chosenNextSpotId` por cápsula (`anida_next_spot:<capsuleId>`) y desbloqueos (`anida_unlocked_spots:<capsuleId>`).
* `src/components/SimpleGuideView.tsx`: Vista de Guía Simple y Pasaporte sin subida de fotos. Coordina el banner de próximo destino elegido/sugerido, filtros (`all`, `unlocked`, `locked`), mapa interactivo y tarjetas con todos los datos del rincón visibles previo a la visita.
* `src/components/GuideSpotsMap.tsx`: Mapa interactivo Leaflet + Inspector lateral de datos completos del rincón (foto, categoría, GPS, descripción, mejor horario, tip de foto, recompensa QR, contacto del local, TikTok, Maps/Waze y botón de elección de próximo destino).
* `src/components/VisitorPassportModal.tsx`: Registro e identificación del visitante con segmentación explícita `VisitorSegmentType` (`guia_visitante` | `comprador_album`) y código de álbum opcional; sincroniza visitas previas, destino elegido y guía de paradas pendientes.
* `src/components/SpotMiniSiteModal.tsx`: Modal dual (**Vista Turista** con celebración de check-in QR + **Panel Dueño & QR** con métricas en vivo, log de visitas segmentado, edición en vivo y descarga QR). Solo disponible para rincones con `hasMiniSite: true`.
* `src/components/HiddenSpotsConfigurator.tsx` & `SpotLocationPickerMap.tsx`: CRUD de rincones, diferenciador `hasMiniSite`, campos de contacto/recompensa, gestor de categorías dinámicas y mapa interactivo de posicionamiento con geocodificación inversa.
* `src/components/NfcLinkCreator.tsx`: Creador de cápsulas con enriquecimiento OpenData, generador de links (NFC, Guía Pasaporte, Configurador, Portal Dueño), grabador Web NFC, QR por sitio, exportador CSV y botón de descarga de código fuente ZIP.
* `src/components/AnalyticsDashboard.tsx`: Observatorio territorial con filtros por destino y por segmento de visitante, KPIs diferenciados (`guideOnlyVisitorsCount`, `albumBuyersCount`, `totalGuideCheckins`), mapa Leaflet de orígenes/calor y tabla exportable.
* `src/components/AdminManualAndPitch.tsx` + `src/data/documentationContent.ts`: Fuente única de verdad para Pitch CORFO, Manual de Uso, Manual Técnico y Guía Operacional.

## 3. CONTRATO DE BACKEND & API REST (`server.ts`)
Todos los endpoints cuentan con fallback automático en navegador mediante `src/utils/apiFallback.ts` (`localStorage`) en caso de despliegue estático sin backend:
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
  * `GET /api/export-source-zip`: Empaqueta todo el proyecto actualizado e inyecta automáticamente la carpeta `docs/` con los manuales vigentes, `README.md` y `CLOUDFLARE_DEPLOY.md`.

## 4. PERSISTENCIA ACTUAL & ESQUEMA SQL / CLOUDFLARE D1
* **Persistencia Local en Desarrollo (`server.ts`)**:
  * `.anida-spots.json` (rincones y categorías)
  * `.anida-visitors.json` (visitantes registrados de guía y compradores de álbum)
  * `.anida-analytics.json` (eventos de telemetría y registro de imanes)
* **Esquema SQL recomendado para migración a Cloudflare D1**:
```sql
CREATE TABLE IF NOT EXISTS capsules (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'turismo',
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  location_name TEXT NOT NULL,
  cover_image TEXT,
  spotify_url TEXT,
  owner_name TEXT,
  owner_phone TEXT,
  owner_email TEXT,
  owner_website TEXT,
  pin TEXT NOT NULL DEFAULT '1234',
  max_photos INTEGER DEFAULT 30,
  max_videos INTEGER DEFAULT 5,
  infographic_json TEXT,
  memories_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hidden_spots (
  id TEXT PRIMARY KEY,
  capsule_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  photo_tip TEXT,
  best_time TEXT,
  image_url TEXT,
  tiktok_url TEXT,
  latitude REAL,
  longitude REAL,
  has_mini_site INTEGER DEFAULT 0,
  owner_name TEXT,
  owner_phone TEXT,
  owner_email TEXT,
  owner_website TEXT,
  checkins_count INTEGER DEFAULT 0,
  checkin_reward TEXT,
  recent_checkins_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS guide_visitors (
  visitor_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  origin_city TEXT,
  visitor_type TEXT NOT NULL DEFAULT 'guia_visitante',
  album_code TEXT,
  capsule_id TEXT NOT NULL,
  visited_spot_ids_json TEXT,
  registered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  capsule_id TEXT NOT NULL,
  spot_id TEXT,
  memory_id TEXT,
  visitor_id TEXT,
  client_tz TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 5. SEGURIDAD, ROLES Y CONTEXTO DE APILAMIENTO
* **Clave Maestra del Panel Backend**: `ANIDA2026` (activación manteniendo presionado el logo 1,2s o doble clic).
* **Sanitización**: Todas las URLs externas (Web del dueño, TikTok, Spotify) pasan por `sanitizeHttpUrl()` / `parseSpotifyEmbedUrl()` permitiendo solo protocolos `http:`/`https:`.
* **Control de Acceso Mini Sitio**: El botón de administración **"Panel Dueño & QR"** dentro de un mini sitio solo se habilita en sesiones de dueño/portal (`?portal=1` o rol propietario fuera de la vista walk-in).