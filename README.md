# syntria-hackaton
Sincronización e inteligencia operacional.

## Claves y servicios externos

El laboratorio funciona completo en modo mock, sin claves ni red externa. Todo servicio externo es opt-in. Las claves van solo en `.env` (excluido de Git); `.env.example` lleva los nombres sin valores.

### Variables de entorno

| Variable | Obligatoria | Uso |
|---|---|---|
| `APP_ENV` | sí | `local` |
| `DATA_MODE` | sí | `synthetic` (único modo soportado en MVP) |
| `DATABASE_URL` | sí | conexión PostgreSQL/PostGIS del Compose |
| `APP_TIMEZONE` | sí | `UTC` |
| `AI_PROVIDER` | sí | `mock` (default), `openai` o `gemini` |
| `AI_MODEL` | solo con proveedor externo | modelo del proveedor elegido |
| `OPENAI_API_KEY` | solo con `AI_PROVIDER=openai` | API de OpenAI |
| `GEMINI_API_KEY` | solo con `AI_PROVIDER=gemini` | API de Gemini |
| `FRESHNESS_*` | no | overrides de umbrales de frescura (ver design §6.1) |

OpenAI y Gemini requieren cuenta de API propia y generan costo por uso; una suscripción de chat no da acceso a la API. Nunca enviar telemetría identificable, secretos ni documentos internos.

### Fuentes de datos externas

| Servicio | Requiere clave | Estado para el MVP |
|---|---|---|
| SMN WRF (AWS S3 público) | no | usable; CC BY 2.5 AR, citar atribución |
| IGN / Argenmap (WMS/WFS) | no | usable para visualización y referencia |
| OpenStreetMap | no | usable; ODbL, atribución obligatoria |
| DPV Neuquén `WSESTADORUTAS` | a confirmar | licencia y permiso de automatización no verificados |
| Neuquén Informa RSS | no | usable como fuente contextual; reutilización a confirmar |
| Vialidad Nacional | — | sin API pública confirmada; secundaria |
| Waze for Cities | sí, solo socios aprobados | fuera del MVP |
| Telemetría corporativa | autorización corporativa | no disponible; se usa telemetría sintética |

En el laboratorio todas las fuentes se representan con fixtures; ningún endpoint ni licencia fue probado nuevamente (ver `openspec/changes/data-platform/sources.md`).


# SYNTRIA — Investigación profunda para pronóstico de ETA de transporte de arena en Vaca Muerta

## Alcance, hipótesis y conclusión ejecutiva

El caso SYNTRIA puede formularse técnicamente como un problema de **predicción probabilística del tiempo de arribo de transporte comercial** sobre una red vial, combinando planificación previamente cargada, telemetría, meteorología, cartografía, estado de rutas e incidentes. El objetivo del MVP debería ser estimar **cuándo es probable que llegue una carga y con qué nivel de incertidumbre**, no decidir automáticamente qué vehículo despachar, qué carga adelantar ni cómo modificar una operación industrial. Esta separación es importante tanto desde la gobernanza como desde la arquitectura: SYNTRIA sería una capa de *decision intelligence* de solo lectura. La literatura de predicción de tiempos de viaje confirma que el ETA depende de factores espaciales, temporales, tipo de vehículo, clima y características de la vía, y que para vehículos comerciales existen diferencias relevantes respecto de vehículos livianos. citeturn428317search0turn428317search1

No existe en este turno un dataset confirmado de telemetría, planificación, inventario o arribos. Por lo tanto, **no es posible todavía validar precisión, cobertura histórica ni factibilidad de entrenamiento supervisado con datos reales**. Sí es posible diseñar un MVP técnicamente defendible, construir un backtest sintético y demostrar cómo se integrarían las fuentes externas. Para ETA, una arquitectura por segmentos de ruta es una buena hipótesis inicial porque la investigación muestra que la granularidad espacial puede ser tan importante como la sofisticación del algoritmo; además, la distribución del tiempo de viaje y los intervalos predictivos son relevantes cuando se busca apoyar decisiones logísticas bajo incertidumbre. citeturn428317academia5turn615098academia7

iturn970656image3

