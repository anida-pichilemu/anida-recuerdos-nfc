# ANIDA Recuerdos · Guía de Despliegue Multiusuario (Cloudflare Pages + D1)

Versión documental: 2026.12.10 · Cloud D1 Sync

## 1. Despliegue en Cloudflare Pages con Base de Datos Compartida (D1)
El proyecto incluye el backend serverless completo en `functions/api/[[path]].ts` y el esquema SQL en `schema.sql`.

1. Sube este código (extraído de `anida-recuerdos-source.zip`, asegurándote de incluir la carpeta `functions/` y `schema.sql`) a tu repositorio en GitHub.
   - **Nota importante**: Si anteriormente subiste un archivo `wrangler.toml` al repositorio sin `[[d1_databases]]` configurado, **elimínalo de GitHub** (solo dejamos `wrangler.toml.example` como referencia), ya que un `wrangler.toml` incompleto hace que Cloudflare Pages ignore los enlaces de base de datos agregados desde el panel web.
2. En **Cloudflare Dashboard -> Workers & Pages**, conecta el repositorio en tu proyecto Pages (`anida-recuerdos-nfc`) con:
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
3. **Conectar tu base de datos D1 (Paso clave para que los cambios se vean en todas las cuentas y teléfonos)**:
   - Ve a **Workers & Pages -> tu proyecto -> Settings -> Bindings** (o *Functions* -> *D1 database bindings*).
   - En la pestaña de entorno **Production**, haz clic en **Add -> D1 database**:
     - **Variable name**: `DB` (el backend detecta automáticamente `DB` u otro nombre D1 válido)
     - **D1 database**: selecciona tu base de datos creada (o crea una nueva desde *Storage & Databases -> D1 SQL Database*).
   - Guarda y ejecuta un **Retry deployment** (en *Deployments* -> tres puntos del último deploy -> *Retry deployment*) para que el Worker en producción tome el enlace.
4. (Opcional) Las tablas y datos iniciales se crean automáticamente en la primera petición API; si deseas precargar tablas por consola puedes ejecutar `schema.sql` desde la pestaña *Console* de tu D1 en Cloudflare.

## 2. Migrar cambios ya guardados en tu navegador (localStorage -> D1)
Si agregaste o editaste rincones (ej. comercios nuevos o Mini Sitios) antes de conectar D1, esos cambios quedaron en el `localStorage` de ese navegador:
1. Abre la web desplegada desde ese mismo navegador/cuenta donde hiciste los cambios.
2. Ingresa al Panel Admin (mantén presionado el logo **ANIDA Recuerdos** e ingresa `ANIDA2026`).
3. Verifica que el banner superior indique **Base de datos compartida activa (Cloudflare D1)** (o pulsa **"Verificar conexión D1"**) y presiona **"Sincronizar todo a la nube"**.
4. Desde ese momento, cualquier otra cuenta de Chrome o teléfono verá exactamente los mismos lugares y cambios.

## 3. Servidor Full-Stack Node.js (`server.ts`, desarrollo local)
- Ejecución en desarrollo: `npm run dev` (`tsx server.ts`, puerto `3000`).
- Persistencia JSON en desarrollo: `.anida-spots.json`, `.anida-visitors.json` y `.anida-analytics.json`.
