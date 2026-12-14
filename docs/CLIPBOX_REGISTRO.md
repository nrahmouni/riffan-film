# Registro de referencia — ClipBox 1.6.3.2
Fuente: análisis estático del APK entregado por el usuario, documentos 12_REGISTRO_PROVEEDORES.md y 14_FASTLOAD_IDIOMAS.md. El inventario identifica clases; no constituye una lista de reproducción, prueba de autorización o disponibilidad. Ninguna entrada está conectada por este inventario.
| Idioma | Entradas estáticas observadas |
|---|---|
| DE | Einschalten, Filmpalast, HDFilme, MEGAKino, MStream, SerienStream |
| EN | Anikoto, MKissa, Ridomovies, SFlix, StreamingCommunity |
| ES | Anime Online Ninja, AnimeAV1, Animefenix, AnimeFLV, Cine24h, CineCalidad, CineHax, Cuevana 3, Doramasflix, Fanpelis, FlixLatam, JKAnime, La Cartoons, Latanime, MAGISTV, PelisflixHD, Poseidonhd2, Series Turcas, SeriesFlix, SoloLatino, TioAnime |
| FR | Frembed, FrenchAnime, FrenchManga, FrenchStream, Kidraz, Wiflix |
| IT | Altadefinizione01, AnimeSaturn, AnimeUnity, AnimeWorld, CB01, StreamingCommunity |
| PL | FilmyOnline, Zaluknij |

FastLoad observó otras familias y variantes: Citadel (hi, ta, te, kn, bn, ml, ko, ja, es, fr), VidRockNet (hi, ta), VidSrcBuzz (te), Lampac (en, ru, hi, pt), PurStream (fr), Qfilm (ar), Videasy (dinámico), AniLight, Megaplay, ReCloud, AniStream, Miruro. Estas son etiquetas internas y no equivalen a pistas de audio reales.

## Correspondencia del catálogo
ClipBox: TmdbMovie/TmdbDetail/TmdbImages/TmdbExtras → MovieInfo (TMDB/IMDb, título, año, idioma original, temporada, episodio, duración, anime) → StreamSource/Subtitle. Riffan Film implementa sus propios contratos con esa separación. TMDB es la única fuente externa de metadatos integrada. El catálogo del APK no contiene un listado completo de títulos en directo.
## Limitaciones
No se han recuperado los servidores dinámicos Hula ni las licencias. No se conectan automáticamente servicios de vídeo de terceros. Los adaptadores propios admiten únicamente orígenes administrados y autorizados; no se ha copiado código de ClipBox.
