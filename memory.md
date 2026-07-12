# Long-Term Project Memory: Fake News Detection System

This document serves as the persistent system memory ledger. It captures engineering designs, rationale, libraries, security constraints, lessons learned, and future roadmaps.

---

## 1. Project Vision
The Fake News Detection System (FNDS) is an enterprise-grade information verification platform. Its vision is to democratize factual clarity by providing users with deep, explainable, and multi-source cross-referenced assessments of digital claims. It aims to bridge the gap between AI detection speed and human fact-checking reliability by leveraging open networks of facts in an asynchronous, highly secure SaaS architecture.

---

## 2. Key Engineering & Architecture Decisions

### 2.1 Backend Architecture (FastAPI & Hexagonal/Clean Architecture)
- **Decision**: Use FastAPI in a Clean/Hexagonal structure instead of Django or Flask.
- **Rationale**:
    - FastAPI offers native async support, out-of-the-box OpenAPI (Swagger) documentation, and Pydantic validation.
    - Clean Architecture ensures the domain business logic is decoupled from frameworks. If we change Postgres to DynamoDB or change FastAPI to another framework, the core logic remains unaffected.

### 2.2 Inference Engine Isolation (Celery Asynchronous Processing)
- **Decision**: Avoid synchronous inference inside FastAPI controllers. Route all analysis jobs through Celery workers.
- **Rationale**:
    - Transformer inference is CPU/GPU intensive and takes seconds. Running this inline blocks the web server event loop, causing p99 latencies to skyrocket under minimal load.
    - Celery decouples HTTP requests from model computation. The user receives an immediate `202 Accepted` status with a Job ID, allowing them to poll for progress or wait for webhook updates.

### 2.3 Fact Indexing (Elasticsearch Vector & Full-Text Hybrid Search)
- **Decision**: Implement a hybrid search using BM25 keyword matching and Dense Vector (K-NN) searches on claim embeddings.
- **Rationale**:
    - Misinformation claims are rarely phrased identically. Vector embeddings capture the semantic meaning, finding matches even when synonyms are used.
    - BM25 full-text queries are crucial for matching specific proper nouns, dates, and names, ensuring the factual verification engine is highly precise.

---

## 3. Libraries & Dependencies Registry

### 3.1 Backend & Security
- `fastapi` & `uvicorn`: High-performance async web framework.
- `sqlmodel` (SQLAlchemy + Pydantic): ORM layer with strict typing.
- `passlib[argon2]`: Industry-standard password hashing using Argon2id.
- `pyjwt`: Secure JSON Web Token implementation.
- `celery[redis]`: Distributed task execution.
- `redis`: High-speed memory caching, rate limiting, and queue broker.
- `elasticsearch`: Search server for storing and matching factual indices.
- `python-multipart` & `bleach`: Form handling and text sanitization.

### 3.2 Machine Learning & AI
- `torch` (PyTorch): Core deep learning execution framework.
- `transformers` (Hugging Face): Model loading for BERT, RoBERTa, and DistilBERT.
- `sentence-transformers`: Mapping claims and articles into high-dimensional semantic spaces.
- `scikit-learn` & `xgboost`: Training metadata classifiers and computing tabular reliability features.

### 3.3 Frontend
- `next`: React framework featuring server-side rendering and routing.
- `react` & `typescript`: UI components and static typing.
- `tailwindcss`: Utility CSS layout styling.
- `framer-motion`: Web animations library.
- `zustand`: High-performance state store.

---

## 4. Critical Security Decisions

### 4.1 Zero-Trust Client Layer (No Front-end AI logic)
- **Decision**: Do not compile or host AI weights, prompts, or direct models in the client-side JavaScript bundle.
- **Rationale**:
    - Minimizes the risk of source code and model weight duplication.
    - Prevents clients from observing model configurations, avoiding direct tampering or extraction attacks.

### 4.2 Comprehensive Cookie Security
- **Decision**: Refresh tokens are stored strictly inside cookies configured with: `HttpOnly`, `Secure`, `SameSite=Strict`, and `Path=/api/v1/auth`.
- **Rationale**:
    - `HttpOnly` blocks access from local scripts, mitigating Cross-Site Scripting (XSS) extraction attacks.
    - `SameSite=Strict` prevents the browser from attaching credentials to third-party requests, mitigating Cross-Site Request Forgery (CSRF).

---

## 5. Completed Tasks vs. Pending Implementations

```mermaid
gantt
    title FNDS Execution Ledger
    dateFormat  YYYY-MM-DD
    section Specifications
    Create PRD & Architecture       :done,    des1, 2026-07-12, 2026-07-13
    Create Rules & Phases Docs      :done,    des2, 2026-07-12, 2026-07-13
    section Core Development
    Phase 2: FastAPI & Auth         :active,  dev1, 2026-07-13, 2026-08-10
    Phase 3: PyTorch & ES RAG       :         dev2, 2026-08-10, 2026-09-14
    Phase 4: Next.js Frontend       :         dev3, 2026-09-14, 2026-10-12
```

### 5.1 Completed Features
*   [x] Formulated detailed PRD, including executive summary and system metrics.
*   [x] Structured Clean Architecture diagrams and database entity schemas.
*   [x] Outlined linter, security, branching, and testing standards.
*   [x] Developed a 7-phase step-by-step project execution roadmap.
*   [x] Completed UI design systems, token mappings, and animation schemes.

### 5.2 Pending Tasks
*   [ ] Initialize GitHub codebase repository.
*   [ ] Configure local Docker-Compose environment containing Postgres, Redis, and Elasticsearch.
*   [ ] Set up Pydantic input validation models and basic routing frameworks.
*   [ ] Fine-tune the ensemble classifiers.
*   [ ] Build the Next.js visual interface.

---

## 6. Lessons Learned & Best Practices
- **Isolation is Key**: Decoupling the heavyweight transformer layers from the client-facing APIs protects server memory resources and limits the threat surface.
- **Type Safety Saves Time**: Strict TS type checking in Next.js paired with Python mypy declarations eliminates standard runtime parameter bugs before code compilation.
- **RAG Requires Cleaning**: Searching facts is only as good as the database quality. Elasticsearch indexes must be refreshed and scrubbed periodically to avoid propagating invalid old stories.
