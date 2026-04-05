# Media Matching MVP Backend

Arquitectura objetivo del backend basada en **NestJS + TypeScript + Domain-Driven Design (DDD)**, con foco en:

- pocos endpoints,
- dominio desacoplado de proveedores externos,
- búsqueda semántica con embeddings + **AWS S3 Vector Buckets**,
- y una estructura mantenible para crecer sin contaminar el dominio.

> Nota: la exportación a CSV se resuelve en el **frontend**, no en el backend.

---

## Objetivo del backend

El backend debe poder:

- ingestar artículos desde múltiples proveedores,
- normalizarlos y enriquecer información de reporters,
- indexarlos semánticamente en S3 Vector Buckets,
- recibir prompts, filtros y refinements del usuario,
- persistir conversaciones,
- ejecutar matching semántico + ranking de negocio,
- devolver shortlists explicables y consistentes para que el frontend las renderice y exporte.

---

## Estructura objetivo

```text
src/
├── config/
│   ├── env/
│   └── validation/
├── contexts/
│   ├── articles/
│   │   ├── application/
│   │   │   ├── dto/
│   │   │   ├── services/
│   │   │   └── use-cases/
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   ├── repositories/
│   │   │   ├── services/
│   │   │   └── value-objects/
│   │   ├── infrastructure/
│   │   │   ├── providers/
│   │   │   │   ├── newsapi/
│   │   │   │   ├── gdelt/
│   │   │   │   ├── rss/
│   │   │   │   └── manual-url/
│   │   │   └── repositories/
│   │   ├── presentation/
│   │   │   └── http/
│   │   │       ├── controllers/
│   │   │       └── dto/
│   │   └── articles.module.ts
│   ├── conversations/
│   │   ├── application/
│   │   │   ├── dto/
│   │   │   ├── services/
│   │   │   └── use-cases/
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   ├── repositories/
│   │   │   ├── services/
│   │   │   └── value-objects/
│   │   ├── infrastructure/
│   │   │   └── repositories/
│   │   ├── presentation/
│   │   │   └── http/
│   │   │       ├── controllers/
│   │   │       └── dto/
│   │   └── conversations.module.ts
│   ├── matching/
│   │   ├── application/
│   │   │   ├── dto/
│   │   │   ├── services/
│   │   │   └── use-cases/
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   ├── repositories/
│   │   │   ├── services/
│   │   │   └── value-objects/
│   │   ├── infrastructure/
│   │   │   └── repositories/
│   │   ├── presentation/
│   │   │   └── http/
│   │   │       ├── controllers/
│   │   │       └── dto/
│   │   └── matching.module.ts
├── shared/
│   ├── application/
│   ├── domain/
│   ├── infrastructure/
│   │   ├── auth/
│   │   ├── embeddings/
│   │   ├── normalization/
│   │   ├── providers/
│   │   ├── resilience/
│   │   └── vector-store/
│   └── presentation/
│       └── http/
│           └── guards/
├── app.module.ts
└── main.ts
```

---

## Convenciones por capa

- `domain/`
  - entidades
  - value objects
  - políticas de negocio
  - contratos de repositorio/puertos

- `application/`
  - casos de uso
  - orquestación entre contextos
  - DTOs internos
  - coordinación de puertos externos
  - servicios de aplicación

- `infrastructure/`
  - persistencia
  - clientes HTTP/SDK
  - plugins/adapters de proveedores
  - integración con embeddings y vector store
  - autenticación técnica
  - resiliencia y concerns operativos

- `presentation/`
  - controllers HTTP
  - DTOs de request/response
  - mappers de transporte

- `shared/`
  - contratos transversales
  - normalización compartida
  - servicios de embeddings/vector store
  - registry/orchestrator de plugins
  - logging, resiliencia, utilidades

### Ubicación recomendada de cada tipo de lógica

- `application/services`
  - servicios de **orquestación**
  - coordinan casos de uso, repositorios y providers
  - ejemplo: `ArticleIngestionOrchestrator`, `MatchingExecutionService`

- `domain/services`
  - lógica de negocio **pura**
  - sin HTTP, sin AWS, sin SDKs, sin DB
  - ejemplo: `RankingService`, `ArticleDeduplicationService`

