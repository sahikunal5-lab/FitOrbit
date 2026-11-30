from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.security import HTTPAuthorizationCredentials

from app.core.security import (
    get_current_user,
    bearer_scheme,
)

from app.schemas.workout_session import (
    WorkoutSessionInput,
    WorkoutSessionResponse,
)

from app.repositories.workout_session import (
    create_workout_session,
    get_workout_sessions,
)


router = APIRouter(
    prefix="/workout-sessions",
    tags=["Workout Sessions"],
)


# ==========================================
# SAVE WORKOUT SESSION
# ==========================================

@router.post(
    "",
    response_model=WorkoutSessionResponse,
    status_code=201,
)
async def save_workout(
    workout: WorkoutSessionInput,
    current_user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
):

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Access token required.",
        )

    access_token = credentials.credentials

    session = await create_workout_session(
        user_id=current_user.id,
        access_token=access_token,
        workout=workout,
    )

    return session


# ==========================================
# GET WORKOUT HISTORY
# ==========================================

@router.get(
    "",
    response_model=list[WorkoutSessionResponse],
)
async def workout_history(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
):

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Access token required.",
        )

    access_token = credentials.credentials

    sessions = await get_workout_sessions(
        user_id=current_user.id,
        access_token=access_token,
        limit=limit,
        offset=offset,
    )

    return sessions