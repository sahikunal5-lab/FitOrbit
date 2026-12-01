import { useEffect, useState } from "react";

import {
  Flame,
  Trophy,
  CalendarCheck,
  Medal,
  Dumbbell,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";

import {
  fetchWorkoutAchievements,
} from "../../../services/authenticatedApi";

import "../../../styles/workout-achievements.css";


// ==========================================
// SUPPORTED EXERCISES
// ==========================================

const exercises = [
  {
    id: "biceps_curl",
    name: "Biceps Curl",
  },
  {
    id: "squat",
    name: "Squat",
  },
  {
    id: "pushup",
    name: "Push-up",
  },
  {
    id: "shoulder_press",
    name: "Shoulder Press",
  },
];


// ==========================================
// FORMAT DATE
// ==========================================

function formatDate(value) {

  if (!value) {
    return "";
  }

  return new Date(
    `${value}T00:00:00Z`
  ).toLocaleDateString("en-IN", {

    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",

  });
}


// ==========================================
// FORMAT DAYS
// ==========================================

function formatDays(days) {

  return `${days} ${days === 1 ? "day" : "days"}`;
}


// ==========================================
// REUSABLE ACHIEVEMENT CARD
// ==========================================

function AchievementCard({
  icon: Icon,
  label,
  value,
  description,
  theme,
}) {

  return (

    <div className="fo-achievement-card">

      <div
        className={`fo-achievement-icon ${theme}`}
      >

        <Icon size={25} />

      </div>

      <span>{label}</span>

      <strong>{value}</strong>

      <small>{description}</small>

    </div>

  );
}


// ==========================================
// WORKOUT ACHIEVEMENTS COMPONENT
// ==========================================

export default function WorkoutAchievements({
  timezone = "UTC",
}) {

  const [result, setResult] = useState(null);

  const [retryCount, setRetryCount] = useState(0);

  const loading = result === null;

  const data = result?.data;

  const error = result?.error;


  // ==========================================
  // FETCH ACHIEVEMENTS
  // ==========================================

  useEffect(() => {

    const controller = new AbortController();

    async function loadAchievements() {

      try {

        const response =
          await fetchWorkoutAchievements(
            timezone,
            controller.signal
          );

        if (!controller.signal.aborted) {

          setResult({
            data: response,
            error: "",
          });
        }

      } catch (err) {

        if (!controller.signal.aborted) {

          setResult({
            data: null,
            error:
              err.message ||
              "Failed to load workout achievements.",
          });
        }
      }
    }

    loadAchievements();

    return () => {

      controller.abort();
    };

  }, [timezone, retryCount]);


  // ==========================================
  // RETRY REQUEST
  // ==========================================

  function retryAchievements() {

    setResult(null);

    setRetryCount(previous => previous + 1);
  }


  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (

    <section className="fo-achievements-panel">

      {/* =====================================
          SECTION HEADER
      ===================================== */}

      <div className="fo-achievements-header">

        <div className="fo-achievements-heading">

          <div className="fo-achievements-heading-icon">

            <Trophy size={27} />

          </div>

          <div>

            <h2>Fitness Achievements</h2>

            <p>
              Celebrate your consistency and progress.
            </p>

          </div>

        </div>

        <span className="fo-achievements-period">

          All Time

        </span>

      </div>


      {/* =====================================
          LOADING STATE
      ===================================== */}

      {loading && (

        <div
          className="fo-achievements-state"
          role="status"
        >

          <LoaderCircle
            size={32}
            className="fo-analytics-spinner"
          />

          <h3>Loading Achievements</h3>

          <p>Retrieving your fitness records...</p>

        </div>

      )}


      {/* =====================================
          ERROR STATE
      ===================================== */}

      {!loading && error && (

        <div
          className="fo-achievements-state error"
          role="alert"
        >

          <TriangleAlert size={34} />

          <h3>Unable to Load Achievements</h3>

          <p>{error}</p>

          <button
            type="button"
            className="fo-analytics-retry"
            onClick={retryAchievements}
          >
            Try Again
          </button>

        </div>

      )}


      {/* =====================================
          ACHIEVEMENT DATA
      ===================================== */}

      {!loading && !error && data && (

        <>

          {/* Achievement Statistics */}

          <div className="fo-achievements-grid">

            <AchievementCard

              icon={Flame}

              label="Current Streak"

              value={formatDays(data.current_streak)}

              description="Consecutive active days"

              theme="streak"

            />


            <AchievementCard

              icon={Trophy}

              label="Longest Streak"

              value={formatDays(data.longest_streak)}

              description="Your best workout streak"

              theme="trophy"

            />


            <AchievementCard

              icon={CalendarCheck}

              label="Total Active Days"

              value={
                data.total_active_days.toLocaleString("en-IN")
              }

              description="Days with qualifying workouts"

              theme="calendar"

            />


            <AchievementCard

              icon={Medal}

              label="Exercises Performed"

              value={
                `${data.exercises_completed} / ${exercises.length}`
              }

              description="Distinct exercises tracked"

              theme="medal"

            />

          </div>


          {/* =====================================
              LAST WORKOUT DATE
          ===================================== */}

          <div className="fo-achievements-last-workout">

            <CalendarCheck size={18} />

            <span>

              {data.last_workout_date

                ? `Last active workout: ${formatDate(data.last_workout_date)}`

                : "Complete a live workout to begin your fitness journey."}

            </span>

          </div>


          {/* =====================================
              PERSONAL RECORDS
          ===================================== */}

          <div className="fo-records-panel">

            <div className="fo-records-header">

              <Trophy size={23} />

              <div>

                <h3>Personal Records</h3>

                <p>
                  Your highest repetitions in a single live session.
                </p>

              </div>

            </div>


            {/* Display every supported exercise */}

            <div className="fo-records-list">

              {exercises.map(exercise => {

                const record = data.personal_records.find(

                  item => item.exercise_id === exercise.id

                );

                return (

                  <div

                    className={`fo-record-item ${
                      record ? "achieved" : ""
                    }`}

                    key={exercise.id}

                  >

                    <div className="fo-record-icon">

                      {record
                        ? <Medal size={23} />
                        : <Dumbbell size={23} />}

                    </div>


                    <div className="fo-record-copy">

                      <h4>{exercise.name}</h4>

                      <p>

                        {record

                          ? `Achieved on ${formatDate(record.achieved_on)}`

                          : "No personal record yet"}

                      </p>

                    </div>


                    <div className="fo-record-value">

                      <strong>

                        {record
                          ? record.best_reps
                          : "—"}

                      </strong>

                      {record && (
                        <small>reps</small>
                      )}

                    </div>

                  </div>

                );
              })}

            </div>

          </div>


          {/* Achievement Calculation Note */}

          <p className="fo-achievements-note">

            Achievements are calculated from all-time live
            workouts with at least one completed repetition.
            Rest days are also an important part of fitness.

          </p>

        </>

      )}

    </section>

  );
}