from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from fastapi.security import (
    HTTPAuthorizationCredentials,
)

from app.core.security import (
    get_current_user,
    bearer_scheme,
)

from app.schemas.workout_analytics import (
    AnalyticsPeriod,
    SourceMode,
    ExerciseId,
    WorkoutAnalyticsResponse,
)

from app.repositories.workout_analytics import (
    get_workout_analytics,
)


# ==========================================
# ANALYTICS ROUTER
# ==========================================

router = APIRouter(

    prefix="/workout-analytics",

    tags=["Workout Analytics"],

)


# ==========================================
# GET WORKOUT ANALYTICS
# ==========================================

@router.get(

    "",

    response_model=WorkoutAnalyticsResponse,

)

async def fetch_workout_analytics(

    period: AnalyticsPeriod = Query(
        default="week"
    ),

    source_mode: SourceMode = Query(
        default="live"
    ),

    exercise_id: ExerciseId | None = Query(
        default=None
    ),

    timezone: str = Query(
        default="UTC",
        min_length=1,
        max_length=100,
    ),

    current_user=Depends(get_current_user),

    credentials: HTTPAuthorizationCredentials = Depends(
        bearer_scheme
    ),

):

    # Verify access token exists.

    if credentials is None:

        raise HTTPException(

            status_code=401,

            detail="Access token required.",

        )


    # Extract access token.

    access_token = credentials.credentials


    # Retrieve analytics from Supabase.

    analytics = await get_workout_analytics(

        access_token=access_token,

        period=period,

        source_mode=source_mode,

        exercise_id=exercise_id,

        timezone=timezone,

    )


    return analytics