- `infrastructure`
  - detalles técnicos concretos
  - HTTP clients, SDK wrappers, auth externa, retries, circuit breaking, persistencia

- `shared/infrastructure/auth`
  - auth técnica de **nuestra API**
  - guards, strategies, decorators, api keys, JWT

- `contexts/articles/infrastructure/providers/<provider>`
  - lógica concreta de cada API de noticias
  - auth del provider externo
  - cliente HTTP/SDK
  - parseo raw
  - mapping provider-specific
  - manejo de errores y límites específicos

> Si en el futuro identidad/usuarios/roles se vuelven un dominio fuerte, esa auth debería migrar a un contexto propio (`identity` o `iam`). Para este MVP alcanza con ubicarla en `shared/infrastructure/auth`.

---

## Bounded contexts

## `articles`

Responsable de la **ingesta y consolidación de conocimiento externo**.

### Responsabilidades

- disparar ingesta batch desde múltiples proveedores de artículos,
- ingestar un artículo desde URL manual,
- orquestar los providers de artículos,
- consolidar resultados en un modelo canónico,
- enriquecer contacto de reporters usando un provider externo,
- disparar la indexación semántica,
- persistir metadata de artículos/reporters/sources.

### Qué NO debe hacer

- no debe decidir el ranking final del shortlist,
- no debe exponer payloads raw de proveedores al resto del sistema,
- no debe meter lógica de negocio de matching dentro del servicio vectorial.

### Regla de diseño

Los proveedores externos hacen:

- autenticación,
- fetch de datos,
- parseo específico del payload,
- transformaciones específicas del proveedor.

Esa lógica concreta debería vivir en:

```text
contexts/articles/infrastructure/providers/<provider>/
```

Por ejemplo:

```text
contexts/articles/infrastructure/providers/
├── newsapi/
│   ├── newsapi.auth.ts
│   ├── newsapi.client.ts
│   ├── newsapi.mapper.ts
│   ├── newsapi.provider.ts
│   └── newsapi.types.ts
├── gdelt/
├── rss/
└── manual-url/
```

La plataforma comparte:

- normalización canónica de nombres de outlets,
- normalización de reporters,
- canonicalización de URLs,
- deduplicación,
- reglas generales de calidad de datos.

Puede haber parseos/provider-specific distintos, pero el **grueso de la lógica** debe vivir en servicios compartidos para evitar duplicación innecesaria.

### Servicios típicos dentro de `articles`

- `application/services`
  - `ArticleIngestionOrchestrator`
  - `ArticleIndexationService`
  - `ReporterEnrichmentService`

- `domain/services`
  - `ArticleDeduplicationService`
  - `ArticleCanonicalizationPolicy`

---

## `conversations`

Responsable de la **persistencia y consulta del historial conversacional**.

### Responsabilidades

- guardar y recuperar conversaciones,
- almacenar:
  - prompt inicial,
  - filtros usados,
  - refinements posteriores,
  - timestamps,
  - estado,
  - snapshots o referencias al resultado cuando sea útil,
- listar historial de conversaciones,
- recuperar una conversación existente.

### Persistencia

Para este MVP se usará una **base de datos relacional**.

### Regla de frontera

`conversations` **no** recibe la interacción operativa principal del usuario.  
La escritura nace en `matching`.

Por lo tanto:

- `matching` recibe prompt/filtros/refinements,
- `matching` llama a un servicio/puerto de `conversations` para persistir,
- `conversations` expone principalmente endpoints de lectura.

---

## `matching`

Responsable del **flujo principal de búsqueda y shortlist**.

### Responsabilidades

- recibir la interacción del usuario,
- persistir o actualizar la conversación a través de `conversations`,
- tomar prompt + filtros + refinements,
- vectorizar la búsqueda usando el servicio de embeddings,
- consultar S3 Vector Buckets mediante el servicio/puerto correspondiente,
- aplicar filtros de negocio,
- deduplicar y rerankear,
- construir explicaciones,
- devolver el shortlist final.

### Regla crítica

El servicio de vector store:

