/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const DOCS_VERSION = '2026.12.10 · Cloud D1 Sync';

export const PITCH_TEXT_CORFO = `# DOSSIER DE PROYECTO · ANIDA RECUERDOS (TURISMO INTELIGENTE & ECONOMÍA CIRCULAR)
Postulación Fondos Públicos / Alianzas Municipales (CORFO · SERNATUR · Gobiernos Regionales)
Versión documental: ${DOCS_VERSION}

## 1. RESUMEN EJECUTIVO (ONE-PAGER)
ANIDA Recuerdos es una plataforma de **turismo inteligente físico-digital (Phygital IoT)** que conecta el territorio a través de dos puntos de entrada complementarios:
1. **Imanes y Llaveros NFC con Álbum Vivo**: Souvenirs artesanales con microchip NFC donde el viajero guarda sus propias fotografías, microvideos y ruta geográfica del viaje sin descargar aplicaciones.
2. **Guía Turística Simple, Pasaporte QR y Mini Sitios Comerciales**: Cualquier visitante que escanee un código QR en un mirador o comercio local accede a un mapa interactivo con todos los rincones de la comuna, elige libremente su próximo destino, desbloquea sellos de visita y apoya directamente a emprendedores locales.

A su vez, todo el ecosistema alimenta un **Observatorio Comunal de Turismo Inteligente**, midiendo flujos reales por sector, procedencia geográfica de visitantes y conversión diferenciada entre turistas de paso (Guía QR) y compradores de álbum NFC.

## 2. PROBLEMA TERRITORIAL & OPORTUNIDAD DE MERCADO
* **Souvenirs obsoletos y estáticos**: El recuerdo tradicional es pasivo y no mantiene vínculo posterior con el destino ni con los emprendedores locales.
* **Desconexión de los rincones y comercios rurales**: Cafés de especialidad, talleres de greda, salineros y miradores patrimoniales carecen de vitrina digital conectada con la ruta real que está recorriendo el turista en terreno.
* **Ceguera de datos turísticos para Municipalidades y SERNATUR**: Los municipios necesitan saber en tiempo real qué rincones despiertan mayor interés, desde qué ciudades llegan los turistas y qué porcentaje recorre efectivamente los puntos clave de la comuna.

## 3. SOLUCIÓN TECNOLÓGICA INTEGRAL "ANIDA"
* **Interacción Zero-Friction (Web NFC + QR)**: Sin tiendas de apps ni descargas pesadas. Acercar el teléfono al imán NFC abre el álbum personal; escanear un QR en terreno abre el Mini Sitio del comercio y desbloquea la Guía Pasaporte.
* **Mapa Interactivo de Elección de Ruta (Guía y Pasaporte)**: Muestra los rincones visitados, los pendientes por descubrir y el próximo destino elegido por el propio turista, permitiendo revisar previamente horarios recomendados, tips de foto, beneficios por check-in QR y contacto directo del local.
* **Mini Sitios y Panel para Dueños de Rincones**: Los comercios y emprendimientos habilitados como Mini Sitio cuentan con su propia ficha turística, botón de WhatsApp/Web/Llamada, QR imprimible de vitrina y panel en vivo con el conteo de visitas desbloqueadas.
* **Registro Segmentado de Visitantes**: Diferencia automáticamente entre **Visitantes de Guía (sin álbum)** y **Compradores de Álbum NFC (con código de imán)**, trazando el embudo completo desde la exploración territorial hasta la adopción del souvenir.
* **Álbum Multimedia con Extracción EXIF**: Para quienes adquieren el imán NFC, extrae coordenadas GPS y fechas de disparo de las fotos subidas para construir la línea de tiempo geográfica del viaje.

## 4. PROPUESTA DE VALOR PARA MUNICIPALIDADES, GREMIOS & CORFO
1. **Fomento Productivo y Descentralización del Gasto**: Redirige al turista desde el centro urbano hacia caletas, senderos, talleres de artesanos y gastronomía local mediante el mapa interactivo y beneficios QR.
2. **Digitalización Inmediata del Comercio Local**: Cada rincón habilitado obtiene un Mini Sitio sin costo de mantención web y con métricas verificables de visitas presenciales.
3. **Observatorio Territorial Segmentado**: Reportes descargables en CSV y mapa de calor con ciudades de origen, sectores más visitados, check-ins QR por comercio y tasa de conversión entre guía gratuita y compradores de imán.
4. **Economía Circular y Manufactura Local**: Soporte físico fabricado con artesanos de cada territorio (madera nativa, cerámica, greda, fibras).

## 5. MODELO DE NEGOCIO & ESCALABILIDAD
* **B2G (Municipalidades / Corporaciones de Turismo y Cultura)**: Implementación de circuitos comunales con señalética QR en miradores/comercios, lotes de imanes institucionales y acceso al observatorio de datos.
* **B2B (Hotelería, Cabañas, Viñas y Comercios Asociados)**: Membresía o kit de Mini Sitio + QR de vitrina + imanes de bienvenida para huéspedes.
* **B2C (Venta Directa)**: Comercialización del imán/álbum NFC en puntos turísticos y comercios adheridos de la ruta, impulsada desde la propia Guía Simple mediante derivación a **ANIDA Web**.

## 6. ALINEACIÓN CON INSTRUMENTOS CORFO
* **CORFO Semilla Inicia / Semilla Expande**: Validación comercial de plataforma SaaS territorial + hardware IoT NFC + red de check-in QR comercial.
* **CORFO Innova Región**: Transformación digital para turismo sustentable y economías creativas locales.
* **Bienes Públicos Estratégicos**: Observatorio comunal de flujo turístico y guía digital abierta para cámaras de comercio y municipios.`;

