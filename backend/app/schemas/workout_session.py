from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    AwareDatetime,
    model_validator,
)


# ==========================================
# SUPPORTED EXERCISES
# ==========================================

ExerciseId = Literal[
    "biceps_curl",
    "squat",
    "pushup",
    "shoulder_press",
]

SourceMode = Literal["live", "upload"]


# ==========================================
# WORKOUT SESSION INPUT
# ==========================================

class WorkoutSessionInput(BaseModel):

    model_config = ConfigDict(extra="forbid")

    exercise_id: ExerciseId

    target_sets: int = Field(ge=1, le=50)

    target_reps_per_set: int = Field(ge=1, le=50)

    completed_reps: int = Field(ge=0)

    duration_seconds: int = Field(ge=0)

    source_mode: SourceMode

    started_at: AwareDatetime

    ended_at: AwareDatetime

    @model_validator(mode="after")
    def validate_session_time(self):

        if self.ended_at < self.started_at:
            raise ValueError(
                "Workout end time cannot be before start time."
            )

        return self


# ==========================================
# WORKOUT SESSION RESPONSE
# ==========================================

class WorkoutSessionResponse(WorkoutSessionInput):

    id: UUID

    user_id: UUID

    created_at: datetime