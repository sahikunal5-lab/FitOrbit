import { getAccessToken } from "../features/auth/authService";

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

async function requestFitnessProfile(
  method,
  payload = null
) {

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


  // First-time users have no fitness profile.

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
// WORKOUT SESSION REQUEST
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
// SAVE WORKOUT SESSION
// ==========================================

export async function saveWorkoutSession(workout) {

  return await requestWorkoutSession(
    "POST",
    workout
  );
}


// ==========================================
// FETCH WORKOUT HISTORY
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


// ==========================================
// FETCH WORKOUT ANALYTICS — NEW
// ==========================================

export async function fetchWorkoutAnalytics(
  period = "week",
  sourceMode = "live",
  exerciseId = "",
  timezone = "UTC",
  signal
) {

  // 1. Verify backend URL.

  if (!API_BASE_URL) {

    throw new Error(
      "Backend API URL is not configured."
    );
  }


  // 2. Get current Supabase access token.

  const token = await getAccessToken();

  if (!token) {

    throw new Error(
      "Please log in again."
    );
  }


  // 3. Prepare query parameters.

  const params = new URLSearchParams();

  params.set("period", period);

  params.set("source_mode", sourceMode);

  params.set("timezone", timezone);

  if (exerciseId) {

    params.set("exercise_id", exerciseId);
  }


  // 4. Prepare API endpoint URL.

  const url =
    `${API_BASE_URL.replace(/\/+$/, "")}/api/v1/workout-analytics?${params.toString()}`;


  // 5. Send authenticated GET request.

  let response;

  try {

    response = await fetch(url, {

      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`,
      },

      cache: "no-store",

      signal: signal,
    });

  } catch (err) {

    // Do not display errors for cancelled requests.

    if (signal?.aborted) {
      throw err;
    }

    throw new Error(
      "Cannot connect to FitOrbit API. Check your backend."
    );
  }


  // 6. Handle authentication errors.

  if (response.status === 401) {

    throw new Error(
      "Your session has expired. Please sign in again."
    );
  }


  // 7. Handle permission errors.

  if (response.status === 403) {

    throw new Error(
      "You do not have access to these analytics."
    );
  }


  // 8. Handle validation errors.

  if (response.status === 422) {

    throw new Error(
      "Invalid workout analytics filters."
    );
  }


  // 9. Handle other backend errors.

  if (!response.ok) {

    throw new Error(
      `Analytics request failed (HTTP ${response.status}).`
    );
  }


  // 10. Return analytics response.

  return await response.json();
}


// ==========================================
// FETCH WORKOUT ACHIEVEMENTS
// ==========================================

export async function fetchWorkoutAchievements(
  timezone = "UTC",
  signal
) {

  // Verify backend configuration.

  if (!API_BASE_URL) {
    throw new Error(
      "Backend API URL is not configured."
    );
  }

  // Get Supabase access token.

  const token = await getAccessToken();

  if (!token) {
    throw new Error(
      "Please log in again."
    );
  }

  // Prepare query parameters.

  const params = new URLSearchParams();

  params.set("timezone", timezone);

  const url =
    `${API_BASE_URL.replace(/\/+$/, "")}/api/v1/workout-achievements?${params.toString()}`;

  // Send authenticated request.

  let response;

  try {

    response = await fetch(url, {

      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`,
      },

      cache: "no-store",

      signal: signal,

    });

  } catch (err) {

    if (signal?.aborted) {
      throw err;
    }

    throw new Error(
      "Cannot connect to FitOrbit API. Check your backend."
    );
  }

  // Authentication error.

  if (response.status === 401) {
    throw new Error(
      "Your session has expired. Please sign in again."
    );
  }

  // Permission error.

  if (response.status === 403) {
    throw new Error(
      "You do not have access to these achievements."
    );
  }

  // Validation error.

  if (response.status === 422) {
    throw new Error(
      "Invalid timezone."
    );
  }

  // Other backend errors.

  if (!response.ok) {
    throw new Error(
      `Achievements request failed (HTTP ${response.status}).`
    );
  }

  // Return achievements.

  return await response.json();
}


// ==========================================
// GENERATE AI WORKOUT PLAN
// ==========================================