La imagen oficial de la Provincia del Neuquén permite contextualizar geográficamente la formación Vaca Muerta; la Subsecretaría provincial de Energía también mantiene servicios GIS públicos WMS/WFS y capas descargables relacionadas con hidrocarburos e infraestructura. citeturn347502search0turn347502search2

La recomendación central es construir SYNTRIA alrededor de cuatro productos de información: **ETA P50**, **intervalo probable de llegada**, **nivel de confianza/calidad de datos** y **factores explicativos del pronóstico**. Por ejemplo: “ETA 18:40; intervalo P10–P90 18:15–19:20; confianza media; factores: pérdida de señal reciente, tramo con estado vial actualizado hace 7 h y viento previsto”. Es preferible este esquema a presentar una única hora con falsa precisión, porque la investigación en tiempos de viaje recomienda representar explícitamente la variabilidad y los intervalos predictivos. citeturn615098academia7turn615098search2

## Fuentes de datos disponibles y grado de confiabilidad

La capa meteorológica pública más sólida para un MVP argentino es el **Servicio Meteorológico Nacional**. El dataset WRF-SMN publicado en AWS ofrece pronósticos meteorológicos de alta resolución con variables horarias de temperatura, humedad, viento y precipitación, resolución espacial de 4 km y horizonte de hasta 72 horas; el acceso es mediante S3 público sin necesidad de cuenta AWS y la licencia indicada en el registro es Creative Commons Attribution 2.5 Argentina. citeturn763181search0turn763181search2turn763181search4

Existe, sin embargo, una discrepancia documental relevante para gobernanza: el registro AWS indica dos ciclos diarios, 00 y 12 UTC, mientras que la documentación vigente del SMN menciona inicializaciones 00, 06, 12 y 18 UTC. Esa inconsistencia no invalida la fuente, pero demuestra por qué SYNTRIA debería **detectar la disponibilidad efectiva de cada ciclo y registrar su timestamp**, en vez de codificar una frecuencia fija en la aplicación. citeturn763181search0turn763181search1

El catálogo nacional también publica observaciones horarias de estaciones meteorológicas y un dataset de “estado del tiempo presente”; este último declara actualización horaria. Sin embargo, las fichas de Datos Argentina visibles hoy muestran metadatos antiguos y, en algunos recursos, licencia no especificada. Por eso los utilizaría como candidatos para backtesting meteorológico sólo después de validar la continuidad actual del recurso y sus condiciones de reutilización. citeturn778544search5turn778544search6

Para cartografía oficial, el **Instituto Geográfico Nacional** publica Argenmap y servicios WMS/WFS/WMTS/TMS. Argenmap es gratuito y representa límites, localidades y red vial oficial; el propio IGN advierte que a escalas mayores a 1:250.000 complementa algunos caminos con datos de OpenStreetMap porque su información oficial no fue relevada para esa escala de detalle. En consecuencia, IGN es excelente como referencia cartográfica institucional, pero no debería asumirse que constituye por sí solo una red completa para routing detallado de vehículos comerciales. citeturn961042search0turn961042search1turn961042search3

**OpenStreetMap** es una alternativa práctica para construir un grafo vial de mayor granularidad. Sus datos están bajo licencia ODbL, exigen atribución y obligaciones *share-alike* en determinados usos derivados; además, la propia OSM Foundation deja explícito que no ofrece garantía sobre los datos. OSM dispone de etiquetas para restricciones de vehículos pesados, peso, acceso y giros, pero su existencia en el modelo de datos no garantiza que esos atributos estén completos en todos los caminos de Neuquén. citeturn566364search0turn566364search3turn566364search5

La fuente pública probablemente más valiosa para L02/L07 es la **Dirección Provincial de Vialidad del Neuquén**. El catálogo de integrabilidad provincial expone actualmente un servicio `WSESTADORUTAS` con endpoints REST/OpenAPI para parte actual, rutas, tramos, estados y consultas históricas por ruta, tramo y estado. Una documentación oficial de X-Road describe el servicio como una API REST con el parte diario y la posibilidad de consultar información histórica. citeturn204054view0turn572857search11

