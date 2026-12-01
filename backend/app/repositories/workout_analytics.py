import httpx

from fastapi import HTTPException

from pydantic import ValidationError

from app.core.config import get_settings

from app.core.http_client import get_http_client

from app.schemas.workout_analytics import (
    AnalyticsPeriod,
    SourceMode,
    ExerciseId,
    WorkoutAnalyticsResponse,
)


# ==========================================
# GET WORKOUT ANALYTICS FROM SUPABASE
# ==========================================

async def get_workout_analytics(

    access_token: str,

    period: AnalyticsPeriod,

    source_mode: SourceMode,

    exercise_id: ExerciseId | None,

    timezone: str,

):

    settings = get_settings()


    # ==========================================
    # PREPARE SUPABASE RPC URL
    # ==========================================

    url = (
        f"{settings.supabase_url.rstrip('/')}"
        "/rest/v1/rpc/get_workout_analytics"
    )


    # ==========================================
    # REQUEST HEADERS
    # ==========================================

    headers = {

        "apikey": settings.supabase_publishable_key,

        "Authorization": f"Bearer {access_token}",

        "Content-Type": "application/json",

    }


    # ==========================================
    # POSTGRESQL FUNCTION PARAMETERS
    # ==========================================

    payload = {

        "p_period": period,

        "p_mode": source_mode,

        "p_exercise_id": exercise_id,

        "p_timezone": timezone,

    }


    # ==========================================
    # REUSE EXISTING HTTPX CLIENT
    # ==========================================

    client = get_http_client()


    # ==========================================
    # SEND REQUEST TO SUPABASE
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

            detail="Analytics database request timed out.",

        )

    except httpx.RequestError:

        raise HTTPException(

            status_code=503,

            detail="Unable to connect to the analytics database.",

        )


    # ==========================================
    # HANDLE AUTHENTICATION ERROR
    # ==========================================

    if response.status_code == 401:

        raise HTTPException(

            status_code=401,

            detail="Invalid or expired session.",

        )


    # ==========================================
    # HANDLE PERMISSION ERROR
    # ==========================================

    if response.status_code == 403:

        raise HTTPException(

            status_code=403,

            detail="Access to workout analytics denied.",

        )


    # ==========================================
    # HANDLE INVALID FILTERS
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

                detail="Invalid analytics filter or timezone.",

            )


    # ==========================================
    # HANDLE DATABASE RATE LIMIT
    # ==========================================

    if response.status_code == 429:

        raise HTTPException(

            status_code=503,

            detail="Analytics database is temporarily busy.",

        )


    # ==========================================
    # HANDLE OTHER DATABASE ERRORS
    # ==========================================

    if not response.is_success:

        raise HTTPException(

            status_code=502,

            detail="Failed to retrieve workout analytics.",

        )


    # ==========================================
    # VALIDATE DATABASE RESPONSE
    # ==========================================

    try:

        data = response.json()

        analytics = WorkoutAnalyticsResponse.model_validate(
            data
        )

    except (ValueError, ValidationError):

        raise HTTPException(

            status_code=502,

            detail="Invalid analytics database response.",

        )


    return analytics