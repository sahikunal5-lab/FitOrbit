
import {
    createSlice,
    createAsyncThunk,
} from "@reduxjs/toolkit";

import { authChanged } from "../auth/authSlice";

import {
    analyzeNutrition,
} from "../../services/authenticatedApi";






const initialState = {

    userId: null,

    result: null,

    status: "idle",

    error: null,

    requestId: null,

};



export const fetchNutritionAnalysis = createAsyncThunk(

    "nutritionScanner/fetchNutritionAnalysis",

    async (
        { userId, image, weightGrams },

        {
            getState,
            requestId,
            rejectWithValue,
            signal,
        }
    ) => {



        const isCurrentRequest = () => {

            const state = getState();

            const cache = state.nutritionScanner;

            return (

                state.auth.user?.id === userId &&

                cache.userId === userId &&

                cache.requestId === requestId

            );

        };




        try {

            const result = await analyzeNutrition(

                image,

                weightGrams,

                signal,

                isCurrentRequest

            );

            return result;

        } catch (error) {

            return rejectWithValue(

                error.message ||
                "Unable to analyze nutrition."

            );

        }

    },


  

    {

        condition: ({ userId }, { getState }) => {

            const state = getState();

            const cache = state.nutritionScanner;

            if (
                !userId ||
                state.auth.user?.id !== userId ||
                cache.userId !== userId
            ) {

                return false;

            }

            if (cache.status === "loading") {

                return false;

            }

            return true;

        },

    }

);



const nutritionScannerSlice = createSlice({

    name: "nutritionScanner",

    initialState,

    reducers: {



        clearNutritionScanner(state) {

            return {

                ...initialState,

                userId: state.userId,

            };

        },

    },


    extraReducers: (builder) => {

        builder


            

            .addCase(authChanged, (state, action) => {

                const nextUserId =
                    action.payload?.id ?? null;

                if (
                    !nextUserId ||
                    state.userId !== nextUserId
                ) {

                    return {

                        ...initialState,

                        userId: nextUserId,

                    };

                }

            })

            .addCase(

                fetchNutritionAnalysis.pending,

                (state, action) => {

                    state.status = "loading";

                    state.error = null;

                    state.requestId =
                        action.meta.requestId;

                }

            )


            
            .addCase(

                fetchNutritionAnalysis.fulfilled,

                (state, action) => {

                    const { userId } =
                        action.meta.arg;


                    if (

                        state.requestId !==
                        action.meta.requestId ||

                        state.userId !== userId

                    ) {

                        return;

                    }


                    state.result = action.payload;

                    state.status = "succeeded";

                    state.error = null;

                    state.requestId = null;

                }

            )


            

            .addCase(

                fetchNutritionAnalysis.rejected,

                (state, action) => {

                    const { userId } =
                        action.meta.arg;


                    if (

                        state.requestId !==
                        action.meta.requestId ||

                        state.userId !== userId

                    ) {

                        return;

                    }


                    if (action.meta.aborted) {

                        state.status = state.result
                            ? "succeeded"
                            : "idle";

                        state.error = null;

                    } else {

                        state.status = "failed";

                        state.error =

                            action.payload ||

                            action.error.message ||

                            "Nutrition analysis failed.";

                    }

                    state.requestId = null;

                }

            );

    },

});




export const {

    clearNutritionScanner,

} = nutritionScannerSlice.actions;




export const selectNutritionScanner = (state) =>
    state.nutritionScanner;


export const selectNutritionResult = (state) =>
    state.nutritionScanner.result;


export const selectNutritionLoading = (state) =>
    state.nutritionScanner.status === "loading";


export const selectNutritionError = (state) =>
    state.nutritionScanner.error;




export default nutritionScannerSlice.reducer;