export async function generateWorkoutPlan(
    preferences,
    signal,
    isCurrentRequest
) {

    if (!API_BASE_URL) {
        throw new Error("API URL is not configured.");
    }

    const token = await getAccessToken();

    if (!token) {
        throw new Error("Please login again.");
    }

    // Do not send a request if the user has
    // logged out or the cache was invalidated.

    if (signal.aborted || !isCurrentRequest()) {
        throw new Error("Workout request cancelled.");
    }

    const url = (
        `${API_BASE_URL}/api/v1/workout-generator/generate`
    );

    let response;

    try {

        response = await fetch(url, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },

            body: JSON.stringify(preferences),

            cache: "no-store",

            signal,
        });

    } catch (error) {

        if (signal.aborted) {
            throw error;
        }

        throw new Error(
            "Unable to connect to the backend."
        );
    }


    // ======================================
    // HANDLE API ERRORS
    // ======================================

    if (response.status === 401) {

        throw new Error(
            "Your session has expired. Please login again."
        );
    }

    if (response.status === 403) {

        throw new Error(
            "You are not authorized to perform this action."
        );
    }

    if (response.status === 404) {

        throw new Error(
            "Please complete your fitness profile first."
        );
    }

    if (response.status === 429) {

        throw new Error(
            "Too many requests. Please try again later."
        );
    }

    if (!response.ok) {

        const data = await response.json().catch(
            () => null
        );

        if (typeof data?.detail === "string") {

            throw new Error(data.detail);
        }

        if (response.status === 422) {

            throw new Error(
                "Please check your workout preferences."
            );
        }

        throw new Error(
            "Unable to generate workout plan."
        );
    }


    // ======================================
    // RETURN VALIDATED BACKEND RESPONSE
    // ======================================

    return await response.json();
}


export async function analyzeNutrition(
    image,
    weightGrams,
    signal,
    isCurrentRequest
) {

    // ======================================
    // 1. VALIDATE API CONFIGURATION
    // ======================================

    if (!API_BASE_URL) {

        throw new Error(
            "API base URL is not configured."
        );

    }


    // ======================================
    // 2. VALIDATE IMAGE
    // ======================================

    if (!(image instanceof File) || image.size === 0) {

        throw new Error(
            "Please upload a valid food image."
        );

    }

    if (image.size > 3 * 1024 * 1024) {

        throw new Error(
            "Image size must not exceed 3 MB."
        );

    }


    // ======================================
    // 3. VALIDATE FOOD WEIGHT
    // ======================================

    if (
        !Number.isInteger(weightGrams) ||
        weightGrams < 1 ||
        weightGrams > 5000
    ) {

        throw new Error(
            "Enter a weight between 1 and 5000 grams."
        );

    }


    // ======================================
    // 4. GET SUPABASE ACCESS TOKEN
    // ======================================

    const token = await getAccessToken();

    if (!token) {

        throw new Error(
            "Please log in to analyze food nutrition."
        );

    }


    // ======================================
    // 5. CHECK REQUEST STATUS
    // ======================================

    if (signal.aborted || !isCurrentRequest()) {

        throw new Error(
            "Nutrition request cancelled."
        );

    }


    // ======================================
    // 6. PREPARE FORM DATA
    // ======================================

    const formData = new FormData();

    formData.append("image", image);

    formData.append(
        "weight_grams",
        String(weightGrams)
    );


    // ======================================
    // 7. SEND API REQUEST
    // ======================================

    let response;

    try {

        response = await fetch(
            `${API_BASE_URL}/api/v1/nutrition-scanner/analyze`,
            {
                method: "POST",

                headers: {
                    Authorization: `Bearer ${token}`,
                },

                body: formData,

                cache: "no-store",

                signal,
            }
        );

    } catch (error) {

        if (
            signal.aborted ||
            error.name === "AbortError"
        ) {

            throw new Error(
                "Nutrition request cancelled."
            );

        }

        throw new Error(
            "Unable to connect to the server."
        );

    }


    // ======================================
    // 8. HANDLE AUTHENTICATION ERRORS
    // ======================================

    if (response.status === 401) {

        throw new Error(
            "Your session has expired. Please log in again."
        );

    }

    if (response.status === 403) {

        throw new Error(
            "You are not authorized to analyze nutrition."
        );

    }


    // ======================================
    // 9. HANDLE IMAGE SIZE ERROR
    // ======================================

    if (response.status === 413) {

        throw new Error(
            "Image size must not exceed 3 MB."
        );

    }


    // ======================================
    // 10. HANDLE RATE LIMIT
    // ======================================

    if (response.status === 429) {

        throw new Error(
            "Too many requests. Please try again later."
        );

    }


    // ======================================
    // 11. HANDLE OTHER API ERRORS
    // ======================================

    if (!response.ok) {

        const errorData = await response
            .json()
            .catch(() => null);

        if (typeof errorData?.detail === "string") {

            throw new Error(errorData.detail);

        }

        if (response.status === 422) {

            throw new Error(
                "Please check the uploaded image and food weight."
            );

        }

        throw new Error(
            "Unable to analyze nutrition. Please try again."
        );

    }


    // ======================================
    // 12. CHECK REQUEST IS STILL VALID
    // ======================================

    if (signal.aborted || !isCurrentRequest()) {

        throw new Error(
            "Nutrition request cancelled."
        );

    }


    // ======================================
    // 13. RETURN NUTRITION RESPONSE
    // ======================================

    return response.json();

}
