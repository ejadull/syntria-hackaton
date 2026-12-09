# ai-evaluation

## ADDED Requirements

### Requirement: Explicación verificable
El adaptador IA SHALL devolver evaluation_id, summary, evidence_ids[], missing_data[], limitations[] y status (OK/INSUFFICIENT_DATA/ERROR), validado por esquema.

#### Scenario: Explicación mock con evidencia
- **GIVEN** un resultado experimental con evidence_link
- **WHEN** se solicita explicación con AI_PROVIDER=mock
- **THEN** la respuesta cumple el esquema, status es OK y todo evidence_id pertenece al conjunto de evidencia del resultado

#### Scenario: Evidencia inventada
- **GIVEN** una respuesta del proveedor que cita un evidence_id inexistente
- **WHEN** se valida
- **THEN** la explicación se rechaza, ai_run queda con status ERROR y se registra el motivo

#### Scenario: Sin evidencia suficiente
- **GIVEN** un resultado con confidence_level UNKNOWN
- **WHEN** se solicita explicación
- **THEN** status es INSUFFICIENT_DATA y missing_data enumera las fuentes faltantes

### Requirement: Sin recomendaciones operacionales
La explicación SHALL NOT contener recomendaciones de despacho, reprogramación ni acciones operativas.

#### Scenario: Respuesta con recomendación
- **GIVEN** una respuesta del proveedor que sugiere despachar o reprogramar
- **WHEN** se valida
- **THEN** se rechaza y status es ERROR

### Requirement: Fallo de proveedor
El sistema SHALL mantener disponibles los resultados cuantitativos ante cualquier falla del proveedor IA.

#### Scenario: Timeout o error externo
- **GIVEN** un proveedor externo que no responde dentro del timeout configurado
- **WHEN** se consulta el resultado
- **THEN** ETA, intervalo y confianza se devuelven y la explicación indica ERROR

### Requirement: Privacidad y trazabilidad
El sistema SHALL registrar provider, model, prompt_version, input_hash y latency_ms sin almacenar claves ni datos identificables.

#### Scenario: Registro de llamada
- **GIVEN** cualquier llamada al adaptador
- **WHEN** finaliza
- **THEN** existe ai_run con esos campos y ni el prompt ni el log contienen credenciales

### Requirement: Proveedores externos opt-in
El sistema SHALL usar mock por defecto y llamar OpenAI/Gemini solo con AI_PROVIDER explícito y credencial presente.

#### Scenario: Proveedor externo sin clave
- **GIVEN** AI_PROVIDER=openai sin OPENAI_API_KEY
- **WHEN** arranca la aplicación
- **THEN** falla al inicio con error claro y no hace llamadas de red
