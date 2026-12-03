import asyncio
import pytest
from fastapi import HTTPException

from app.main import app

from app.prompts.workout_prompt import (
    WORKOUT_SYSTEM_PROMPT,
    build_workout_user_prompt,
)

from app.schemas.workout_generator import (
    WorkoutGeneratorRequest,
    WorkoutGeneratorResponse,
)

from app.services.llm_service import (
    generate_structured_response,
)


# ==========================================
# TEST COMPLETE AI WORKOUT GENERATION
# ==========================================
@pytest.mark.anyio
async def test_workout_generation():

    profile = {

        "age": 25,

        "height_cm": 175,

        "weight_kg": 72,

        "fitness_goal": "muscle_gain",

        "experience_level": "beginner",

        "activity_level": "lightly_active",
    }


    preferences = WorkoutGeneratorRequest(

        gender="prefer_not_to_say",

        equipment=[
            "dumbbells",
            "bodyweight",
        ],

        limitations=[],

        preferred_muscle_groups=[
            "full_body",
        ],

        days_per_week=3,

        duration_minutes=30,

        consent_to_ai_processing=True,
    )


    # Generate the personalized user prompt.

    user_prompt = build_workout_user_prompt(
        profile,
        preferences,
    )


    # Initialize the shared HTTPX client.

    async with app.router.lifespan_context(app):

        result = await generate_structured_response(

            system_prompt=WORKOUT_SYSTEM_PROMPT,

            user_prompt=user_prompt,

            response_model=WorkoutGeneratorResponse,

            max_tokens=4096,
        )


        # Check generated plan against original request.

        assert (
            result.days_per_week
            == preferences.days_per_week
        )

        assert (
            result.duration_minutes
            == preferences.duration_minutes
        )


        print("\nWorkout Generation Test: PASSED")

        print("\nGenerated Workout Plan:")

        print(
            result.model_dump_json(indent=4)
        )


# ==========================================
# RUN TEST
# ==========================================

if __name__ == "__main__":

    try:

        asyncio.run(
            test_workout_generation()
        )

    except HTTPException as error:

        print(
            "Generation failed:",
            error.status_code,
            error.detail,
        )

        raise SystemExit(1)