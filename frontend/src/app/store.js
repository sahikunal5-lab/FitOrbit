
import { configureStore } from "@reduxjs/toolkit";

import authReducer from
    "../features/auth/authSlice";

import workoutGeneratorReducer from
    "../features/workoutGenerator/workoutGeneratorSlice";

import nutritionScannerReducer from
    "../features/nutritionScanner/nutritionScannerSlice";


// ==========================================
// CONFIGURE REDUX STORE
// ==========================================

export const store = configureStore({

    reducer: {

        auth: authReducer,

        workoutGenerator: workoutGeneratorReducer,

        nutritionScanner: nutritionScannerReducer,

    },

    devTools: false,

});
