import {
    createSlice,
    createAsyncThunk,
} from "@reduxjs/toolkit";

import { authChanged } from "../auth/authSlice";

import {
    generateWorkoutPlan,
} from "../../services/authenticatedApi";


// ==========================================
// INITIAL CACHE STATE
// ==========================================

const initialState = {

    userId: null,

    profileKey: null,

    preferences: null,

    generatedPlan: null,

    status: "idle",

    error: null,

    requestId: null,
};


// ==========================================
// CREATE FITNESS PROFILE CACHE KEY
// ==========================================

export function createProfileKey(profile) {

    if (!profile) {
        return null;
    }

    return JSON.stringify([

        profile.age,

        profile.height_cm,

        profile.weight_kg,

        profile.fitness_goal,

        profile.experience_level,

        profile.activity_level,
    ]);
}


// ==========================================
// ASYNC WORKOUT GENERATION
// ==========================================

export const fetchGeneratedWorkout = createAsyncThunk(

    "workoutGenerator/generate",

    async (
        { userId, preferences, profileKey },

        {
            getState,
            requestId,
            rejectWithValue,
            signal,
        }
    ) => {

        try {

            // Check that the request still belongs
            // to the current authenticated user.

            const isCurrentRequest = () => {

                const cache =
                    getState().workoutGenerator;

                return (
                    cache.userId === userId &&
                    cache.requestId === requestId &&
                    cache.profileKey === profileKey
                );
            };


            // Call FastAPI workout generator endpoint.

            const plan = await generateWorkoutPlan(

                preferences,

                signal,

                isCurrentRequest,
            );


            return plan;

        } catch (error) {

            return rejectWithValue(

                error.message ||
                "Workout generation failed."
            );
        }
    },


    // Prevent duplicate or outdated requests.

    {
        condition: (
            { userId, profileKey },
            { getState }
        ) => {

            const cache =
                getState().workoutGenerator;

            if (
                !userId ||
                !profileKey ||
                cache.userId !== userId ||
                cache.profileKey !== profileKey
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
// WORKOUT GENERATOR SLICE
// ==========================================

const workoutGeneratorSlice = createSlice({

    name: "workoutGenerator",

    initialState,

    reducers: {


        // ==================================
        // SYNCHRONIZE FITNESS PROFILE
        // ==================================

        syncWorkoutProfile: (state, action) => {

            const { userId, profile } =
                action.payload;

            if (
                !userId ||
                state.userId !== userId
            ) {
                return;
            }

            const newProfileKey =
                createProfileKey(profile);


            // Clear the cache if the saved
            // fitness profile has changed.

            if (state.profileKey !== newProfileKey) {

                return {
                    ...initialState,
                    userId: state.userId,
                    profileKey: newProfileKey,
                };
            }
        },


        // ==================================
        // INVALIDATE GENERATED WORKOUT
        // ==================================

        invalidateWorkoutPlan: (state) => {

            return {
                ...initialState,

                userId: state.userId,
            };
        },


        // ==================================
        // CLEAR GENERATED PLAN MANUALLY
        // ==================================

        clearWorkoutGenerator: (state) => {

            return {
                ...initialState,

                userId: state.userId,

                profileKey: state.profileKey,
            };
        },
    },


    // ======================================
    // ASYNC AND AUTHENTICATION ACTIONS
    // ======================================

    extraReducers: (builder) => {

        builder


            // ==============================
            // AUTHENTICATION CHANGE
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
            // GENERATION STARTED
            // ==============================

            .addCase(
                fetchGeneratedWorkout.pending,

                (state, action) => {

                    state.status = "loading";

                    state.error = null;

                    state.requestId =
                        action.meta.requestId;
                }
            )


            // ==============================
            // GENERATION SUCCESSFUL
            // ==============================

            .addCase(
                fetchGeneratedWorkout.fulfilled,

                (state, action) => {

                    const {
                        userId,
                        preferences,
                        profileKey,
                    } = action.meta.arg;


                    // Ignore old responses after
                    // logout or cache invalidation.

                    if (
                        state.requestId !==
                            action.meta.requestId ||

                        state.userId !== userId ||

                        state.profileKey !== profileKey
                    ) {
                        return;
                    }


                    state.generatedPlan =
                        action.payload;

                    state.preferences =
                        preferences;

                    state.status = "succeeded";

                    state.error = null;

                    state.requestId = null;
                }
            )


            // ==============================
            // GENERATION FAILED
            // ==============================

            .addCase(
                fetchGeneratedWorkout.rejected,

                (state, action) => {

                    if (
                        state.requestId !==
                        action.meta.requestId
                    ) {
                        return;
                    }


                    state.status = action.meta.aborted
                        ? "idle"
                        : "failed";

                    state.error = action.meta.aborted
                        ? null
                        : (
                            action.payload ||
                            "Workout generation failed."
                        );

                    state.requestId = null;
                }
            );
    },
});


// ==========================================
// EXPORT ACTIONS
// ==========================================

export const {

    syncWorkoutProfile,

    invalidateWorkoutPlan,

    clearWorkoutGenerator,

} = workoutGeneratorSlice.actions;


// ==========================================
// EXPORT SELECTORS
// ==========================================

export const selectWorkoutGenerator = (state) =>
    state.workoutGenerator;


export const selectGeneratedPlan = (state) =>
    state.workoutGenerator.generatedPlan;


export const selectWorkoutPreferences = (state) =>
    state.workoutGenerator.preferences;


export const selectWorkoutStatus = (state) =>
    state.workoutGenerator.status;


export const selectWorkoutError = (state) =>
    state.workoutGenerator.error;


// ==========================================
// EXPORT REDUCER
// ==========================================

export default workoutGeneratorSlice.reducer;