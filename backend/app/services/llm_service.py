
import logging

from typing import TypeVar

import httpx

from fastapi import HTTPException

from pydantic import BaseModel, ValidationError

from app.core.llm_config import get_llm_settings

from app.core.http_client import get_http_client




logger = logging.getLogger(__name__)





ResponseModel = TypeVar(
    "ResponseModel",
    bound=BaseModel,
)



# GENERATE STRUCTURED LLM RESPONSE


async def generate_structured_response(
    system_prompt: str,
    user_prompt: str,
    response_model: type[ResponseModel],
    max_tokens: int = 4096,
    *,
    image_url: str | None = None,
) -> ResponseModel:

    # 1. LOAD LLM SETTINGS
  

    try:

        settings = get_llm_settings()

    except ValidationError:

        raise HTTPException(
            status_code=503,
            detail="AI service is not configured.",
        ) from None






    url = (
        f"{settings.groq_base_url.rstrip('/')}"
        "/chat/completions"
    )



    # PREPARE REQUEST HEADERS
  

    headers = {

        "Authorization": (
            f"Bearer "
            f"{settings.groq_api_key.get_secret_value()}"
        ),

        "Content-Type": "application/json",
    }



    #  GENERATE JSON SCHEMA


    json_schema = response_model.model_json_schema()



    #  SELECT MODEL AND MESSAGE TYPE


    if image_url is None:

        # Text-only request: Workout Generator

        model = settings.groq_model

        reasoning_effort = "low"

        temperature = 0.3

        user_content = user_prompt

    else:

        # Multimodal request: Nutrition Scanner

        model = settings.groq_vision_model

        reasoning_effort = "none"

        temperature = 0.2

        user_content = [

            {
                "type": "text",
                "text": user_prompt,
            },

            {
                "type": "image_url",
                "image_url": {
                    "url": image_url,
                },
            },
        ]



    # PREPARE REQUEST BODY

    payload = {

        "model": model,

        "messages": [

            {
                "role": "system",
                "content": system_prompt,
            },

            {
                "role": "user",
                "content": user_content,
            },
        ],

        "temperature": temperature,

        "max_completion_tokens": max_tokens,

        "reasoning_effort": reasoning_effort,

        "response_format": {

            "type": "json_schema",

            "json_schema": {

                "name": response_model.__name__,

                "strict": True,

                "schema": json_schema,
            },
        },
    }



    # GET SHARED HTTP CLIENT


    client = get_http_client()



    # SEND ASYNCHRONOUS REQUEST


    try:

        response = await client.post(
            url,
            headers=headers,
            json=payload,
            timeout=httpx.Timeout(
                60.0,
                connect=10.0,
            ),
        )

    except httpx.TimeoutException:

        raise HTTPException(
            status_code=504,
            detail=(
                "AI service took too long to respond. "
                "Please try again."
            ),
        ) from None

    except httpx.RequestError:

        raise HTTPException(
            status_code=503,
            detail="Unable to connect to the AI service.",
        ) from None



    # HANDLE RATE LIMIT


    if response.status_code == 429:

        raise HTTPException(
            status_code=503,
            detail=(
                "AI usage limit reached. "
                "Please try again later."
            ),
        )



    #  HANDLE API AUTHENTICATION ERRORS

    if response.status_code in (401, 403):

        logger.error(
            "Groq authentication failed: HTTP %s",
            response.status_code,
        )

        raise HTTPException(
            status_code=503,
            detail="AI service authentication failed.",
        )



    #  HANDLE OTHER API ERRORS


    if not response.is_success:

        logger.error(
            "Groq request failed: HTTP %s",
            response.status_code,
        )

        raise HTTPException(
            status_code=502,
            detail="AI service could not generate a response.",
        )



    # EXTRACT LLM RESPONSE


    try:

        data = response.json()

        choice = data["choices"][0]

        finish_reason = choice.get("finish_reason")

        content = choice["message"]["content"]

    except (
        ValueError,
        KeyError,
        IndexError,
        TypeError,
        AttributeError,
    ):

        raise HTTPException(
            status_code=502,
            detail="Invalid response received from AI service.",
        ) from None



    #  CHECK INCOMPLETE RESPONSE


    if finish_reason == "length":

        raise HTTPException(
            status_code=502,
            detail=(
                "AI response exceeded its token limit. "
                "Please try again."
            ),
        )

    if finish_reason != "stop":

        raise HTTPException(
            status_code=502,
            detail="AI did not complete the response.",
        )

    if not isinstance(content, str) or not content.strip():

        raise HTTPException(
            status_code=502,
            detail="AI returned an empty response.",
        )



    # VALIDATE GENERATED JSON


    try:

        result = response_model.model_validate_json(
            content,
            strict=True,
        )

    except ValidationError:

        logger.warning(
            "AI response failed validation for %s",
            response_model.__name__,
        )

        raise HTTPException(
            status_code=502,
            detail="AI generated an invalid response.",
        ) from None



    #  LOG TOKEN USAGE


    usage = data.get("usage")

    if isinstance(usage, dict):

        logger.info(
            "Groq token usage: input=%s, output=%s, total=%s",
            usage.get("prompt_tokens"),
            usage.get("completion_tokens"),
            usage.get("total_tokens"),
        )




    return result
