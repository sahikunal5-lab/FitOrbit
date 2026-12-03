
import {
  lazy,
  Suspense,
} from "react";

import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";


// ==========================================
// LAYOUT
// ==========================================

import Navbar from "./components/layout/Navbar";


// ==========================================
// EAGER LOADED PAGES
// ==========================================

import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";

import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import AuthCheckPage from "./pages/AuthCheckPage";


// ==========================================
// ROUTE PROTECTION
// ==========================================

import ProtectedRoute from "./routes/ProtectedRoute";
import GuestRoute from "./routes/GuestRoute";


// ==========================================
// LAZY LOADED FEATURE PAGES
// ==========================================

const LiveWorkoutPage = lazy(
  () => import("./pages/LiveWorkoutPage")
);

const WorkoutAnalyticsPage = lazy(
  () => import("./pages/WorkoutAnalyticsPage")
);

const WorkoutGeneratorPage = lazy(
  () => import("./pages/WorkoutGeneratorPage")
);

const NutritionScannerPage = lazy(
  () => import("./pages/NutritionScannerPage")
);


// ==========================================
// PAGE LOADING FALLBACK
// ==========================================

function PageLoader() {

  return (

    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >

      <p>Loading page...</p>

    </div>

  );

}


// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {

  return (

    <div className="app-shell">

      <Navbar />

      <Suspense fallback={<PageLoader />}>

        <Routes>

          {/* =====================================
              1. PUBLIC ROUTES
          ====================================== */}

          <Route
            path="/"
            element={<HomePage />}
          />

          <Route
            path="/reset-password"
            element={<ResetPasswordPage />}
          />


          {/* =====================================
              2. GUEST ROUTES
          ====================================== */}

          <Route element={<GuestRoute />}>

            <Route
              path="/login"
              element={<LoginPage />}
            />

            <Route
              path="/signup"
              element={<SignupPage />}
            />

            <Route
              path="/forgot-password"
              element={<ForgotPasswordPage />}
            />

          </Route>


          {/* =====================================
              3. PROTECTED ROUTES
          ====================================== */}

          <Route element={<ProtectedRoute />}>

            {/* Live Workout */}

            <Route
              path="/workout"
              element={<LiveWorkoutPage />}
            />


            {/* Workout Analytics */}

            <Route
              path="/features/workout-analytics"
              element={<WorkoutAnalyticsPage />}
            />


            {/* AI Workout Generator */}

            <Route
              path="/features/workout-generator"
              element={<WorkoutGeneratorPage />}
            />


            {/* AI Nutrition Scanner */}

            <Route
              path="/features/nutrition-scanner"
              element={<NutritionScannerPage />}
            />


            {/* Authentication Check */}

            <Route
              path="/auth-check"
              element={<AuthCheckPage />}
            />

          </Route>


          {/* =====================================
              4. FALLBACK ROUTE
          ====================================== */}

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>

      </Suspense>

    </div>

  );

}