export const USER_MANUAL = `# MANUAL DE USO · ANIDA RECUERDOS (FRENTE AL USUARIO Y ADMINISTRACIÓN)
Versión documental: ${DOCS_VERSION}

## 1. PERFILES DE USUARIO EN LA PLATAFORMA

### A. Turista en Terreno (Guía Simple y Pasaporte · \`/?guia=<id>\`)
Diseñado para visitantes que llegan desde un código QR en un comercio o mirador (sin haber comprado aún el imán NFC). **No incluye subida de fotografías ni abre álbumes privados de otros viajeros.**
1. **Explorar el Mapa Interactivo**:
   * Al entrar, se muestra el mapa de calles o satélite con todos los rincones del destino.
   * Colores de pines: **Ámbar (★)** = Próximo destino elegido; **Verde (✓)** = Lugar ya visitado; **Turquesa (número)** = Rincón por descubrir.
2. **Revisar Datos Antes de Elegir**:
   * Al tocar un pin en el mapa o pulsar **"Ver en mapa"** en cualquier tarjeta, el panel lateral muestra la foto, descripción, coordenadas GPS, mejor horario para ir, tip de foto/qué mirar, beneficio al escanear el QR, TikTok y botones de contacto del local (WhatsApp, Llamar, Web, Correo).
3. **Elegir Próximo Lugar a Visitar**:
   * Pulsa **"Elegir como próximo lugar a visitar"** (en el mapa) o **"Elegir próximo"** (en la tarjeta o dentro del modal Mi Pasaporte).
   * Tu selección se guarda automáticamente y actualiza el banner superior, los pines del mapa y los accesos directos a Google Maps / Waze.
4. **Registrar Ruta y Diferenciación**:
   * En la barra superior, pulsa **"Registrar mi ruta"** (o **"Mi Pasaporte"** / **"Mi Álbum"** si ya te registraste).
   * Ingresa nombre, correo o teléfono, ciudad de origen y selecciona si recorres como **"Solo Guía de Ruta (Sin álbum)"** o si ya eres **"Comprador de Álbum / Imán ANIDA"** (pudiendo indicar tu código de imán).
5. **Desbloquear Sellos y Conocer ANIDA**:
   * Al llegar físicamente a un local con QR y escanearlo (\`/?rincon=<id>&checkin=1\`), se muestra la celebración de visita desbloqueada y el sello queda registrado en tu pasaporte.
   * En la sección inferior **"Conoce la experiencia completa ANIDA"** se explica qué es el imán físico NFC y se enlaza a **ANIDA Web** (\`https://anida-web.anida-pichilemu.workers.dev/\`).

### B. Dueño o Administrador de un Rincón (Comercio / Mirador)
Aplica exclusivamente a rincones que tienen activa la opción **"Es Mini Sitio / Comercio con QR"** (\`hasMiniSite = true\`):
1. **Acceso al Panel del Rincón**:
   * Mediante el link directo \`/?rincon=<spotId>&portal=1\` o desde el botón **"Panel Dueño & QR"** (habilitado para administradores).
2. **Funciones Disponibles**:
   * Visualizar el contador en vivo de visitas registradas por QR y el historial reciente con etiqueta diferenciada (**Comprador Álbum** vs **Guía**).
   * Editar en tiempo real el nombre del encargado, WhatsApp/teléfono, correo, sitio web, horario ideal, tip y **beneficio por escanear QR**.
   * Generar, copiar o descargar en PNG de alta resolución el **Código QR de Check-in** para imprimir y exhibir en caja o vitrina.

### C. Comprador / Propietario de Imán NFC (\`/?lugar=<id>\`)
1. Al acercar el celular al imán físico, abre el **Álbum del Destino**.
2. Puede cambiar entre 5 vistas: **Mosaico**, **Formato original**, **Presentación**, **Mapa e Historia** y **Rincones ocultos**.
3. En modo Dueño/Configurador (\`&configurador=1\` o \`&owner=1\`):
   * Puede **Subir recuerdos** (hasta 30 fotos y 5 videos de máx. 15s por defecto) con lectura automática de coordenadas GPS y fecha desde metadatos EXIF.
   * Puede editar historia, portada, música de Spotify y datos de anfitrión del sitio, además de destacar fotos, reordenarlas o mover pines en el mapa.

### D. Administrador Maestro ANIDA (Panel Backend Oculto)
* **Activación**: Mantener presionado el logo **"ANIDA Recuerdos"** por 1,2 segundos o hacer doble clic sobre él e ingresar la clave maestra.
* **Indicador de Base de Datos Compartida**: En la parte superior del panel aparece el estado de sincronización (**Cloudflare D1 / Express conectado** o **Solo navegador local** si falta enlazar \`DB\` en Cloudflare Pages) y el botón **"Sincronizar todo a la nube"**, que sube cambios guardados previamente en el navegador actual (ej. rincones nuevos o editados antes de activar la base de datos) hacia el servidor compartido sin sobrescribirlos.
* **Pestañas del Panel**:
  1. **Links NFC y Sitios**: Crear sitios/eventos (con autocompletado OpenStreetMap + Wikipedia), generar URLs de chip NFC, Guía Simple, Configurador y Portal Dueño, copiar enlaces, grabar chips vía Web NFC (Chrome Android), exportar links CSV y **Descargar ZIP Fuente** actualizado.
  2. **Métricas y Rastreo**: Observatorio con filtro por destino, mapa de orígenes vs calor por sector, desglose entre **Visitantes Solo Guía** y **Compradores de Álbum**, registro de visitantes con filtro de segmento y exportación **CSV**.
  3. **Configurador de Rincones**: Crear/editar/eliminar rincones por sitio, ubicar coordenadas en mapa interactivo (con detección automática de dirección/sector), gestionar categorías personalizadas, activar el diferenciador **"Mini Sitio + Check-in QR"** y previsualizar/administrar cada mini sitio.
  4. **Visualizador (Soporte)**: Inspección rápida de sitios y respaldo JSON en vivo.
  5. **Manual & Pitch CORFO**: Acceso a Dossier CORFO, Manual de Uso, Manual Técnico y Guía Operacional actualizados.`;

