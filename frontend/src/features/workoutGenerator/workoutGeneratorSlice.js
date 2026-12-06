import {
    createSlice,
    createAsyncThunk,
} from "@reduxjs/toolkit";

import { authChanged } from "../auth/authSlice";

import {
    generateWorkoutPlan,
} from "../../services/authenticatedApi";


const initialState = {

    userId: null,

    profileKey: null,

    preferences: null,

    generatedPlan: null,

    status: "idle",

    error: null,

    requestId: null,
};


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

            const isCurrentRequest = () => {

                const cache =
                    getState().workoutGenerator;

                return (
                    cache.userId === userId &&
                    cache.requestId === requestId &&
                    cache.profileKey === profileKey
                );
            };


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


const workoutGeneratorSlice = createSlice({

    name: "workoutGenerator",

    initialState,

    reducers: {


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


            if (state.profileKey !== newProfileKey) {

                return {
                    ...initialState,
                    userId: state.userId,
                    profileKey: newProfileKey,
                };
            }
        },


        invalidateWorkoutPlan: (state) => {

            return {
                ...initialState,

                userId: state.userId,
            };
        },


        clearWorkoutGenerator: (state) => {

            return {
                ...initialState,

                userId: state.userId,

                profileKey: state.profileKey,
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
                fetchGeneratedWorkout.pending,

                (state, action) => {

                    state.status = "loading";

                    state.error = null;

                    state.requestId =
                        action.meta.requestId;
                }
            )


            .addCase(
                fetchGeneratedWorkout.fulfilled,

                (state, action) => {

                    const {
                        userId,
                        preferences,
                        profileKey,
                    } = action.meta.arg;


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


export const {

    syncWorkoutProfile,

    invalidateWorkoutPlan,

    clearWorkoutGenerator,

} = workoutGeneratorSlice.actions;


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


export default workoutGeneratorSlice.reducer;