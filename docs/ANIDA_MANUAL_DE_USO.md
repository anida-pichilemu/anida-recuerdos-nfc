# MANUAL DE USO · ANIDA RECUERDOS (FRENTE AL USUARIO Y ADMINISTRACIÓN)
Versión documental: 2026.12.10 · Cloud D1 Sync

## 1. PERFILES DE USUARIO EN LA PLATAFORMA

### A. Turista en Terreno (Guía Simple y Pasaporte · `/?guia=<id>`)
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
   * Al llegar físicamente a un local con QR y escanearlo (`/?rincon=<id>&checkin=1`), se muestra la celebración de visita desbloqueada y el sello queda registrado en tu pasaporte.
   * En la sección inferior **"Conoce la experiencia completa ANIDA"** se explica qué es el imán físico NFC y se enlaza a **ANIDA Web** (`https://anida-web.anida-pichilemu.workers.dev/`).

### B. Dueño o Administrador de un Rincón (Comercio / Mirador)
Aplica exclusivamente a rincones que tienen activa la opción **"Es Mini Sitio / Comercio con QR"** (`hasMiniSite = true`):
1. **Acceso al Panel del Rincón**:
   * Mediante el link directo `/?rincon=<spotId>&portal=1` o desde el botón **"Panel Dueño & QR"** (habilitado para administradores).
2. **Funciones Disponibles**:
   * Visualizar el contador en vivo de visitas registradas por QR y el historial reciente con etiqueta diferenciada (**Comprador Álbum** vs **Guía**).
   * Editar en tiempo real el nombre del encargado, WhatsApp/teléfono, correo, sitio web, horario ideal, tip y **beneficio por escanear QR**.
   * Generar, copiar o descargar en PNG de alta resolución el **Código QR de Check-in** para imprimir y exhibir en caja o vitrina.

### C. Comprador / Propietario de Imán NFC (`/?lugar=<id>`)
1. Al acercar el celular al imán físico, abre el **Álbum del Destino**.
2. Puede cambiar entre 5 vistas: **Mosaico**, **Formato original**, **Presentación**, **Mapa e Historia** y **Rincones ocultos**.
3. En modo Dueño/Configurador (`&configurador=1` o `&owner=1`):
   * Puede **Subir recuerdos** (hasta 30 fotos y 5 videos de máx. 15s por defecto) con lectura automática de coordenadas GPS y fecha desde metadatos EXIF.
   * Puede editar historia, portada, música de Spotify y datos de anfitrión del sitio, además de destacar fotos, reordenarlas o mover pines en el mapa.

### D. Administrador Maestro ANIDA (Panel Backend Oculto)
* **Activación**: Mantener presionado el logo **"ANIDA Recuerdos"** por 1,2 segundos o hacer doble clic sobre él e ingresar la clave maestra.
* **Indicador de Base de Datos Compartida**: En la parte superior del panel aparece el estado de sincronización (**Cloudflare D1 / Express conectado** o **Solo navegador local** si falta enlazar `DB` en Cloudflare Pages) y el botón **"Sincronizar todo a la nube"**, que sube cambios guardados previamente en el navegador actual (ej. rincones nuevos o editados antes de activar la base de datos) hacia el servidor compartido sin sobrescribirlos.
* **Pestañas del Panel**:
  1. **Links NFC y Sitios**: Crear sitios/eventos (con autocompletado OpenStreetMap + Wikipedia), generar URLs de chip NFC, Guía Simple, Configurador y Portal Dueño, copiar enlaces, grabar chips vía Web NFC (Chrome Android), exportar links CSV y **Descargar ZIP Fuente** actualizado.
  2. **Métricas y Rastreo**: Observatorio con filtro por destino, mapa de orígenes vs calor por sector, desglose entre **Visitantes Solo Guía** y **Compradores de Álbum**, registro de visitantes con filtro de segmento y exportación **CSV**.
  3. **Configurador de Rincones**: Crear/editar/eliminar rincones por sitio, ubicar coordenadas en mapa interactivo (con detección automática de dirección/sector), gestionar categorías personalizadas, activar el diferenciador **"Mini Sitio + Check-in QR"** y previsualizar/administrar cada mini sitio.
  4. **Visualizador (Soporte)**: Inspección rápida de sitios y respaldo JSON en vivo.
  5. **Manual & Pitch CORFO**: Acceso a Dossier CORFO, Manual de Uso, Manual Técnico y Guía Operacional actualizados.