La página operativa de Vialidad Provincial también publica el “último parte” con ruta, tramo, condición y observaciones. Esto permite, al menos conceptualmente, mapear cada evento a segmentos del grafo vial. La licencia específica del servicio `WSESTADORUTAS` **no quedó confirmada en las páginas revisadas**, por lo que su consumo automatizado en un producto empresarial debería validarse con la provincia antes de pasar de hackathon a producción. citeturn572857search5turn572857search7

Vialidad Nacional mantiene además el servicio oficial “Estado de Rutas”, y su información institucional indica que el parte se actualiza diariamente. En las fuentes revisadas no encontré una API pública documentada equivalente a la API provincial de Neuquén; para un MVP conviene tratarla como fuente secundaria hasta confirmar un canal automatizable autorizado. citeturn784299search4turn784299search5

Para incidentes y noticias, **Neuquén Informa**, agencia oficial de la provincia, ofrece canales RSS específicos para “Rutas”, “Alerta Meteorológica” y “Últimas noticias”. El RSS es especialmente útil porque evita scraping de páginas y permite ingerir eventos con timestamps de publicación. No debe considerarse una fuente exhaustiva de incidentes en tiempo real: es una fuente editorial/oficial complementaria. citeturn135264search0

Su utilidad logística no es teórica. Por ejemplo, el 4 de diciembre de 2026 Neuquén Informa publicó trabajos en la RP 7 a la altura de Tratayén, entre RP 8 y Añelo, con reducción de calzada y cortes intermitentes; esto ilustra el tipo de evento regional que podría modificar la distribución de un ETA aunque no exista un cambio en la telemetría del vehículo. citeturn135264search2

Una fuente adicional potencial es **Waze for Cities**, pero tiene una restricción importante. Waze proporciona feeds GeoRSS de tráfico, alertas y congestión a organizaciones aprobadas dentro del programa; la documentación indica actualización cada dos minutos y acceso limitado a los polígonos autorizados. El programa está orientado a organismos gubernamentales y operadores privados de carreteras, por lo que no debe asumirse que una empresa logística o un equipo de hackathon pueda obtener acceso. citeturn885570search2turn885570search3turn885570search7

La siguiente síntesis separa lo confirmado de lo pendiente:

| Fuente | Cobertura útil para SYNTRIA | Acceso / frecuencia | Licencia o autorización | Estado para MVP |
|---|---|---|---|---|
| SMN WRF | Clima espacial y horario sobre Argentina y región | S3 público; pronóstico horario; ≤72 h | CC BY 2.5 AR | **Confirmado**. citeturn763181search0 |
| SMN observaciones | Datos meteorológicos de estaciones | Dataset público; estado presente declarado horario | Metadatos de licencia no uniformes | **Validar antes de producción**. citeturn778544search5turn778544search6 |
| IGN / Argenmap | Cartografía oficial y red vial de referencia | WMS/WFS/WMTS/TMS | Servicio gratuito | **Confirmado para visualización/referencia**. citeturn961042search0turn961042search3 |
| OpenStreetMap | Grafo vial detallado | Descarga/API/ecosistema OSM | ODbL | **Viable con controles de calidad**. citeturn566364search0 |
| DPV Neuquén | Estado de rutas y tramos provinciales | API REST/OpenAPI; parte diario + histórico | Reutilización específica no verificada | **Fuente prioritaria; autorización a confirmar**. citeturn572857search11 |
| Vialidad Nacional | Estado de rutas nacionales | Parte oficial diario | Automatización/licencia API no confirmadas | **Secundaria**. citeturn784299search5 |
| Neuquén Informa | Rutas, alertas meteorológicas y noticias oficiales | RSS | Reutilización empresarial a confirmar | **Muy útil para eventos contextuales**. citeturn135264search0 |
| Waze | Congestión, alertas e irregularidades | GeoRSS; ~2 min | Sólo socios aprobados | **Dependencia no verificada**. citeturn885570search4turn885570search7 |
| Telemetría corporativa | Posición y evolución real del vehículo | No informada | Propiedad/autorización corporativa | **Crítica y no verificada en este turno** |

## Modelo de ETA y tratamiento de incertidumbre

