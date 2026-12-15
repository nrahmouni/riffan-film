# Riffan Film v0.5
Plataforma web independiente de Riffan TV. Implementación original inspirada en los mecanismos estudiados en ClipBox: catálogo de vídeo autorizado, metadatos TMDB opcionales (tendencias, búsqueda, filtros, reparto, temporadas y episodios), adaptadores concurrentes, FastLoad, caché y salud, HLS/DASH/MP4, WebVTT, favoritos, progreso y navegación web móvil/TV.
El catálogo incluido es sintético. No incluye fuentes de ClipBox, sus binarios ni secretos. La comparación completa y los módulos pendientes están en [docs/CLIPBOX_PARIDAD.md](docs/CLIPBOX_PARIDAD.md).
Node.js 22 + FFmpeg: `npm run media && npm test && npm start`. Para probar HLS/DASH en navegador sin Docker, instalar dependencias y copiar sus bundles a public/vendor; Docker lo hace automáticamente. Desplegar como aplicación independiente en Dokploy, puerto 3000. Opcional TMDB_API_TOKEN y volumen /app/data. Ver [Dokploy](docs/DOKPLOY.md).

Inventario de referencia: [registro ClipBox](docs/CLIPBOX_REGISTRO.md). Las entradas no están conectadas ni verificadas como fuentes autorizadas.

La biblioteca administrada se vincula a TMDB por identificadores, con disponibilidad por episodio, preferencia de idioma/calidad y recarga de configuración. Véase [biblioteca de ejemplo](docs/library.example.json). La configuración real de medios sigue siendo necesaria.

Importación de archivos MP4 propios mediante identificadores TMDB, caché persistente local, métricas de reproducción, recuperación de pausas y subtítulos. Ver DOKPLOY.md. No se incluyen películas comerciales ni credenciales.

## v0.6
Índice informativo parcial de portada observado el 15 de diciembre de 2026: 99 títulos. No requiere token TMDB para mostrar nombres. No contiene archivos, enlaces de vídeo ni extractores. No sustituye a la biblioteca autorizada ni a la API de TMDB. No realiza crawling automático.

## v0.7
The public metadata index is rendered on the server (first 40 of 99 titles), independent of JavaScript and TMDB token. Production defaults to an empty playback library rather than synthetic demo titles. Existing CATALOG_FILE mounts are preserved. Assets use versioned URLs and no-store headers. /api/health reports version, index count and demo setting. No commercial video sources were added.

## v0.8
Dynamic public metadata refresh is enabled in the production Docker image. The server reads public catalog headings and title links, follows bounded listing pagination, retains the original index on failure, and exposes sync status at /api/index-status. The HTML parser has fixture tests; live access on the deployment host has not been verified. No video extraction or protected access is implemented.