export const TECHNICAL_MANUAL = `# MANUAL TÉCNICO Y DE ARQUITECTURA · ANIDA RECUERDOS (FRONTEND & BACKEND)
Versión documental: ${DOCS_VERSION}

## 1. STACK TECNOLÓGICO
* **Frontend**: React 19, TypeScript, Tailwind CSS v4 (\`@tailwindcss/vite\`), Vite 8.
* **Iconografía**: \`lucide-react\`.
* **Mapas & Geoinformación**: \`leaflet\` + Esri World Street Map + Esri World Imagery (Satélite), encapsulados con contextos de apilamiento \`isolate z-0\` para coexistir con modales \`z-[1200]\` / \`z-[1250]\`.
* **Procesamiento Multimedia en Cliente**:
  * \`exifreader\`: Extracción automática de GPS (\`GPSLatitude\`, \`GPSLongitude\`) y fecha (\`DateTimeOriginal\`) al subir fotos.
  * Canvas API HTML5: Detección de orientación (\`landscape\`, \`portrait\`, \`square\`) y compresión progresiva a máx. 1400px JPEG.
* **Códigos QR & Empaquetado**: \`qrcode\` (PNG vectorial para vitrina y tarjetas 9:16), \`jszip\` (empaquetado completo en tiempo real del proyecto y documentación).
* **Backend en Producción (Cloudflare Pages Functions + D1)**: Router serverless en \`/functions/api/[[path]].ts\` conectado automáticamente a cualquier binding **Cloudflare D1** configurado (\`DB\` u otro nombre en \`Settings -> Bindings / Functions\`), con esquema inicial en \`schema.sql\` y plantilla CLI opcional en \`wrangler.toml.example\`.
* **Backend en Desarrollo / Self-Hosted**: Node.js + Express + Vite Middleware (\`server.ts\`, puerto \`3000\`), ejecutado con \`tsx server.ts\`.

## 2. ARQUITECTURA FRONTEND (COMPONENTES PRINCIPALES)
* \`src/App.tsx\`: Enrutador de parámetros URL (\`?lugar=\`, \`?guia=\`, \`?rincon=\`, \`?checkin=1\`, \`?portal=1\`, \`?configurador=1\`, \`?owner=1\`, \`?orden=\`), gestor de estado global, álbum multimedia, verificación de salud del backend (\`checkBackendHealth\`), migración no destructiva hacia la nube (\`syncLocalDataToCloud\`), persistencia de \`chosenNextSpotId\` por cápsula (\`anida_next_spot:<capsuleId>\`) y desbloqueos (\`anida_unlocked_spots:<capsuleId>\`).
* \`src/utils/apiFallback.ts\`: Capa de resiliencia y sincronización. Mantiene caché en \`localStorage\` para lectura offline/fallback y provee \`checkBackendHealth()\` + \`syncLocalDataToCloud()\` para fusionar automáticamente o bajo demanda (botón **"Sincronizar todo a la nube"**) cualquier cambio creado localmente antes de conectar la base de datos D1.
* \`src/components/SimpleGuideView.tsx\`: Vista de Guía Simple y Pasaporte sin subida de fotos. Coordina el banner de próximo destino elegido/sugerido, filtros (\`all\`, \`unlocked\`, \`locked\`), mapa interactivo y tarjetas con todos los datos del rincón visibles previo a la visita.
* \`src/components/GuideSpotsMap.tsx\`: Mapa interactivo Leaflet + Inspector lateral de datos completos del rincón (foto, categoría, GPS, descripción, mejor horario, tip de foto, recompensa QR, contacto del local, TikTok, Maps/Waze y botón de elección de próximo destino).
* \`src/components/VisitorPassportModal.tsx\`: Registro e identificación del visitante con segmentación explícita \`VisitorSegmentType\` (\`guia_visitante\` | \`comprador_album\`) y código de álbum opcional; sincroniza visitas previas, destino elegido y guía de paradas pendientes.
* \`src/components/SpotMiniSiteModal.tsx\`: Modal dual (**Vista Turista** con celebración de check-in QR + **Panel Dueño & QR** con métricas en vivo, log de visitas segmentado, edición en vivo y descarga QR). Solo disponible para rincones con \`hasMiniSite: true\`.
* \`src/components/HiddenSpotsConfigurator.tsx\` & \`SpotLocationPickerMap.tsx\`: CRUD de rincones, diferenciador \`hasMiniSite\`, campos de contacto/recompensa, gestor de categorías dinámicas, mapa interactivo con geocodificación inversa y aviso explícito cuando se guarda en modo local sin D1.
* \`src/components/NfcLinkCreator.tsx\`: Creador de cápsulas con enriquecimiento OpenData, generador de links (NFC, Guía Pasaporte, Configurador, Portal Dueño), grabador Web NFC, QR por sitio, exportador CSV y botón de descarga de código fuente ZIP.
* \`src/components/AnalyticsDashboard.tsx\`: Observatorio territorial con filtros por destino y por segmento de visitante, KPIs diferenciados (\`guideOnlyVisitorsCount\`, \`albumBuyersCount\`, \`totalGuideCheckins\`), mapa Leaflet de orígenes/calor y tabla exportable.
* \`src/components/AdminManualAndPitch.tsx\` + \`src/data/documentationContent.ts\`: Fuente única de verdad para Pitch CORFO, Manual de Uso, Manual Técnico y Guía Operacional.

## 3. CONTRATO DE BACKEND & API REST (\`server.ts\` y \`functions/api/[[path]].ts\`)
Ambos backends exponen exactamente el mismo contrato \`/api/*\`; si el despliegue en Cloudflare aún no tiene D1 enlazado, \`functions/api/[[path]].ts\` responde \`503 D1_NOT_BOUND\` y \`src/utils/apiFallback.ts\` resguarda temporalmente en \`localStorage\`:
* **Salud y Conectividad**:
  * \`GET /api/health\`: Retorna \`{ ok: true, backend: 'cloudflare-d1' | 'express', dbBound: boolean, bindingName?: string }\` para validar sincronización multiusuario real.
* **Cápsulas / Destinos**:
  * \`GET /api/capsules\`, \`POST /api/capsules\`, \`DELETE /api/capsules/:id\`
* **Rincones Ocultos & Mini Sitios**:
  * \`GET /api/hidden-spots\`, \`POST /api/hidden-spots\`, \`DELETE /api/hidden-spots/:id\`
  * \`POST /api/hidden-spots/:id/checkin\`: Incrementa \`checkinsCount\`, registra entrada en \`recentCheckins\` (incluyendo \`visitorLabel\` y \`visitorType\`), actualiza \`visitedSpotIds\` del visitante registrado si existe y emite evento \`magnet_checkin\`.
  * \`GET /api/spot-categories\`, \`POST /api/spot-categories\`, \`DELETE /api/spot-categories/:category\`
* **Visitantes de Guía y Pasaporte**:
  * \`GET /api/guide-visitors\`, \`POST /api/guide-visitors\`: Registra/actualiza \`VisitorPassportProfile\` (\`visitorId\`, \`name\`, \`email\`, \`phone\`, \`originCity\`, \`visitorType\`, \`albumCode\`, \`capsuleId\`, \`visitedSpotIds\`) fusionando visitas por \`visitorId\` o \`email\`.
* **Geocodificación & Enriquecimiento OpenData (Nominatim + Wikipedia ES)**:
  * \`GET /api/geocode/spot-lookup\`, \`GET /api/geocode/search\`
  * \`POST /api/enrich-location\`, \`POST /api/enrich-capsule-ai/:id\`
* **Analíticas y Exportaciones**:
  * \`GET /api/analytics/summary\`, \`POST /api/analytics/event\`, \`POST /api/analytics/magnet-location\`
  * \`GET /api/analytics/export.csv\`: CSV UTF-8 BOM con sectores, orígenes y visitantes segmentados (\`TipoUsuario\`, \`CodigoAlbum\`).
  * \`GET /api/export-source-zip\`: Empaqueta todo el proyecto actualizado (incluyendo \`functions/\`, \`schema.sql\` y \`wrangler.toml.example\`) e inyecta automáticamente la carpeta \`docs/\` con los manuales vigentes, \`README.md\` y \`CLOUDFLARE_DEPLOY.md\`.

## 4. PERSISTENCIA MULTI-CUENTA (CLOUDFLARE D1) & DESARROLLO
* **Producción Multiusuario (\`functions/api/[[path]].ts\` + \`schema.sql\`)**:
  * Tablas en Cloudflare D1: \`meta_flags\`, \`capsules\`, \`hidden_spots\`, \`spot_categories\`, \`guide_visitors\` y \`analytics_state\`.
  * Las tablas y semillas iniciales (\`seeded_v1\`) se auto-inicializan en el primer request sin pasos manuales obligatorios, aunque también se incluye \`schema.sql\` en la raíz del proyecto.
  * **Importante sobre Cloudflare Pages**: NO incluyas un archivo \`wrangler.toml\` en el repo salvo que declares explícitamente \`[[d1_databases]]\` con tu \`database_id\`; de lo contrario, Cloudflare Pages anula o bloquea los bindings del panel web (**Settings -> Bindings -> D1 database**).
  * **Enlace requerido en Cloudflare Pages**: \`Workers & Pages -> tu proyecto -> Settings -> Bindings (o Functions) -> Add -> D1 database -> Variable name: DB\` (y aplica en **Production** + ejecuta **Retry deployment**).
* **Persistencia Local en Desarrollo (\`server.ts\`)**:
  * \`.anida-spots.json\`, \`.anida-visitors.json\` y \`.anida-analytics.json\`.
* **Esquema SQL vigente (\`schema.sql\` para Cloudflare D1)**:
\`\`\`sql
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
\`\`\`

## 5. SEGURIDAD, ROLES Y CONTEXTO DE APILAMIENTO
* **Clave Maestra del Panel Backend**: \`ANIDA2026\` (activación manteniendo presionado el logo 1,2s o doble clic).
* **Sanitización**: Todas las URLs externas (Web del dueño, TikTok, Spotify) pasan por \`sanitizeHttpUrl()\` / \`parseSpotifyEmbedUrl()\` permitiendo solo protocolos \`http:\`/\`https:\`.
* **Control de Acceso Mini Sitio**: El botón de administración **"Panel Dueño & QR"** dentro de un mini sitio solo se habilita en sesiones de dueño/portal (\`?portal=1\` o rol propietario fuera de la vista walk-in).`;

