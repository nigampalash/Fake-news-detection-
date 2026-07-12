# Development & Engineering Rules: Fake News Detection System

This document defines the strict engineering standards, rules, and guidelines for the Fake News Detection System (FNDS). Adherence to these rules is mandatory for all developers.

---

## 1. Core Principles
*   **Never expose secrets.** No passwords, API keys, tokens, or private certificates may ever be checked into git, written in comments, or printed in logs.
*   **Never hardcode credentials.** All environment configurations must be loaded dynamically using structured configurations from `.env` or system variables.
*   **Always validate input.** All data entering the system from external routes (REST APIs, files, WebSockets) must be validated for type, length, patterns, and sanitization parameters.

---

## 2. Coding Standards & Linter Configurations

### 2.1 Backend (Python)
- **Formatting**: PEP 8 compliant, enforced using `black` and `isort`.
- **Typing**: Strict static typing using `mypy`. Dynamic or `Any` typing must be avoided.
- **Style Rules**:
    - Max line length: 88 characters.
    - Docstrings must follow the Google Python Style Guide.
    - Imports must be sorted: standard library, third-party libraries, local project imports.

### 2.2 Frontend (TypeScript & React)
- **Formatting**: Enforced via `prettier` and `eslint`.
- **Framework Conventions**:
    - Use functional components with React Hooks.
    - Strict TS configuration (`"strict": true` in `tsconfig.json`).
    - Use Next.js App Router conventions: layout, template, page, loading, and error boundaries.

---

## 3. Directory & File Naming Conventions

All folders and files must adhere to the following cases:
- **Folders**: `kebab-case` (e.g., `api-gateway`, `security-middleware`).
- **Files**:
    - Backend: `snake_case.py` (e.g., `jwt_handler.py`).
    - Frontend Components: `PascalCase.tsx` (e.g., `AnalysisDashboard.tsx`).
    - Frontend Utilities/Hooks: `camelCase.ts` (e.g., `useAuthToken.ts`).
- **CSS / Styling**: `kebab-case` for classes and identifiers.

---

## 4. Git Conventions & Branching Strategy

### 4.1 Commit Message Format
Commit messages must follow the **Conventional Commits** specification:
```
<type>(<scope>): <subject>

[optional body]

[optional footer(s)]
```
- **Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.
- **Example**: `feat(auth): integrate MFA support with TOTP generation`

### 4.2 Branching Strategy
We use **Gitflow** adapted for CI/CD pipelines:
- `main`: Production-ready code only. Tagged with version numbers (e.g., `v1.0.0`).
- `develop`: Pre-production staging branch where integration testing occurs.
- `feature/*`: Development of new capabilities (e.g., `feature/bert-inference`). Created off `develop`.
- `bugfix/*`: Resolving issues on `develop` or testing phases.
- `hotfix/*`: Direct patches to resolve production failures. Created off `main` and merged to both `main` and `develop`.

---

## 5. Security Rules

### 5.1 Authentication & Session Management
- **Token Expiry**: Access JWT lifetime must be $\le 15$ minutes. Refresh tokens must be stored in secure cookies and rotate on every API request.
- **Password Hashing**: Passwords must be hashed using Argon2id (default) or bcrypt (backup). MD5, SHA-1, and basic SHA-256 are strictly forbidden for credentials.

### 5.2 Input Validation Layer
- Every FastAPI endpoint must validate requests using Pydantic models.
- **Regular Expressions**: Validate email structures, domains, and phone numbers.
- **SQL / NoSQL Safety**: Use SQLAlchemy/SQLModel ORM parameter binding. Raw SQL query assembly via string concatenation is an automatic reject in code reviews.
- **XSS & Path Traversal Prevention**:
    - Strip HTML markup using `bleach` on input ingestion.
    - Sanitize file paths using `os.path.basename` and validate directory contexts before file accesses.

### 5.3 Model Weight Protection
- Model files (`.pt` or `.bin`) must not be bundled with the Docker image.
- Model loading must download weights dynamically from a secure S3 storage bucket authenticated via short-lived AWS IAM roles.

---

## 6. API Guidelines
- Follow RESTful design rules.
- **Responses**: Use standard HTTP status codes:
    - `200 OK` for successful fetches.
    - `201 Created` for resource writes.
    - `202 Accepted` for queued async jobs.
    - `400 Bad Request` for validation failures.
    - `401 Unauthorized` for missing/expired credentials.
    - `403 Forbidden` for privilege failures.
    - `429 Too Many Requests` for rate limit breaches.
- **Versioning**: Put version prefixes in the URL path (e.g., `/api/v1/...`).

---

## 7. Performance & Database Rules
- **Indexing**: Database keys used in WHERE clauses or joins (e.g., `user_id`, `input_hash`) must have explicit indexing.
- **No N+1 Queries**: Use `joinedload` or subquery strategies in SQLAlchemy.
- **Caching**: Frequently accessed metadata and domain trust lists must be cached in Redis with an expiration setting (TTL $\le 1$ hour).
- **Async Execution**: Avoid blocking operations in FastAPI main thread loops. Use `async def` and non-blocking IO libraries.

---

## 8. Error Handling & Logging Rules

### 8.1 Error Handling
- Never expose internal system stack traces, database schema details, or server directory structure to client responses.
- Implement global error handlers in FastAPI (`HTTPException` handlers) to return clean JSON formats:
  ```json
  {
    "error_code": "RESOURCE_NOT_FOUND",
    "message": "The requested analysis session does not exist."
  }
  ```

### 8.2 Logging
- Use structured JSON logging (`structlog` in Python).
- Logs must contain context markers: `request_id`, `user_id`, and `ip_address` when applicable.
- **Log Levels**:
    - `INFO`: Lifecycle milestones (e.g., server start, completed analysis).
    - `WARNING`: Recoverable anomalies (e.g., cache miss, retry attempts).
    - `ERROR`: System crashes, DB timeout, inference errors.
    - `CRITICAL`: Security breaches, credential failure, vault lockouts.

---

## 9. Testing Standards
- **Unit Tests**: Target $\ge 80\%$ line coverage. Write tests using `pytest` for Python and `Jest/React Testing Library` for frontend components.
- **Integration Tests**: Verify end-to-end flows like User Login $\rightarrow$ Analyze URL $\rightarrow$ Retrieve Job Status.
- **CI Pipeline Execution**: Code cannot be merged into `develop` or `main` if linting, type checks, or unit tests fail.

---

## 10. Pull Request Review Checklist

Developers must check the following list before submitting code for review:
- [ ] No hardcoded passwords, tokens, or environment variables exist in the codebase.
- [ ] Every API endpoint has corresponding Pydantic request models.
- [ ] Database queries are parameterized; no raw string concatenations.
- [ ] All new functions and API routes are accompanied by unit tests.
- [ ] Linter rules pass locally (`black`, `flake8`, `mypy`, `eslint`).
- [ ] The change does not introduce N+1 query patterns.
- [ ] Memory utilization has been profiled for potential memory leaks.
- [ ] The API versioning guidelines are adhered to.
