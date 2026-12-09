# Tasks
Todas pendientes. Cada tarea independiente produce un artefacto verificable por separado; las dependientes integran esos artefactos. Prioridad P0 para infraestructura y datos. No habilitar fuentes reales ni operaciones de campo.

## A. Independientes — ejecución paralela
| ID | Prioridad | Entregable | Aceptación |
|---|---|---|---|
| A01 | P0 | Dockerfile, Compose, env.example, healthchecks | revisión de configuración, sin secretos ni puertos DB públicos |
| A02 | P0 | Diccionario de datos, ERD y convenciones | revisión de tipos, PK/FK y temporalidad |
| A03 | P0 | Contratos Pydantic de fuentes | pruebas de registros válidos, inválidos y desconocidos |
| A04 | P0 | Fixtures sintéticos de viajes genéricos y contexto documental | reproducibles, sin datos personales ni coordenadas industriales |
| A05 | P0 | Catálogo de fuentes y licencias | cada fuente tiene estado de autorización; desconocido deshabilitado |
| A06 | P0 | Contrato de adaptador IA y mock | respuesta estructurada y casos de error |
| A07 | P0 | Política de calidad, seguridad y clasificación | reglas para duplicados, datos tardíos, secretos, retención |
| A08 | P1 | Diseño API de consulta y casos de prueba | contrato de respuestas y paginación |
| A09 | P1 | Protocolo de evaluación retrospectiva | corte temporal, métricas, etiquetas sintéticas |
| A10 | P0 | Fixture de grafo vial sintético (road_segment) y escenario de demo | segmentos con longitud y velocidad nominal; escenario reproducible: viaje en tránsito, clima, aviso vial y evento RSS con timestamps escalonados |
| A11 | P0 | Specs con escenarios verificables (eta-forecast, control-tower) y reescritura de specs genéricos | cada requirement con GIVEN/WHEN/THEN concreto y umbrales explícitos |

## B. Dependientes — integración secuencial por DAG
| ID | Dependencias | Entregable | Aceptación |
|---|---|---|---|
| B01 | A01,A02 | Migraciones Alembic y persistencia | base vacía migrable; FK e índices probados |
| B02 | A01,A03,A04,A07,A10,B01 | Ingesta raw de fixtures | reimportación idempotente; errores en cuarentena |
| B03 | B02,A02,A03 | Normalización Python y asociación aviso→segmento | unidades, fechas, procedencia y nulos preservados; match_method registrado; inferencias de texto marcadas TEXT_INFERRED |
| B04 | B03,A07 | Consultas históricas | datos posteriores al corte excluidos |
| B05 | B04,A09,A11 | Estimadores Baseline A, Baseline B y Modelo SYNTRIA con cuantiles P50/P80/P90 y Data Confidence Score; evaluación retrospectiva | comparación entre estimadores; métricas reproducibles (MAE, RMSE, cobertura P90, ancho de intervalo); score derivado de frescura y cobertura de fuentes; reporte explícitamente sintético |
| B06 | A06,B05 | Adaptadores Gemini/OpenAI de explicación | mock por defecto; contratos y fallos verificados; opt-in externo |
| B07 | A08,B03,B05,B06 | API de consulta, incluido /v1/trips/{id}/forecasts | pruebas de contrato, errores y trazabilidad; línea de tiempo con evidencia por revisión |
| B08 | B01,B02,B03,B05,B06,B07 | Integración Compose | arranque local, seed, consulta y reinicio con persistencia |
| B09 | B08,A05,A07,B10,B11 | QA final y documentación | checklist de seguridad, pruebas e informe de limitaciones |
| B10 | B07,A11 | Frontend React Control Tower (web/) (solo lectura) | muestra ETA P50, intervalo, confianza, evidencia y revisiones; sin acciones de despacho ni reprogramación |
| B11 | B08,B10,A10 | Comando de demo end-to-end | un comando reproduce el escenario: baseline → clima/estado vial → evento RSS → recálculo visible en Control Tower |

## Orden de implementación
1 A01 · 2 A02 · 3 A10 · 4 A03 · 5 A04 · 6 A07 · 7 A11 · 8 A06 · 9 A09 · 10 A05 · 11 A08 (paralelas) → 12 B01 → 13 B02 → 14 B03 → 15 B04 → 16 B05 → 17 B06 → 18 B07 → 19 B10 → 20 B08 → 21 B11 → 22 B09.

## Camino crítico
A01/A02 → B01 → B02 → B03 → B04 → B05 → B06 → B07 → B10 → B08 → B11 → B09. A03–A11 se trabajan en paralelo según disponibilidad.

## Definition of Done
Código revisado, pruebas unitarias e integración, migraciones reproducibles, documentación y fixtures versionados, sin secretos en Git, sin llamadas externas en modo mock, resultados etiquetados como sintéticos, sin ejecución de despacho ni modificación industrial. No marcar tareas como completadas hasta ejecutar las verificaciones.
