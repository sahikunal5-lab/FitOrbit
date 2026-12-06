from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
)

from fastapi.security import (
    HTTPAuthorizationCredentials,
)

from app.core.security import (
    get_current_user,
    bearer_scheme,
)

from app.schemas.workout_generator import (
    WorkoutGeneratorRequest,
    WorkoutGeneratorResponse,
)

from app.repositories.fitness_profile_repository import (
    get_fitness_profile,
)

from app.services.workout_generator import (
    generate_workout_plan,
)




router = APIRouter(

    prefix="/workout-generator",

    tags=["AI Workout Generator"],
)



# GENERATE PERSONALIZED WORKOUT PLAN


@router.post(
    "/generate",
    response_model=WorkoutGeneratorResponse,
    status_code=200,
)

async def generate_workout(

    preferences: WorkoutGeneratorRequest,

    response: Response,

    current_user=Depends(get_current_user),

    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer_scheme
    ),
):

    
    if credentials is None:

        raise HTTPException(
            status_code=401,
            detail="Access token required.",
        )


    access_token = credentials.credentials


  
    # RETRIEVE SAVED FITNESS PROFILE
  
    profile = await get_fitness_profile(

        user_id=current_user.id,

        access_token=access_token,
    )


   
    # CONVERT PYDANTIC MODEL TO DICTIONARY
    
    profile_data = profile.model_dump(
        mode="json"
    )


    #  GENERATE WORKOUT PLAN
  
    plan = await generate_workout_plan(

        profile=profile_data,

        preferences=preferences,
    )
   
    # DISABLE RESPONSE CACHING

    response.headers["Cache-Control"] = "no-store"

    return plan