- genera embeddings,
- indexa,
- ejecuta búsquedas vectoriales,
- devuelve candidatos semánticos.

Pero el **ranking de negocio final vive en `matching`**, no en el servicio de S3 Vector Buckets.

### Servicios típicos dentro de `matching`

- `application/services`
  - `MatchingExecutionService`
  - `MatchingConversationSyncService`

- `domain/services`
  - `RankingService`
  - `MatchExplanationService`

---

## Shared: piezas transversales clave

En `shared/` deberían vivir las abstracciones y componentes que no pertenecen a un solo contexto:

### Contratos / puertos

- `ArticleProvider`
- `ContactEnrichmentProvider`
- `EmbeddingProvider`
- `VectorStorePort`
- `ConversationRepository`
- `ArticleRepository`
- `ReporterRepository`

### Servicios transversales

- `ProviderRegistry` para plugins/adapters de providers
- `SemanticIndexService`
- `SemanticQueryService`
- `CanonicalArticleNormalizer`
- `OutletNameNormalizer`
- `ReporterNameNormalizer`
- `UrlCanonicalizer`
- utilidades de deduplicación

### Ubicación sugerida en `shared`

```text
shared/
├── infrastructure/
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── api-key.strategy.ts
│   │   └── jwt.strategy.ts
│   ├── embeddings/
│   │   ├── embedding-provider.port.ts
│   │   ├── openai/
│   │   └── voyage/
│   ├── normalization/
│   │   ├── canonical-article-normalizer.ts
│   │   ├── outlet-name-normalizer.ts
│   │   ├── reporter-name-normalizer.ts
│   │   └── url-canonicalizer.ts
│   ├── providers/
│   │   └── provider-registry.ts
│   ├── resilience/
│   │   ├── retry.policy.ts
│   │   └── rate-limit.policy.ts
│   └── vector-store/
│       ├── vector-store.port.ts
│       └── s3-vectors/
└── presentation/
    └── http/
        └── guards/
```

### Infraestructura transversal

- integración con AWS S3 Vector Buckets,
- integración con el proveedor de embeddings,
- logging,
- métricas,
- manejo de retries,
- circuit breaking / rate limiting si hiciera falta.

---

## Proveedores externos

## Proveedores de artículos

Se integran desde `articles` a través de plugins/adapters.

Responsables de:

- fetch de datos externos,
- parseo provider-specific,
- mapping inicial a estructuras internas.

No deben exponer formatos externos fuera de infraestructura.

## Proveedor de enriquecimiento de contactos

Se usa en `articles` para enriquecer cada reporter con datos como:

- email,
- LinkedIn,
- otros campos disponibles.

## Proveedor de embeddings

Servicio separado del proveedor de artículos.

Responsable de:

- generar embeddings de artículos para indexación,
- generar embeddings del prompt/refinement para búsqueda.

## AWS S3 Vector Buckets

Debe quedar aislado detrás de un servicio/puerto propio.

Responsable de:

- almacenar embeddings indexados,
- ejecutar búsqueda vectorial,
- devolver candidatos semánticos.

No debe contener lógica de dominio de matching.

---

## Flujos principales

## 1. Ingesta batch de artículos

1. `articles` recibe solicitud de ingesta.
2. Orquesta múltiples proveedores de artículos.
3. Cada proveedor parsea su payload.
4. Se ejecuta normalización compartida + deduplicación.
5. Se enriquece contacto del reporter.
6. Se persiste metadata consolidada.
7. Se generan embeddings.
8. Se indexa en S3 Vector Buckets.

## 2. Ingesta por URL

1. `articles` recibe una URL.
2. Usa el provider/adaptador correspondiente.
3. Normaliza y consolida.
4. Enriquece contacto si aplica.
5. Persiste.
6. Genera embeddings.
7. Indexa en S3 Vector Buckets.

## 3. Matching / búsqueda semántica

1. `matching` recibe prompt, filtros y refinements.
2. Persiste/actualiza conversación llamando a `conversations`.
3. Genera embedding del input.
4. Consulta S3 Vector Buckets.
5. Recupera candidatos semánticos.
6. Aplica filtros de negocio.
7. Ejecuta ranking y explicación.
8. Devuelve shortlist final al frontend.

