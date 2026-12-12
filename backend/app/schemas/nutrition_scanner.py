from typing import Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator
)





FoodWeight = Annotated[
    int,
    Field(ge=1, le=5000)
]

NutritionValue = Annotated[
    float,
    Field(ge=0, allow_inf_nan=False)
]





class NutritionScannerRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid"
    )

    weight_grams: FoodWeight






class NutritionEstimate(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True
    )

    is_food: bool

    food_name: str | None

    calories: NutritionValue | None

    protein_grams: NutritionValue | None

    carbohydrates_grams: NutritionValue | None

    fat_grams: NutritionValue | None

    fiber_grams: NutritionValue | None

    note: str = Field(
        min_length=1,
        max_length=500
    )



    @model_validator(mode="after")
    def validate_nutrition(self):

        nutrients = [
            self.calories,
            self.protein_grams,
            self.carbohydrates_grams,
            self.fat_grams,
            self.fiber_grams
        ]

       

        if self.is_food:

            if not self.food_name or not self.food_name.strip():
                raise ValueError(
                    "Food name is required."
                )

            if any(value is None for value in nutrients):
                raise ValueError(
                    "All nutrition values are required."
                )

      

        else:

            if self.food_name is not None:
                raise ValueError(
                    "Non-food images cannot have a food name."
                )

            if any(value is not None for value in nutrients):
                raise ValueError(
                    "Non-food images cannot have nutrition values."
                )

        return self



class NutritionScannerResponse(NutritionEstimate):

    weight_grams: FoodWeight