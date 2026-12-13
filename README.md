# FitOrbit — AI-Powered Fitness Platform

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Computer%20Vision-0097A7)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20Database-3ECF8E?logo=supabase&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-Generative%20AI-F55036)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker&logoColor=white)

FitOrbit is a full-stack AI fitness platform that combines real-time exercise tracking, personalized workout generation, image-based nutrition estimation and workout analytics in a single web application.

The application runs pose estimation directly in the browser, uses FastAPI for authenticated business APIs, stores user-specific fitness data in Supabase PostgreSQL and integrates Groq-hosted language and vision models. Docker and Nginx provide a reproducible, production-oriented application runtime without requiring server-side computer vision inference.

**Project status:** Four core features implemented; local Docker deployment and Docker Hub publishing completed. AWS EC2 deployment and CI/CD are planned, not yet live.

[Source code](https://github.com/sahikunal5-lab/FitOrbit) · [Features](#core-features) · [Architecture](#system-architecture) · [Run locally](#getting-started) · [Deployment](#deployment)

## Problem statement

Fitness applications often separate exercise tracking, workout planning, nutrition estimation and progress monitoring. Many camera-based solutions also rely on remote video processing, introducing network overhead and privacy concerns.

FitOrbit integrates these workflows while keeping workout video processing on the user's device. It is designed as a practical fitness assistant and engineering project, not as a replacement for a qualified trainer, dietitian or healthcare professional.

## Core features

### 1. Live Workout Trainer

- Real-time webcam tracking and local recorded-video analysis using MediaPipe Pose Landmarker.
- Pretrained pose estimation with 33 body landmarks; Canvas skeleton overlay and exercise-specific movement metrics.
- Rule-based repetition counting and basic form feedback using joint geometry, landmark visibility and finite-state movement detectors.
- Local browser voice coaching through the Web Speech API, with controlled feedback repetition and a text fallback.
- Custom set and repetition targets, workout duration tracking and explicit session saving.
- Camera frames and workout videos remain on the device; only the selected workout summary is sent to the backend when saved.

| Supported exercise | Rep cycle | Example validation checks |
| --- | --- | --- |
| Biceps curl | Down → Up → Down | Elbow angle, arm stability and torso movement |
| Squat | Up → Down → Up | Knee angle, hip lowering and foot stability |
| Push-up | Up → Down → Up | Elbow movement, body alignment and anchor stability |
| Shoulder press | Down → Up → Down | Both-arm synchronization, torso alignment and overhead extension |

The detector rules are exercise-specific heuristics. Tracking quality depends on camera position, visibility, lighting and individual movement. No custom pose model training or medical-grade accuracy is claimed.

### 2. AI Workout Generator

- Generates a personalized seven-day workout schedule using the authenticated user's saved fitness profile and selected preferences.
- Supports equipment selection, muscle groups, optional gender, one to six training days per week and session durations of 15–90 minutes.
- Includes training days, recovery days, warm-up, cooldown, exercise instructions, sets, repetitions or timed exercises and safety notes.
- Uses Groq-hosted GPT-OSS 20B, structured JSON output, Pydantic validation and additional checks against requested training frequency, duration and equipment.
- Requires explicit consent for external AI processing. The documented MVP restricts generation to adults without reported physical limitations.
- Keeps the latest generated plan in Redux memory rather than creating a separate database table. Navigation can reuse the result; refresh, logout or relevant profile changes invalidate it.

### 3. AI Nutrition Scanner

- Upload a food image and enter its edible serving weight in grams.
- Receive estimated calories, protein, carbohydrates, fat and fiber through a Groq-hosted vision-capable model.
- Validate and preprocess the image with Pillow before inference: actual format detection, file-size and pixel limits, EXIF orientation correction, aspect-ratio-preserving resizing and JPEG conversion.
- Process image preparation in a thread pool to avoid blocking the asynchronous request loop with image manipulation.
- Validate AI output with Pydantic and physical consistency checks, including macro weight, fiber relative to carbohydrates and a maximum energy bound.
- Render nutrition summaries and charts; retain the latest result in a user-scoped Redux session cache rather than a persistent nutrition history.

Unlike workout footage, food images are sent to the backend and the external vision provider for analysis. Nutrition values are estimates, not laboratory measurements or verified food-label values. Serving weight is supplied by the user rather than inferred precisely from the photograph.

### 4. Workout Analytics

- Track saved sessions, total repetitions, duration and target completion.
- Filter statistics by week, calendar month or all time, exercise and live/upload mode.
- Display interactive activity charts and exercise distribution using Recharts.
- Browse workout history through server-side pagination (10 visible records, 11 fetched to determine whether a next page exists).
- Track current and longest streaks, active days and exercise-specific personal records.
- Perform aggregation in PostgreSQL through read-only Supabase RPC functions instead of sending all session rows to the browser.

Analytics uses actual saved workout sessions, not AI-generated plans. Achievements are calculated from qualifying live sessions with positive repetition counts.

### Authentication and fitness profile

- Supabase Auth for signup, email confirmation, login, logout, session restoration and password recovery.
- Protected routes with Redux-based authentication state synchronized to the Supabase SDK.
- User profile and fitness preferences, including age, height, weight, fitness goal, experience and activity level.
- Independent backend JWT verification and database-level Row Level Security (RLS).
- Responsive interface with dark/light theme support.

## System architecture

```mermaid
flowchart TD
    U[User browser] --> N[Nginx - React static files and API proxy]
    N -->|/api/v1 requests| F[FastAPI backend]
    U --> CV[MediaPipe and exercise detectors]
    CV --> HUD[Canvas, rep counter and local voice]
    U -->|SDK authentication| A[Supabase Auth]
    F --> JWT[JWT verification and JWKS cache]
    JWT --> R[Repository and service layers]
    R -->|User JWT and REST/RPC| DB[(Supabase PostgreSQL with RLS)]
    R -->|Text and image inference| G[Groq Cloud]
    A --> DB
```

### Engineering decisions

| Decision | Reason |
| --- | --- |
| Browser-side pose inference | Avoid per-frame network transfer, reduce server compute and keep workout footage local. |
| Finite-state exercise detectors | Count complete movement cycles rather than every frame matching an angle threshold. |
| Local Canvas and React hooks | Keep high-frequency frame data out of global state; render controlled UI snapshots. |
| External text and vision inference | Integrate pretrained models without maintaining a dedicated GPU inference server. |
| Layered FastAPI backend | Separate routes, schemas, repositories, prompts and business services. |
| Shared asynchronous HTTPX client | Reuse connections and allow overlapping external network requests. |
| Local ES256 JWT verification | Avoid a remote authentication request for every supported, valid token. |
| SQL aggregation and pagination | Return compact analytics and history responses rather than full raw datasets. |
| Redux in-memory AI caches | Avoid unnecessary AI requests during navigation and isolate temporary results by user. |
| Docker Compose and Nginx | Provide repeatable startup, private backend networking and same-origin API routing. |

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Redux Toolkit, JavaScript, CSS |
| Visualization | Recharts, HTML Canvas |
| Computer vision | MediaPipe Tasks Vision, Pose Landmarker, WebAssembly |
| Voice feedback | Browser Web Speech API |
| Backend | Python 3.12, FastAPI, Uvicorn, Pydantic, HTTPX |
| Generative AI | Groq Cloud, GPT-OSS 20B, configurable vision model |
| Image processing | Pillow, multipart form handling, Base64 image data URLs |
| Authentication | Supabase Auth, JWT, PyJWT, ES256, JWKS |
| Database | PostgreSQL, Supabase REST and RPC, RLS |
| DevOps | Docker, Docker Compose, Nginx, Docker Hub, Git and GitHub |
| Planned cloud | AWS EC2; Google Cloud Run as a possible future hosting alternative |

## Data model and API design

### Database

| Table | Responsibility |
| --- | --- |
| `auth.users` | Supabase-managed user identity and authentication |
| `public.profiles` | Account profile associated with a user |
| `public.fitness_profiles` | Saved fitness attributes and preferences |
| `public.workout_sessions` | Saved exercise, target sets/reps, completed reps, duration, mode and timestamps |

A user owns their profile and fitness preferences and can save multiple workout sessions. Row ownership is tied to authenticated user identity. The analytics feature derives statistics from `workout_sessions`; generated AI plans and nutrition results are temporary frontend data rather than additional persistent history tables.

The SQL layer includes `get_workout_analytics` and `get_workout_achievements` functions. It uses filtering, aggregation, CTEs, date-series generation and window functions for calendar-aware statistics and consecutive-day streaks. Completion is calculated from per-session achieved reps capped at their respective targets, divided by total target reps.

### REST API overview

All business endpoints below require a valid bearer token. The health endpoint is public.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/v1/health` | Application health |
| GET | `/api/v1/auth-check` | Authentication verification |
| GET | `/api/v1/me` | Account profile |
| GET | `/api/v1/fitness-profile` | Saved fitness preferences |
| PUT | `/api/v1/fitness-profile` | Save/update fitness preferences |
| POST | `/api/v1/workout-sessions` | Save workout summary |
| GET | `/api/v1/workout-sessions` | Paginated workout history |
| GET | `/api/v1/workout-analytics` | Filtered statistics and chart data |
| GET | `/api/v1/workout-achievements` | Streaks and personal records |
| POST | `/api/v1/workout-generator/generate` | Generate weekly workout plan |
| POST | `/api/v1/nutrition-scanner/analyze` | Analyze food image and serving weight |

The nutrition endpoint accepts `multipart/form-data` with `image` and `weight_grams` (1–5000). The documented backend limits image input to 3 MiB and 12 million pixels and resizes to at most 1280 pixels per dimension before sending it to the model. The vision request uses an 800-token completion cap. These are implementation limits, not guarantees of nutritional accuracy.

## Security and performance

### Authentication and data isolation

- The frontend uses Supabase Auth directly; FastAPI verifies access tokens independently rather than issuing its own passwords or tokens.
- ES256 signatures and applicable claims are verified using cached JWKS public keys. The documented hybrid implementation also includes a legacy HS256 remote-verification path.
- JWKS caching uses a 300-second TTL, a 30-second refresh cooldown and an asynchronous lock to coordinate refreshes.
- Repositories forward the authenticated user's token to Supabase, where RLS enforces row ownership. UI route guards are not the authorization boundary.
- Supabase publishable configuration is intentionally browser-visible. Groq credentials and any privileged keys must remain server-side.
- Environment files are excluded from Git and Docker build contexts. AI result caches are scoped to authenticated users; stale request guards prevent old results from overwriting another user's state.

### Performance measurements

The following are observed development measurements, not load-test results or production latency guarantees.

| Operation | Before optimization | After optimization | Observed reduction |
| --- | ---: | ---: | ---: |
| Profile API | 5,334 ms | 595.79 ms | 88.8% |
| Fitness profile API | 3,496.5 ms | 631.71 ms | 81.9% |

The improvements came from shared HTTPX connection pooling and local JWT verification with cached signing keys. A cached JWT verification was observed at **0.55 ms**; initial JWKS retrieval and database/network time are separate costs.

| Local Docker runtime measurement | Backend | Frontend |
| --- | ---: | ---: |
| Image disk usage | 294 MB | 161 MB |
| Idle container memory snapshot | 52.74 MiB | 13.02 MiB |

Combined observed idle container memory: **65.76 MiB**. This excludes the host operating system, Docker daemon, browser inference and peak request memory. It is not a capacity estimate for concurrent users.

Other optimizations include per-user profile caching (documented five-minute TTL), frontend AI result reuse, database-side statistics, controlled pose inference/UI updates, multi-stage frontend builds, lightweight runtime images and Docker layer caching.

## Project structure

```text
FitOrbit/
├── frontend/
│   ├── public/                    # Static assets and pose runtime resources
│   ├── scripts/                   # MediaPipe asset preparation
│   ├── src/
│   │   ├── app/                   # Redux store
│   │   ├── components/            # Shared UI and layout
│   │   ├── features/              # Auth, workout, analytics, generator, nutrition
│   │   ├── pages/                 # Feature pages
│   │   ├── services/              # HTTP APIs and profile cache
│   │   └── styles/                # Theme and component styles
│   ├── .env.example
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/routes/            # REST endpoints
│   │   ├── core/                  # Configuration, auth, JWKS, HTTP client
│   │   ├── prompts/               # Workout and nutrition prompts
│   │   ├── repositories/          # Supabase REST/RPC access
│   │   ├── schemas/               # Pydantic contracts
│   │   ├── services/              # LLM and feature business logic
│   │   ├── utils/                 # Image processing
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   ├── .dockerignore
│   ├── Dockerfile
│   └── requirements.txt
├── supabase/migrations/           # Database schema, RLS and SQL functions
├── docker-compose.yml             # Local build and runtime
├── docker-compose.prod.yml        # Prebuilt registry images
└── README.md
```

This is a high-level layout; see the repository for the exact current file tree.

## Getting started

### Prerequisites

- Git and Docker Desktop (or Docker Engine with the Compose plugin).
- A configured Supabase project with Auth, database tables, RLS policies and SQL functions.
- A Groq API key with access to the configured text and vision models.
- A modern browser with camera and MediaPipe runtime support. Voice availability depends on the browser and operating system.

### 1. Clone and configure

```bash
git clone https://github.com/sahikunal5-lab/FitOrbit.git
cd FitOrbit
```

Create `backend/.env` and `frontend/.env.local` from the existing example files. On Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

For Bash, use `cp` in place of `Copy-Item`. Do not overwrite existing working environment files.

**Frontend — `frontend/.env.local`:**

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

**Backend — required service configuration (example values):**

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your_publishable_key
GROQ_API_KEY=your_private_groq_key
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_MODEL=openai/gpt-oss-20b
GROQ_VISION_MODEL=your_supported_vision_model
```

Use the exact settings from `backend/.env.example`, `app/core/config.py` and `app/core/llm_config.py` for additional fields and model defaults. Never commit real `.env` values, privileged Supabase credentials or Groq keys. Configure Supabase Auth's site URL and redirect allowlist for the origin you are testing.

Apply the repository's Supabase SQL migrations in their required order for a new database. Cloning the repository does not configure an external Supabase project automatically.

### 2. Run with Docker Compose (recommended for demonstrations)

Start Docker and run from the repository root:

```bash
docker compose --env-file frontend/.env.local up --build -d
```

Open:

- Application: **http://localhost:8080**
- Health check: **http://localhost:8080/api/v1/health**

The frontend build receives public Supabase configuration from the environment file. Compose and the Dockerfile reject missing required build values. Nginx serves the built React application and proxies API traffic internally to FastAPI. The backend does not publish port 8000 to the host.

For subsequent starts without code changes:

```bash
docker compose --env-file frontend/.env.local up -d
```

Useful commands:

```bash
# Container status and logs
docker compose --env-file frontend/.env.local ps
docker compose --env-file frontend/.env.local logs -f

# Resource usage
docker stats --no-stream fitorbit-backend fitorbit-frontend

# Stop the application
docker compose --env-file frontend/.env.local stop
```

Rebuild with `up --build -d` after source code or frontend build configuration changes. Docker Desktop can also stop the existing Compose project group.

### 3. Run without Docker (development)

Use Python 3.12 and a compatible Node.js version (Node 24 was used during development).

**Terminal 1 — FastAPI (Windows PowerShell)**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Terminal 2 — React**

```bash
cd frontend
npm ci
npm run dev
```

Development UI: http://localhost:5173  
FastAPI Swagger: http://127.0.0.1:8000/docs

The frontend's npm setup scripts prepare MediaPipe assets before development and production builds. On Linux/macOS, activate the Python environment using `source .venv/bin/activate` instead of the Windows command.

## Testing and limitations

Development included geometry/detector tests, backend schema and API tests, mocked repository/authentication tests and external AI integration tests. Run the current suite from the backend environment (install `requirements-dev.txt` if available):

```bash
python -m pytest -v
```

Frontend checks (from `frontend/`):

```bash
npm run lint
npm run build
```

Some AI tests make live provider requests and consume quota. A historical backend run recorded 65 passing tests and one failed workout-generation integration test due to an invalid AI response. The local Docker build, backend health check and application workflows were subsequently exercised. Occasional Supabase 503 and Groq 400/502 responses were observed and recovered on later requests; their exact root causes remain unresolved.

Current limitations:

- Pose feedback is based on 2D geometry and empirical rules, not clinical or professional form assessment.
- AI-generated plans and nutrition estimates may be inaccurate despite structural and consistency validation.
- Browser performance, camera permissions, video codec and local speech voice availability vary.
- No persistent AI plan/nutrition history or guaranteed idempotency for workout session writes.
- Public-facing AI quota protection, broader load testing, dependency review and cross-user authorization testing are required before unrestricted deployment.

## Deployment

### Completed: local containers and Docker Hub

| Image | Registry tag | Platform |
| --- | --- | --- |
| Frontend | `kunalsahu200/fitorbit-frontend:1.0` | `linux/amd64` |
| Backend | `kunalsahu200/fitorbit-backend:1.0` | `linux/amd64` |

The frontend uses a Node build stage followed by Nginx Alpine; the backend uses Python slim with Uvicorn. Docker Compose manages networking, health-based startup, runtime environment files and restart policies. The production Compose configuration uses prebuilt images and bounded log rotation. Private registry images require appropriate read access.

### Planned: AWS EC2

```mermaid
flowchart LR
    GH[GitHub - configuration] --> EC2[AWS EC2 - Docker Compose]
    DH[Docker Hub - images] --> EC2
    U[Users] --> HTTPS[HTTPS reverse proxy]
    HTTPS --> FE[React and Nginx]
    FE --> BE[FastAPI]
    BE --> S[(Supabase)]
    BE --> G[Groq Cloud]
    subgraph EC2 runtime
        HTTPS
        FE
        BE
    end
```

The planned deployment pulls prebuilt images on an x86-64 Linux instance, avoiding dependency installation and React compilation on the cloud server. After Docker installation, registry authentication and secure backend environment setup:

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --no-build
```

The production configuration intentionally binds the frontend to the server's loopback port 8080. A host-level HTTPS reverse proxy, public hostname, TLS certificate, Supabase redirect configuration and production testing are still required for public access and camera functionality. The backend stays on the internal Docker network.

**Deployment status:** AWS provisioning is deferred until closer to the placement season. No public live URL is claimed. GitHub Actions CI/CD, automated image release and production monitoring remain planned improvements.

## Roadmap

- [x] User authentication and fitness profiles
- [x] Client-side live workout and recorded-video analysis
- [x] Workout session persistence and analytics
- [x] AI workout generation
- [x] AI nutrition estimation
- [x] Local Docker and Nginx integration
- [x] Docker Hub image publishing and production Compose configuration
- [ ] AWS deployment with HTTPS
- [ ] Automated CI/CD pipeline
- [ ] Public API rate limiting, observability and broader reliability testing

## Author

Developed by **Kunal Sahu** — B.Tech Artificial Intelligence and Machine Learning.

[GitHub profile](https://github.com/sahikunal5-lab)

FitOrbit is an educational software engineering project. Its fitness and nutrition guidance is informational and should not be treated as medical advice.
