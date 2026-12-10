# ANIDA Recuerdos · Plataforma Phygital NFC, Guía Pasaporte & Mini Sitios QR

Versión documental: 2026.12.10 · Cloud D1 Sync

## Funcionalidades vigentes
- **Álbum NFC del Imán (`/?lugar=<id>`)**: Mosaico adaptable, formato original, presentación, mapa cronológico/geográfico con extracción EXIF, Soundtrack Spotify y carga de fotos/videos.
- **Guía Simple y Pasaporte (`/?guia=<id>`)**: Mapa interactivo Leaflet (Calles / Satélite) para revisar toda la información de cada rincón y elegir libremente el próximo destino, pasaporte sin subida de fotos de terceros, registro de visitantes con diferenciación entre **Solo Guía** y **Comprador de Álbum**, y vitrina hacia **ANIDA Web**.
- **Mini Sitios y Check-in QR (`/?rincon=<id>&checkin=1`)**: Exclusivo para rincones habilitados como Mini Sitio, con desbloqueo de sellos, beneficios locales, panel del dueño (`?portal=1`) y QR imprimible.
- **Persistencia Compartida Multiusuario (Cloudflare Pages Functions + D1)**: API serverless `functions/api/[[path]].ts` + esquema `schema.sql` para que cualquier cambio publicado en el admin se refleje inmediatamente en todas las cuentas, navegadores y teléfonos.
- **Observatorio de Métricas y Configurador (`ANIDA2026`)**: Creación de sitios con OpenStreetMap + Wikipedia, gestión de rincones, analíticas segmentadas y exportación CSV/ZIP.

## Documentación incluida en `docs/`
- `docs/ANIDA_PITCH_CORFO_MUNICIPIOS.md`
- `docs/ANIDA_MANUAL_DE_USO.md`
- `docs/ANIDA_MANUAL_TECNICO_FRONT_BACK.md`
- `docs/ANIDA_GUIA_OPERACIONAL.md`

## Ejecución local
```bash
npm install
npm run dev
```
El servidor inicia en `http://localhost:3000`.
