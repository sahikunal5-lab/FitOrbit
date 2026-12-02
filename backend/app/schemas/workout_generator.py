from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


# ==========================================
# ALLOWED INPUT OPTIONS
# ==========================================

Gender = Literal[
    "male",
    "female",
    "other",
    "prefer_not_to_say",
]

Equipment = Literal[
    "full_gym",
    "dumbbells",
    "resistance_bands",
    "barbell",
    "bodyweight",
]

Limitation = Literal[
    "knee",
    "back",
    "shoulder",
    "wrist",
    "ankle",
    "other",
]

MuscleGroup = Literal[
    "full_body",
    "chest",
    "back",
    "shoulders",
    "arms",
    "legs",
    "core",
]


# ==========================================
# WORKOUT GENERATOR REQUEST
# ==========================================

class WorkoutGeneratorRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    gender: Gender = "prefer_not_to_say"

    equipment: list[Equipment] = Field(
        min_length=1,
        max_length=5,
    )

    limitations: list[Limitation] = Field(
        default_factory=list,
        max_length=6,
    )

    limitation_details: str = Field(
        default="",
        max_length=300,
    )

    preferred_muscle_groups: list[MuscleGroup] = Field(
        min_length=1,
        max_length=6,
    )

    days_per_week: int = Field(
        ge=1,
        le=6,
    )

    duration_minutes: int = Field(
        ge=15,
        le=90,
    )

    consent_to_ai_processing: Literal[True]


    @model_validator(mode="after")
    def validate_preferences(self):

        if (
            "full_body" in self.preferred_muscle_groups
            and len(self.preferred_muscle_groups) > 1
        ):
            raise ValueError(
                "Select Full Body or individual muscle groups."
            )

        return self


# ==========================================
# INDIVIDUAL EXERCISE SCHEMA
# ==========================================

class WorkoutExercise(BaseModel):

    model_config = ConfigDict(extra="forbid")

    name: str = Field(
        min_length=1,
        max_length=100,
    )

    muscle_group: str

    equipment: str

    sets: int = Field(
        ge=1,
        le=5,
    )

    reps: int | None = Field(
        ge=1,
        le=50,
    )

    duration_seconds: int | None = Field(
        ge=5,
        le=300,
    )

    rest_seconds: int = Field(
        ge=0,
        le=300,
    )

    instructions: str = Field(
        min_length=1,
        max_length=300,
    )


    @model_validator(mode="after")
    def validate_exercise_type(self):

        if (
            self.reps is None
            and self.duration_seconds is None
        ):
            raise ValueError(
                "Exercise must contain reps or duration."
            )

        if (
            self.reps is not None
            and self.duration_seconds is not None
        ):
            raise ValueError(
                "Use either reps or duration, not both."
            )

        return self


# ==========================================
# SINGLE WORKOUT DAY
# ==========================================

class WorkoutDay(BaseModel):

    model_config = ConfigDict(extra="forbid")

    day: int = Field(
        ge=1,
        le=7,
    )

    focus: str

    is_rest_day: bool

    estimated_minutes: int = Field(
        ge=0,
        le=90,
    )

    warmup: list[str] = Field(
        max_length=5,
    )

    exercises: list[WorkoutExercise] = Field(
        max_length=10,
    )

    cooldown: list[str] = Field(
        max_length=5,
    )

    recovery_advice: str


    @model_validator(mode="after")
    def validate_workout_day(self):

        if self.is_rest_day:

            if self.exercises:
                raise ValueError(
                    "Rest days cannot contain workout exercises."
                )

            if self.estimated_minutes != 0:
                raise ValueError(
                    "Rest days must have zero workout duration."
                )

            if self.warmup or self.cooldown:
                raise ValueError(
                    "Rest days cannot contain warmup or cooldown."
                )

        else:

            if not self.exercises:
                raise ValueError(
                    "Training days must contain exercises."
                )

            if self.estimated_minutes < 1:
                raise ValueError(
                    "Training days must have a valid duration."
                )

            if not self.warmup or not self.cooldown:
                raise ValueError(
                    "Training days require warmup and cooldown."
                )

        return self


# ==========================================
# COMPLETE WORKOUT PLAN RESPONSE
# ==========================================

class WorkoutGeneratorResponse(BaseModel):

    model_config = ConfigDict(extra="forbid")

    plan_name: str

    overview: str

    days_per_week: int = Field(
        ge=1,
        le=6,
    )

    duration_minutes: int = Field(
        ge=15,
        le=90,
    )

    schedule: list[WorkoutDay] = Field(
        min_length=7,
        max_length=7,
    )

    safety_notes: list[str] = Field(
        min_length=1,
        max_length=6,
    )


    @model_validator(mode="after")
    def validate_weekly_schedule(self):

        training_days = 0

        day_numbers = set()

        for day in self.schedule:

            day_numbers.add(day.day)

            if not day.is_rest_day:

                training_days += 1

                if (
                    day.estimated_minutes
                    > self.duration_minutes
                ):
                    raise ValueError(
                        "Workout exceeds requested duration."
                    )

        if len(day_numbers) != 7:
            raise ValueError(
                "Schedule must contain seven unique days."
            )

        if training_days != self.days_per_week:
            raise ValueError(
                "Incorrect number of training days."
            )

        return self