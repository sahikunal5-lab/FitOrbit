
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from PIL import Image

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.main import app

from app.core.security import get_current_user

from app.schemas.nutrition_scanner import (
    NutritionEstimate,
)

from app.utils.image_processor import MAX_IMAGE_SIZE


# ==========================================
# API ENDPOINT
# ==========================================

API_URL = "/api/v1/nutrition-scanner/analyze"


# ==========================================
# MOCK AUTHENTICATED USER
# ==========================================

async def mock_current_user():

    return SimpleNamespace(
        id="test-user"
    )


# ==========================================
# CREATE TEST IMAGE
# ==========================================

def create_test_image() -> bytes:

    image = Image.new(
        "RGB",
        (300, 300),
        color="orange",
    )

    buffer = BytesIO()

    image.save(
        buffer,
        format="PNG",
    )

    return buffer.getvalue()


# ==========================================
# MOCK VALID NUTRITION RESPONSE
# ==========================================

def create_mock_nutrition() -> NutritionEstimate:

    return NutritionEstimate(

        is_food=True,

        food_name="Roast Chicken with Vegetables",

        calories=480.0,

        protein_grams=37.5,

        carbohydrates_grams=28.5,

        fat_grams=24.0,

        fiber_grams=6.0,

        note="Estimated nutrition values.",
    )


# ==========================================
# SEND TEST REQUEST
# ==========================================

def send_request(
    client: TestClient,
    image_bytes: bytes,
    weight: int,
):

    return client.post(

        API_URL,

        files={
            "image": (
                "food.png",
                image_bytes,
                "image/png",
            )
        },

        data={
            "weight_grams": str(weight)
        },
    )


# ==========================================
# TEST NUTRITION SCANNER API
# ==========================================

def test_nutrition_scanner():

    image_bytes = create_test_image()

    mock_estimate = create_mock_nutrition()

    original_overrides = (
        app.dependency_overrides.copy()
    )

    try:

        with TestClient(app) as client:

            # ==================================
            # TEST 1: MISSING AUTHENTICATION
            # ==================================

            response = send_request(
                client,
                image_bytes,
                300,
            )

            assert response.status_code in (401, 403)

            print("PASS: Missing authentication rejected.")


            # ==================================
            # OVERRIDE AUTHENTICATION FOR TESTS
            # ==================================

            app.dependency_overrides[
                get_current_user
            ] = mock_current_user


            # ==================================
            # MOCK GROQ LLM SERVICE
            # ==================================

            with patch(

                "app.services.nutrition_scanner."
                "generate_structured_response",

                new_callable=AsyncMock,

            ) as mock_llm:

                mock_llm.return_value = mock_estimate


                # ==============================
                # TEST 2: VALID FOOD RESPONSE
                # ==============================

                response = send_request(
                    client,
                    image_bytes,
                    300,
                )

                assert response.status_code == 200

                result = response.json()

                assert result["is_food"] is True

                assert result["weight_grams"] == 300

                assert result["calories"] == 480.0

                assert result["protein_grams"] == 37.5

                assert (
                    response.headers["cache-control"]
                    == "no-store"
                )

                mock_llm.assert_awaited_once()

                print("PASS: Valid nutrition response.")

                print("Nutrition:", result)


                # ==============================
                # TEST 3: INVALID WEIGHTS
                # ==============================

                mock_llm.reset_mock()

                for weight in [0, -100, 6000]:

                    response = send_request(
                        client,
                        image_bytes,
                        weight,
                    )

                    assert response.status_code == 422

                    print(
                        f"PASS: Invalid weight "
                        f"{weight} rejected."
                    )

                mock_llm.assert_not_awaited()


                # ==============================
                # TEST 4: EMPTY IMAGE
                # ==============================

                response = send_request(
                    client,
                    b"",
                    300,
                )

                assert response.status_code == 422

                mock_llm.assert_not_awaited()

                print("PASS: Empty image rejected.")


                # ==============================
                # TEST 5: INVALID IMAGE
                # ==============================

                response = send_request(
                    client,
                    b"This is not an image.",
                    300,
                )

                assert response.status_code == 422

                mock_llm.assert_not_awaited()

                print("PASS: Invalid image rejected.")


                # ==============================
                # TEST 6: OVERSIZED IMAGE
                # ==============================

                oversized_image = (
                    b"x" * (MAX_IMAGE_SIZE + 1)
                )

                response = send_request(
                    client,
                    oversized_image,
                    300,
                )

                assert response.status_code == 413

                mock_llm.assert_not_awaited()

                print("PASS: Oversized image rejected.")


                # ==============================
                # TEST 7: NON-FOOD RESPONSE
                # ==============================

                mock_llm.return_value = NutritionEstimate(

                    is_food=False,

                    food_name=None,

                    calories=None,

                    protein_grams=None,

                    carbohydrates_grams=None,

                    fat_grams=None,

                    fiber_grams=None,

                    note="No recognizable food detected.",
                )

                response = send_request(
                    client,
                    image_bytes,
                    300,
                )

                assert response.status_code == 200

                result = response.json()

                assert result["is_food"] is False

                assert result["calories"] is None

                print("PASS: Non-food response handled.")


                # ==============================
                # TEST 8: INCONSISTENT NUTRITION
                # ==============================

                mock_llm.return_value = NutritionEstimate(

                    is_food=True,

                    food_name="Test Food",

                    calories=1000.0,

                    protein_grams=150.0,

                    carbohydrates_grams=100.0,

                    fat_grams=100.0,

                    fiber_grams=10.0,

                    note="Inconsistent test values.",
                )

                response = send_request(
                    client,
                    image_bytes,
                    300,
                )

                assert response.status_code == 502

                print(
                    "PASS: Inconsistent nutrition rejected."
                )


                # ==============================
                # TEST 9: INVALID FIBER VALUES
                # ==============================

                mock_llm.return_value = NutritionEstimate(

                    is_food=True,

                    food_name="Test Food",

                    calories=200.0,

                    protein_grams=10.0,

                    carbohydrates_grams=20.0,

                    fat_grams=8.0,

                    fiber_grams=30.0,

                    note="Invalid fiber test.",
                )

                response = send_request(
                    client,
                    image_bytes,
                    300,
                )

                assert response.status_code == 502

                print("PASS: Invalid fiber values rejected.")


                # ==============================
                # TEST 10: UNREALISTIC CALORIES
                # ==============================

                mock_llm.return_value = NutritionEstimate(

                    is_food=True,

                    food_name="Test Food",

                    calories=5000.0,

                    protein_grams=20.0,

                    carbohydrates_grams=30.0,

                    fat_grams=10.0,

                    fiber_grams=5.0,

                    note="Unrealistic calorie test.",
                )

                response = send_request(
                    client,
                    image_bytes,
                    300,
                )

                assert response.status_code == 502

                print("PASS: Unrealistic calories rejected.")


                # ==============================
                # TEST 11: AI SERVICE UNAVAILABLE
                # ==============================

                mock_llm.side_effect = HTTPException(

                    status_code=503,

                    detail="AI service unavailable.",
                )

                response = send_request(
                    client,
                    image_bytes,
                    300,
                )

                assert response.status_code == 503

                print(
                    "PASS: AI service unavailable handled."
                )


    finally:

        # Restore original authentication dependencies

        app.dependency_overrides.clear()

        app.dependency_overrides.update(
            original_overrides
        )


    print("\nAll nutrition scanner API tests passed.")


if __name__ == "__main__":

    test_nutrition_scanner()
