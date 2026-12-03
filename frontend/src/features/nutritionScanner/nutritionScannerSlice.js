
import {
    createSlice,
    createAsyncThunk,
} from "@reduxjs/toolkit";

import { authChanged } from "../auth/authSlice";

import {
    analyzeNutrition,
} from "../../services/authenticatedApi";


// ==========================================
// INITIAL STATE
// ==========================================

const initialState = {

    userId: null,

    result: null,

    status: "idle",

    error: null,

    requestId: null,

};


// ==========================================
// ASYNC NUTRITION ANALYSIS
// ==========================================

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

        // ==================================
        // CHECK CURRENT REQUEST
        // ==================================

        const isCurrentRequest = () => {

            const state = getState();

            const cache = state.nutritionScanner;

            return (

                state.auth.user?.id === userId &&

                cache.userId === userId &&

                cache.requestId === requestId

            );

        };


        // ==================================
        // CALL AUTHENTICATED API
        // ==================================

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


    // ======================================
    // PREVENT DUPLICATE REQUESTS
    // ======================================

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


// ==========================================
// NUTRITION SCANNER SLICE
// ==========================================

const nutritionScannerSlice = createSlice({

    name: "nutritionScanner",

    initialState,

    reducers: {


        // ==================================
        // CLEAR CACHED RESULT
        // ==================================

        clearNutritionScanner(state) {

            return {

                ...initialState,

                userId: state.userId,

            };

        },

    },


    extraReducers: (builder) => {

        builder


            // ==============================
            // AUTHENTICATION CHANGES
            // ==============================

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


            // ==============================
            // REQUEST PENDING
            // ==============================

            .addCase(

                fetchNutritionAnalysis.pending,

                (state, action) => {

                    state.status = "loading";

                    state.error = null;

                    state.requestId =
                        action.meta.requestId;

                }

            )


            // ==============================
            // REQUEST SUCCESSFUL
            // ==============================

            .addCase(

                fetchNutritionAnalysis.fulfilled,

                (state, action) => {

                    const { userId } =
                        action.meta.arg;


                    // Ignore outdated requests

                    if (

                        state.requestId !==
                        action.meta.requestId ||

                        state.userId !== userId

                    ) {

                        return;

                    }


                    // Store nutrition response

                    state.result = action.payload;

                    state.status = "succeeded";

                    state.error = null;

                    state.requestId = null;

                }

            )


            // ==============================
            // REQUEST FAILED
            // ==============================

            .addCase(

                fetchNutritionAnalysis.rejected,

                (state, action) => {

                    const { userId } =
                        action.meta.arg;


                    // Ignore outdated requests

                    if (

                        state.requestId !==
                        action.meta.requestId ||

                        state.userId !== userId

                    ) {

                        return;

                    }


                    // Handle cancelled requests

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


// ==========================================
// EXPORT ACTIONS
// ==========================================

export const {

    clearNutritionScanner,

} = nutritionScannerSlice.actions;


// ==========================================
// SELECTORS
// ==========================================

export const selectNutritionScanner = (state) =>
    state.nutritionScanner;


export const selectNutritionResult = (state) =>
    state.nutritionScanner.result;


export const selectNutritionLoading = (state) =>
    state.nutritionScanner.status === "loading";


export const selectNutritionError = (state) =>
    state.nutritionScanner.error;


// ==========================================
// EXPORT REDUCER
// ==========================================

export default nutritionScannerSlice.reducer;
