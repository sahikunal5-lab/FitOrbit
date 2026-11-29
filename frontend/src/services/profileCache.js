
import {
  fetchMyProfile,
  fetchFitnessProfile,
  saveFitnessProfile,
} from "./authenticatedApi";



// ==========================================
// CACHE CONFIGURATION
// ==========================================

const CACHE_DURATION = 5 * 60 * 1000;

const accountCache = new Map();
const fitnessCache = new Map();

const accountRequests = new Map();
const fitnessRequests = new Map();

let cacheVersion = 0;


// ==========================================
// SHARED CACHE HELPER
// ==========================================

function getCachedData(
  userId,
  cache,
  pendingRequests,
  fetcher,
  identityField
) {

  if (!userId) {
    return Promise.reject(
      new Error("Please log in first.")
    );
  }


  // 1. Return fresh cached data

  const entry = cache.get(userId);

  if (entry && entry.expiresAt > Date.now()) {
    return Promise.resolve(entry.data);
  }


  // 2. Reuse an existing pending request

  if (pendingRequests.has(userId)) {
    return pendingRequests.get(userId);
  }


  // 3. Store current cache version

  const version = cacheVersion;


  // 4. Fetch fresh data

  const request = (async () => {

    const data = await fetcher();


    // Prevent cross-user data exposure

    if (
      data &&
      String(data[identityField]) !== String(userId)
    ) {
      throw new Error("Profile identity mismatch.");
    }


    // Reject results from an old session

    if (version !== cacheVersion) {
      throw new Error(
        "Session changed. Please try again."
      );
    }


    // Prevent old GET requests from
    // overwriting newly saved preferences

    if (pendingRequests.get(userId) !== request) {

      const latest = cache.get(userId);

      if (latest) {
        return latest.data;
      }

      throw new Error(
        "Profile request superseded."
      );
    }


    // Store fresh data

    cache.set(userId, {
      data,
      expiresAt: Date.now() + CACHE_DURATION,
    });

    return data;

  })();


  // 5. Register pending request

  pendingRequests.set(userId, request);


  // 6. Cleanup completed request

  request.finally(() => {

    if (pendingRequests.get(userId) === request) {
      pendingRequests.delete(userId);
    }

  }).catch(() => {});

  return request;
}


// ==========================================
// ACCOUNT PROFILE CACHE
// ==========================================

export function getCachedAccountProfile(userId) {

  return getCachedData(
    userId,
    accountCache,
    accountRequests,
    fetchMyProfile,
    "id"
  );

}


// ==========================================
// FITNESS PREFERENCES CACHE
// ==========================================

export function getCachedFitnessProfile(userId) {

  return getCachedData(
    userId,
    fitnessCache,
    fitnessRequests,
    fetchFitnessProfile,
    "user_id"
  );

}


// ==========================================
// SAVE FITNESS PREFERENCES
// ==========================================

export async function saveCachedFitnessProfile(
  userId,
  payload
) {

  if (!userId) {
    throw new Error("Please log in first.");
  }

  const version = cacheVersion;


  // Save updated preferences to backend

  const saved = await saveFitnessProfile(payload);


  // Validate profile ownership

  if (String(saved?.user_id) !== String(userId)) {
    throw new Error("Profile identity mismatch.");
  }


  // Reject results from an old session

  if (version !== cacheVersion) {
    throw new Error(
      "Session changed. Please try again."
    );
  }


  // Invalidate any older pending GET request

  fitnessRequests.delete(userId);


  // Update cache with latest saved data

  fitnessCache.set(userId, {
    data: saved,
    expiresAt: Date.now() + CACHE_DURATION,
  });

  return saved;
}


// ==========================================
// CLEAR PROFILE CACHES
// ==========================================

export function clearProfileCaches() {

  cacheVersion += 1;

  accountCache.clear();
  fitnessCache.clear();

  accountRequests.clear();
  fitnessRequests.clear();

}
