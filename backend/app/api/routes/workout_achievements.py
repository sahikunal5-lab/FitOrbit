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

from app.schemas.workout_achievements import (
    WorkoutAchievementsResponse,
)

from app.repositories.workout_achievements import (
    get_workout_achievements,
)




router = APIRouter(
    prefix="/workout-achievements",
    tags=["Workout Achievements"],
)



# FETCH WORKOUT ACHIEVEMENTS


@router.get(
    "",
    response_model=WorkoutAchievementsResponse,
)
async def fetch_workout_achievements(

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


    #  VERIFY ACCESS TOKEN EXISTS
  

    if credentials is None:

        raise HTTPException(
            status_code=401,
            detail="Access token required.",
        )


  
    #  EXTRACT ACCESS TOKEN
    

    access_token = credentials.credentials


   
    #  FETCH WORKOUT ACHIEVEMENTS
    

    achievements = await get_workout_achievements(
        access_token=access_token,
        timezone=timezone,
    )


   
    # RETURN RESPONSE
    

    return achievements