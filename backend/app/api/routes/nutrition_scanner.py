
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Response,
    UploadFile,
)

from app.core.security import get_current_user

from app.schemas.nutrition_scanner import (
    NutritionScannerRequest,
    NutritionScannerResponse,
)

from app.services.nutrition_scanner import (
    analyze_food_nutrition,
)

from app.utils.image_processor import MAX_IMAGE_SIZE


# ==========================================
# ROUTER
# ==========================================

router = APIRouter(

    prefix="/nutrition-scanner",

    tags=["AI Nutrition Scanner"],
)


# ==========================================
# ANALYZE FOOD NUTRITION
# ==========================================

@router.post(
    "/analyze",
    response_model=NutritionScannerResponse,
    status_code=200,
)

async def analyze_nutrition(

    response: Response,

    image: Annotated[
        UploadFile,
        File(description="Upload a food image")
    ],

    weight_grams: Annotated[
        int,
        Form(ge=1, le=5000)
    ],

    current_user=Depends(get_current_user),

) -> NutritionScannerResponse:


    # ======================================
    # 1. READ UPLOADED IMAGE
    # ======================================

    try:

        image_bytes = await image.read(
            MAX_IMAGE_SIZE + 1
        )

    finally:

        await image.close()


    # ======================================
    # 2. VALIDATE IMAGE SIZE
    # ======================================

    if not image_bytes:

        raise HTTPException(
            status_code=422,
            detail="Uploaded image is empty.",
        )

    if len(image_bytes) > MAX_IMAGE_SIZE:

        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 3 MB.",
        )


    # ======================================
    # 3. CREATE VALIDATED REQUEST
    # ======================================

    request = NutritionScannerRequest(
        weight_grams=weight_grams,
    )


    # ======================================
    # 4. ANALYZE NUTRITION
    # ======================================

    nutrition = await analyze_food_nutrition(

        image_bytes=image_bytes,

        request=request,
    )


    # ======================================
    # 5. PREVENT HTTP RESPONSE CACHING
    # ======================================

    response.headers["Cache-Control"] = "no-store"


    # ======================================
    # 6. RETURN RESPONSE
    # ======================================

    return nutrition
