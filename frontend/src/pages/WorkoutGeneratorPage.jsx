import { useEffect, useState } from "react";

import { useDispatch, useSelector } from "react-redux";

import { Link } from "react-router-dom";

import {
  CalendarCheck,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";

import {
  fetchFitnessProfile,
} from "../services/authenticatedApi";

import {

  createProfileKey,

  syncWorkoutProfile,

  fetchGeneratedWorkout,

  selectWorkoutGenerator,

} from "../features/workoutGenerator/workoutGeneratorSlice";

import FitnessProfileCard from
  "../features/workoutGenerator/components/FitnessProfileCard";

import WorkoutPreferences from
  "../features/workoutGenerator/components/WorkoutPreferences";

import GeneratedWorkoutPlan from
  "../features/workoutGenerator/components/GeneratedWorkoutPlan";

import "../styles/workout-generator.css";


// ==========================================
// WORKOUT GENERATOR PAGE
// ==========================================

export default function WorkoutGeneratorPage() {

  const dispatch = useDispatch();

  const user = useSelector(
    (state) => state.auth.user
  );

  const userId = user?.id ?? null;


  // ========================================
  // REDUX CACHE
  // ========================================

  const cache = useSelector(
    selectWorkoutGenerator
  );


  // ========================================
  // FITNESS PROFILE STATE
  // ========================================

  const [result, setResult] = useState(null);

  const [retryCount, setRetryCount] = useState(0);

  const profileLoading =

    Boolean(userId) &&

    result?.userId !== userId;

  const fitnessProfile =

    result?.userId === userId
      ? result?.profile
      : null;

  const profileError =

    result?.userId === userId
      ? result?.error
      : null;


  // ========================================
  // FETCH SAVED FITNESS PROFILE
  // ========================================

  useEffect(() => {

    if (!userId) {
      return;
    }

    let active = true;


    async function loadProfile() {

      try {

        const profile =
          await fetchFitnessProfile();

        if (!active) {
          return;
        }


        // Synchronize Redux cache with
        // the latest fitness profile.

        dispatch(
          syncWorkoutProfile({

            userId,

            profile,
          })
        );


        setResult({

          userId,

          profile,

          error: null,
        });

      } catch (error) {

        if (!active) {
          return;
        }

        setResult({

          userId,

          profile: null,

          error:
            error.message ||
            "Unable to retrieve fitness profile.",
        });
      }
    }


    loadProfile();


    // Ignore responses after navigation
    // or authenticated user changes.

    return () => {

      active = false;
    };

  }, [dispatch, userId, retryCount]);


  // ========================================
  // CHECK CACHE OWNERSHIP
  // ========================================

  const profileKey =
    createProfileKey(fitnessProfile);

  const cacheReady =

    Boolean(userId) &&

    Boolean(profileKey) &&

    cache.userId === userId &&

    cache.profileKey === profileKey;


  // Only use data belonging to the
  // current user and fitness profile.

  const generatedPlan = cacheReady
    ? cache.generatedPlan
    : null;

  const cachedPreferences = cacheReady
    ? cache.preferences
    : null;

  const generating =
    cacheReady && cache.status === "loading";

  const generationError = cacheReady
    ? cache.error
    : null;

  const isAdult =
    Boolean(fitnessProfile) &&
    fitnessProfile.age >= 18;


  // ========================================
  // RETRY PROFILE REQUEST
  // ========================================

  function retryProfile() {

    setResult(null);

    setRetryCount(
      (previous) => previous + 1
    );
  }


  // ========================================
  // GENERATE WORKOUT PLAN
  // ========================================

  function handleGenerate(preferences) {

    if (
      !cacheReady ||
      generating ||
      !isAdult
    ) {
      return;
    }

    dispatch(
      fetchGeneratedWorkout({

        userId,

        preferences,

        profileKey,
      })
    );
  }


  // ========================================
  // PAGE UI
  // ========================================

  return (

    <main className="fo-generator-page">

      {/* PAGE HEADER */}

      <header className="fo-generator-header">

        <div className="fo-generator-header-icon">

          <CalendarCheck size={30} />

        </div>

        <div>

          <h1>AI Workout Generator</h1>

          <p>

            Build a personalized workout plan
            based on your fitness goals and lifestyle.

          </p>

        </div>

      </header>


      {/* AUTHENTICATION STATE */}

      {!userId && (

        <section className="fo-generator-panel">

          <p>

            Please sign in to generate
            a personalized workout plan.

          </p>

          <Link
            to="/login"
            className="fo-generator-link"
          >

            Login

          </Link>

        </section>
      )}


      {/* PROFILE LOADING */}

      {profileLoading && (

        <section
          className="fo-generator-status"
          role="status"
        >

          <LoaderCircle
            className="fo-generator-spinner"
            size={30}
          />

          <h3>Loading Your Fitness Profile</h3>

          <p>

            Retrieving your saved fitness preferences.

          </p>

        </section>
      )}


      {/* PROFILE API ERROR */}

      {!profileLoading && profileError && (

        <section
          className="fo-generator-status"
          role="alert"
        >

          <TriangleAlert size={30} />

          <h3>Unable to Load Profile</h3>

          <p>{profileError}</p>

          <button
            className="fo-generator-retry"
            onClick={retryProfile}
          >

            Try Again

          </button>

        </section>
      )}


      {/* MISSING FITNESS PROFILE */}

      {userId &&
        !profileLoading &&
        !profileError &&
        !fitnessProfile && (

          <section className="fo-generator-status">

            <TriangleAlert size={30} />

            <h3>Complete Your Fitness Profile</h3>

            <p>

              Add your age, height, weight and
              fitness preferences before generating
              a workout plan.

            </p>

            <Link
              to="/"
              className="fo-generator-link"
            >

              Go to Home

            </Link>

          </section>
        )}


      {/* MAIN GENERATOR CONTENT */}

      {!profileLoading &&
        !profileError &&
        fitnessProfile && (

          <>

            <FitnessProfileCard
              profile={fitnessProfile}
            />


            {/* AGE RESTRICTION */}

            {!isAdult && (

              <div className="fo-generator-warning">

                <TriangleAlert size={20} />

                <p>

                  AI workout generation is currently
                  available only for users aged 18
                  years and above.

                </p>

              </div>
            )}


            {/* CACHE CONFIGURATION CHECK */}

            {!cacheReady && (

              <div className="fo-generator-warning">

                <TriangleAlert size={20} />

                <p>

                  Workout session could not be
                  synchronized. Reload your profile
                  or sign in again.

                </p>

              </div>
            )}


            {/* WORKOUT PREFERENCES */}

            <WorkoutPreferences

              key={`${userId}:${profileKey}`}

              initialPreferences={
                cachedPreferences
              }

              onGenerate={handleGenerate}

              loading={generating}

              hasPlan={Boolean(generatedPlan)}

              disabled={!cacheReady || !isAdult}

            />


            {/* GENERATION ERROR */}

            {generationError && (

              <section
                className="fo-generator-warning"
                role="alert"
              >

                <TriangleAlert size={22} />

                <p>{generationError}</p>

              </section>
            )}


            {/* COMPLETE GENERATED WORKOUT PLAN */}

            {generatedPlan && (

              <GeneratedWorkoutPlan plan={generatedPlan} />

            )}

          </>
        )}

    </main>
  );
}
