# ANIDA Recuerdos · Guía de Despliegue y Migración (Producción)

Versión documental: 2026.12.10

## Opción 1: Despliegue rápido Frontend + Fallback (Cloudflare Pages)
1. Sube este código (extraído de `anida-recuerdos-source.zip`) a tu repositorio en GitHub.
2. Conecta el repositorio en **Cloudflare Pages**.
3. Configura:
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
4. La aplicación funcionará en modo SPA con almacenamiento resiliente en `localStorage` si aún no conectas Workers/D1.

## Opción 2: Servidor Full-Stack Node.js (`server.ts`)
- Ejecución en desarrollo: `npm run dev` (`tsx server.ts`, puerto `3000`).
- Persistencia JSON en desarrollo: `.anida-spots.json`, `.anida-visitors.json` y `.anida-analytics.json`.
- Para producción con Workers + Cloudflare D1 + R2, consulta el esquema SQL actualizado en `docs/ANIDA_MANUAL_TECNICO_FRONT_BACK.md`.
