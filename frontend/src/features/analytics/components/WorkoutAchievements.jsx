import { useEffect, useState } from "react";

import { Icon } from "../../../components/ui/Icons";

import {
  fetchWorkoutAchievements,
} from "../../../services/authenticatedApi";

import "../../../styles/workout-achievements.css";


const exercises = [
  { id: "biceps_curl", name: "Biceps Curl" },
  { id: "squat", name: "Squat" },
  { id: "pushup", name: "Push-up" },
  { id: "shoulder_press", name: "Shoulder Press" },
];



function formatDate(value) {
  if (!value) {
    return "";
  }

  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDays(days) {
  return `${days} ${days === 1 ? "day" : "days"}`;
}



function AchievementCard({ icon, label, value, description, theme }) {
  return (
    <div className="fo-achievement-card">
      <div className={`fo-achievement-icon ${theme}`}>
        <Icon name={icon} className="fo-icon--workout-card" />
      </div>

      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  );
}



export default function WorkoutAchievements({ timezone = "UTC" }) {
  const [result, setResult] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const loading = result === null;
  const data = result?.data;
  const error = result?.error;



  useEffect(() => {
    const controller = new AbortController();

    async function loadAchievements() {
      try {
        const response = await fetchWorkoutAchievements(timezone, controller.signal);

        if (!controller.signal.aborted) {
          setResult({ data: response, error: "" });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setResult({
            data: null,
            error: err.message || "Failed to load workout achievements.",
          });
        }
      }
    }

    loadAchievements();

    return () => {
      controller.abort();
    };
  }, [timezone, retryCount]);



  function retryAchievements() {
    setResult(null);
    setRetryCount(previous => previous + 1);
  }



  return (
    <section className="fo-achievements-panel">
      <div className="fo-achievements-header">
        <div className="fo-achievements-heading">
          <div className="fo-achievements-heading-icon">
            <Icon name="trophy" className="fo-icon--workout-heading" />
          </div>
          <div>
            <h2>Fitness Achievements</h2>
            <p>Celebrate your consistency and progress.</p>
          </div>
        </div>
        <span className="fo-achievements-period">All Time</span>
      </div>


      {loading && (
        <div className="fo-achievements-state" role="status">
          <Icon name="spinner" size={32} className="fo-analytics-spinner fo-icon--workout-spinner" />
          <h3>Loading Achievements</h3>
          <p>Retrieving your fitness records...</p>
        </div>
      )}


      {!loading && error && (
        <div className="fo-achievements-state error" role="alert">
          <Icon name="warning" className="fo-icon--workout-state" />
          <h3>Unable to Load Achievements</h3>
          <p>{error}</p>
          <button type="button" className="fo-analytics-retry" onClick={retryAchievements}>
            Try Again
          </button>
        </div>
      )}


      {!loading && !error && data && (
        <>
          <div className="fo-achievements-grid">
            <AchievementCard
              icon="flame"
              label="Current Streak"
              value={formatDays(data.current_streak)}
              description="Consecutive active days"
              theme="streak"
            />
            <AchievementCard
              icon="trophy"
              label="Longest Streak"
              value={formatDays(data.longest_streak)}
              description="Your best workout streak"
              theme="trophy"
            />
            <AchievementCard
              icon="calendar-check"
              label="Total Active Days"
              value={data.total_active_days.toLocaleString("en-IN")}
              description="Days with qualifying workouts"
              theme="calendar"
            />
            <AchievementCard
              icon="medal"
              label="Exercises Performed"
              value={`${data.exercises_completed} / ${exercises.length}`}
              description="Distinct exercises tracked"
              theme="medal"
            />
          </div>

          <div className="fo-achievements-last-workout">
            <Icon name="calendar-check" className="fo-icon--workout-inline" />
            <span>
              {data.last_workout_date
                ? `Last active workout: ${formatDate(data.last_workout_date)}`
                : "Complete a live workout to begin your fitness journey."}
            </span>
          </div>

          <div className="fo-records-panel">
            <div className="fo-records-header">
              <Icon name="trophy" className="fo-icon--workout-detail" />
              <div>
                <h3>Personal Records</h3>
                <p>Your highest repetitions in a single live session.</p>
              </div>
            </div>

            <div className="fo-records-list">
              {exercises.map(exercise => {
                const record = data.personal_records.find(
                  item => item.exercise_id === exercise.id
                );

                return (
                  <div className={`fo-record-item ${record ? "achieved" : ""}`} key={exercise.id}>
                    <div className="fo-record-icon">
                      <Icon
                        name={record ? "medal" : "dumbbell"}
                        className="fo-icon--workout-detail"
                      />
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
                      <strong>{record ? record.best_reps : "—"}</strong>
                      {record && <small>reps</small>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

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
