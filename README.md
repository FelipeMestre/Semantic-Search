# Media-Matching-MVP

Media-matching platform that connects press briefs with relevant journalists using semantic search, embeddings, and a multi-criteria ranking engine.

## To run
Create a .env file inside the /backend directory and in the main folder run docker compose up --build

## Automatic data initialization
The docker script includes the schema migration for the database.
run-ingestion.mjs is a small helper that reads ingestion-plan.json, then calls /sources/ingest (NewsAPI outlets by country and category batches) and /articles/ingest (recent articles by brief topics). This way, when running the app, it will have some data loaded in the vector store. NewsAPI’s free tier is only about fifty requests per day, so keep runs small and expect quota errors if you call it too often.

## Overall architecture

The repository is a monorepo with two applications:

- **`backend/`** — REST API with NestJS, MikroORM (PostgreSQL), embeddings (OpenAI), and vector store (AWS S3 Vectors). It was developed using a domain driven design approach, decoupling the infraestructure implementation in separate modules, keeping the implementation appart from the business and application logic.
- **`frontend/`** — Web interface with Next.js 15, React 19, and Tailwind CSS 4.

## Domain contexts (bounded contexts)

The backend is organized into four independent contexts. Each has its own NestJS module, HTTP controller, application services, domain entities, and constants; communication with shared infrastructure goes through `shared/`.

| Context | Responsibility |
|----------|-----------------|
| **Articles** | Ingestion of articles from external providers, deduplication, persistence, embedding generation, and indexing in the vector store. |
| **Sources** | Ingestion of the news outlet catalog, taxonomy normalization (outlet types, countries, languages), and persistence. |
| **Matching** | Running semantic searches against the vector store, ranking reporters by similarity, recency, and outlet affinity, and generating explanations. |
| **Conversations** | Managing the lifecycle of matching conversations (creation, filters, refinements, result snapshots). |

---

## Data model

### Database entities (MikroORM / PostgreSQL)

#### Country

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `code` | text | Unique (ISO country code) |
| `name` | text | Country name |
| `created_at` | timestamptz | Auto-generated |
| `updated_at` | timestamptz | Auto-generated, updated on every change |

#### OutletType

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `slug` | text | Unique (normalized identifier) |
| `display_name` | text | Display name |
| `created_at` | timestamptz | Auto-generated |
| `updated_at` | timestamptz | Auto-generated |

#### MediaOutlet

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `name` | text | Original outlet name |
| `normalized_name` | text | Unique, normalized name for deduplication |
| `homepage_url` | text | Nullable |
| `normalized_domain` | text | Unique, nullable |
| `country_id` | UUID | FK → Country, nullable, on delete set null |
| `created_at` | timestamptz | Auto-generated |
| `updated_at` | timestamptz | Auto-generated |

#### MediaOutletSource

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `provider_name` | text | Provider name (example: `newsapi`) |
| `provider_source_id` | text | Identifier at the provider |
| `name` | text | Original source name |
| `normalized_name` | text | Normalized name |
| `description` | text | Nullable |
| `url` | text | Source URL |
| `normalized_domain` | text | Normalized domain |
| `language` | text | Language code |
| `raw_category` | text | Unnormalized category from the provider |
| `country_code` | text | Nullable |
| `media_outlet_id` | UUID | FK → MediaOutlet, on delete restrict |
| `created_at` | timestamptz | Auto-generated |
| `updated_at` | timestamptz | Auto-generated |

#### MediaOutletSynonym

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `synonym` | text | Original synonym |
| `normalized_synonym` | text | Unique, normalized synonym |
| `media_outlet_id` | UUID | FK → MediaOutlet, on delete restrict |
| `created_at` | timestamptz | Auto-generated |
| `updated_at` | timestamptz | Auto-generated |

#### MediaOutletOutletType (join table)

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `media_outlet_id` | UUID | FK → MediaOutlet, on delete restrict |
| `outlet_type_id` | UUID | FK → OutletType, on delete restrict |
| `created_at` | timestamptz | Auto-generated |

#### Author

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `name` | text | Original name |
| `normalized_name` | text | Unique, normalized name |
| `created_at` | timestamptz | Auto-generated |
| `updated_at` | timestamptz | Auto-generated |

#### Article (`articles` table)

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `vector_key` | text | Unique, vector key in the store |
| `url` | text | Unique, canonical article URL |
| `source_id` | text | Nullable, identifier at the provider |
| `title` | text | Article title |
| `description` | text | Nullable |
| `image_url` | text | Nullable |
| `content` | text | Nullable, sanitized content |
| `published_at` | timestamptz | Publication date |
| `ingested_at` | timestamptz | Ingestion date |
| `author_id` | UUID | FK → Author, nullable, on delete set null |
| `media_outlet_id` | UUID | FK → MediaOutlet, on delete restrict |
| `created_at` | timestamptz | Auto-generated |
| `updated_at` | timestamptz | Auto-generated |

#### Conversation (`conversations` table)

| Field | Type | Constraints |
|-------|------|---------------|
| `id` | UUID | Primary key, auto-generated |
| `title` | text | Nullable |
| `status` | text | Default `draft`. Values: `draft`, `submitted`, `completed` |
| `prompt` | text | Nullable, user brief |
| `filters` | jsonb | Nullable, default `{}`. Structure: `ConversationFilters` |
| `refinements` | jsonb | Default `[]`. List of applied refinements |
| `result_snapshot` | jsonb | Nullable, matching result snapshot |
| `user_id` | UUID | Nullable |
| `created_at` | timestamptz | Auto-generated |
| `updated_at` | timestamptz | Auto-generated |

