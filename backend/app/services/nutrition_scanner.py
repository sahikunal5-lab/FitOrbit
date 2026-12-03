
import logging

from fastapi import HTTPException
from fastapi.concurrency import run_in_threadpool

from app.schemas.nutrition_scanner import (
    NutritionScannerRequest,
    NutritionEstimate,
    NutritionScannerResponse,
)

from app.prompts.nutrition_prompt import (
    NUTRITION_SYSTEM_PROMPT,
    build_nutrition_user_prompt,
)

from app.utils.image_processor import process_image

from app.services.llm_service import (
    generate_structured_response,
)


# ==========================================
# LOGGER
# ==========================================

logger = logging.getLogger(__name__)


# ==========================================
# VALIDATE NUTRITION VALUES
# ==========================================

def validate_nutrition_estimate(
    estimate: NutritionEstimate,
    request: NutritionScannerRequest,
) -> None:

    # Non-food images do not contain nutrition

    if not estimate.is_food:

        return


    # Extract nutrition values

    calories = estimate.calories

    protein = estimate.protein_grams

    carbohydrates = estimate.carbohydrates_grams

    fat = estimate.fat_grams

    fiber = estimate.fiber_grams


    # Validate required nutrition values

    if (
        calories is None
        or protein is None
        or carbohydrates is None
        or fat is None
        or fiber is None
    ):

        raise HTTPException(
            status_code=502,
            detail="AI returned incomplete nutrition values.",
        )


    # Allow a small rounding tolerance

    tolerance = 0.2


    # Total macronutrient weight must not
    # exceed the total edible serving weight

    total_macronutrients = (
        protein + carbohydrates + fat
    )

    if total_macronutrients > (
        request.weight_grams + tolerance
    ):

        logger.warning(
            "Nutrition validation failed: "
            "macronutrients exceed serving weight."
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "AI returned inconsistent nutrition values. "
                "Please analyze the image again."
            ),
        )


    # Fiber is included in total carbohydrates

    if fiber > carbohydrates + tolerance:

        logger.warning(
            "Nutrition validation failed: "
            "fiber exceeds carbohydrates."
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "AI returned inconsistent fiber values. "
                "Please analyze the image again."
            ),
        )


    # Reject physically unrealistic calorie values

    max_possible_calories = (
        request.weight_grams * 9
    )

    if calories > max_possible_calories + 1:

        logger.warning(
            "Nutrition validation failed: "
            "calories exceed maximum possible energy."
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "AI returned unrealistic calorie values. "
                "Please analyze the image again."
            ),
        )


# ==========================================
# ANALYZE FOOD NUTRITION
# ==========================================

async def analyze_food_nutrition(
    image_bytes: bytes,
    request: NutritionScannerRequest,
) -> NutritionScannerResponse:

    # ======================================
    # 1. PROCESS UPLOADED IMAGE
    # ======================================

    try:

        image_url = await run_in_threadpool(
            process_image,
            image_bytes,
        )

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from None


    # ======================================
    # 2. GENERATE USER PROMPT
    # ======================================

    user_prompt = build_nutrition_user_prompt(
        request
    )


    # ======================================
    # 3. GENERATE STRUCTURED NUTRITION
    # ======================================

    estimate = await generate_structured_response(

        system_prompt=NUTRITION_SYSTEM_PROMPT,

        user_prompt=user_prompt,

        response_model=NutritionEstimate,

        max_tokens=800,

        image_url=image_url,
    )


    # ======================================
    # 4. VALIDATE NUTRITION CONSISTENCY
    # ======================================

    validate_nutrition_estimate(
        estimate=estimate,
        request=request,
    )


    # ======================================
    # 5. PREPARE FINAL RESPONSE
    # ======================================

    response = NutritionScannerResponse(

        **estimate.model_dump(),

        weight_grams=request.weight_grams,
    )


    # ======================================
    # 6. RETURN NUTRITION RESPONSE
    # ======================================

    return response
