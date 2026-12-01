from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


# ==========================================
# SUPPORTED FILTER TYPES
# ==========================================

AnalyticsPeriod = Literal[
    "week",
    "month",
    "all",
]

SourceMode = Literal[
    "live",
    "upload",
]

ExerciseId = Literal[
    "biceps_curl",
    "squat",
    "pushup",
    "shoulder_press",
]


# ==========================================
# OVERALL WORKOUT STATISTICS
# ==========================================

class AnalyticsSummary(BaseModel):

    total_workouts: int = Field(ge=0)

    total_reps: int = Field(ge=0)

    total_duration_seconds: int = Field(ge=0)

    total_target_reps: int = Field(ge=0)

    completion_percentage: float = Field(
        ge=0,
        le=100,
    )


# ==========================================
# INDIVIDUAL EXERCISE STATISTICS
# ==========================================

class ExerciseStats(BaseModel):

    exercise_id: ExerciseId

    total_workouts: int = Field(ge=0)

    total_reps: int = Field(ge=0)

    total_duration_seconds: int = Field(ge=0)

    best_reps: int = Field(ge=0)

    total_target_reps: int = Field(ge=0)

    completion_percentage: float = Field(
        ge=0,
        le=100,
    )


# ==========================================
# WORKOUT ACTIVITY CHART
# ==========================================

class ActivityStats(BaseModel):

    date: date

    total_workouts: int = Field(ge=0)

    total_reps: int = Field(ge=0)

    total_duration_seconds: int = Field(ge=0)


# ==========================================
# COMPLETE ANALYTICS RESPONSE
# ==========================================

class WorkoutAnalyticsResponse(BaseModel):

    period: AnalyticsPeriod

    source_mode: SourceMode

    exercise_id: ExerciseId | None

    timezone: str

    start_date: date | None

    end_date: date

    summary: AnalyticsSummary

    exercise_stats: list[ExerciseStats]

    activity: list[ActivityStats]