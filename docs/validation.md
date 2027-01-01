# Validación previa al PR

Fecha de comprobación: 1 de enero de 2027, Europe/Madrid.

## Fuente y privacidad

Fuente real: `JuanCBM/athlete-data`, privada. La exportación validada contiene 123 actividades, 67 registros de plan y 11 carreras de interés. No se incluye el JSON generado en Git. La última actividad registrada es del 27 de diciembre de 2026. Dos sesiones declaradas no finalizadas se excluyen y el duplicado de la media maratón de septiembre aporta marcas sin incrementar el volumen.

No se publican títulos o descripciones libres: las denominaciones de entrenamientos proceden de una lista literal aprobable. Se conservan únicamente los nombres reconocidos de competiciones y se generalizan los demás entrenamientos. El esquema rechaza claves desconocidas, incluidas las anidadas.

No constan fechas confirmadas de las próximas competiciones en esta fuente. La cuenta atrás aparece solo cuando se dispone de fecha. Solo un plan confirmado tiene distancia comparable con una actividad; no se atribuye incumplimiento a propuestas o datos ausentes.

## Contraste de tres sesiones

Comprobación de los registros originales y la exportación pública, utilizando las unidades declaradas en el origen.

| Fecha | Distancia | Duración | Ritmo registrado | Desnivel + | Parciales |
|---|---:|---:|---:|---:|---:|
| 27/09/2026 | 21,29 km | 1:43:11 | 4:51/km | 32 m | 22 |
| 08/11/2026 | 10,00 km | 46:20 | 4:38/km | 64 m | 10 |
| 27/12/2026 | 5,37 km | 35:50 | 6:40/km | 16 m | 6 |

Las tres coinciden. En la primera sesión, el tiempo de actividad y la marca explícita de media maratón (1:42:09) son datos distintos; no se sustituye uno por otro.

## Contraste de dos semanas (running)

| Semana (lunes–domingo) | Sesiones | Suma de distancias | Tiempo total | Desnivel conocido |
|---|---:|---:|---:|---:|
| 21–27 septiembre 2026 | 5 | 6,52 + 5,14 + 4,09 + 4,37 + 21,29 = **41,41 km** | 3:40:47 | 113 m |
| 21–27 diciembre 2026 | 2 | 5 + 5,37 = **10,37 km** | 1:17:10 | 16 m (1 de 2 sesiones) |

Coinciden los totales de fuente y exportación. La falta de un dato no se transforma en cero.

## Pruebas ejecutadas

- 19 tests unitarios superados: 9 de importación/privacidad y 10 de dominio.
- Build Angular de producción superado. JS inicial con gzip: **71.107 bytes**, presupuesto 150.000.
- Chromium headless, con la ruta base real y la exportación real: seis pantallas × dos temas × cuatro anchos (48 recorridos), sin errores de consola/red ni scroll horizontal.
- Interacciones: filtros persistentes en URL, enlaces directos, selección táctil/clic de gráficos, navegación por periodos, persistencia de tema, enlace de salto al contenido con teclado y recarga.
- El despliegue no se ha ejecutado. Requiere configurar el secret y GitHub Pages según README y la posterior aprobación del PR.

## Capturas

- [320 px · Portada](screenshots/320-inicio.jpg)
- [390 px · Entrenos](screenshots/390-entrenos.jpg)
- [390 px · Portada oscura](screenshots/390-inicio-oscuro.jpg)
- [768 px · Progreso](screenshots/768-progreso.jpg)
- [1280 px · Portada](screenshots/1280-inicio.jpg)
- [1280 px · Ficha](screenshots/1280-ficha.jpg)
- [1280 px · Carreras](screenshots/1280-carreras.jpg)
- [1280 px · Plan](screenshots/1280-plan.jpg)
