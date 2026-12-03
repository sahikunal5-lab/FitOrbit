from pydantic import ValidationError

from app.schemas.nutrition_scanner import (
    NutritionScannerRequest,
    NutritionEstimate,
    NutritionScannerResponse
)


# Test 1: Valid weight

request = NutritionScannerRequest(
    weight_grams=200
)

print("Request validation successful.")


# Test 2: Valid LLM response

estimate = NutritionEstimate(
    is_food=True,
    food_name="Roast Chicken with Vegetables",
    calories=320,
    protein_grams=25,
    carbohydrates_grams=19,
    fat_grams=16,
    fiber_grams=4,
    note="Estimated nutrition values."
)

print("LLM response validation successful.")


# Test 3: Final API response

response = NutritionScannerResponse(
    **estimate.model_dump(),
    weight_grams=request.weight_grams
)

print("\nFinal API Response:")

print(response.model_dump_json(indent=4))


# Test 4: Invalid weight

try:

    NutritionScannerRequest(
        weight_grams=-100
    )

except ValidationError:

    print("\nInvalid weight correctly rejected.")

else:

    raise AssertionError("Invalid weight accepted.")


# Test 5: Invalid non-food response

try:

    NutritionEstimate.model_validate({
        **estimate.model_dump(),
        "is_food": False
    })

except ValidationError:

    print("Invalid non-food response correctly rejected.")

else:

    raise AssertionError("Invalid response accepted.")