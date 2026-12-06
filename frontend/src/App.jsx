
import {
  lazy,
  Suspense,
} from "react";

import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";


import Navbar from "./components/layout/Navbar";


import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";

import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import AuthCheckPage from "./pages/AuthCheckPage";


import ProtectedRoute from "./routes/ProtectedRoute";
import GuestRoute from "./routes/GuestRoute";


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


export default function App() {

  return (

    <div className="app-shell">

      <Navbar />

      <Suspense fallback={<PageLoader />}>

        <Routes>

          <Route
            path="/"
            element={<HomePage />}
          />

          <Route
            path="/reset-password"
            element={<ResetPasswordPage />}
          />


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


          <Route element={<ProtectedRoute />}>

            <Route
              path="/workout"
              element={<LiveWorkoutPage />}
            />


            <Route
              path="/features/workout-analytics"
              element={<WorkoutAnalyticsPage />}
            />


            <Route
              path="/features/workout-generator"
              element={<WorkoutGeneratorPage />}
            />


            <Route
              path="/features/nutrition-scanner"
              element={<NutritionScannerPage />}
            />


            <Route
              path="/auth-check"
              element={<AuthCheckPage />}
            />

          </Route>


          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>

      </Suspense>

    </div>

  );

}
