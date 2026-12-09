# Proposal: data-platform
## Why
Unificar fuentes heterogéneas con procedencia y temporalidad explícitas, distinguir planificación, observaciones y estimaciones, y evaluar de manera reproducible la calidad de datos y explicaciones de IA sobre viajes comerciales ficticios.
## What changes
- Catálogo de fuentes, registros originales, ejecuciones de ingesta y cuarentena.
- Modelo relacional histórico para logística genérica, contexto documental importado, meteorología, cartografía, avisos y telemetría sintética.
- Procesamiento Python, evaluación retrospectiva y adaptadores intercambiables de IA.
- Entorno Docker Compose local reproducible, modo mock sin claves ni red externa durante la ejecución.
## Non-goals
Despacho, rutas recomendadas, reprogramación, cálculos de abastecimiento industrial, control de instalaciones, pronóstico operacional de cargas de fractura, integración de escritura con sistemas de terceros. Los registros de planificación industrial, si se incorporan posteriormente, son exclusivamente referencias documentales no utilizadas por el predictor experimental.
## Success
Arranque local reproducible, importación de fixtures, integridad referencial, consulta histórica sin fuga temporal, salidas estructuradas trazables, fallo controlado ante ausencia de datos y reporte de evaluación con datos ficticios.
