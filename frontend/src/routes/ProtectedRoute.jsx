
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

import {
  selectAuthStatus,
} from "../features/auth/authSlice";


export default function ProtectedRoute() {

  const status = useSelector(selectAuthStatus);


  if (status === "loading") {
    return (
      <main className="container">
        <p role="status">Checking session...</p>
      </main>
    );
  }


  if (status !== "authenticated") {
    return <Navigate to="/login" replace />;
  }


  return <Outlet />;
}
