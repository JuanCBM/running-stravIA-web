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

Nunca se debe añadir el JSON generado al repositorio de código. Está excluido en `.gitignore`. No usar datos de ejemplo para simular una publicación: sin un JSON válido, la web muestra un estado de datos no disponibles. Las pruebas unitarias utilizan ejemplos sintéticos aislados.

Para comprobar el build real con Chromium:

```bash
npx playwright install chromium
SCREENSHOTS=1 npm run test:browser
```

La variable opcional `CHROMIUM_PATH` permite utilizar un navegador Chromium ya instalado. Las capturas son de la vista **pública filtrada**, nunca del repositorio privado.

## Publicación y deploy key (una vez)

1. Generar en tu equipo un par exclusivo para esta integración:
   ```bash
   ssh-keygen -t ed25519 -C "stravia-pages-readonly" -f ~/.ssh/stravia_pages_ed25519 -N ""
   ```
2. En [athlete-data → Settings → Deploy keys](https://github.com/JuanCBM/athlete-data/settings/keys), añadir el contenido de `stravia_pages_ed25519.pub`. No activar **Allow write access**.
3. En [running-stravIA-web → Settings → Secrets and variables → Actions](https://github.com/JuanCBM/running-stravIA-web/settings/secrets/actions), crear un repository secret llamado **ATHLETE_DATA_DEPLOY_KEY** y pegar únicamente allí el contenido del archivo **sin .pub**. No registrar ni compartir la clave privada en el repositorio, chats, capturas, comandos impresos o logs.
4. Si deseas, eliminar la copia privada local tras verificar el secret y conservar el mecanismo de rotación/revocación en GitHub. La clave no debe tener otros usos.
5. En [Settings → Pages](https://github.com/JuanCBM/running-stravIA-web/settings/pages), cambiar Source a **GitHub Actions** cuando se vaya a activar este nuevo workflow. Mantener `gh-pages` intacta como copia de la web anterior. No es necesario entregar un permiso de escritura sobre el código. Restringir el entorno `github-pages` a `master` si hay protección de entornos.

El workflow valida PRs sin acceder al repositorio privado. Solo publica desde `master`, por push, ejecución manual y diario a las 04:15 UTC (05:15 CET / 06:15 CEST). Un fallo de checkout, conversión, validación, test o build impide desplegar; no altera la versión publicada. La fuente privada se clona como un directorio hermano del web y se elimina antes de compilar/publicar. No se suben artefactos de datos brutos. El artefacto de Pages contiene exclusivamente `dist/running-strav-ia-web/browser`.

La ruta base permanece `/running-stravIA-web/`. Los enlaces usan hash routing (por ejemplo `/#/entrenos?type=running`) para que GitHub Pages los sirva directamente sin un backend ni redirecciones de 404.

## Contrato de publicación

El importador lee sesiones y planes declarados, y los objetivos de competición. Acepta el envoltorio v1 y la variante plana histórica; las métricas ausentes pasan a null. Verifica tipos, unidades y fechas y detiene la publicación si hay datos inválidos. Excluye sesiones explícitamente en curso/no completadas y combina marcas de duplicados declarados sin sumar de nuevo su actividad.

Solo salen los campos del esquema de `assertPublic`: fecha local, tipo y nombre revisado, métricas de distancia/tiempo/ritmo/desnivel, parciales, carreras/marcas y objetivos de plan numéricos. El identificador de navegación es derivado (fecha, deporte, ordinal), no un identificador de la fuente. El calendario de carreras de interés no inventa fechas. No se copian cadenas libres: nombres y fases se asignan con diccionarios de textos permitidos; una descripción nueva no se vuelve pública automáticamente. Cada clave nueva se excluye por defecto y el validador rechaza cualquier clave adicional del JSON público en cualquier nivel.

Se excluyen expresamente ubicación, mapas, coordenadas, horas del día, frecuencia cardiaca incluso en parciales y planes, potencia, peso, lesiones, notas, cargas de fuerza, dispositivos, IDs externos, fuente, comentarios y tokens. Para nuevas competiciones, títulos o estructuras de calendario, ampliar el mapeo de manera revisada; nunca relajar la lista blanca.

Los datos históricos son incompletos. El calendario y las comparativas reflejan solo lo registrado. Ausencia de actividad no demuestra descanso. Los totales son de running, salvo el listado multideporte. Distancias en km, duración en segundos, ritmo en segundos/km (visualización min/km) y desnivel en metros. Las semanas se calculan de lunes a domingo con calendario civil Europe/Madrid; las semanas/meses en curso se comparan hasta el mismo número de días del periodo anterior. Las marcas se muestran únicamente si están explícitas o si un tiempo de carrera corresponde exactamente a la distancia nominal. Los planes no confirmados son propuestas, no incumplimientos.

## Pruebas

- `npm test`: tests unitarios del exportador y funciones puras (privacidad, duplicados, fechas, cálculos, filtros, parciales, plan y marcas).
- `npm run build:gh-pages`: build de producción y presupuesto de JS inicial por debajo de 150.000 bytes gzip.
- `npm run test:browser`: navegación y enlaces directos, filtros URL, modo oscuro, teclado, consola y desbordamiento en 320, 390, 768 y 1280 px con datos válidos.