## 4. Recuperación de conversación

1. El frontend llama a `conversations`.
2. Se devuelve:
   - prompt,
   - filtros,
   - refinements,
   - metadata,
   - referencias/snapshots si existen.

---

## Consideraciones operativas obligatorias

Estas no son opcionales; son parte del buen funcionamiento del sistema:

- **idempotencia**
  - la misma URL o artículo no debería duplicarse al reingestar

- **deduplicación**
  - artículos repetidos entre proveedores deben consolidarse

- **partial failures**
  - si falla enrichment o un proveedor puntual, no debería caerse necesariamente toda la ingesta

- **normalización canónica**
  - outlets, reporters, URLs y campos comunes deben tener una forma estándar

- **trazabilidad**
  - el matching debe poder explicar qué artículos soportan un resultado

- **persistencia conversacional suficiente**
  - no solo prompt: también filtros, refinements, estado y metadatos relevantes

---

## API propuesta

Se prioriza una API compacta con pocos endpoints, pero sin mezclar responsabilidades de forma peligrosa.

## Matching

- `POST /matching`
  - recibe prompt, filtros y refinements
  - persiste/actualiza conversación
  - ejecuta búsqueda semántica
  - aplica ranking
  - devuelve shortlist

> No usar `GET` para semantic search, porque el input es complejo y además puede implicar persistencia.

## Articles

- `POST /articles/ingest`
  - dispara ingesta batch

- `POST /articles/ingest-url`
  - dispara ingesta de una URL puntual

> Más adelante, si hiciera falta asincronía visible, se puede agregar un endpoint de status de jobs.

## Conversations

- `GET /conversations`
  - lista historial

- `GET /conversations/:id`
  - recupera una conversación específica

> `conversations` no expone `POST` en este diseño, porque la escritura operativa entra por `matching`.

---

## Decisiones explícitas de arquitectura

- La exportación CSV se hace **solo en frontend**.
- El backend **no** necesita un contexto `exports` para este MVP.
- `matching` es dueño del flujo operativo principal del usuario.
- `conversations` es dueño del historial y persistencia conversacional.
- `articles` es dueño de la ingesta, consolidación e indexación.
- El servicio de embeddings y el servicio de vector store son infraestructura transversal.
- AWS S3 Vector Buckets queda aislado detrás de un puerto/servicio.
- El ranking final del shortlist pertenece al dominio de `matching`.

---

## Anti-patrones a evitar

- mover lógica de ranking al servicio vectorial,
- hacer que `conversations` y `matching` se llamen circularmente,
- duplicar toda la normalización dentro de cada provider,
- exponer payloads raw de proveedores fuera de infraestructura,
- usar `GET` para búsquedas complejas con efectos laterales,
- acoplar el dominio a AWS, embeddings o APIs externas.

---

## Siguiente paso sugerido

Bajar este diseño a código concreto:

- módulos NestJS,
- puertos/interfaces TypeScript,
- registry/adapters de providers,
- servicio de embeddings,
- servicio de S3 Vector Buckets,
- y casos de uso por contexto.


### Validaciones y comprobaciones en la ingesta de artículos

El flujo actual de ingesta procesa cada artículo en este orden:

1. fetch desde providers
2. preparación y validación del artículo
3. deduplicación intra-batch
4. deduplicación contra base de datos
5. persistencia en PostgreSQL
6. generación de embeddings usando solo `content`
7. indexación en AWS S3 Vector Buckets

#### 1. Canonicalización de URL

Antes de aceptar un artículo, su URL se canonicaliza con estas reglas:

- solo se aceptan protocolos `http` y `https`
- se eliminan espacios alrededor
- protocolo y host se convierten a minúsculas
- se elimina el `#fragment`
- se eliminan puertos default (`:80`, `:443`)
- se elimina el trailing slash salvo en `/`
- se eliminan parámetros de tracking:
  - `utm_*`
  - `fbclid`
  - `gclid`
  - `mc_cid`
  - `mc_eid`
- los query params restantes se ordenan para obtener una URL estable

