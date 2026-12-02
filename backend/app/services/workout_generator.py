from fastapi import HTTPException

from app.schemas.workout_generator import (
    WorkoutGeneratorRequest,
    WorkoutGeneratorResponse,
)

from app.prompts.workout_prompt import (
    WORKOUT_SYSTEM_PROMPT,
    build_workout_user_prompt,
)

from app.services.llm_service import (
    generate_structured_response,
)


# ==========================================
# VALIDATE GENERATED WORKOUT PLAN
# ==========================================

def validate_generated_plan(
    plan: WorkoutGeneratorResponse,
    preferences: WorkoutGeneratorRequest,
):

    # 1. Check requested training days.

    if plan.days_per_week != preferences.days_per_week:

        raise HTTPException(
            status_code=502,
            detail="AI returned incorrect training frequency.",
        )


    # 2. Check requested workout duration.

    if plan.duration_minutes != preferences.duration_minutes:

        raise HTTPException(
            status_code=502,
            detail="AI returned incorrect workout duration.",
        )


    # 3. Check weekly schedule order.

    day_numbers = [
        day.day for day in plan.schedule
    ]

    if day_numbers != list(range(1, 8)):

        raise HTTPException(
            status_code=502,
            detail="AI returned an invalid weekly schedule.",
        )


    # 4. Prepare allowed equipment.

    allowed_equipment = set(
        preferences.equipment
    )

    allowed_equipment.add("bodyweight")

    if "full_gym" in allowed_equipment:

        allowed_equipment.update([
            "dumbbells",
            "resistance_bands",
            "barbell",
        ])


    # 5. Validate equipment for every exercise.

    for day in plan.schedule:

        for exercise in day.exercises:

            equipment = exercise.equipment.strip().lower()

            if equipment not in allowed_equipment:

                raise HTTPException(
                    status_code=502,
                    detail=(
                        "AI recommended unavailable equipment. "
                        "Please generate the plan again."
                    ),
                )


# ==========================================
# GENERATE PERSONALIZED WORKOUT PLAN
# ==========================================

async def generate_workout_plan(
    profile: dict,
    preferences: WorkoutGeneratorRequest,
) -> WorkoutGeneratorResponse:

    # ======================================
    # 1. BUILD PERSONALIZED PROMPT
    # ======================================

    try:

        user_prompt = build_workout_user_prompt(
            profile=profile,
            preferences=preferences,
        )

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from None


    # ======================================
    # 2. CALL LLM SERVICE
    # ======================================

    plan = await generate_structured_response(

        system_prompt=WORKOUT_SYSTEM_PROMPT,

        user_prompt=user_prompt,

        response_model=WorkoutGeneratorResponse,

        max_tokens=4096,
    )


    # ======================================
    # 3. VALIDATE USER REQUIREMENTS
    # ======================================

    validate_generated_plan(
        plan=plan,
        preferences=preferences,
    )


    # ======================================
    # 4. RETURN GENERATED WORKOUT PLAN
    # ======================================

    return plan