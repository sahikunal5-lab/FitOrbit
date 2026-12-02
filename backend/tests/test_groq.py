import httpx

from app.core.llm_config import get_llm_settings


# ==========================================
# LOAD LLM SETTINGS
# ==========================================

settings = get_llm_settings()


# ==========================================
# PREPARE API URL
# ==========================================

url = (
    f"{settings.groq_base_url.rstrip('/')}"
    "/chat/completions"
)


# ==========================================
# REQUEST HEADERS
# ==========================================

headers = {
    "Authorization": (
        f"Bearer {settings.groq_api_key.get_secret_value()}"
    ),

    "Content-Type": "application/json",
}


# ==========================================
# REQUEST BODY
# ==========================================

payload = {

    "model": settings.groq_model,

    "messages": [
        {
            "role": "system",
            "content": (
                "You are the FitOrbit AI fitness assistant."
            )
        },
        {
            "role": "user",
            "content": (
                "Introduce yourself in one short sentence."
            )
        }
    ],

    "temperature": 0.3,

    "max_completion_tokens": 512,
}


# ==========================================
# SEND API REQUEST
# ==========================================

try:

    response = httpx.post(
        url,
        headers=headers,
        json=payload,
        timeout=60.0,
    )

    response.raise_for_status()

    data = response.json()

    message = data["choices"][0]["message"]["content"]

    print("Groq API connected successfully!")

    print("Model:", settings.groq_model)

    print("Status Code:", response.status_code)

    print("AI Response:", message)

    print("Token Usage:", data.get("usage"))


except httpx.HTTPStatusError as error:

    print(
        "Groq API error:",
        error.response.status_code
    )


except httpx.RequestError:

    print("Unable to connect to Groq API.")