export const OPERATIONS_MANUAL = `# GUÍA OPERACIONAL PASO A PASO (DEL TALLER AL TERRITORIO)
Protocolo de Creación de Destinos, Grabación NFC, Mini Sitios QR y Seguimiento
Versión documental: ${DOCS_VERSION}

## PASO 1: CREAR EL DESTINO Y SUS ENLACES EN EL PANEL
1. Ingresa a la plataforma y abre el panel maestro manteniendo presionado el logo **"ANIDA Recuerdos"** (clave: \`ANIDA2026\`).
2. Ve a **"Links NFC y Sitios"** y define el **Dominio base** de producción (o usa el botón de URL actual/pública).
3. Completa el **Nombre del sitio** (ej. *Pichilemu*, *Cáhuil*, *Bucalemu*) y haz clic en **"Autocompletar"** para cargar geografía, historia y coordenadas reales desde OpenStreetMap y Wikipedia.
4. Haz clic en **"Crear sitio y generar link NFC"**. Obtendrás automáticamente 4 links operativos:
   * **Link Chip NFC** (\`/?lugar=<id>\`): Para grabar dentro del imán físico.
   * **Guía Simple Pasaporte** (\`/?guia=<id>\`): Para afiches turísticos, cabañas o difusión abierta sin álbum.
   * **Configurador Dueño** (\`/?lugar=<id>&configurador=1\`): Para cargar recuerdos sin ensuciar métricas de escaneo NFC.
   * **Portal Dueño QR** (\`/?portal=1\`): Gestión rápida del propietario.

## PASO 2: GRABAR EL CHIP NFC FÍSICO (IMÁN O LLAVERO)
1. En **Chrome para Android**, puedes usar el botón directo **"Grabar NFC"** en la tarjeta del sitio; o bien copiar el **Link Chip NFC** y usar **NFC Tools** (iOS/Android -> *Escribir -> Añadir registro -> URL*).
2. Acerca el chip físico (NTAG213 / NTAG215) hasta confirmar la escritura y valida acercando un segundo teléfono sin apps instaladas.

## PASO 3: CONFIGURAR RINCONES OCULTOS Y ACTIVAR MINI SITIOS
1. Ve a la pestaña **"Configurador de Rincones"** y selecciona el destino.
2. Haz clic en el mapa interactivo (o usa el buscador de calles) para fijar la ubicación exacta de cada mirador, café, taller o restaurante.
3. Completa **Mejor horario para ir**, **Tip de foto / qué mirar**, descripción y video de TikTok si existe (todo esto será visible para que el turista decida qué lugar visitar en el mapa de la guía).
4. **Diferenciador Mini Sitio**: Si el lugar es un comercio o punto que tendrá QR físico en terreno:
   * Marca la casilla **"Habilitar como Mini Sitio del rincón (con QR de visita y panel dueño)"**.
   * Completa nombre del dueño/encargado, WhatsApp, teléfono, web y el **Beneficio / regalo por escanear el QR**.

## PASO 4: ENTREGAR QR DE VITRINA AL COMERCIO ADHERIDO
1. En el listado de rincones configurados (solo para los marcados como Mini Sitio), abre **"Administrar Mini Sitio / QR"**.
2. Descarga la tarjeta QR lista para imprimir (apunta a \`/?rincon=<spotId>&checkin=1\`) y entrega al dueño su enlace privado de administración (\`/?rincon=<spotId>&portal=1\`).
3. Cuando el turista escanee ese QR en el local:
   * Desbloqueará el sello en su **Guía y Pasaporte**.
   * Verá el beneficio del comercio y el acceso al mapa interactivo para elegir su siguiente parada en la comuna.
   * El dueño verá aumentar su contador de visitas en vivo diferenciando si es visitante de **Guía** o **Comprador Álbum**.

## PASO 5: MONITOREO TERRITORIAL, SINCRONIZACIÓN D1 Y RESPALDO EN ZIP
1. Entra a **"Métricas y Rastreo"** para revisar escaneos reales, mapa de procedencia, embudo de **Solo Guía vs. Compradores de Álbum** y descargar el reporte **CSV** para reportes municipales o CORFO.
2. Verifica en el banner superior del Panel Admin que la **Base de datos compartida (Cloudflare D1)** esté conectada para que cualquier rincón nuevo o editado sea visible desde cualquier cuenta o teléfono en terreno. Si realizaste cambios antes de conectar D1 en Cloudflare Pages, abre el panel desde el navegador original y presiona **"Sincronizar todo a la nube"**.
3. Cada vez que se realicen cambios o antes de respaldar/desplegar a producción, ve a **"Links NFC y Sitios"** y presiona **"Descargar ZIP Fuente"** para obtener el paquete completo con código actualizado, \`functions/\`, \`schema.sql\`, \`wrangler.toml.example\` y todos los manuales en \`docs/\`.`;

