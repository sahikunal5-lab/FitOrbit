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
// PAGES
// ==========================================

import HomePage from "./pages/HomePage";
import LiveWorkoutPage from "./pages/LiveWorkoutPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ComingSoonPage from "./pages/ComingSoonPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import AuthCheckPage from "./pages/AuthCheckPage";

// New Workout Analytics Page
import WorkoutAnalyticsPage from "./pages/WorkoutAnalyticsPage";
import WorkoutGeneratorPage from
  "./pages/WorkoutGeneratorPage";

// ==========================================
// ROUTE PROTECTION
// ==========================================

import ProtectedRoute from "./routes/ProtectedRoute";
import GuestRoute from "./routes/GuestRoute";


export default function App() {

  return (

    <div className="app-shell">

      <Navbar />

      <Routes>

        {/* =====================================
            1. PUBLIC ROUTES
        ====================================== */}

        <Route
          path="/"
          element={<HomePage />}
        />

        {/* Password Reset */}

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


          {/* Workout Analytics — NEW */}

          <Route
            path="/features/workout-analytics"
            element={<WorkoutAnalyticsPage />}
          />
          
          <Route
            path="/features/workout-generator"
            element={<WorkoutGeneratorPage />}
          />

          {/* Upcoming Features */}

          <Route
            path="/features/:slug"
            element={<ComingSoonPage />}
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

    </div>

  );
}