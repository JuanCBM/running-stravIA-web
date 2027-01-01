# Running StravIA

Cuaderno público de rendimiento deportivo. Angular 19, componentes standalone, signals, rutas lazy, sin autenticación, backend ni API de Strava. La web consume exclusivamente un JSON estático y reducido generado a partir de `JuanCBM/athlete-data`, que sigue siendo privado.

## Desarrollo

Node.js 22 (npm 10, como GitHub Actions) y un checkout **privado mantenido fuera del directorio web**. Si cambian las dependencias, actualiza el lockfile con npm 10 y comprueba `npm ci` desde una instalación limpia: npm 11 puede resolver de otra manera dependencias peer opcionales.

```bash
npm ci
npm run data:build -- ../athlete-data
npm test
npm run build:gh-pages
npm start
```

Solo se versiona la exportación pública validada. No usar datos de ejemplo para simular una publicación: sin un JSON válido, la web muestra un estado de datos no disponibles. Las pruebas unitarias utilizan ejemplos sintéticos aislados.

Para comprobar el build real con Chromium:

```bash
npx playwright install chromium
SCREENSHOTS=1 npm run test:browser
```

La variable opcional `CHROMIUM_PATH` permite utilizar un navegador Chromium ya instalado. Las capturas son de la vista **pública filtrada**, nunca del repositorio privado.

## Sincronización y publicación

Al subir un entrenamiento a `athlete-data`, su workflow `publicar-web.yml` genera aquí la copia filtrada con `scripts/build-data.mjs`, la valida y actualiza `public/data/athlete.json` en master, lo que lanza la publicación. Necesita el secret `WEB_REPO_TOKEN` en `athlete-data`: un token de acceso limitado a este repositorio, con permiso de escritura en Contents. Se detiene si los datos no son válidos o si hay menos entrenos que en la web. El cron de Actions de este repositorio solo vuelve a desplegar la copia existente; no lee la fuente privada.

Para hacerlo a mano:

1. Lee la fuente completa fuera del proyecto, sin registrar datos brutos. Ejecuta el exportador revisado en un entorno aislado con Node y sin credenciales.
2. Ejecuta `npm run data:build -- ../athlete-data` y `node scripts/validate-public.mjs`. Ante cualquier error, pérdida inesperada de registros o fuente incompleta, detente.
3. Si cambia, actualiza exclusivamente `public/data/athlete.json` en master mediante GitHub, comprobando la revisión de partida. El historial de este archivo es público. Nunca añadas los originales.
4. Comprueba el workflow. Se conserva la configuración existente de Pages, con la rama `gh-pages` y la carpeta raíz. La publicación espera a la validación del JSON, los tests y el build. El job de publicación recibe únicamente la carpeta compilada y un manifiesto con el SHA público del build. Escribe en `gh-pages` y solicita la construcción explícita a Pages con el `GITHUB_TOKEN` temporal. Si falla algún paso, la versión anterior publicada permanece disponible. La tarea de sincronización comprueba también el resultado de Pages.

La ruta base permanece `/running-stravIA-web/`. Los enlaces usan hash routing (por ejemplo `/#/entrenos?type=running`) para que GitHub Pages los sirva directamente sin un backend ni redirecciones de 404.

Las carreras previstas salen de `planned_races` en `data/goals/<año>.json` del repositorio privado (nombre, fecha, `date_status` `confirmed` o `estimated`, `road` o `trail` y distancias). Solo se publican los nombres revisados en `PLANNED` (`scripts/build-data.mjs`). La web es siempre clara; no tiene modo oscuro.

## Contrato de publicación

El importador lee sesiones y planes declarados, y los objetivos de competición. Acepta el envoltorio v1 y la variante plana histórica; las métricas ausentes pasan a null. Verifica tipos, unidades y fechas y detiene la publicación si hay datos inválidos. Excluye sesiones explícitamente en curso/no completadas y combina marcas de duplicados declarados sin sumar de nuevo su actividad.

Solo salen los campos del esquema de `assertPublic`: fecha local, tipo y nombre revisado, métricas de distancia/tiempo/ritmo/desnivel, parciales, carreras/marcas y objetivos de plan numéricos. El identificador de navegación es derivado (fecha, deporte, ordinal), no un identificador de la fuente. El calendario de carreras de interés no inventa fechas. No se copian cadenas libres: nombres y fases se asignan con diccionarios de textos permitidos; una descripción nueva no se vuelve pública automáticamente. Cada clave nueva se excluye por defecto y el validador rechaza cualquier clave adicional del JSON público en cualquier nivel.

Se excluyen expresamente ubicación, mapas, coordenadas, horas del día, frecuencia cardiaca incluso en parciales y planes, potencia, peso, lesiones, notas, cargas de fuerza, dispositivos, IDs externos, fuente, comentarios y tokens. Para nuevas competiciones, títulos o estructuras de calendario, ampliar el mapeo de manera revisada; nunca relajar la lista blanca.

Los datos históricos son incompletos. El calendario y las comparativas reflejan solo lo registrado. Ausencia de actividad no demuestra descanso. Los totales son de running, salvo el listado multideporte. Distancias en km, duración en segundos, ritmo en segundos/km (visualización min/km) y desnivel en metros. Las semanas se calculan de lunes a domingo con calendario civil Europe/Madrid; las semanas/meses en curso se comparan hasta el mismo número de días del periodo anterior. Las marcas se muestran únicamente si están explícitas o si un tiempo de carrera corresponde exactamente a la distancia nominal. Los planes no confirmados son propuestas, no incumplimientos.

## Pruebas

- `npm test`: tests unitarios del exportador y funciones puras (privacidad, duplicados, fechas, cálculos, filtros, parciales, plan y marcas).
- `npm run build:gh-pages`: build de producción y presupuesto de JS inicial por debajo de 150.000 bytes gzip.
- `npm run test:browser`: navegación y enlaces directos, filtros URL, gráficas, marcas, teclado, consola y desbordamiento en 320, 390, 768 y 1280 px con datos válidos.
