from pydantic import ValidationError

from app.schemas.workout_generator import (
    WorkoutGeneratorRequest,
    WorkoutExercise,
)


# ==========================================
# VALID REQUEST TEST
# ==========================================

data = {
    "gender": "male",
    "equipment": ["dumbbells", "bodyweight"],
    "limitations": [],
    "preferred_muscle_groups": ["chest", "arms"],
    "days_per_week": 4,
    "duration_minutes": 45,
    "consent_to_ai_processing": True,
}


if __name__ == "__main__":

    request = WorkoutGeneratorRequest(**data)

    print("Valid request test: PASSED")

    print(request.model_dump_json(indent=4))


    # ======================================
    # INVALID DAYS TEST
    # ======================================

    try:

        invalid_data = {
            **data,
            "days_per_week": 10,
        }

        WorkoutGeneratorRequest(**invalid_data)

        raise AssertionError(
            "Invalid days were accepted."
        )

    except ValidationError:

        print("Invalid days test: PASSED")


    # ======================================
    # INVALID EXERCISE TEST
    # ======================================

    try:

        WorkoutExercise(
            name="Biceps Curl",
            muscle_group="arms",
            equipment="dumbbells",
            sets=3,
            reps=-10,
            duration_seconds=None,
            rest_seconds=60,
            instructions="Maintain proper form.",
        )

        raise AssertionError(
            "Invalid repetitions were accepted."
        )

    except ValidationError:

        print("Invalid exercise test: PASSED")