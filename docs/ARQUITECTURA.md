# Arquitectura
Web HTML5, Node.js HTTP, catálogo JSON local, caché en memoria (300 entradas, TTL 72h), ranking por idioma y calidad, módulo de salud probado unitariamente, favoritos y progreso localStorage, precarga de resolución y fallback del reproductor, MP4 con HTTP Range.
La distribución de fuentes es exclusivamente un catálogo autorizado. No se utiliza código extraído de ClipBox.
Pendiente: PostgreSQL/Redis, autenticación, TMDB para metadatos, HLS/DASH, telemetría real, aplicaciones nativas y verificación en Smart TV. No hay benchmark de arranque real. 

## v0.2
FastLoad separa configuración validada, adaptadores concurrentes, deduplicación, ranking, expiración y salud persistente. El catálogo de metadatos TMDB está separado del catálogo reproducible. El reproductor web admite HLS/DASH mediante bibliotecas incluidas en Docker y MP4, con selección de fuente, WebVTT y controles adicionales. Véase CLIPBOX_PARIDAD.md para las limitaciones.
