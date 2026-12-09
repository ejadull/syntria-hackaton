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

## B. Dependientes — integración secuencial por DAG
| ID | Dependencias | Entregable | Aceptación |
|---|---|---|---|
| B01 | A01,A02 | Migraciones Alembic y persistencia | base vacía migrable; FK e índices probados |
| B02 | A01,A03,A04,A07,B01 | Ingesta raw de fixtures | reimportación idempotente; errores en cuarentena |
| B03 | B02,A02,A03 | Normalización Python | unidades, fechas, procedencia y nulos preservados |
| B04 | B03,A07 | Consultas históricas | datos posteriores al corte excluidos |
| B05 | B04,A09 | Evaluación retrospectiva de viajes ficticios | métricas reproducibles y reporte explícitamente sintético |
| B06 | A06,B05 | Adaptadores Gemini/OpenAI de explicación | mock por defecto; contratos y fallos verificados; opt-in externo |
| B07 | A08,B03,B05,B06 | API de consulta | pruebas de contrato, errores y trazabilidad |
| B08 | B01,B02,B03,B05,B06,B07 | Integración Compose | arranque local, seed, consulta y reinicio con persistencia |
| B09 | B08,A05,A07 | QA final y documentación | checklist de seguridad, pruebas e informe de limitaciones |

## Camino crítico
A01/A02 → B01 → B02 → B03 → B04 → B05 → B06 → B07 → B08 → B09. A03–A09 se trabajan en paralelo según disponibilidad.

## Definition of Done
Código revisado, pruebas unitarias e integración, migraciones reproducibles, documentación y fixtures versionados, sin secretos en Git, sin llamadas externas en modo mock, resultados etiquetados como sintéticos, sin ejecución de despacho ni modificación industrial. No marcar tareas como completadas hasta ejecutar las verificaciones.