export const README_EXPORT_MD = `# ANIDA Recuerdos · Plataforma Phygital NFC, Guía Pasaporte & Mini Sitios QR

Versión documental: ${DOCS_VERSION}

## Funcionalidades vigentes
- **Álbum NFC del Imán (\`/?lugar=<id>\`)**: Mosaico adaptable, formato original, presentación, mapa cronológico/geográfico con extracción EXIF, Soundtrack Spotify y carga de fotos/videos.
- **Guía Simple y Pasaporte (\`/?guia=<id>\`)**: Mapa interactivo Leaflet (Calles / Satélite) para revisar toda la información de cada rincón y elegir libremente el próximo destino, pasaporte sin subida de fotos de terceros, registro de visitantes con diferenciación entre **Solo Guía** y **Comprador de Álbum**, y vitrina hacia **ANIDA Web**.
- **Mini Sitios y Check-in QR (\`/?rincon=<id>&checkin=1\`)**: Exclusivo para rincones habilitados como Mini Sitio, con desbloqueo de sellos, beneficios locales, panel del dueño (\`?portal=1\`) y QR imprimible.
- **Persistencia Compartida Multiusuario (Cloudflare Pages Functions + D1)**: API serverless \`functions/api/[[path]].ts\` + esquema \`schema.sql\` para que cualquier cambio publicado en el admin se refleje inmediatamente en todas las cuentas, navegadores y teléfonos.
- **Observatorio de Métricas y Configurador (\`ANIDA2026\`)**: Creación de sitios con OpenStreetMap + Wikipedia, gestión de rincones, analíticas segmentadas y exportación CSV/ZIP.

## Documentación incluida en \`docs/\`
- \`docs/ANIDA_PITCH_CORFO_MUNICIPIOS.md\`
- \`docs/ANIDA_MANUAL_DE_USO.md\`
- \`docs/ANIDA_MANUAL_TECNICO_FRONT_BACK.md\`
- \`docs/ANIDA_GUIA_OPERACIONAL.md\`

## Ejecución local
\`\`\`bash
npm install
npm run dev
\`\`\`
El servidor inicia en \`http://localhost:3000\`.
`;