Si la URL no se puede parsear o no cumple estas reglas, el artículo se descarta.

#### 2. Limpieza y validación de `content`

El campo `content` se sanitiza antes de persistirlo y antes de vectorizarlo.

La limpieza actual hace lo siguiente:

- normalización Unicode `NFKC`
- conversión HTML → texto plano usando `html-to-text`
- eliminación de:
  - `script`
  - `style`
  - `noscript`
  - `img`
- eliminación de artifacts tipo `"[+123 chars]"`
- colapso de whitespace
- trim final

Después de limpiarlo, el contenido solo se considera válido si contiene al menos un carácter alfanumérico.

Si el `content` queda vacío o inválido tras la limpieza, el artículo se descarta.

#### 3. Validación de campos mínimos

Un artículo solo se acepta si, después de la preparación, tiene:

- URL canónica válida
- `sourceName`
- `author`
- `title`
- `publishedAt` parseable como fecha válida
- `content` limpio y no vacío

Si falta cualquiera de esos campos, el artículo se descarta.

#### 4. Normalización de outlets

El nombre del outlet se normaliza para facilitar matching y resolución contra la base:

- normalización Unicode `NFKC`
- minúsculas
- trim
- remoción de prefijos `http://`, `https://`
- remoción de `www.`
- reemplazo de runs no alfanuméricos por un solo espacio
- colapso de whitespace

Ejemplos como `BBC`, `BBC.com` y `BBC News` pueden terminar resolviendo al mismo outlet canónico mediante la tabla de sinónimos `media_outlet_synonyms`.

#### 5. Normalización de autores

El autor también se normaliza antes de persistirse:

- normalización Unicode `NFKC`
- minúsculas
- trim
- remoción del prefijo `by `
- colapso de whitespace

Además, se rechazan autores placeholder o basura, por ejemplo:

- `unknown`
- `staff`
- `editor`
- `editors`
- `team`
- `reporter`
- `reporters`
- `news desk`
- `web desk`
- `admin`

También se rechaza el autor si, luego de normalizarlo, coincide con el nombre normalizado del outlet.

> Regla actual: si el artículo no tiene un autor válido, se descarta.

#### 6. Deduplicación intra-batch

Una vez preparados los artículos, se eliminan duplicados dentro del mismo batch usando la URL canónica como identidad.

Política actual:

- **first wins**
- si dos artículos del mismo batch tienen la misma URL canónica, se conserva el primero y el resto se descarta

#### 7. Deduplicación contra base de datos

Antes de persistir, se consulta la base por URL canónica:

- si la URL ya existe en `articles.url`, el artículo no se vuelve a persistir
- ese artículo tampoco vuelve a indexarse

La URL canónica es también la base de:

- `articles.url`
- `articles.vectorKey`
- la `key` usada al guardar el embedding en S3 Vectors

#### 8. Resolución y persistencia de outlets, autores y artículos

Cuando un artículo sobrevive a todas las validaciones anteriores:

- el outlet se resuelve así:
  1. buscar por `media_outlet_synonyms.normalized_synonym`
  2. si no existe, buscar por `media_outlets.normalized_name`
  3. si no existe, crear outlet nuevo
  4. si se observa un nombre nuevo para un outlet, crear synonym
- el autor se resuelve por `authors.normalized_name`
  - si no existe, se crea
- el artículo se guarda solo si su URL canónica aún no existe en DB

#### 9. Vectorización e indexación

Solo después de persistir en PostgreSQL:

- se vectoriza **solo** el `content` limpio
- se guarda el vector en S3 Vector Buckets

No se usa para el embedding:

- `title`
- `description`
- `sourceName`
- `author`

#### 10. Comportamiento ante artículos inválidos

Las validaciones de artículo **no rompen toda la request**.

Comportamiento actual:

- el artículo inválido se descarta
- el batch sigue procesándose con el resto
- solo los artículos aceptados:
  - se persisten
  - se vectorizan
  - se indexan

Las validaciones del request HTTP general (`from`, `to`, `pageSize`, `pageNumber`, etc.) sí se manejan aparte y pueden devolver error al cliente.
