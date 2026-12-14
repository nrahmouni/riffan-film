# Riffan Film — implementación independiente, matriz de hallazgos

Base documental consultada: ClipBox_Informes_MD_Ampliados_Hula.zip, en particular 01_ARQUITECTURA, 02_REPRODUCTOR, 03_FUENTES, 04_BACKEND, 05_INTERFAZ, 06_NATIVO_SUBTITULOS, 14_FASTLOAD_IDIOMAS, 15_RENDIMIENTO_FASTLOAD, Hula/17_HULA_FORMATO y Hula/18_HULA_ACTUALIZACION.

No es el código original de ClipBox. Las 52 familias de proveedores y 93 familias de extractores eran nombres estáticos, no servidores activos verificados. Los 42 binarios Hula no fueron interpretados. No se copian APK, binarios, credenciales, mecanismos protegidos ni fuentes sin autorización.

| Hallazgo de ClipBox | Riffan Film v0.2 |
|---|---|
| MovieInfo / StreamSource / Subtitle | Identificadores propios por título y episodio; TMDB/IMDb opcionales; URL, proveedor, tipo, idioma, calidad, caducidad y WebVTT |
| Catálogo TMDB | Búsqueda/tendencias de metadatos opcionales con token de servidor; títulos sin medios se identifican como no reproducibles |
| FastLoad caché 300, 72h | LRU en memoria para fuentes locales; remotas 60s o menos si caducan; deduplicación de consultas |
| Salud 3 fallos / 6h | Penalización y latencia por adaptador, estado JSON persistente si se monta volumen; cliente conserva fuente exitosa localmente |
| Resolución concurrente | Hasta ocho adaptadores declarativos HTTPS, timeout 3.5s, lista de orígenes permitidos; respuesta temprana si hay fuente local suficiente |
| Selección idioma/calidad | Filtro de formato, calidad, idioma BCP47, HDR desactivado por defecto web; idioma real depende del catálogo |
| Precarga / siguiente episodio | Solicitud anticipada al abrir ficha y al comenzar reproducción; no precarga bytes indiscriminadamente |
| HLS / DASH / MP4 | hls.js, dash.js, MP4 nativo; muestras sintéticas adaptativas y VTT generadas con FFmpeg |
| Recuperación | Fallback cliente por error o timeout inicial; conserva posición; selección manual de fuente |
| Audio/subtítulos | Selector de audio cuando el navegador/engine expone pistas; WebVTT externo, velocidad, PiP y pantalla completa si el dispositivo lo soporta |
| Hula ETag y sustitución | Configuración declarativa propia versionada por hash; relee archivo local montado cuando cambia; no descifra ni consulta Hula |
| Móvil/TV | Web responsive, enfoque por flechas, fichas y filtros; no APK ni Tizen nativo |
| Cuenta, perfiles, sincronización | Pendientes; favoritos y progreso siguen siendo locales al navegador |
| Whisper/VAD/traducción/FFmpeg audio | Pendientes; FFmpeg solo genera muestras; Dolby/DTS/HDR dependen del hardware, no certificados |
| Chromecast | Pendiente |
| Redis/PostgreSQL | Pendientes; almacenamiento JSON local para salud |
| Medición | Tiempo aproximado desde selección a evento playing, no benchmark de primer fotograma; pruebas de concurrencia, API y medios |

## Configuración
Ver DOKPLOY.md y providers.example.json. Los adaptadores son contratos propios para catálogos y CDNs con autorización. No ejecutan JavaScript externo, no extraen enlaces de sitios y no contactan servicios ClipBox. TMDB no proporciona derechos ni archivos de vídeo. El catálogo incluido sigue siendo una demostración sintética. No se pueden garantizar velocidades equivalentes sin mediciones en dispositivos y redes reales.