export const CLOUDFLARE_DEPLOY_EXPORT_MD = `# ANIDA Recuerdos · Guía de Despliegue Multiusuario (Cloudflare Pages + D1)

Versión documental: ${DOCS_VERSION}

## 1. Despliegue en Cloudflare Pages con Base de Datos Compartida (D1)
El proyecto incluye el backend serverless completo en \`functions/api/[[path]].ts\` y el esquema SQL en \`schema.sql\`.

1. Sube este código (extraído de \`anida-recuerdos-source.zip\`, asegurándote de incluir la carpeta \`functions/\` y \`schema.sql\`) a tu repositorio en GitHub.
   - **Nota importante**: Si anteriormente subiste un archivo \`wrangler.toml\` al repositorio sin \`[[d1_databases]]\` configurado, **elimínalo de GitHub** (solo dejamos \`wrangler.toml.example\` como referencia), ya que un \`wrangler.toml\` incompleto hace que Cloudflare Pages ignore los enlaces de base de datos agregados desde el panel web.
2. En **Cloudflare Dashboard -> Workers & Pages**, conecta el repositorio en tu proyecto Pages (\`anida-recuerdos-nfc\`) con:
   - **Build command**: \`npm run build\`
   - **Output directory**: \`dist\`
3. **Conectar tu base de datos D1 (Paso clave para que los cambios se vean en todas las cuentas y teléfonos)**:
   - Ve a **Workers & Pages -> tu proyecto -> Settings -> Bindings** (o *Functions* -> *D1 database bindings*).
   - En la pestaña de entorno **Production**, haz clic en **Add -> D1 database**:
     - **Variable name**: \`DB\` (el backend detecta automáticamente \`DB\` u otro nombre D1 válido)
     - **D1 database**: selecciona tu base de datos creada (o crea una nueva desde *Storage & Databases -> D1 SQL Database*).
   - Guarda y ejecuta un **Retry deployment** (en *Deployments* -> tres puntos del último deploy -> *Retry deployment*) para que el Worker en producción tome el enlace.
4. (Opcional) Las tablas y datos iniciales se crean automáticamente en la primera petición API; si deseas precargar tablas por consola puedes ejecutar \`schema.sql\` desde la pestaña *Console* de tu D1 en Cloudflare.

## 2. Migrar cambios ya guardados en tu navegador (localStorage -> D1)
Si agregaste o editaste rincones (ej. comercios nuevos o Mini Sitios) antes de conectar D1, esos cambios quedaron en el \`localStorage\` de ese navegador:
1. Abre la web desplegada desde ese mismo navegador/cuenta donde hiciste los cambios.
2. Ingresa al Panel Admin (mantén presionado el logo **ANIDA Recuerdos** e ingresa \`ANIDA2026\`).
3. Verifica que el banner superior indique **Base de datos compartida activa (Cloudflare D1)** (o pulsa **"Verificar conexión D1"**) y presiona **"Sincronizar todo a la nube"**.
4. Desde ese momento, cualquier otra cuenta de Chrome o teléfono verá exactamente los mismos lugares y cambios.

## 3. Servidor Full-Stack Node.js (\`server.ts\`, desarrollo local)
- Ejecución en desarrollo: \`npm run dev\` (\`tsx server.ts\`, puerto \`3000\`).
- Persistencia JSON en desarrollo: \`.anida-spots.json\`, \`.anida-visitors.json\` y \`.anida-analytics.json\`.
`;
