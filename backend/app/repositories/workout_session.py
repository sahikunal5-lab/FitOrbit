from uuid import UUID

import httpx

from fastapi import HTTPException
from pydantic import ValidationError

from app.core.config import get_settings
from app.core.http_client import get_http_client

from app.schemas.workout_session import (
    WorkoutSessionInput,
    WorkoutSessionResponse,
)


# ==========================================
# DATABASE COLUMNS
# ==========================================

COLUMNS = (
    "id,user_id,exercise_id,target_sets,"
    "target_reps_per_set,completed_reps,"
    "duration_seconds,source_mode,"
    "started_at,ended_at,created_at"
)


# ==========================================
# SEND REQUEST TO SUPABASE
# ==========================================

async def request_workout_database(
    method: str,
    access_token: str,
    params: dict,
    payload: dict | None = None,
):

    settings = get_settings()

    url = (
        f"{settings.supabase_url.rstrip('/')}"
        "/rest/v1/workout_sessions"
    )

    headers = {
        "apikey": settings.supabase_publishable_key,
        "Authorization": f"Bearer {access_token}",
    }

    if method == "POST":
        headers["Prefer"] = "return=representation"

    client = get_http_client()

    try:
        response = await client.request(
            method=method,
            url=url,
            headers=headers,
            params=params,
            json=payload,
        )

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Workout database request timed out.",
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Workout database unavailable.",
        )

    if response.status_code == 401:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token.",
        )

    if response.status_code == 429:
        raise HTTPException(
            status_code=503,
            detail="Too many database requests.",
        )

    if not response.is_success:
        raise HTTPException(
            status_code=502,
            detail="Workout database request failed.",
        )

    try:
        data = response.json()

    except ValueError:
        raise HTTPException(
            status_code=502,
            detail="Invalid database response.",
        )

    if not isinstance(data, list):
        raise HTTPException(
            status_code=502,
            detail="Unexpected database response.",
        )

    return data


# ==========================================
# SAVE WORKOUT SESSION
# ==========================================

async def create_workout_session(
    user_id: UUID,
    access_token: str,
    workout: WorkoutSessionInput,
) -> WorkoutSessionResponse:

    payload = workout.model_dump(mode="json")

    payload["user_id"] = str(user_id)

    params = {
        "select": COLUMNS,
    }

    data = await request_workout_database(
        method="POST",
        access_token=access_token,
        params=params,
        payload=payload,
    )

    if len(data) != 1:
        raise HTTPException(
            status_code=502,
            detail="Could not confirm workout was saved.",
        )

    try:
        session = WorkoutSessionResponse.model_validate(
            data[0]
        )

    except ValidationError:
        raise HTTPException(
            status_code=502,
            detail="Invalid workout session data.",
        )

    if session.user_id != user_id:
        raise HTTPException(
            status_code=502,
            detail="Workout ownership mismatch.",
        )

    return session


# ==========================================
# GET USER WORKOUT HISTORY
# ==========================================

async def get_workout_sessions(
    user_id: UUID,
    access_token: str,
    limit: int = 20,
    offset: int = 0,
) -> list[WorkoutSessionResponse]:

    params = {
        "select": COLUMNS,
        "user_id": f"eq.{user_id}",
        "order": "started_at.desc,id.desc",
        "limit": limit,
        "offset": offset,
    }

    data = await request_workout_database(
        method="GET",
        access_token=access_token,
        params=params,
    )

    sessions = []

    for row in data:

        try:
            session = WorkoutSessionResponse.model_validate(
                row
            )

        except ValidationError:
            raise HTTPException(
                status_code=502,
                detail="Invalid workout history data.",
            )

        if session.user_id != user_id:
            raise HTTPException(
                status_code=502,
                detail="Workout ownership mismatch.",
            )

        sessions.append(session)

    return sessions