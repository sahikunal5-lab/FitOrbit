import asyncio
from pathlib import Path
from time import perf_counter
import pytest
from app.main import app

from app.utils.image_processor import (
    process_image
)

from app.schemas.nutrition_scanner import (
    NutritionScannerRequest,
    NutritionEstimate,
    NutritionScannerResponse
)

from app.prompts.nutrition_prompt import (
    NUTRITION_SYSTEM_PROMPT,
    build_nutrition_user_prompt
)

from app.services.llm_service import (
    generate_structured_response
)


# ==========================================
# TEST MULTIMODAL LLM SERVICE
# ==========================================
@pytest.mark.anyio
async def test_vision_llm_service():

    # 1. Read food image

    image_path = Path(__file__).parent / "food.jpg"

    if not image_path.is_file():

        raise FileNotFoundError(
            "Please add food.jpg inside the tests folder."
        )

    image_bytes = image_path.read_bytes()


    # 2. Process image

    start_processing = perf_counter()

    image_url = process_image(image_bytes)

    processing_time = (
        perf_counter() - start_processing
    ) * 1000

    print(
        f"Image Processing Time: {processing_time:.2f} ms"
    )


    # 3. Create validated nutrition request

    request = NutritionScannerRequest(
        weight_grams=300
    )


    # 4. Generate user prompt

    user_prompt = build_nutrition_user_prompt(
        request
    )


    # 5. Initialize shared HTTPX client
    # using FastAPI lifespan

    async with app.router.lifespan_context(app):

        # 6. Generate structured nutrition

        start_time = perf_counter()

        estimate = await generate_structured_response(

            system_prompt=NUTRITION_SYSTEM_PROMPT,

            user_prompt=user_prompt,

            response_model=NutritionEstimate,

            max_tokens=800,

            image_url=image_url
        )

        elapsed = (
            perf_counter() - start_time
        ) * 1000


    # 7. Prepare final nutrition response

    response = NutritionScannerResponse(

        **estimate.model_dump(),

        weight_grams=request.weight_grams
    )


    # 8. Display response

    print("\nNutrition Scanner Response:\n")

    print(
        response.model_dump_json(indent=4)
    )

    print(
        f"\nLLM Response Time: {elapsed:.2f} ms"
    )


    # 9. Verify food recognition
    # Our sample image contains food.

    assert response.is_food is True

    assert response.weight_grams == 300

    assert response.calories is not None

    assert response.protein_grams is not None

    assert response.carbohydrates_grams is not None

    assert response.fat_grams is not None

    assert response.fiber_grams is not None


    print("\nVision LLM service test passed.")


if __name__ == "__main__":

    asyncio.run(test_vision_llm_service())