from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


# ==========================================
# SUPPORTED EXERCISES
# ==========================================

ExerciseId = Literal[
    "biceps_curl",
    "squat",
    "pushup",
    "shoulder_press",
]


# ==========================================
# PERSONAL RECORD
# ==========================================

class PersonalRecord(BaseModel):

    exercise_id: ExerciseId

    best_reps: int = Field(ge=1)

    achieved_on: date


# ==========================================
# WORKOUT ACHIEVEMENTS RESPONSE
# ==========================================

class WorkoutAchievementsResponse(BaseModel):

    timezone: str

    current_streak: int = Field(ge=0)

    longest_streak: int = Field(ge=0)

    total_active_days: int = Field(ge=0)

    exercises_completed: int = Field(ge=0, le=4)

    last_workout_date: date | None

    personal_records: list[PersonalRecord]