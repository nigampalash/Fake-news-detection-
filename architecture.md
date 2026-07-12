# System Architecture: Fake News Detection System

This document details the high-level, low-level, security, database, and model architectures of the Fake News Detection System (FNDS).

---

## 1. High-Level Architecture
The system follows a **Hexagonal (Ports & Adapters) / Clean Architecture** pattern. This enforces strict separation between business logic, the domain model, frameworks, databases, and third-party APIs.

```mermaid
graph TD
    User([User Client]) -->|HTTPS| Nginx[Nginx Reverse Proxy / WAF]
    Nginx -->|Route| APIGateway[FastAPI API Gateway]
    
    subgraph "SaaS Platform Core"
        APIGateway -->|Route & Validate| AuthSrv[Auth Service]
        APIGateway -->|Process Request| AnalysisSrv[Analysis Service]
        
        AnalysisSrv -->|Cache Read/Write| Redis[(Redis Cache)]
        AnalysisSrv -->|Store Meta/Audit| Postgres[(PostgreSQL)]
        AnalysisSrv -->|Search Facts/Similar| ES[(Elasticsearch)]
        AnalysisSrv -->|Publish Inference Job| CeleryQueue[[Celery / Redis Job Queue]]
    end
    
    subgraph "AI Inference Engine (Isolated Node)"
        CeleryQueue -->|Consume Job| Worker[Celery Worker - PyTorch Engine]
        Worker -->|Inference| HFModels[BERT / RoBERTa / DistilBERT / XGBoost]
        Worker -->|Save Heavy Outputs| S3[AWS S3 Compatible Bucket]
    end
    
    subgraph "Observability Stack"
        Prometheus[Prometheus] -->|Scrape Metrics| APIGateway
        Prometheus -->|Scrape Metrics| Worker
        Loki[Grafana Loki] -->|Scrape Logs| APIGateway
        Loki -->|Scrape Logs| Worker
        Grafana[Grafana Dashboard] -->|Visualize| Prometheus & Loki
    end
```

---

## 2. Low-Level Component Architecture (Clean / Hexagonal)
The backend codebase is structured into isolated rings, enforcing that dependency arrows point only inward:
1.  **Domain (Entities)**: Pure business models (e.g., `Article`, `AnalysisResult`, `FactSource`). No external dependencies.
2.  **Use Cases (Services)**: Application-specific rules (e.g., `AnalyzeArticleUseCase`, `AuthenticateUserUseCase`). Uses Dependency Injection to access repositories.
3.  **Interfaces (Controllers/Repositories)**: Adapters translating data between the core services and the external frameworks (e.g., `RESTControllers`, `PostgresSQLRepository`, `ElasticsearchRepository`).
4.  **External Frameworks**: FastAPI routers, PyTorch model loaders, Redis clients, SQLModel/SQLAlchemy engines.

```mermaid
graph BT
    subgraph "External Ring"
        FastAPIRouters[FastAPI Routers]
        SQLAlchemy[SQLAlchemy/PostgreSQL]
        ESClient[Elasticsearch Client]
    end
    
    subgraph "Interface Adapters Ring"
        AnalysisController[Analysis Controller] -->|Calls| AnalysisUseCase
        RepositoryAdapter[Postgres Repository Adapter] -.->|Implements| RepositoryPort
        ESAdapter[ES Search Adapter] -.->|Implements| FactSearchPort
    end
    
    subgraph "Core Business Logic Ring"
        AnalysisUseCase[Analysis Service / Use Cases] --> RepositoryPort[Repository Port]
        AnalysisUseCase --> FactSearchPort[Fact Search Port]
        AnalysisUseCase -->|Uses| DomainEntities[Domain Entities: Article, AnalysisResult]
    end

    FastAPIRouters --> AnalysisController
    RepositoryAdapter --> SQLAlchemy
    ESAdapter --> ESClient
```

---

## 3. Frontend Architecture (React / Next.js / TypeScript)
The frontend uses the **Next.js App Router** structure.
- **Client-Side rendering (CSR) and Framer Motion**: Utilized for the interactive dashboards, visualizers, and stateful components.
- **Static Site Generation (SSG)**: For landing pages, documentation, and the blog to guarantee SEO optimization and performance.
- **State Management**: React Context / Zustand for lightweight local dashboard state.
- **TailwindCSS**: Structured utility-first styling bound by a custom theme design tokens system (`tailwind.config.js`).
- **Security & Shielding**:
    - HTML and JS obfuscated during production build (`Next.js / Webpack Obfuscator`).
    - reCAPTCHA/Turnstile script verification injected inside API requests.
    - Session cookies set to `HttpOnly`, `Secure`, and `SameSite=Strict`.

---

## 4. Database Architecture & ERD
- **PostgreSQL**: Stores transactional user accounts, subscriptions, analysis metadata records, and audit logs.
- **Elasticsearch**: Houses fact-checked database claims, articles crawled from verified feeds, and domain white/black lists for fast vector and keyword queries.
- **Redis**: Handles session states, API rate limit counters, lock management, and caching.

