import asyncio
import logging
import pytest
from fastapi import HTTPException

from pydantic import BaseModel, ConfigDict

from app.main import app

from app.services.llm_service import (
    generate_structured_response,
)


# ==========================================
# ENABLE LOGGING
# ==========================================

logging.basicConfig(
    level=logging.INFO,
)


# ==========================================
# TEST RESPONSE SCHEMA
# ==========================================

class SampleResponse(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
    )

    name: str

    description: str

    category: str


# ==========================================
# TEST LLM SERVICE
# ==========================================
@pytest.mark.anyio
async def test_llm_service():

    # Initialize the existing FastAPI lifespan
    # so the shared HTTP client is available.

    async with app.router.lifespan_context(app):

        result = await generate_structured_response(

            system_prompt=(
                "Return short and accurate exercise information "
                "using the required JSON structure."
            ),

            user_prompt=(
                "Describe the biceps curl exercise in one "
                "short sentence and identify its category."
            ),

            response_model=SampleResponse,

            max_tokens=512,
        )

        print("\nLLM Service Test: PASSED")

        print("\nValidated Response:")

        print(
            result.model_dump_json(indent=4)
        )

        print(
            "\nResponse Type:",
            type(result).__name__,
        )


# ==========================================
# RUN TEST
# ==========================================

if __name__ == "__main__":

    try:

        asyncio.run(
            test_llm_service()
        )

    except HTTPException as error:

        print(
            "\nTest Failed:",
            error.status_code,
            error.detail,
        )

        raise SystemExit(1)