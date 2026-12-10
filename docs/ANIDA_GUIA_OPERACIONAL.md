# GUÍA OPERACIONAL PASO A PASO (DEL TALLER AL TERRITORIO)
Protocolo de Creación de Destinos, Grabación NFC, Mini Sitios QR y Seguimiento
Versión documental: 2026.12.10 · Cloud D1 Sync

## PASO 1: CREAR EL DESTINO Y SUS ENLACES EN EL PANEL
1. Ingresa a la plataforma y abre el panel maestro manteniendo presionado el logo **"ANIDA Recuerdos"** (clave: `ANIDA2026`).
2. Ve a **"Links NFC y Sitios"** y define el **Dominio base** de producción (o usa el botón de URL actual/pública).
3. Completa el **Nombre del sitio** (ej. *Pichilemu*, *Cáhuil*, *Bucalemu*) y haz clic en **"Autocompletar"** para cargar geografía, historia y coordenadas reales desde OpenStreetMap y Wikipedia.
4. Haz clic en **"Crear sitio y generar link NFC"**. Obtendrás automáticamente 4 links operativos:
   * **Link Chip NFC** (`/?lugar=<id>`): Para grabar dentro del imán físico.
   * **Guía Simple Pasaporte** (`/?guia=<id>`): Para afiches turísticos, cabañas o difusión abierta sin álbum.
   * **Configurador Dueño** (`/?lugar=<id>&configurador=1`): Para cargar recuerdos sin ensuciar métricas de escaneo NFC.
   * **Portal Dueño QR** (`/?portal=1`): Gestión rápida del propietario.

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
2. Descarga la tarjeta QR lista para imprimir (apunta a `/?rincon=<spotId>&checkin=1`) y entrega al dueño su enlace privado de administración (`/?rincon=<spotId>&portal=1`).
3. Cuando el turista escanee ese QR en el local:
   * Desbloqueará el sello en su **Guía y Pasaporte**.
   * Verá el beneficio del comercio y el acceso al mapa interactivo para elegir su siguiente parada en la comuna.
   * El dueño verá aumentar su contador de visitas en vivo diferenciando si es visitante de **Guía** o **Comprador Álbum**.

## PASO 5: MONITOREO TERRITORIAL, SINCRONIZACIÓN D1 Y RESPALDO EN ZIP
1. Entra a **"Métricas y Rastreo"** para revisar escaneos reales, mapa de procedencia, embudo de **Solo Guía vs. Compradores de Álbum** y descargar el reporte **CSV** para reportes municipales o CORFO.
2. Verifica en el banner superior del Panel Admin que la **Base de datos compartida (Cloudflare D1)** esté conectada para que cualquier rincón nuevo o editado sea visible desde cualquier cuenta o teléfono en terreno. Si realizaste cambios antes de conectar D1 en Cloudflare Pages, abre el panel desde el navegador original y presiona **"Sincronizar todo a la nube"**.
3. Cada vez que se realicen cambios o antes de respaldar/desplegar a producción, ve a **"Links NFC y Sitios"** y presiona **"Descargar ZIP Fuente"** para obtener el paquete completo con código actualizado, `functions/`, `schema.sql`, `wrangler.toml.example` y todos los manuales en `docs/`.