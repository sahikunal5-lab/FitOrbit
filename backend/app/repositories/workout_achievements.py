import httpx

from fastapi import HTTPException

from pydantic import ValidationError

from app.core.config import get_settings

from app.core.http_client import get_http_client

from app.schemas.workout_achievements import (
    WorkoutAchievementsResponse,
)


# ==========================================
# FETCH WORKOUT ACHIEVEMENTS
# ==========================================

async def get_workout_achievements(
    access_token: str,
    timezone: str,
):

    settings = get_settings()


    # ==========================================
    # 1. SUPABASE RPC URL
    # ==========================================

    url = (
        f"{settings.supabase_url.rstrip('/')}"
        "/rest/v1/rpc/get_workout_achievements"
    )


    # ==========================================
    # 2. AUTHENTICATION HEADERS
    # ==========================================

    headers = {
        "apikey": settings.supabase_publishable_key,

        "Authorization": f"Bearer {access_token}",

        "Content-Type": "application/json",
    }


    # ==========================================
    # 3. RPC FUNCTION PARAMETERS
    # ==========================================

    payload = {
        "p_timezone": timezone,
    }


    # ==========================================
    # 4. GET EXISTING HTTPX CLIENT
    # ==========================================

    client = get_http_client()


    # ==========================================
    # 5. SEND REQUEST TO SUPABASE
    # ==========================================

    try:

        response = await client.post(
            url,
            headers=headers,
            json=payload,
        )

    except httpx.TimeoutException:

        raise HTTPException(
            status_code=504,
            detail="Workout achievements request timed out.",
        )

    except httpx.RequestError:

        raise HTTPException(
            status_code=503,
            detail="Unable to connect to Supabase.",
        )


    # ==========================================
    # 6. AUTHENTICATION ERROR
    # ==========================================

    if response.status_code == 401:

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token.",
        )


    # ==========================================
    # 7. PERMISSION ERROR
    # ==========================================

    if response.status_code == 403:

        raise HTTPException(
            status_code=403,
            detail="Access to workout achievements denied.",
        )


    # ==========================================
    # 8. INVALID TIMEZONE
    # ==========================================

    if response.status_code == 400:

        try:

            error_data = response.json()

        except ValueError:

            error_data = {}

        if (
            isinstance(error_data, dict)
            and error_data.get("code") == "22023"
        ):

            raise HTTPException(
                status_code=422,
                detail="Invalid timezone.",
            )


    # ==========================================
    # 9. RATE LIMIT ERROR
    # ==========================================

    if response.status_code == 429:

        raise HTTPException(
            status_code=503,
            detail="Supabase is temporarily busy.",
        )


    # ==========================================
    # 10. OTHER SUPABASE ERRORS
    # ==========================================

    if not response.is_success:

        raise HTTPException(
            status_code=502,
            detail="Failed to retrieve workout achievements.",
        )


    # ==========================================
    # 11. VALIDATE RESPONSE
    # ==========================================

    try:

        data = response.json()

        achievements = (
            WorkoutAchievementsResponse.model_validate(data)
        )

    except (ValueError, ValidationError):

        raise HTTPException(
            status_code=502,
            detail="Invalid workout achievements response.",
        )


    # ==========================================
    # 12. RETURN ACHIEVEMENTS
    # ==========================================

    return achievements