Para un hackathon no comenzaría con deep learning. La primera versión debería demostrar que **fusionar señales heterogéneas mejora un baseline simple y que SYNTRIA sabe cuándo no confiar en su propia predicción**. Los trabajos sobre vehículos comerciales muestran que variables como tipo de vehículo, tipo de vía, período temporal, clima, distancia y comportamiento histórico pueden mejorar la predicción frente a modelos de velocidad promedio; trabajos recientes sobre ETA de camiones también enfatizan la relevancia de trayectorias GPS, atributos espaciales y contexto temporal. citeturn428317search0turn428317search1

La arquitectura analítica que propondría tiene tres niveles. El **Baseline A** calcula ETA con tiempo histórico típico por corredor y franja horaria. El **Baseline B** divide el recorrido en segmentos y estima el tiempo esperado por cada segmento, aprovechando la evidencia de que los modelos segmentados pueden ofrecer ventajas importantes sobre aproximaciones puramente origen-destino. El **Modelo SYNTRIA** agrega condiciones observables al instante del pronóstico: posición y velocidad telemétrica, antigüedad de la señal, hora/día, características del segmento, meteorología prevista, estado vial, eventos oficiales e historial reciente del corredor. citeturn428317academia5turn428317search0

El resultado no debería ser sólo `ETA = 18:42`. Recomiendo producir una distribución o, como mínimo, cuantiles: `P50`, `P80` y `P90/P95`. La literatura sobre inferencia de tiempos de viaje muestra que estimar intervalos predictivos es técnicamente viable y relevante para decisiones logísticas, y trabajos sobre incertidumbre recomiendan abandonar el punto único cuando la variabilidad operacional es material. citeturn615098academia7turn615098search2

Además del ETA, SYNTRIA debería calcular un **Data Confidence Score** independiente de la probabilidad de llegada. Esto no es una predicción de seguridad ni una decisión logística; sería una medición de calidad informacional basada en factores como antigüedad de la última posición, porcentaje de ruta con estado vial actualizado, disponibilidad meteorológica, resolución espacial, porcentaje de segmentos conocidos y contradicciones entre fuentes. Esta propuesta está alineada con el NIST AI RMF, que recomienda documentar incertidumbre, validez, limitaciones, procedencia de datos y desempeño contextual de sistemas predictivos. citeturn615098search8turn615098search3

Un ejemplo de salida de producto podría ser:

| Elemento | Ejemplo exclusivamente sintético |
|---|---:|
| ETA P50 | 18:40 |
| Intervalo P10–P90 | 18:14–19:22 |
| Error histórico esperado del corredor | ±18 min |
| Última telemetría | hace 3 min |
| Cobertura meteorológica | completa |
| Estado vial | 82% del trayecto con datos recientes |
| Eventos externos | 1 evento próximo al corredor |
| Confianza | Media |
| Decisión sugerida | **Ninguna; información para revisión humana** |

La telemetría es la dependencia más importante. Para que el modelo sea entrenable, como mínimo debería existir un identificador pseudonimizado del vehículo o viaje, timestamp del dispositivo, latitud, longitud y, si está disponible, velocidad/rumbo. También se necesitan timestamps reales de salida y llegada para generar la variable objetivo. Estos campos son **requisitos propuestos**, no datos confirmados de la compañía.

## Gobernanza, trazabilidad y calidad del dato

El riesgo más serio del caso no es elegir un algoritmo equivocado; es generar un ETA preciso sobre un estado digital que ya no representa la realidad. Por eso cada observación ingerida debería tener, como mínimo, `source`, `event_time`, `ingestion_time`, `valid_from`, `valid_to`, `geometry`, `source_record_id` y un indicador de calidad. Esta estructura permite distinguir “la ruta estaba informada como restringida a las 10:00” de “el sistema se enteró de esa restricción a las 10:47”.

La procedencia es especialmente importante cuando las fuentes tienen cadencias distintas. El SMN publica modelos meteorológicos por ciclos; Vialidad Neuquén publica partes diarios y dispone de histórico; Waze, si estuviera autorizado, ofrecería actualizaciones aproximadamente cada dos minutos; Neuquén Informa publica eventos editoriales mediante RSS. Fusionar estos datos sin conservar sus tiempos de validez produciría errores silenciosos. citeturn763181search0turn572857search11turn885570search7turn135264search0

