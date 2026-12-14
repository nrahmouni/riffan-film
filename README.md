# Riffan Film

Plataforma web independiente de Riffan TV. Implementación original para un catálogo de vídeo autorizado, con búsqueda, favoritos, progreso, selección por idioma y calidad, precarga y fallback.

Versión 0.1.0: demostración funcional, no réplica del APK de ClipBox. No incluye fuentes de terceros, secretos ni contenido comercial.

Requiere Node.js 22 y FFmpeg para generar los vídeos sintéticos de prueba. `npm run media`, `npm test`, `npm start`. Docker genera las muestras automáticamente.

Despliegue independiente: ver `docs/DOKPLOY.md`. PostgreSQL, Redis, TMDB, autenticación, HLS/DASH y aplicaciones nativas quedan pendientes.
