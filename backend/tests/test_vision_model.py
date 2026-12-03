import asyncio
import json
from pathlib import Path
from time import perf_counter
import pytest
import httpx

from app.core.llm_config import get_llm_settings
from app.utils.image_processor import process_image

@pytest.mark.anyio
async def test_vision_model():

    # 1. Load Groq configuration
    settings = get_llm_settings()

    # 2. Read test food image
    image_path = Path(__file__).parent / "food.jpg"

    if not image_path.is_file():
        print("Please add food.jpg inside the tests folder.")
        return

    # 3. Validate and process image
    try:

        start_processing = perf_counter()

        image_url = process_image(
            image_path.read_bytes()
        )

        processing_time = (
            perf_counter() - start_processing
        ) * 1000

        print("Image processed successfully.")

        print(
            f"Image Processing Time: {processing_time:.2f} ms"
        )

    except (ValueError, OSError) as error:

        print("Image processing failed:", error)
        return

    # 4. Prepare API endpoint
    url = (
        f"{settings.groq_base_url.rstrip('/')}"
        "/chat/completions"
    )

    # 5. Prepare request headers
    headers = {
        "Authorization": (
            f"Bearer {settings.groq_api_key.get_secret_value()}"
        ),
        "Content-Type": "application/json"
    }

    # 6. Define a temporary test JSON schema
    schema = {
        "type": "object",
        "properties": {
            "is_food": {"type": "boolean"},
            "food_name": {"type": "string"}
        },
        "required": ["is_food", "food_name"],
        "additionalProperties": False
    }

    # 7. Prepare multimodal request payload
    payload = {
        "model": settings.groq_vision_model,

        "messages": [
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": (
                            "Determine whether this image contains food. "
                            "Identify the food name if recognizable. "
                            "If it is not food, return an empty food name."
                        )
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": image_url
                        }
                    }
                ]
            }
        ],

        "temperature": 0.2,
        "max_completion_tokens": 800,
        "reasoning_effort": "none",

        "response_format": {
            "type": "json_schema",
            "json_schema": {
                "name": "FoodRecognition",
                "strict": True,
                "schema": schema
            }
        }
    }

    # 8. Measure API response time
    start_time = perf_counter()

    # 9. Send asynchronous request
    try:

        async with httpx.AsyncClient(
            timeout=60.0
        ) as client:

            response = await client.post(
                url,
                headers=headers,
                json=payload
            )

    except httpx.RequestError as error:

        print("Connection failed:", type(error).__name__)
        return

    elapsed = (perf_counter() - start_time) * 1000

    # 10. Check API response
    print("Status Code:", response.status_code)
    print(f"Response Time: {elapsed:.2f} ms")

    if response.status_code != 200:

        print("Vision model test failed.")

        try:

            error = response.json().get("error", {})

            print("Error code:", error.get("code"))
            print("Error message:", error.get("message"))

        except ValueError:

            print("Invalid error response.")

        return

    # 11. Extract generated response
    data = response.json()

    choice = data["choices"][0]

    if choice.get("finish_reason") != "stop":

        print("Incomplete AI response.")
        return

    content = choice["message"]["content"]

    # 12. Parse JSON response
    try:

        result = json.loads(content)

    except (TypeError, ValueError):

        print("Invalid JSON response.")
        return

    # 13. Display result
    print("\nVision Model Response:")

    print(json.dumps(result, indent=4))

    # 14. Display token usage
    usage = data.get("usage", {})

    print("\nToken Usage:")

    print("Input Tokens:", usage.get("prompt_tokens"))
    print("Output Tokens:", usage.get("completion_tokens"))
    print("Total Tokens:", usage.get("total_tokens"))


if __name__ == "__main__":
    asyncio.run(test_vision_model())