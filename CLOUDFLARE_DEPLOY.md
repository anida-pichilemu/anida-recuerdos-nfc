# ANIDA Recuerdos · Guía de Despliegue Multiusuario (Cloudflare Pages + D1)

Versión documental: 2026.12.10 · Cloud D1 Sync

## 1. Despliegue en Cloudflare Pages con Base de Datos Compartida (D1)
El proyecto incluye el backend serverless completo en `functions/api/[[path]].ts`, la configuración en `wrangler.toml` y el esquema SQL en `schema.sql`.

1. Sube este código (extraído de `anida-recuerdos-source.zip`, asegurándote de incluir la carpeta `functions/`, `schema.sql` y `wrangler.toml`) a tu repositorio en GitHub.
2. En **Cloudflare Dashboard -> Workers & Pages**, conecta el repositorio en tu proyecto Pages (`anida-recuerdos-nfc`) con:
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
3. **Conectar tu base de datos D1 (Paso clave para que los cambios se vean en todas las cuentas y teléfonos)**:
   - Ve a **Workers & Pages -> tu proyecto -> Settings -> Functions** (o *Bindings*).
   - En **D1 database bindings**, haz clic en **Add binding**:
     - **Variable name**: `DB` (exactamente en mayúsculas `DB`)
     - **D1 database**: selecciona tu base de datos creada (o crea una nueva desde *Storage & Databases -> D1 SQL Database*).
   - Guarda y ejecuta un **Retry deployment** (o realiza un nuevo push) para que el Worker tome el enlace `DB`.
4. (Opcional) Las tablas y datos iniciales se crean automáticamente en la primera petición API; si deseas precargar tablas por consola puedes ejecutar `schema.sql` desde la pestaña *Console* de tu D1 en Cloudflare.

## 2. Migrar cambios ya guardados en tu navegador (localStorage -> D1)
Si agregaste o editaste rincones (ej. comercios nuevos o Mini Sitios) antes de conectar `DB`, esos cambios quedaron en el `localStorage` de ese navegador:
1. Abre la web desplegada desde ese mismo navegador/cuenta donde hiciste los cambios.
2. Ingresa al Panel Admin (mantén presionado el logo **ANIDA Recuerdos** e ingresa `ANIDA2026`).
3. Verifica que el banner indique **Cloudflare D1 conectado** y presiona **"Sincronizar todo a la nube"** (o espera la sincronización automática al cargar).
4. Desde ese momento, cualquier otra cuenta de Chrome o teléfono verá exactamente los mismos lugares y cambios.

## 3. Servidor Full-Stack Node.js (`server.ts`, desarrollo local)
- Ejecución en desarrollo: `npm run dev` (`tsx server.ts`, puerto `3000`).
- Persistencia JSON en desarrollo: `.anida-spots.json`, `.anida-visitors.json` y `.anida-analytics.json`.
