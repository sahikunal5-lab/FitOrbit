import {
  getAccessToken,
} from "../features/auth/authService";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL;


// ==========================================
// AUTHENTICATED USER
// ==========================================

export async function fetchAuthenticatedUser() {

  if (!API_BASE_URL) {
    throw new Error("Backend API URL is not configured.");
  }

  const token = await getAccessToken();

  if (!token) {
    throw new Error(
      "No active session. Please log in again."
    );
  }

  let response;

  try {

    response = await fetch(
      `${API_BASE_URL.replace(/\/+$/, "")}/api/v1/auth-check`,
      {
        method: "GET",

        headers: {
          Authorization: `Bearer ${token}`,
        },

        cache: "no-store",
      }
    );

  } catch {

    throw new Error(
      "Cannot connect to FitVerse API. Check that the backend is running."
    );
  }

  if (response.status === 401) {
    throw new Error(
      "Authentication failed. Please sign in again."
    );
  }

  if (!response.ok) {
    throw new Error(
      `Backend verification failed (HTTP ${response.status}).`
    );
  }

  const data = await response.json();

  return data;
}


// ==========================================
// GET USER PROFILE
// ==========================================

export async function fetchMyProfile() {

  const token = await getAccessToken();

  if (!token) {
    throw new Error("Please log in first.");
  }

  const response = await fetch(
    `${API_BASE_URL.replace(/\/+$/, "")}/api/v1/me`,
    {
      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`,
      },

      cache: "no-store",
    }
  );

  if (response.status === 401) {
    throw new Error("Session invalid or expired.");
  }

  if (!response.ok) {
    throw new Error(
      `Profile request failed: HTTP ${response.status}`
    );
  }

  return await response.json();
}


// ==========================================
// FITNESS PROFILE REQUEST
// ==========================================

async function requestFitnessProfile(method, payload = null) {

  if (!API_BASE_URL) {
    throw new Error("Backend API URL is not configured.");
  }

  const token = await getAccessToken();

  if (!token) {
    throw new Error("Please log in again.");
  }

  const url =
    `${API_BASE_URL.replace(/\/+$/, "")}/api/v1/fitness-profile`;

  let response;

  try {

    response = await fetch(url, {

      method,

      headers: {
        Authorization: `Bearer ${token}`,

        ...(method === "PUT"
          ? { "Content-Type": "application/json" }
          : {}),
      },

      ...(method === "PUT"
        ? { body: JSON.stringify(payload) }
        : {}),

      cache: "no-store",
    });

  } catch {

    throw new Error(
      "Cannot connect to FitVerse API. Check your backend."
    );
  }

  if (method === "GET" && response.status === 404) {
    return null;
  }

  if (response.status === 401) {
    throw new Error(
      "Your session is invalid. Please sign in again."
    );
  }

  if (response.status === 403) {
    throw new Error(
      "You do not have access to this profile."
    );
  }

  if (response.status === 422) {
    throw new Error(
      "Please check your fitness information."
    );
  }

  if (!response.ok) {
    throw new Error(
      `Fitness profile request failed (HTTP ${response.status}).`
    );
  }

  try {

    return await response.json();

  } catch {

    throw new Error("Invalid response from FitVerse API.");
  }
}


// ==========================================
// GET FITNESS PROFILE
// ==========================================

export async function fetchFitnessProfile() {

  return await requestFitnessProfile("GET");
}


// ==========================================
// SAVE FITNESS PROFILE
// ==========================================

export async function saveFitnessProfile(data) {

  return await requestFitnessProfile("PUT", data);
}


// ==========================================
// WORKOUT SESSION REQUEST — NEW
// ==========================================

async function requestWorkoutSession(
  method,
  payload = null,
  limit = 20,
  offset = 0
) {

  if (!API_BASE_URL) {
    throw new Error(
      "Backend API URL is not configured."
    );
  }

  const token = await getAccessToken();

  if (!token) {
    throw new Error("Please log in again.");
  }

  let url =
    `${API_BASE_URL.replace(/\/+$/, "")}/api/v1/workout-sessions`;

  if (method === "GET") {

    url += `?limit=${limit}&offset=${offset}`;
  }

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  if (method === "POST") {

    headers["Content-Type"] = "application/json";
  }

  const options = {
    method: method,
    headers: headers,
    cache: "no-store",
  };

  if (method === "POST") {

    options.body = JSON.stringify(payload);
  }

  let response;

  try {

    response = await fetch(url, options);

  } catch {

    if (method === "POST") {

      throw new Error(
        "Could not confirm workout was saved. Check your workout history before retrying."
      );
    }

    throw new Error(
      "Cannot connect to FitOrbit API. Check your backend."
    );
  }

  if (response.status === 401) {

    throw new Error(
      "Your session is invalid. Please sign in again."
    );
  }

  if (response.status === 403) {

    throw new Error(
      "You do not have permission to access this workout."
    );
  }

  if (response.status === 422) {

    throw new Error(
      "Please check your workout information."
    );
  }

  if (!response.ok) {

    if (method === "POST" && response.status >= 500) {

      throw new Error(
        "Could not confirm workout was saved. Check your workout history before retrying."
      );
    }

    throw new Error(
      `Workout request failed (HTTP ${response.status}).`
    );
  }

  try {

    return await response.json();

  } catch {

    if (method === "POST") {

      throw new Error(
        "Could not confirm the saved workout. Check your workout history before retrying."
      );
    }

    throw new Error(
      "Invalid response from FitOrbit API."
    );
  }
}


// ==========================================
// SAVE WORKOUT SESSION — NEW
// ==========================================

export async function saveWorkoutSession(workout) {

  return await requestWorkoutSession(
    "POST",
    workout
  );
}


// ==========================================
// FETCH WORKOUT HISTORY — NEW
// ==========================================

export async function fetchWorkoutSessions(
  limit = 20,
  offset = 0
) {

  return await requestWorkoutSession(
    "GET",
    null,
    limit,
    offset
  );
}