Recomiendo que el MVP mantenga un **ledger de provenance** para cada predicción: versión del modelo, datos consultados, timestamps de cada fuente, grafo vial utilizado y versión de las features. OpenLineage proporciona un estándar abierto para representar datasets, jobs, ejecuciones y metadata de calidad, por lo que puede servir como referencia conceptual aunque para una hackathon una tabla de auditoría propia sería suficiente. citeturn615098search4turn615098search5

También conviene separar tres timestamps que suelen confundirse: hora planificada, ETA calculada y hora real observada. La replanificación de una actividad futura no debería alterar el dato histórico del pronóstico anterior; cada pronóstico debe conservarse como un evento inmutable. Así se puede responder posteriormente: “¿qué sabía el sistema dos horas antes del arribo?” en lugar de evaluar el modelo usando información que apareció después.

La arquitectura debería registrar explícitamente `UNKNOWN` en lugar de completar huecos con inferencias no trazables. NIST recomienda documentar límites de generalización, verificar desempeño y mantener mecanismos de seguimiento de degradación; para SYNTRIA esto implica que una ausencia de telemetría o un parte vial vencido debe reducir la confianza y no convertirse en una predicción aparentemente normal. citeturn615098search3

## Evaluación retrospectiva y dataset sintético

Como no hay dataset real confirmado, la hackathon puede demostrar metodología mediante una evaluación retrospectiva sintética. No presentaría el resultado como “accuracy del sistema”, sino como **prueba del pipeline de medición**.

Construiría viajes ficticios con un grafo basado en cartografía abierta, tiempos nominales por segmento y perturbaciones generadas artificialmente: variación horaria, meteorología, pérdida de señal, demora de recepción y eventos viales. Cada viaje tendría una secuencia de predicciones realizadas, por ejemplo, 120, 60, 30 y 15 minutos antes del arribo real sintético. La evaluación debe usar exclusivamente información cuyo `event_time` sea anterior al timestamp de cada predicción; de lo contrario aparece *data leakage*.

La literatura de ETA para vehículos comerciales utiliza MAE, RMSE y SMAPE, por lo que son métricas defendibles para comparar modelos. MAE es particularmente fácil de comunicar al jurado porque representa error absoluto medio en minutos; RMSE penaliza más los errores grandes; SMAPE permite observar error relativo. citeturn428317search0

Para SYNTRIA agregaría métricas probabilísticas porque el objetivo no debería ser solamente acertar la media. La cobertura del intervalo P90 debería aproximarse a su nivel nominal y su ancho debería ser razonable; un intervalo enorme puede tener excelente cobertura y escaso valor informativo. La investigación estadística en tiempos de viaje respalda explícitamente la evaluación de distribuciones e intervalos de predicción, no sólo estimaciones puntuales. citeturn615098academia7

Un tablero retrospectivo de hackathon podría presentar algo de este estilo, siempre rotulado como **resultado sintético ilustrativo**:

| Modelo | MAE sintético | RMSE sintético | Cobertura P90 | Lectura |
|---|---:|---:|---:|---|
| Velocidad fija | 31 min | 46 min | N/A | Baseline |
| Histórico por corredor/hora | 22 min | 33 min | N/A | Mejora temporal |
| + Telemetría | 14 min | 23 min | 82% | Reacciona al viaje real |
| + Clima/estado vial/eventos | 11 min | 18 min | 89% | Pipeline completo |

**Esos números no son resultados del sistema ni estimaciones de desempeño esperado**; sirven únicamente para mostrar cómo debería comunicarse el experimento. Un jurado debería ver claramente qué es dato real, qué es dato sintético y qué es hipótesis.

La validación real posterior debería ser temporal, no aleatoria. Entrenar con períodos anteriores y evaluar sobre períodos posteriores reproduce mejor la situación de producción y permite detectar *concept drift*. También convendría segmentar resultados por corredor, horizonte de predicción y disponibilidad de telemetría, porque un promedio global puede ocultar zonas o condiciones con desempeño deficiente.

