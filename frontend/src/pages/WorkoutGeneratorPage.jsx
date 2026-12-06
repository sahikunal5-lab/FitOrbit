import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Icon } from "../components/ui/Icons";
import { fetchFitnessProfile } from "../services/authenticatedApi";
import {
  createProfileKey,
  syncWorkoutProfile,
  fetchGeneratedWorkout,
  selectWorkoutGenerator,
} from "../features/workoutGenerator/workoutGeneratorSlice";
import FitnessProfileCard from "../features/workoutGenerator/components/FitnessProfileCard";
import WorkoutPreferences from "../features/workoutGenerator/components/WorkoutPreferences";
import GeneratedWorkoutPlan from "../features/workoutGenerator/components/GeneratedWorkoutPlan";
import "../styles/workout-generator.css";

export default function WorkoutGeneratorPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const userId = user?.id ?? null;

  const cache = useSelector(selectWorkoutGenerator);

  const [result, setResult] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const profileLoading = Boolean(userId) && result?.userId !== userId;
  const fitnessProfile = result?.userId === userId ? result?.profile : null;
  const profileError = result?.userId === userId ? result?.error : null;

  useEffect(() => {
    if (!userId) {
      return;
    }
    let active = true;
    async function loadProfile() {
      try {
        const profile = await fetchFitnessProfile();
        if (!active) {
          return;
        }
        dispatch(syncWorkoutProfile({ userId, profile }));
        setResult({ userId, profile, error: null });
      } catch (error) {
        if (!active) {
          return;
        }
        setResult({
          userId,
          profile: null,
          error: error.message || "Unable to retrieve fitness profile.",
        });
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, [dispatch, userId, retryCount]);

  const profileKey = createProfileKey(fitnessProfile);
  const cacheReady = Boolean(userId) && Boolean(profileKey) &&
    cache.userId === userId && cache.profileKey === profileKey;

  const generatedPlan = cacheReady ? cache.generatedPlan : null;
  const cachedPreferences = cacheReady ? cache.preferences : null;
  const generating = cacheReady && cache.status === "loading";
  const generationError = cacheReady ? cache.error : null;
  const isAdult = Boolean(fitnessProfile) && fitnessProfile.age >= 18;

  function retryProfile() {
    setResult(null);
    setRetryCount((previous) => previous + 1);
  }

  function handleGenerate(preferences) {
    if (!cacheReady || generating || !isAdult) {
      return;
    }
    dispatch(fetchGeneratedWorkout({ userId, preferences, profileKey }));
  }

  return (
    <main className="fo-generator-page">
      <header className="fo-generator-header">
        <div className="fo-generator-header-icon">
          <Icon name="calendar-check" className="fo-icon--generator-heading" />
        </div>
        <div>
          <h1>AI Workout Generator</h1>
          <p>
            Build a personalized workout plan
            based on your fitness goals and lifestyle.
          </p>
        </div>
      </header>

      {!userId && (
        <section className="fo-generator-panel">
          <p>
            Please sign in to generate
            a personalized workout plan.
          </p>
          <Link to="/login" className="fo-generator-link">
            Login
          </Link>
        </section>
      )}

      {profileLoading && (
        <section className="fo-generator-status" role="status">
          <Icon name="spinner" className="fo-icon--generator-state fo-icon--generator-spinner fo-generator-spinner" />
          <h3>Loading Your Fitness Profile</h3>
          <p>Retrieving your saved fitness preferences.</p>
        </section>
      )}

      {!profileLoading && profileError && (
        <section className="fo-generator-status" role="alert">
          <Icon name="warning" className="fo-icon--generator-state" />
          <h3>Unable to Load Profile</h3>
          <p>{profileError}</p>
          <button className="fo-generator-retry" onClick={retryProfile}>
            Try Again
          </button>
        </section>
      )}

      {userId && !profileLoading && !profileError && !fitnessProfile && (
        <section className="fo-generator-status">
          <Icon name="warning" className="fo-icon--generator-state" />
          <h3>Complete Your Fitness Profile</h3>
          <p>
            Add your age, height, weight and
            fitness preferences before generating
            a workout plan.
          </p>
          <Link to="/" className="fo-generator-link">
            Go to Home
          </Link>
        </section>
      )}

      {!profileLoading && !profileError && fitnessProfile && (
        <>
          <FitnessProfileCard profile={fitnessProfile} />

          {!isAdult && (
            <div className="fo-generator-warning">
              <Icon name="warning" className="fo-icon--generator-inline" />
              <p>
                AI workout generation is currently
                available only for users aged 18
                years and above.
              </p>
            </div>
          )}

          {!cacheReady && (
            <div className="fo-generator-warning">
              <Icon name="warning" className="fo-icon--generator-inline" />
              <p>
                Workout session could not be
                synchronized. Reload your profile
                or sign in again.
              </p>
            </div>
          )}

          <WorkoutPreferences
            key={`${userId}:${profileKey}`}
            initialPreferences={cachedPreferences}
            onGenerate={handleGenerate}
            loading={generating}
            hasPlan={Boolean(generatedPlan)}
            disabled={!cacheReady || !isAdult}
          />

          {generationError && (
            <section className="fo-generator-warning" role="alert">
              <Icon name="warning" className="fo-icon--generator-inline" />
              <p>{generationError}</p>
            </section>
          )}

          {generatedPlan && (
            <GeneratedWorkoutPlan plan={generatedPlan} />
          )}
        </>
      )}
    </main>
  );
}