**`ConversationFilters` structure (`filters` field):**

```typescript
{
  outletTypes?: string[];
  geographies?: string[];
  focusPublications?: string;
  competitors?: string;
}
```

---

### Vector store metadata

Each indexed article is stored as a vector with the following metadata:

| Field | Type | Description |
|-------|------|-------------|
| `url` | string | Canonical article URL (vector key) |
| `reporterName` | string | Author name |
| `reporterNormalizedName` | string | Normalized author name |
| `outletNormalizedName` | string | Normalized outlet name |
| `outletType` | ArticleVectorOutletType | Resolved outlet type |
| `geographies` | ArticleVectorGeography[] | Detected geographies |
| `title` | string | Article title |
| `publishedAt` | string | Publication date |
| `topics` | string[] | Topics extracted from the outlet |
| `description` | string | Optional |

**`ArticleVectorOutletType` values:** `national-business-tech`, `trade-specialist`, `regional`, `newsletters`, `podcasts`.

**`ArticleVectorGeography` values:** `us-only`, `us-eu-uk`, `global`.

---

## Main data flow

```
User brief
    ↓
[POST /matching]  →  Brief embedding  →  Vector store search (top-K)
    ↓
Candidates (articles with metadata)
    ↓
Group by reporter  →  Scoring (similarity + recency + outlet affinity)
    ↓
ReporterMatch[] ranking  →  Explanation generation (whyMatched)
    ↓
Response to frontend  →  Display in ResultsRefinementScreen
```


## System expansion

## Chunking before vectorization
When handling large volumes of data for semantic search, content is split so it can be embedded; smaller chunks also improve precision when explaining the model’s decision. In this case i used a short summary of the article so it was unnecesary.

## Crawler
The next step for this kind of solution is to analyze articles in depth, crawling into the articles URL and processing more information in order to improve data ingestion to deliver better explainability in the semantic search results.

## Adding more news and sources providers

Adding a new source or article provider should not require changes to existing business logic—only a new implementation in the infrastructure layer that honors the contract expected by the application. Each provider should implement the corresponding interface (SourceProvider or ArticleProvider) and register through dependency injection in the module, so coordinators and orchestrators can use it like the others without knowing the concrete provider. 

That way, request validation, normalization, data preparation, deduplication, persistence, and indexing/vectorization stay in the application and domain layers and stay decoupled from any specific external provider. Each provider handles its own authentication, talks to the upstream API, maps the response to the system’s internal contract, and returns to the application layer exactly the data it needs—keeping integration details isolated and avoiding impact on the rest of the architecture.

## Contact Enrichment Provider
To implement the contact enrichment feature, i would add a new context with an endpoint to bulk search for all the contacts needed for a result of a user's search. I wouln't fulfill this data in the ingestion process because maybe some of the ingested be really used, and it would be a waste of resources to enrich that data.

## Auditability
Although there is a basic log system implemented, it is enough for local development but not a scalable solution. The best for logs is an asynchronus service that can process logs of several instances, from every service allowing to scale the application frontend and backend. ( grafana, azure insights, aws cloudWatch ).

## RBAC
Frontend and backend should be expanded with auth support, probably integrating with a service like Auth0, Azure EntraId. These platforms provide the capacities for a robust authentication schema. Both frontend and backend services should be integrated, and backend must add 403 forbidden error responses for when permissions are not valid.

## Scaling
Having the ingest in the same service as the application API is not the best practice for batch loading data and it was made this way to easily finish the MVP. Im a production ready system the batch loading and the application processing load should be splited into several services. Data ingest can be made in an asynchronous event-based way, assuring customers that they will always have the latest news available and allowing to scale the infrastructure dynamically for the bottle neck processing services when a big event has to be processed.

## Time
An aproximation of the tasks and the time they took. This was made with Engram, a tool to keep long term memory, architecture decisions and business rules while developing.

| Approx. date / phase | Module / workstream                                            | Approx. time |
| -------------------- | -------------------------------------------------------------- | ------------ |
| Early phase          | task analysis and framework choose (backend) and APIs Research | 5 h          |
| Early phase          | Frontend – Media Matching visual foundation                    | 2 h          |
| Early phase          | Frontend – shortlist / sidebar / responsive fixes              | 1 h          |
| Early phase          | Backend – architectural clarification and structure cleanup    | 3 h          |
| Early-mid phase      | Backend – configuration / environment setup                    | 1 h          |
| Early-mid phase      | Backend – article ingestion flow                               | 4 h          |
| Mid phase            | Backend – embeddings / vectorization                           | 2 h          |
| Mid phase            | Backend – sources context and taxonomy                         | 2 h          |
| Mid-late phase       | Backend – semantic search and ranking v1                       | 4 h          |
| Late phase           | Backend – matching follow-up refactors                         | 1 h          |
| Late phase           | Frontend – integration with real backend data                  | 3 h          |
| Latest phase         | Infrastructure – Docker ingestion automation                   | 1 h          |
| Latest phase         | Infrastructure – Docker env/runtime fixes                      | 1 h          |
| Latest phase         | Documentation                                                  | 1 h          |