## Arquitectura conceptual de solo lectura

La solución puede implementarse sin integración de escritura con sistemas operacionales. Eso reduce muchísimo el riesgo del MVP.

```text
                    ┌───────────────────────────────┐
                    │     PLANIFICACIÓN CARGADA     │
                    │ viajes / ventanas / destinos  │
                    └───────────────┬───────────────┘
                                    │ read only
        ┌───────────────────────────▼─────────────────────────┐
        │                 SYNTRIA INGESTION LAYER             │
        │                                                     │
        │ Telemetría │ SMN │ DPV │ IGN/OSM │ RSS │ Waze*    │
        └───────┬─────────────────────────────────────────────┘
                │
        ┌───────▼─────────────────────────────────────────────┐
        │ DATA QUALITY & PROVENANCE                           │
        │ timestamps · freshness · source · geometry · flags  │
        └───────┬─────────────────────────────────────────────┘
                │
        ┌───────▼─────────────────────────────────────────────┐
        │ CONTEXT / FEATURE ENGINE                            │
        │ segmento · clima · historial · eventos · telemetry  │
        └───────┬─────────────────────────────────────────────┘
                │
        ┌───────▼─────────────────────────────────────────────┐
        │ ETA ENGINE                                          │
        │ baseline + modelo + intervalos + confidence         │
        └───────┬─────────────────────────────────────────────┘
                │
        ┌───────▼─────────────────────────────────────────────┐
        │ SYNTRIA CONTROL TOWER                               │
        │ ETA · incertidumbre · freshness · explicación       │
        │                  SOLO LECTURA                        │
        └─────────────────────────────────────────────────────┘

           * Waze solamente si existe autorización válida.
```

Para el mapa, usaría **IGN como referencia cartográfica institucional** y un grafo de OSM o un grafo corporativo validado para el cálculo interno. Esto evita confundir “mapa oficial” con “motor de routing”. IGN publica WMS/WFS y Argenmap; OSM ofrece mayor detalle vial pero requiere cumplir ODbL y aceptar que no existe garantía de completitud. citeturn961042search3turn566364search0

En la primera versión propondría PostgreSQL/PostGIS para eventos y geometrías, un servicio Python para features/modelos y un frontend React (Vite + Tailwind + Recharts, carpeta `web/`) para la torre de control. No se necesita microservicios complejos para la hackathon; la separación importante es lógica: **ingesta → calidad → contexto → predicción → presentación**.

La interfaz debería permitir seleccionar una carga ya planificada y mostrar el estado temporal del pronóstico: ETA inicial, revisiones posteriores, intervalo de confianza y eventos que explicaron cada cambio. No incluiría botones “despachar”, “adelantar carga” o “reprogramar etapa”; esos flujos pertenecen a sistemas operacionales y quedan deliberadamente fuera de este MVP.

## Riesgos, dependencias y viabilidad del MVP

El principal riesgo de datos es la **telemetría**. Sin trayectorias históricas y timestamps confiables de llegada, SYNTRIA puede demostrar integración y simulación, pero no puede demostrar aprendizaje real ni precisión real. La literatura reciente sobre ETA de camiones muestra precisamente que las trayectorias GPS son una fuente central y que la escasez temporal o irregularidad de los puntos complica el problema. citeturn428317search1

El segundo riesgo es la **cobertura vial**. OSM soporta restricciones para vehículos pesados, pesos y accesos, pero esos atributos son colaborativos y su presencia debe verificarse corredor por corredor; el propio OSM no ofrece garantía sobre los datos. En producción, cualquier restricción legal o empresarial relevante tendría que provenir de una fuente autorizada y validada. citeturn566364search0turn566364search4turn566364search7

El tercero es la **antigüedad de las fuentes**. Un parte diario puede ser adecuado para una restricción prolongada y totalmente insuficiente para un evento que apareció veinte minutos atrás. Por ello la calidad del ETA debería incorporar explícitamente la frescura de cada fuente y nunca tratar todas las señales con la misma vigencia. La coexistencia de fuentes que actualizan cada pocos minutos, por ciclos meteorológicos y diariamente confirma esta necesidad. citeturn885570search7turn763181search0turn572857search11

