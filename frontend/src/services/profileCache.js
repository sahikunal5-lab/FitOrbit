
import {
  fetchMyProfile,
  fetchFitnessProfile,
  saveFitnessProfile,
} from "./authenticatedApi";



const CACHE_DURATION = 5 * 60 * 1000;

const accountCache = new Map();
const fitnessCache = new Map();

const accountRequests = new Map();
const fitnessRequests = new Map();

let cacheVersion = 0;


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


  const entry = cache.get(userId);

  if (entry && entry.expiresAt > Date.now()) {
    return Promise.resolve(entry.data);
  }


  if (pendingRequests.has(userId)) {
    return pendingRequests.get(userId);
  }


  const version = cacheVersion;


  const request = (async () => {

    const data = await fetcher();


    if (
      data &&
      String(data[identityField]) !== String(userId)
    ) {
      throw new Error("Profile identity mismatch.");
    }


    if (version !== cacheVersion) {
      throw new Error(
        "Session changed. Please try again."
      );
    }


    if (pendingRequests.get(userId) !== request) {

      const latest = cache.get(userId);

      if (latest) {
        return latest.data;
      }

      throw new Error(
        "Profile request superseded."
      );
    }


    cache.set(userId, {
      data,
      expiresAt: Date.now() + CACHE_DURATION,
    });

    return data;

  })();


  pendingRequests.set(userId, request);


  request.finally(() => {

    if (pendingRequests.get(userId) === request) {
      pendingRequests.delete(userId);
    }

  }).catch(() => {});

  return request;
}


export function getCachedAccountProfile(userId) {

  return getCachedData(
    userId,
    accountCache,
    accountRequests,
    fetchMyProfile,
    "id"
  );

}


export function getCachedFitnessProfile(userId) {

  return getCachedData(
    userId,
    fitnessCache,
    fitnessRequests,
    fetchFitnessProfile,
    "user_id"
  );

}


export async function saveCachedFitnessProfile(
  userId,
  payload
) {

  if (!userId) {
    throw new Error("Please log in first.");
  }

  const version = cacheVersion;


  const saved = await saveFitnessProfile(payload);


  if (String(saved?.user_id) !== String(userId)) {
    throw new Error("Profile identity mismatch.");
  }


  if (version !== cacheVersion) {
    throw new Error(
      "Session changed. Please try again."
    );
  }


  fitnessRequests.delete(userId);


  fitnessCache.set(userId, {
    data: saved,
    expiresAt: Date.now() + CACHE_DURATION,
  });

  return saved;
}


export function clearProfileCaches() {

  cacheVersion += 1;

  accountCache.clear();
  fitnessCache.clear();

  accountRequests.clear();
  fitnessRequests.clear();

}
