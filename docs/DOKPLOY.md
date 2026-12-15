# Despliegue independiente en Contabo
El repositorio nrahmouni/riffan-film se despliega como proyecto independiente. No modificar Riffan TV.
1. Crear proyecto Riffan Film, aplicación riffan-film-web.
2. Seleccionar GitHub, repositorio nrahmouni/riffan-film, rama main, Dockerfile, contexto /.
3. Puerto interno 3000, sin publicar puertos de bases de datos.
4. Asociar dominio propio. Propuesta: riffanfilm.duckdns.org (no verificada), apuntar al VPS y activar HTTPS.
5. Desplegar y comprobar logs, /api/health, /api/catalog, reproducción y certificado.
6. No necesita PostgreSQL ni Redis para el demo. Guardar credenciales futuras solo en Environment de Dokploy, nunca en Git. Crear usuario/base de datos dedicados y ACL Redis separada cuando se implementen adaptadores.

## v0.2
No cambiar puertos, dominios ni servicios de Riffan TV. Construir solo riffan-film. Si el autodeploy está conectado, un push a main puede iniciar la compilación. Para retener salud entre despliegues, montar un volumen exclusivo de Riffan Film en /app/data (UID 1000 escribible). Opcional: TMDB_API_TOKEN en Environment para metadatos. CATALOG_FILE y PROVIDERS_FILE deben apuntar a archivos administrados por ti dentro del contenedor; MEDIA_ORIGINS enumera los orígenes HTTPS de tus APIs/CDN autorizados, separados por comas. No hacen falta credenciales para arrancar la demo. Los proveedores devuelven JSON {sources:[{id,url,type,quality,language,expiresAt,subtitles:[]}]} y deben permitir CORS para los manifiestos y segmentos de vídeo. No insertar contraseñas en archivos de Git. La API de proveedores no es un proxy de URL arbitraria.

## v0.3 — catálogo TMDB
Configurar TMDB_API_TOKEN (API Read Access Token) en Environment del servicio riffan-film, guardar y redesplegar. Nunca copiar tokens de otra aplicación. La ficha y temporadas se solicitan bajo demanda. La demo y los medios autorizados se mantienen independientes; un resultado de metadatos no implica vídeo disponible. No se necesitan cambios en Riffan TV.

## v0.4 — biblioteca vinculada y disponibilidad
CATALOG_FILE apunta a un JSON montado en /app/data (o usa la demo incorporada). Relee los cambios sin reiniciar. Cada película/serie puede llevar tmdbId, imdbId; cada episodio tiene id, season, number, languages y sources. Para usar adaptadores propios en un episodio, declarar providerIds explícitamente y configurar el correspondiente identificador en PROVIDERS_FILE. El archivo debe representar derechos de distribución existentes. Ver library.example.json. No se consultan proveedores para títulos arbitrarios de TMDB. Solo se ofrecen fuentes normalizadas y orígenes permitidos. Si el catálogo configurado es inválido, se desactiva la reproducción hasta corregirlo. El estado de configuración puede verificarse en /api/config. No modificar servicios de Riffan TV.

## v0.5 — importar archivos de vídeo propios (sin fuentes alternativas)
Si se dispone de archivos MP4 autorizados, montar un directorio dedicado del VPS en /app/media-owned del contenedor Riffan Film. Configurar MEDIA_DIR=/app/media-owned, CATALOG_FILE=/app/data/catalog.json y TMDB_API_TOKEN con el token propio de lectura. Desde la terminal del servicio Riffan Film ejecutar npm run import. Nombres admitidos: movie-TMDBID-es-ES-1080p.mp4 y tv-TMDBID-s01e02-es-MX-720p.mp4, sustituyendo TMDBID por el identificador numérico auténtico de cada obra. Puede acompañarse de un WebVTT con el mismo nombre base. El importador obtiene título, imágenes y episodios de TMDB y escribe el catálogo de forma atómica; no descarga vídeos, no incorpora fuentes ajenas y no cambia Riffan TV. El montaje de MEDIA_DIR sustituye el directorio de muestras. Si no existen archivos válidos, el catálogo previo queda intacto. Los cambios en medios importados se aplican al ejecutar de nuevo el importador; --replace sustituye el catálogo, usar únicamente si se desea esa operación. No utilizar nombres de ejemplo como identificadores de películas reales.

FastLoad persiste resultados de archivos locales y salud en STATE_FILE si /app/data está montado. Los enlaces remotos no se guardan en disco. Los controles de subtítulos, saltos y métricas se ejecutan en el navegador; dependen de sus APIs. Esta versión no conecta el backend privado ni los proveedores de ClipBox.

## v0.7 — comprobar el despliegue
La portada contiene 40 fichas renderizadas directamente por el servidor, del índice de 99 títulos. Se desactiva el catálogo de pruebas por defecto en producción. No eliminar montajes de medios existentes ni servicios de Riffan TV. Tras desplegar el nuevo commit, /api/health debe responder version: 0.7.0, indexTitles: 99, demoMode: false. /api/public-index permite comprobar los 99 títulos paginados. Si la versión es distinta, redeplegar únicamente riffan-film desde main. El índice es informativo, no una colección de vídeos.

## v0.8 — sincronización de metadatos
El Dockerfile activa MOVIDY_SYNC=1; se puede desactivar con 0 en Environment. Montar /app/data para conservar MOVIDY_CACHE_FILE=/app/data/movidy-index.json. Actualización cada 15 minutos, máximo 8 páginas de listado por ciclo, copia anterior si hay errores. /api/index-status indica total, último éxito, páginas pendientes y errores. MOVIDY_METADATA_FEED es opcional: solo una URL HTTPS de metadatos de movidy.work o movidy.pw, sin redirecciones. No se garantiza el catálogo histórico completo ni se extraen URLs de reproducción. Para reproducción usar CATALOG_FILE y proveedores autorizados configurados.
