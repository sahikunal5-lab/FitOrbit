import { configureStore } from "@reduxjs/toolkit";

import authReducer from "../features/auth/authSlice";

import workoutGeneratorReducer from
  "../features/workoutGenerator/workoutGeneratorSlice";


// ==========================================
// REDUX STORE
// ==========================================

export const store = configureStore({

  reducer: {

    auth: authReducer,

    workoutGenerator: workoutGeneratorReducer,
  },

  devTools: false,
});