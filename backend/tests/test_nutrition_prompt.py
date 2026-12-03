from app.schemas.nutrition_scanner import (
    NutritionScannerRequest
)

from app.prompts.nutrition_prompt import (
    NUTRITION_SYSTEM_PROMPT,
    build_nutrition_user_prompt
)


# ==========================================
# TEST NUTRITION PROMPT
# ==========================================

def test_nutrition_prompt():

    # 1. Create validated request

    request = NutritionScannerRequest(
        weight_grams=300
    )

    # 2. Generate user prompt

    user_prompt = build_nutrition_user_prompt(
        request
    )

    # 3. Display system prompt

    print("\nSYSTEM PROMPT:\n")

    print(NUTRITION_SYSTEM_PROMPT)

    # 4. Display user prompt

    print("\nUSER PROMPT:\n")

    print(user_prompt)

    # 5. Verify prompt

    assert "300 grams" in user_prompt

    assert "calories" in user_prompt

    assert "protein" in user_prompt

    assert "carbohydrates" in user_prompt

    assert "fat" in user_prompt

    assert "fiber" in user_prompt

    # 6. Verify dynamic weight

    another_request = NutritionScannerRequest(
        weight_grams=150
    )

    another_prompt = build_nutrition_user_prompt(
        another_request
    )

    assert "150 grams" in another_prompt

    assert "300 grams" not in another_prompt

    print("\nAll nutrition prompt tests passed.")


if __name__ == "__main__":

    test_nutrition_prompt()