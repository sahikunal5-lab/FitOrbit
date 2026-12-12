from app.schemas.nutrition_scanner import (
    NutritionScannerRequest
)

from app.prompts.nutrition_prompt import (
    NUTRITION_SYSTEM_PROMPT,
    build_nutrition_user_prompt
)




def test_nutrition_prompt():

  

    request = NutritionScannerRequest(
        weight_grams=300
    )

    

    user_prompt = build_nutrition_user_prompt(
        request
    )

    

    print("\nSYSTEM PROMPT:\n")

    print(NUTRITION_SYSTEM_PROMPT)

    

    print("\nUSER PROMPT:\n")

    print(user_prompt)

  

    assert "300 grams" in user_prompt

    assert "calories" in user_prompt

    assert "protein" in user_prompt

    assert "carbohydrates" in user_prompt

    assert "fat" in user_prompt

    assert "fiber" in user_prompt

    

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