El cuarto es el **geocoding de noticias**. Un titular puede decir “RP 7 a la altura de Tratayén” y no aportar geometría explícita. Un LLM o NLP puede extraer entidades y proponer una localización, pero esa inferencia debería quedar identificada como tal y nunca tener la misma confianza que una geometría publicada por una fuente vial oficial.

El quinto es la **meteorología hiperlocal**. La resolución de 4 km del WRF-SMN es muy valiosa para contexto regional, pero no representa cada condición puntual sobre un camino. El propio modelo es un pronóstico numérico y, por definición, contiene error; su uso debe ser como feature probabilística, no como observación exacta del estado de la calzada. citeturn763181search2

El sexto es el **sesgo del histórico**. Si la telemetría proviene sólo de algunos proveedores, tipos de vehículos o corredores, un modelo puede aprender patrones que no generalicen a toda la flota. NIST recomienda documentar condiciones de desarrollo, límites de generalización y degradaciones de desempeño, un principio especialmente relevante en este escenario. citeturn615098search3

El séptimo es contractual. Waze no debería formar parte del “camino crítico” del MVP porque su acceso está condicionado a aprobación como socio y a polígonos autorizados. La solución debe funcionar sin esa fuente y considerarla un enriquecimiento opcional. citeturn885570search3turn885570search4

El octavo es presentar una hora como una certeza. La investigación en tiempos de viaje muestra que representar la variabilidad mediante distribuciones o intervalos aporta información que una media no captura. En un contexto empresarial, una ETA explicable de `18:40 ± incertidumbre` es más defendible que `18:40` sin contexto. citeturn615098academia7turn615098search2

Desde el punto de vista de hackathon, la viabilidad es **alta para un MVP demostrativo** y **condicional para un modelo predictivo real**. La capa pública necesaria para construir el prototipo existe: meteorología de alta resolución del SMN, servicios geográficos del IGN, cartografía OSM, API provincial de estado de rutas y RSS oficial de Neuquén. citeturn763181search0turn961042search3turn572857search11turn135264search0 El componente que determina si SYNTRIA puede pasar de simulador a predictor validado es la calidad y profundidad histórica de la telemetría corporativa.

## Recomendación para presentar SYNTRIA

La propuesta que llevaría al jurado sería:

**SYNTRIA — Predictive Logistics Intelligence**

**“Una capa de inteligencia que combina telemetría y fuentes externas verificables para estimar el arribo de transporte comercial, cuantificar la incertidumbre y explicar qué factores están modificando el pronóstico.”**

El flujo de demostración sería deliberadamente acotado: se carga una planificación sintética; aparece un transporte en tránsito con telemetría simulada; SYNTRIA calcula un ETA baseline; se incorporan clima y estado vial; el intervalo cambia; posteriormente aparece un evento oficial en una fuente RSS o vial y el pronóstico se recalcula. La interfaz muestra exactamente qué dato produjo el cambio y cuándo fue recibido. **No se modifica ninguna planificación operativa ni se ejecuta ningún despacho.**

La diferenciación frente a un tracking convencional es importante. Un GPS responde **“¿dónde está?”**. Un sistema de planificación responde **“¿cuándo debería llegar?”**. SYNTRIA respondería **“¿cuándo es probable que llegue, qué tan confiable es ese pronóstico y qué evidencia externa explica el cambio?”**. Esa formulación aprovecha precisamente las fortalezas de datos multifuente, modelado segmentado, incertidumbre y trazabilidad que aparecen en la investigación de ETA y en las fuentes públicas disponibles para Neuquén. citeturn428317academia5turn615098academia7turn572857search11

La arquitectura debería quedar preparada para incorporar posteriormente stock por tipo, demanda programada y capacidad de recepción como **contexto visual de criticidad**, sin convertirlos en un optimizador automático. Así L07 aporta el “por qué importa el arribo” y L02 aporta la dinámica temporal del transporte, mientras el núcleo de SYNTRIA permanece en un dominio seguro y claramente evaluable: **predicción genérica de ETA, calidad del dato, incertidumbre y explicabilidad**.
