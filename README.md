# Fake News Detection System (FNDS)

An enterprise-grade, highly secure, and modular AI-powered SaaS platform designed to ingest articles, headlines, website URLs, and social media posts to detect misinformation and synthetic text origins.

---

## Technical Architecture

The FNDS is structured using **Clean Architecture** (Hexagonal/Ports & Adapters pattern) on the backend, ensuring complete independence from external databases, frameworks, and APIs.

*   **Frontend**: Next.js 14, React 18, TypeScript, TailwindCSS, Framer Motion, Zustand.
*   **Backend**: FastAPI, Celery, Redis, PyTorch, HuggingFace Transformers, SQLModel (SQLAlchemy).
*   **Databases**: PostgreSQL (Relational storage), Elasticsearch (Vector & Factual search claims), Redis (Caching & Rate limits).
*   **Reverse Proxy / Gateway**: Nginx terminating SSL/TLS 1.3 and managing security headers.

---

## Local Setup & Quick Start

### Prerequisites
*   Docker & Docker Compose installed.
*   Node.js (v18+) and Python (v3.10+) installed locally (optional, for standalone dev).

### Bootstrapping the Application
1.  **Configure Environment**:
    Copy the `.env.example` file to `.env`:
    ```bash
    cp .env.example .env
    ```

2.  **Generate SSL Credentials for Nginx**:
    Create self-signed certificate parameters inside `nginx/ssl/` for TLS termination:
    ```bash
    mkdir -p nginx/ssl
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
      -keyout nginx/ssl/nginx.key -out nginx/ssl/nginx.crt \
      -subj "/C=US/ST=State/L=City/O=Enterprise/CN=localhost"
    ```

3.  **Compile & Run via Docker Compose**:
    ```bash
    docker-compose up --build
    ```

4.  **Access the Applications**:
    *   **Main Console Interface**: `https://localhost` (Secure SSL Gateway).
    *   **Backend APIs Docs (Dev Mode)**: `http://localhost:8000/api/docs`.

---

## Project Structural Maps

*   `backend/app/domain/entities.py`: Domain entity SQLModel classes.
*   `backend/app/domain/ports.py`: Abstract contract interfaces.
*   `backend/app/adapters/database.py`: SQLAlchemy Postgres implementations.
*   `backend/app/adapters/elasticsearch_client.py`: Semantic fact matching indices.
*   `backend/app/adapters/celery_worker.py`: PyTorch classifiers and background workers.
*   `backend/app/controllers/routes.py`: REST router endpoints.
*   `frontend/src/app/`: Next.js App Router directories.
*   `frontend/src/components/`: Reusable dashboard diagnostic charts.