```mermaid
erDiagram
    USERS ||--o{ ANALYSIS_METADATA : requests
    USERS ||--o{ USER_SESSIONS : owns
    ANALYSIS_METADATA ||--|| MODEL_EXPLANATIONS : has
    ANALYSIS_METADATA ||--o{ EVIDENCE_CITATIONS : reference
    
    USERS {
        uuid id PK
        string email UK
        string password_hash
        string mfa_secret
        boolean is_verified
        string status
        timestamp created_at
    }

    USER_SESSIONS {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        string ip_address
        string user_agent
        timestamp expires_at
    }

    ANALYSIS_METADATA {
        uuid id PK
        uuid user_id FK
        string input_type "ARTICLE | URL | SOCIAL | HEADLINE"
        string category "REAL | FAKE | MISLEADING | AI_GEN | UNCERTAIN"
        float confidence_score
        float reliability_score
        string input_hash UK
        timestamp analyzed_at
    }

    MODEL_EXPLANATIONS {
        uuid id PK
        uuid analysis_id FK
        string explanation_text
        jsonb ai_reasoning_metadata
    }

    EVIDENCE_CITATIONS {
        uuid id PK
        uuid analysis_id FK
        string source_url
        string source_name
        string matched_text
        float similarity_score
    }
```

---

## 5. Security Architecture
The security architecture enforces a zero-trust model:
- **API Gateway**: Nginx routes queries, handles CORS validation, strips unexpected headers, and terminates SSL/TLS (restricted to TLS 1.3).
- **HMAC Request Validation**: Write actions require a timestamp-based HMAC header to verify the integrity of the request payload.
- **Double JWT System**:
    - Access tokens expire in 15 minutes.
    - Refresh tokens are stored in HttpOnly, SameSite=Strict cookies with rotating hashes.
- **Model Checkpoint Protection**: Model weight files (`.pt`, `.bin`) are stored in secure S3 buckets with IAM read-only access limited to the Celery Worker node. No weights are exposed to the public API.
- **Database & Secrets Shielding**: Database tables are encrypted at rest using AES-256. API keys (OpenAI, Gemini, HuggingFace) are fetched at runtime via standard `.env` variables reading from AWS Secrets Manager or HashiCorp Vault.

---

## 6. Model Inference Flow
Inference must be performed in the background (asynchronously) to prevent HTTP timeouts.

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant API as FastAPI Gateway
    participant Cache as Redis Cache
    participant MQ as Celery Queue
    participant W as Celery Worker (PyTorch)
    participant ES as Elasticsearch
    
    User->>API: POST /api/v1/analyze {type, content}
    Note over API: Middleware validates reCAPTCHA & rates
    API->>Cache: Check input hash (Cached result?)
    alt Cache Hit
        Cache-->>API: Return Cached JSON Result
        API-->>User: Return 200 OK + Analysis JSON
    else Cache Miss
        API->>MQ: Enqueue Analysis Job (Job ID: abc)
        API-->>User: Return 202 Accepted {job_id: abc}
        
        Note over W: Worker polls queue
        MQ->>W: Process Job abc
        W->>W: Run Ensemble Predictors (BERT/RoBERTa)
        W->>ES: Vector search similar facts & domain reputation
        W->>W: Extract Explainability details (Integrated Gradients)
        W->>Cache: Save final JSON mapping under Job ID: abc
        
        loop User Polls Status
            User->>API: GET /api/v1/analyze/status/abc
            API->>Cache: Query Job ID: abc
            alt Job Pending
                Cache-->>API: Return Status: PENDING
                API-->>User: 200 OK {status: PENDING}
            else Job Complete
                Cache-->>API: Return Status: SUCCESS + Result
                API-->>User: 200 OK {status: SUCCESS, result: {...}}
            end
        end
    end
```

---

## 7. Scalability & Deployment Architecture
The infrastructure is containerized and Kubernetes-ready.

```
                  ┌──────────────────────┐
                  │   Cloudflare DNS &   │
                  │   DDoS / WAF Shield  │
                  └──────────┬───────────┘
                             │ (TLS 1.3)
                  ┌──────────▼───────────┐
                  │  Nginx Ingress /     │
                  │  Reverse Proxy       │
                  └──────────┬───────────┘
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
┌───────────────────────┐         ┌───────────────────────┐
│ FastAPI API Gateway   │         │ FastAPI API Gateway   │
│   (Pod 1)             │         │   (Pod 2)             │
└───────────┬───────────┘         └───────────┬───────────┘
            │                                 │
            ├─────────────────────────────────┴──┐
            ▼                                    ▼
  ┌───────────────────┐                ┌───────────────────┐
  │   Redis Cluster   │                │ PostgreSQL Cluster│
  │ (Rate & Session)  │                │ (Primary + Read)  │
  └─────────┬─────────┘                └───────────────────┘
            │
            ▼ (Message Broker)
  ┌───────────────────┐
  │ Celery Queue      │
  └─────────┬─────────┘
            │
            ├─────────────────────────────────┐
            ▼                                 ▼
┌───────────────────────┐         ┌───────────────────────┐
│ PyTorch ML Worker Pod │         │ PyTorch ML Worker Pod │
│ (CPU/GPU-Optimized)   │         │ (CPU/GPU-Optimized)   │
└───────────┬───────────┘         └───────────┬───────────┘
            │                                 │
            └────────────────┬────────────────┘
                             ▼
                 ┌───────────────────────┐
                 │  Elasticsearch Vector │
                 │  Search Index Cluster │
                 └───────────────────────┘
```

- **Autoscaling Policies (HPA)**:
    - **API Gateways**: Scale horizontally based on CPU utilization ($\ge 75\%$).
    - **Workers**: Scale horizontally based on Celery Queue length ($\ge 20$ pending tasks).
- **GPU Sharing / Node Partitioning**: Workers utilize GPU nodes (CUDA) for batching transformer inputs, falling back to multi-core CPU optimized nodes for sentence similarity calculations.
