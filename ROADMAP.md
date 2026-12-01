# Propuestas de Mejora — eco-metrics earth 🌍

Este documento registra todas las propuestas de mejora identificadas para el proyecto. Cada propuesta se trabajará en sesiones independientes siguiendo el workflow SDD (Spec-Driven Development).

---

## Estado del Proyecto (28 Nov 2026)

| Aspecto          | Estado | Nota                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tests            | ✅     | Unit (web, api, shared) y E2E (chromium completo + 4 browsers con los checks `@smoke`) pasando, 0 errores                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Lint             | ✅     | Sin warnings                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Build            | ✅     | Compila correctamente                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| CI               | ✅     | Una corrida por push en cualquier branch (`permissions` mínimos, `concurrency` que cancela corridas reemplazadas sin cortar deploys); guardia de lockfile podado del API; build de la imagen Docker del API sin publicarla cuando cambian sus inputs; E2E en 4 shards en paralelo con el resto de los checks (la verificación tarda ~6 min en vez de ~13: 6,5 en `develop` y 5,7 en `main`, medidos el 27 Nov 2026) y salteado en pushes que solo tocan docs; el nombre del job gate es contrato con Vercel Deployment Checks; los PR `develop → main` se completan solos al abrirse (título con la versión prevista y descripción con releases por paquete, qué se deploya y commits por tipo)                                                                                                                                                                                                                                                                                                                                                                                                                            |
| CD / Deploy      | ✅     | web: Vercel en `eco-metrics.earth` (producción retenida por Deployment Checks hasta CI verde y la API de producción desplegada y sirviendo; verificado en el merge a `main` del 27 Nov 2026); api: Cloud Run vía `deploy-api.yml` llamado desde CI (`main` → `eco-metrics-api`, `develop` → `eco-metrics-api-dev`, que consumen los previews de Vercel), imagen reproducible desde lockfile podado, una imagen por entorno en Artifact Registry con cleanup que conserva las últimas 3                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Dependencias     | 🟡     | Producción sin advisories (`npm audit --omit=dev` limpio). Dependabot alerts activas (los PRs automáticos de seguridad quedan apagados porque GitHub los abre contra `main`). Los `overrides` de `package.json` fuerzan versiones corregidas; el de `undici@^7` existe porque `nx` pinnea `undici` 7.29.0 con advisories altas: quitarlo cuando `nx` lo traiga corregido. Queda abierta una sola alerta, moderada y de desarrollo: `minimatch` (GHSA-g3hv-75wg-m249). La de `glob` (GHSA-3g3m-2fjr-6pw4) la autodescartó GitHub por ser de desarrollo, pero las versiones vulnerables siguen instaladas. Las dos las traen `nx`, `jest`, `@swc/cli` y el `npm` empaquetado; el fix está en la siguiente major, así que no se fuerza override                                                                                                                                                                                                                                                                                                                                                                               |
| Coverage         | ✅     | Medido con Jest                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| E2E              | ✅     | Playwright en 5 browsers (chromium corre todo; firefox, webkit y los dos mobile solo los checks `@smoke`), en CI, arranque determinista y proveedores simulados con un servidor de fixtures local (OWID, Copernicus, NOAA LSA, GBIF y World Bank; sin red)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Theming          | ✅     | Light/dark mode con toggle, persistencia (localStorage) y zero-flash (spec `theme-toggle` + `theme-system`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Monitoreo        | ✅     | Logs JSON del API en formato Cloud Logging (`severity`, `requestId`, trace de Cloud Run, Error Reporting) y Sentry en web y API (source maps, alertas por email, también cuando un snapshot tapa la falla de un proveedor, y un uptime monitor sobre la home, configurados según `docs/deploy/sentry.md`), y analytics sin cookies (Vercel Web Analytics y Speed Insights muestreado al 50%, solo en producción, con la página `/privacy/`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Datos reales** | 🟡     | **9 de 12 categorías con datos.** Con proveedor en vivo: `co2-emissions`, `global-temperature`, `energy-sources` y `deforestation` (OWID; esta última con FAO FRA 2025 y Global Forest Watch como orígenes, un endpoint por fuente), `ocean-health` (Copernicus Climate Pulse, OWID y NOAA LSA, una sección y un endpoint por proveedor) y `endangered-species` (GBIF con el checklist de la Red List que publica la propia IUCN, OWID para el Living Planet Index y World Bank para las especies amenazadas por país, un endpoint por proveedor). Mixta: `air-quality` (PM2.5 de SatPM y emisiones de CEDS en vivo por OWID; años de vida perdidos de AQLI 2025, población expuesta de SatPM y fuentes de McDuffie et al. 2021 como datasets estáticos). Con dataset estático: `water-footprint` y `waste-recycling` (World Bank What a Waste 3.0). Contrato `502` ante fallas del proveedor, snapshots en GCS como respaldo, chequeo en `GET /api/v1/health/dependencies` y atribución en `/data-sources/`. Las 3 restantes siguen como placeholders y hay 3 categorías nuevas planeadas (ver Estrategia de Proveedores) |

---

## 🌐 Estrategia de Proveedores de Datos

> Solo proveedores **libres para uso comercial** (con atribución). En uso: OWID (CC BY; también como vía a FAO FRA 2025, cuyos términos suman no usar los datos para promocionar productos ni sugerir respaldo de FAO, y a Global Forest Watch, y al Living Planet Index de WWF y ZSL), Copernicus Climate Pulse (CC BY 4.0), NOAA LSA (dominio público), World Bank What a Waste 3.0 (CC BY 4.0, estático), World Bank Open Data (CC BY 4.0, especies amenazadas por país) y GBIF (CC BY 4.0, el checklist de la IUCN Red List). El detalle de cada fuente y los descartes están en `docs/data-sources/`. Las colecciones de Postman validadas están en `postman/`.

**Candidatos para las categorías pendientes:**

| Proveedor                        | Licencia        | Aporta                                                                                                             |
| -------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------ |
| **OWID**                         | CC BY           | Series país-año de casi todas las categorías (Grapher CSV, ya integrado)                                           |
| **NOAA** (GML, NSIDC, NCEI, CRW) | Dominio público | Series casi en tiempo real: CO₂ ppm mensual (Mauna Loa), sea ice diario, estrés de corales                         |
| **World Bank Open Data**         | CC BY           | REST JSON por país/indicador (sin key): área forestal, especies amenazadas, PM2.5, estrés hídrico y acceso al agua |
| **WRI Aqueduct 4.0**             | CC BY 4.0       | Estrés hídrico por país y provincia, actual y proyectado a 2030, 2050 y 2080 (descarga estática)                   |

**Descartados para producción comercial (solo prototipos):**

- **Open-Meteo** — el tier gratuito es **solo no comercial**.
- **IUCN Red List API v4 y IUCN Spatial Data** — solo no comercial (la vía comercial es IBAT). Los conteos por categoría salen del checklist que la propia IUCN publica en GBIF bajo CC BY 4.0 (dataset `19491596-35ae-4a91-9a98-85cf505f1bd3`), sin key. Riesgo residual aceptado: que los términos generales de la IUCN se lean por encima de la licencia declarada del dataset; la API valida esa licencia en cada lectura y, si cambia, la sección cae a su snapshot. El mismo razonamiento y el mismo riesgo valen para las series de especies amenazadas de World Bank.
- **Contadores de especies amenazadas de OWID (derivados de la IUCN)** — figuran como "© IUCN" bajo los términos de la IUCN, sin licencia CC BY declarada en la que apoyarse.
- **Red List Index** (IUCN y BirdLife, vía OWID o UN SDG) — BirdLife DataZone §9 limita el uso de los datos, la IUCN lo licencia bajo sus propios términos y la versión de las Naciones Unidas viene con términos de la ONU: no hay una licencia abierta clara.
- **Protected Planet / WDPA** — solo no comercial.
- **EM-DAT** (desastres naturales, también vía OWID) — licencia restrictiva de UCLouvain, no comercial.
- **WHO/UNICEF JMP directo** (acceso al agua) — CC BY-NC-SA 3.0 IGO. El mismo indicador por World Bank (`SH.H2O.SMDW.ZS`) figura como CC BY 4.0: usar esa vía.

### Categorías pendientes

| Categoría         | OWID                                              | NOAA                            | World Bank       | Métrica inicial sugerida                        |
| ----------------- | ------------------------------------------------- | ------------------------------- | ---------------- | ----------------------------------------------- |
| plastic-pollution | ✅ producción, mismanaged, fate                   | 🟡 Marine Debris (estático)     | —                | Global plastics production (OWID)               |
| reforestation     | 🟡 forest area neto (proxy, ya integrado)         | —                               | 🟡 área forestal | Net forest change (OWID/FAOSTAT)                |
| glacier-melting   | ✅ mass balance glaciares de referencia           | ✅ sea ice index diario (NSIDC) | —                | Sea ice extent (NOAA) o mass balance (OWID)     |
| air-quality       | ✅ Implementado: PM2.5 (SatPM) y emisiones (CEDS) | —                               | —                | OWID en vivo + AQLI, SatPM y McDuffie estáticos |

> ⚠️ **reforestation** reutilizaría el endpoint `/api/v1/deforestation/forest-area` (FAO FRA 2025), pero el mapa de cambio neto desde 1990 de deforestation ya muestra las ganancias: hace falta una métrica de ganancia propia (p. ej. expansión forestal de FRA, validando que OWID la publique). Global Forest Watch licencia por dataset: tree cover gain (Hansen/UMD) hay que revisarlo antes de usarlo, aunque tree cover loss by dominant driver sea CC BY 4.0. Si no aparece una métrica que la diferencie de verdad, evaluar unificarla con deforestation.

> ⚠️ **air-quality en tiempo real** no tiene opción comercial-safe sin key: Open-Meteo es no comercial y OpenAQ tiene licencias heterogéneas. Opción viable: **OpenWeatherMap Air Pollution** (ODbL, comercial OK con atribución, key gratuita) — postergado: la página muestra promedios anuales.

### Categorías nuevas planeadas

Foco ecológico: cada una tiene un dato principal y otros de contexto. Las tres se suman a `ECO_CATEGORIES` recién cuando tengan datos, para no agregar placeholders. Licencias tomadas de la metadata de OWID o de la página del proveedor: confirmarlas en la fuente original en la spec de cada una.

- **Water Scarcity** (`water-scarcity`; título SEO "Water Stress by Country"). El eje es el estrés hídrico; `water-footprint` sigue aparte como consumo.
  - **Principal:** nivel de estrés hídrico por país, extracción sobre agua disponible descontando el caudal ecológico (ODS 6.4.2, FAO AQUASTAT vía World Bank `ER.H2O.FWST.ZS`, CC BY 4.0, 2000–2023), y WRI Aqueduct 4.0 (CC BY 4.0) para las proyecciones a 2030, 2050 y 2080.
  - **Contexto:** extracción por sector (agricultura ~70%), agua renovable por persona y extracción total (AQUASTAT, CC BY 4.0) y acceso a agua potable segura (World Bank `SH.H2O.SMDW.ZS`, nunca JMP directo).
  - La versión de OWID del indicador de estrés figura como "© United Nations": tomarlo de World Bank.
- **Wildfires** (`wildfires`). GWIS (Copernicus/JRC) vía OWID, CC BY 4.0, ya integrado como proveedor.
  - **Datos:** área quemada por país (2002–2025) y por tipo de vegetación (bosques, sabanas, matorrales y pastizales, cultivos), % del territorio quemado, cantidad de incendios, emisiones de CO₂ y PM2.5 de los incendios (2003–2026) y el año en curso semana a semana contra los anteriores (actualización ~mensual; el año en curso viene incompleto).
  - Conecta con `deforestation` (el fuego es una de las causas de tree cover loss) y con `air-quality` (PM2.5).
  - **Fuera de alcance:** desastres en general (EM-DAT no es comercial); sequía (Global Drought Observatory publica solo grillas GeoTIFF/NetCDF, sin cifras por país, y la licencia no está confirmada); olas de calor (solo grillas ERA5). Por eso el nombre es Wildfires y no Extreme Weather.
  - **Al sumarla, cambiar el ícono de `deforestation`:** hoy es un árbol en llamas y se confundiría con Wildfires.
- **Greenhouse Gases** (`greenhouse-gases`). Categoría propia y no sección de `co2-emissions`, porque suma gases que no son CO₂. Reparto: `co2-emissions` mide el CO₂ emitido por país; esta, cómo se acumulan todos los gases en la atmósfera, más las emisiones de los que no son CO₂.
  - **Principal:** concentración mensual de CO₂, metano y N₂O (NOAA GML; la tabla de arriba lo da como dominio público, pero OWID registra CC BY 4.0 para CO₂ y metano: confirmar en NOAA y atribuir igual. El N₂O hay que tomarlo de NOAA directo).
  - **Contexto:** CO₂ de los últimos ~800.000 años por núcleos de hielo (EPA vía OWID, dominio público) y emisiones de metano y N₂O por país (OWID, licencia a verificar).
  - "CO2 levels" es la búsqueda fuerte: que aparezca en la intro y en el título SEO.
  - **Capa de ozono (sección propia, historia positiva):** área máxima anual del agujero antártico (NASA Ozone Watch vía OWID `antarctic-ozone-hole-area`, CC BY según OWID, 1979–2025) y concentración de CFC-11 (NOAA GML HATS, hasta 2026), para contar el Protocolo de Montreal: los CFC destruyen el ozono y además son gases de efecto invernadero potentes. Aclarar en el texto que el agujero **no** es la causa del calentamiento, que el área varía mucho de un año a otro y que es ozono estratosférico, no el que se respira (ese sería de `air-quality`). Los consumos de sustancias controladas de UNEP vía OWID no declaran licencia: no usarlos sin confirmarla.
  - **Un solo número fácil de entender:** índice AGGI de NOAA (`https://gml.noaa.gov/aggi/AGGI_Table.csv`): todos los gases juntos equivalen a 544 ppm de CO₂ en 2025 y calientan un 56% más que en 1990. Trae también el aporte de cada gas, útil para "qué gas calienta cuánto".
  - **Endpoints de NOAA GML probados (30 nov 2026):** `webdata/ccgg/trends/co2/co2_mm_mlo.csv` (hasta oct 2026), `ch4/ch4_mm_gl.csv` y `n2o/n2o_mm_gl.csv` (hasta ago 2026), sin key.
  - **Frontera con `air-quality`:** SO₂, NOx, CO, NH₃, carbono negro y compuestos orgánicos volátiles van en `air-quality`; el metano va acá aunque también forme ozono a nivel del suelo. Enlaces cruzados entre ambas y `co2-emissions`: comparten fuentes, pero no son el mismo problema (uno calienta el planeta, el otro afecta la salud). La página abre con concentraciones, no con emisiones por país, para no duplicar `co2-emissions`.
  - Como en todo el sitio: datos simples, un gancho por sección y textos sin jerga.

---

## 🔴 Crítico / Alta Prioridad

_Sin propuestas abiertas._

---

## 🟡 Importante / Media Prioridad

_Sin propuestas abiertas._

---

## 📋 Plan de Acción Sugerido

Si no estás seguro por dónde empezar, este es el orden recomendado:

1. Sumar las categorías pendientes con los proveedores ya evaluados (ver Estrategia de Proveedores de Datos), empezando por la más barata: `wildfires` (OWID).

D1 (TypeScript 7) queda como seguimiento pasivo — sin acción por ahora.

---

## 🟠 Mantenimiento / Dependencias

> Seguimiento de dependencias que no se pueden actualizar todavía (majors bloqueadas o en evaluación).

### D1: Evaluación de TypeScript 7 (tsc nativo en Go)

Solo seguimiento — el salto 5.9 → 7.0 es un rewrite del compilador. No upgrade hasta validar compatibilidad con NX/Next/SWC y estabilidad del ecosistema.

**Estado:** Solo seguimiento

---

## Notas

- **Dificultad:** escala 1-10 donde 1 es trivial y 10 es extremadamente complejo
- Cada propuesta se trabajará en sesiones independientes
- Antes de implementar, se creará una propuesta OpenSpec siguiendo el workflow SDD
- Este documento se actualizará conforme se completen propuestas
- **Al eliminar un plan o una idea del backlog, renumerar todos los `Ixx` o `Pxx` siguientes** para mantener la secuencia continua sin huecos

---

## 💡 Ideas — Backlog de mejoras identificadas

Lista de hallazgos del análisis de repositorio, ordenados por prioridad (más crítico primero). Cada ítem puede convertirse en una propuesta formal siguiendo el workflow SDD.

### 🟡 Testing

- **I01.** Sin tests de accesibilidad unitarios con `jest-axe`. Los tests E2E con `@axe-core/playwright` ya auditan todas las páginas (a11y.spec.ts), lo que cubre el 80% del valor. La integración a nivel componente unitario es deseable pero no prioritaria — solo suma valor si crece mucho la cantidad de componentes.

### 🟢 CI/CD

- **I09.** Analizar GitHub Environments (`production` / `development`) para el deploy de la API, disponibles gratis desde que el repo es público. Ventajas posibles: que GitHub restrinja el deploy a producción a `main`, aprobación manual opcional antes de producción, variables por entorno en vez del sufijo `_DEV` e historial de deploys en el repo. Solo evaluar; adoptarlo requiere spec.
- **I15.** Dominio `dev.eco-metrics.earth` para `develop`. Antes de agregarlo, pasar la Deployment Protection del proyecto de `all_except_custom_domains` a Standard Protection: hoy los dominios propios quedan públicos y `dev.` sería indexable como copia de producción. Después: dominio en Preview con rama `develop`, `NEXT_PUBLIC_SITE_URL` de Preview solo para `develop` y el origen en `CORS_ORIGIN_DEV`. Opcional: que `scripts/vercel-ignore.sh` permita forzar un build, porque hoy un Redeploy del mismo commit siempre se cancela (diff vacío) y un cambio de variable `NEXT_PUBLIC_*` espera al próximo commit que toque la web. Sin apuro: la URL fija de la rama ya existe y está protegida. Dificultad: 2/10.

### 🟢 Configuración / Build

- **I03.** `legacy-peer-deps=true` en `.npmrc` — workaround porque `eslint-plugin-jsx-a11y@6.10.2` no declara ESLint 10 en sus peer deps. PR [#1081](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/pull/1081) abierto. Eliminar cuando se publique un release con soporte.
- **I04.** Sin Storybook ni documentación visual de componentes. Hay 111 componentes, 94 sin contar los 17 íconos (27 Nov 2026), por encima del umbral de ~40 fijado para reconsiderarlo; muchas piezas genéricas (explorador por país, panel de chart, tablas, atribución) ya tienen tests unitarios. Reevaluar si el overhead de configuración y mantenimiento se justifica.
- **I14.** Dependabot para npm: hoy solo cubre Docker y GitHub Actions, y las actualizaciones de paquetes se revisan a mano con `npm outdated`. Sumar el ecosistema `npm` contra `develop`, semanal, agrupando parches y minors en un PR y dejando las majors aparte (las de toolchain requieren spec). Validar que respete las versiones exactas, los workspaces y el lockfile podado del API. Simple de configurar; el costo es revisar los PRs.

### 🟡 Datos / Proveedores

- **I08.** Detectar el país del visitante (p. ej. headers de geolocalización de Vercel) y preseleccionarlo o resaltarlo en los selectores de país — hoy los selectores de `co2-emissions`, `global-temperature`, `energy-sources` y `deforestation` arrancan siempre en World. Sin detección en el cliente ni cookies; hay que cuidar que el HTML cacheado por ISR no dependa del visitante (la preselección tendría que aplicarse en el cliente). Dificultad: 3/10. Requiere: spec OpenSpec.
- **I10.** Ocean health — fuentes más actuales y representativas. En cada caso revisar licencia comercial, acceso (key o login), frecuencia de actualización y formato:
  - **Nivel del mar:** el archivo de NOAA LSA no se actualiza desde feb 2025 y se publica "for experimental use only". Evaluar NASA (GSFC/JPL) o Copernicus/AVISO.
  - **Calor oceánico:** de las series que publica OWID, CSIRO termina en 2015 e IAP y MRI/JMA en 2020; solo NOAA sigue, y cada una usa su propia referencia. Evaluar una fuente única y actualizada (NOAA NCEI directo o IAP).
  - **pH:** hoy es una sola estación (Hawaii). Evaluar un pH superficial global (p. ej. Copernicus Marine).
- **I11.** Ocean health — cifras que faltan en el panel: sumar la aceleración de la suba del mar y una cifra de calor oceánico.
- **I12.** Ocean health — indicadores faltantes: olas de calor marinas y estrés térmico de corales (NOAA Coral Reef Watch, dominio público). Biodiversidad marina, más adelante.

### 🟢 Producto

- **I13.** Investigar multi-idioma: viabilidad y costo (i18n del App Router, rutas por idioma con `hreflang` y sitemap, traducción de copys, cifras y fechas, datos de proveedores que solo vienen en inglés), qué idiomas incluir según la audiencia (español como primer candidato) y el impacto en SEO, caché e E2E. Solo evaluar; adoptarlo requiere spec.
- **I17.** Contenedor desplegable de información adicional en cada categoría, con contenido propio y distinto en cada una: aclaraciones, texto explicativo basado en las cifras de la página o citas de frases alusivas al tema. Suma texto propio e indexable (hoy CO2 tiene unas 200 palabras fuera de las tablas). A analizar: qué tipos de contenido van en cada categoría, ubicación y diseño del desplegable (definirlo en `docs/design-system.md`), que el texto esté en el HTML del servidor aunque esté cerrado (`<details>`, como las tablas de datos), que las cifras citadas salgan del payload para que no envejezcan, y autoría, fuente verificable y derechos de cada cita. Solo evaluar; adoptarlo requiere spec.

---

### 📝 Recordatorios

- **I02.** Base de datos — no hay ni hace falta hoy: los datos vienen de proveedores con snapshots en GCS y de datasets estáticos versionados. Reconsiderarla solo si aparecen cuentas de usuario, históricos propios o agregaciones que no convenga calcular por request.
- **I05.** OpenTelemetry — considerado para el futuro cuando el sistema escale a múltiples servicios o se quiera cambiar de backend de observabilidad (Sentry → Datadog, Honeycomb, etc.) sin tocar código de instrumentación. Con un solo BFF alcanzan el trace de Cloud Run y el `requestId` en los logs (Sentry está configurado solo para errores, sin tracing). No justifica el overhead de configuración actual (collector, exporters, SDK setup).
- **I06.** Axiom — plataforma de logs como servicio. Solo relevante si la retención de Cloud Logging (30 días en free tier) o Vercel resulta insuficiente para debugging post-mortem. Por ahora los logs agregados de cada plataforma son suficientes.
- **I07.** Reevaluar un subagente `designer` — se descartó porque solo haría "leer `docs/design-system.md` y aplicarlo", que ya hace `@coder` (ver _Tooling note_ en ese doc). Reconsiderarlo solo si el doc deja de ser barato de leer entero (recetas por tipo de chart, inventario de componentes, después de las categorías restantes) y hay evidencia de algo que `@coder` + `@reviewer` con el doc no cubran. Baja prioridad; si no se justifica, no se hace.
- **I16.** Categoría de agricultura — evaluada y descartada por ahora: sumaría más deuda técnica que valor. Había datos comerciales (FAOSTAT, CC BY 4.0: tierra agrícola, fertilizante y pesticidas por hectárea, emisiones del sistema agroalimentario por país); HYDE es CC BY-NC y Poore & Nemecek no declara licencia. Reconsiderarla solo si sobra espacio después de las categorías planeadas.

**Última actualización:** 30 Nov 2026
