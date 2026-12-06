import httpx

from fastapi import HTTPException

from pydantic import ValidationError

from app.core.config import get_settings

from app.core.http_client import get_http_client

from app.schemas.workout_achievements import (
    WorkoutAchievementsResponse,
)


async def get_workout_achievements(
    access_token: str,
    timezone: str,
):

    settings = get_settings()


    url = (
        f"{settings.supabase_url.rstrip('/')}"
        "/rest/v1/rpc/get_workout_achievements"
    )


    #  AUTHENTICATION HEADERS
   
    headers = {
        "apikey": settings.supabase_publishable_key,

        "Authorization": f"Bearer {access_token}",

        "Content-Type": "application/json",
    }



    #  RPC FUNCTION PARAMETERS
   

    payload = {
        "p_timezone": timezone,
    }


   
    # GET EXISTING HTTPX CLIENT
  

    client = get_http_client()



    #  SEND REQUEST TO SUPABASE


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



    # AUTHENTICATION ERROR


    if response.status_code == 401:

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token.",
        )


    if response.status_code == 403:

        raise HTTPException(
            status_code=403,
            detail="Access to workout achievements denied.",
        )


    #  INVALID TIMEZONE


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



    # RATE LIMIT ERROR


    if response.status_code == 429:

        raise HTTPException(
            status_code=503,
            detail="Supabase is temporarily busy.",
        )



    #  SUPABASE ERRORS
  

    if not response.is_success:

        raise HTTPException(
            status_code=502,
            detail="Failed to retrieve workout achievements.",
        )



    # VALIDATE RESPONSE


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

   

    return achievements