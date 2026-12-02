import json

from app.prompts.workout_prompt import (
    WORKOUT_SYSTEM_PROMPT,
    build_workout_user_prompt,
)

from app.schemas.workout_generator import (
    WorkoutGeneratorRequest,
)


# ==========================================
# EXAMPLE FITNESS PROFILE
# ==========================================

profile = {

    "user_id": "test-user",

    "age": 25,

    "height_cm": 175,

    "weight_kg": 72,

    "fitness_goal": "muscle_gain",

    "experience_level": "beginner",

    "activity_level": "lightly_active",
}


# ==========================================
# EXAMPLE WORKOUT PREFERENCES
# ==========================================

preferences = WorkoutGeneratorRequest(

    gender="male",

    equipment=[
        "dumbbells",
        "bodyweight",
    ],

    limitations=[],

    preferred_muscle_groups=[
        "chest",
        "arms",
    ],

    days_per_week=3,

    duration_minutes=30,

    consent_to_ai_processing=True,
)


# ==========================================
# TEST PROMPT GENERATION
# ==========================================

if __name__ == "__main__":

    user_prompt = build_workout_user_prompt(
        profile=profile,
        preferences=preferences,
    )


    print("SYSTEM PROMPT:")

    print(WORKOUT_SYSTEM_PROMPT)


    print("\nUSER PROMPT:")

    print(user_prompt)


    # Extract the JSON portion for testing.

    json_text = user_prompt.split("\n\n", 1)[1]

    data = json.loads(json_text)


    # Check saved profile.

    assert data["fitness_profile"]["age"] == 25


    # Check workout preferences.

    assert (
        data["workout_preferences"]["days_per_week"] == 3
    )

    assert (
        data["workout_preferences"]["duration_minutes"] == 30
    )


    # Check that user ID is not transmitted.

    assert "user_id" not in data["fitness_profile"]

    assert "test-user" not in user_prompt


    print("\nPrompt Generation Test: PASSED")

    print("Data Privacy Test: PASSED")


    # Check that injury-related requests are rejected.

    injury_preferences = WorkoutGeneratorRequest.model_validate({
        **preferences.model_dump(),
        "limitations": ["knee"],
    })

    try:

        build_workout_user_prompt(
            profile,
            injury_preferences,
        )

        raise AssertionError(
            "Injury request was not blocked."
        )

    except ValueError:

        print("Physical Limitation Test: PASSED")