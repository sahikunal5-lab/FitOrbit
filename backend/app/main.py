from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel

from pydantic_settings import BaseSettings, SettingsConfigDict


# ==========================================
# ROUTER IMPORTS
# ==========================================

from app.api.routes.auth_test import (
    router as auth_test_router,
)

from app.api.routes.profile import (
    router as profile_router,
)

from app.api.routes.fitness_profile import (
    router as fitness_profile_router,
)

from app.api.routes.workout_session import (
    router as workout_session_router,
)

from app.api.routes.workout_analytics import (
    router as workout_analytics_router,
)

# NEW: Workout Achievements

from app.api.routes.workout_achievements import (
    router as workout_achievements_router,
)

from app.api.routes.workout_generator import (
    router as workout_generator_router,
)

from app.api.routes.nutrition_scanner import (
    router as nutrition_scanner_router,
)
# ==========================================
# HTTP CLIENT
# ==========================================

from app.core.http_client import lifespan


# ==========================================
# APPLICATION SETTINGS
# ==========================================

class Settings(BaseSettings):

    frontend_origin: str = "http://localhost:5173"

    frontend_preview_origin: str = "http://localhost:4173"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="FitVerse API",
    description="Backend API for FitVerse",
    version="0.1.0",
    lifespan=lifespan
)


# ==========================================
# REGISTER ROUTERS
# ==========================================

app.include_router(
    fitness_profile_router,
    prefix="/api/v1",
)

app.include_router(
    profile_router,
    prefix="/api/v1",
)

app.include_router(
    auth_test_router,
    prefix="/api/v1",
)

app.include_router(
    workout_session_router,
    prefix="/api/v1",
)

app.include_router(
    workout_analytics_router,
    prefix="/api/v1",
)


# NEW: Workout Achievements Router

app.include_router(
    workout_achievements_router,
    prefix="/api/v1",
)

app.include_router(
    workout_generator_router,
    prefix="/api/v1",
)

app.include_router(
    nutrition_scanner_router,
    prefix="/api/v1",
)

# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        settings.frontend_origin,
        settings.frontend_preview_origin,
    ],

    allow_credentials=False,

    allow_methods=["*"],

    allow_headers=["*"]
)

# ==========================================
# HEALTH RESPONSE SCHEMA
# ==========================================

class HealthResponse(BaseModel):

    status: str

    app: str


# ==========================================
# HEALTH CHECK ENDPOINT
# ==========================================

@app.get(
    "/api/v1/health",
    response_model=HealthResponse
)
def health_check():

    return HealthResponse(
        status="ok",
        app="FitVerse API"
    )