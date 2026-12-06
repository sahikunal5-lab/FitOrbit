import { useEffect, useState } from "react";

import { Icon } from "../../../components/ui/Icons";

import { fetchWorkoutSessions } from "../../../services/authenticatedApi";

import "../../../styles/workout-history.css";



const PAGE_SIZE = 10;

const exerciseNames = {
  biceps_curl: "Biceps Curl",
  squat: "Squat",
  pushup: "Push-up",
  shoulder_press: "Shoulder Press",
};



function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return (
    String(minutes).padStart(2, "0") + ":" +
    String(seconds).padStart(2, "0")
  );
}


function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}



export default function WorkoutHistory() {
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState(null);

  const loading = result?.page !== page;
  const workouts = loading ? [] : result.workouts;
  const hasNext = loading ? false : result.hasNext;
  const error = loading ? "" : result.error;



  useEffect(() => {
    let active = true;

    async function loadHistory() {
      try {
        const offset = (page - 1) * PAGE_SIZE;

        // Request one extra record to check whether another page exists.
        const response = await fetchWorkoutSessions(PAGE_SIZE + 1, offset);

        if (!Array.isArray(response)) {
          throw new Error("Invalid workout history response.");
        }

        if (active) {
          setResult({
            page: page,
            workouts: response.slice(0, PAGE_SIZE),
            hasNext: response.length > PAGE_SIZE,
            error: "",
          });
        }
      } catch (err) {
        if (active) {
          setResult({
            page: page,
            workouts: [],
            hasNext: false,
            error: err.message || "Failed to load workout history.",
          });
        }
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [page, retryCount]);



  function nextPage() {
    if (loading || !hasNext) {
      return;
    }
    setResult(null);
    setPage(previous => previous + 1);
  }

  function previousPage() {
    if (loading || page === 1) {
      return;
    }
    setResult(null);
    setPage(previous => previous - 1);
  }

  function retryHistory() {
    setResult(null);
    setRetryCount(previous => previous + 1);
  }

  

  return (
    <section className="fo-history-panel">
      <div className="fo-history-header">
        <div className="fo-history-heading">
          <div className="fo-history-heading-icon">
            <Icon name="history" className="fo-icon--workout-heading" />
          </div>
          <div>
            <h2>Workout History</h2>
            <p>
              All saved sessions, newest first.
              Independent of the analytics filters above.
            </p>
          </div>
        </div>
        <span className="fo-history-page-label">Page {page}</span>
      </div>

      {loading && (
        <div className="fo-history-state" role="status">
          <Icon name="spinner" size={32} className="fo-history-spinner fo-icon--workout-spinner" />
          <h3>Loading Workout History</h3>
          <p>Retrieving your saved sessions...</p>
        </div>
      )}

      {!loading && error && (
        <div className="fo-history-state error" role="alert">
          <Icon name="warning" className="fo-icon--workout-state" />
          <h3>Unable to Load Workout History</h3>
          <p>{error}</p>
          <button type="button" className="fo-history-button" onClick={retryHistory}>
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && workouts.length === 0 && (
        <div className="fo-history-state">
          <Icon name="clipboard-list" className="fo-icon--workout-state" />
          <h3>No Workouts Found</h3>
          <p>
            {page === 1
              ? "Complete and save a workout to see it here."
              : "No sessions found on this page. Return to the previous page."}
          </p>
        </div>
      )}

      {!loading && !error && workouts.length > 0 && (
        <div
          className="fo-history-table-wrapper"
          tabIndex={0}
          role="region"
          aria-label="Saved workout sessions"
        >
          <table className="fo-history-table">
            <thead>
              <tr>
                <th scope="col">Exercise</th>
                <th scope="col">Date & Time</th>
                <th scope="col">Mode</th>
                <th scope="col">Sets × Reps</th>
                <th scope="col">Completed</th>
                <th scope="col">Duration</th>
                <th scope="col">Progress</th>
              </tr>
            </thead>
            <tbody>
              {workouts.map(workout => {
                const targetReps = workout.target_sets * workout.target_reps_per_set;
                const completion = targetReps > 0
                  ? Math.min(100, Math.round(workout.completed_reps / targetReps * 100))
                  : 0;

                return (
                  <tr key={workout.id}>
                    <td>
                      <div className="fo-history-exercise">
                        <div className="fo-history-exercise-icon">
                          <Icon name="dumbbell" className="fo-icon--workout-detail" />
                        </div>
                        <strong>{exerciseNames[workout.exercise_id] ?? workout.exercise_id}</strong>
                      </div>
                    </td>
                    <td>
                      <div className="fo-history-date">
                        <strong>{formatDate(workout.started_at)}</strong>
                        <small>{formatTime(workout.started_at)}</small>
                      </div>
                    </td>
                    <td>
                      <span className="fo-history-mode">
                        <Icon
                          name={workout.source_mode === "live" ? "video" : "file-video"}
                          className="fo-icon--workout-inline"
                        />
                        {workout.source_mode === "live" ? "Live Camera" : "Video Analysis"}
                      </span>
                    </td>
                    <td>{workout.target_sets}{" × "}{workout.target_reps_per_set}</td>
                    <td>
                      <strong>{workout.completed_reps}</strong>
                      <span className="fo-history-muted">{" / "}{targetReps}</span>
                    </td>
                    <td className="fo-history-duration">{formatDuration(workout.duration_seconds)}</td>
                    <td>
                      <div className="fo-history-progress">
                        <strong>{completion}%</strong>
                        <progress max={100} value={completion} aria-label={`${completion}% target completed`} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="fo-history-pagination">
        <span className="fo-history-record-count">
          {!loading && !error && (
            workouts.length > 0
              ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + workouts.length} sessions`
              : "No sessions on this page"
          )}
        </span>
        <div className="fo-history-pagination-buttons">
          <button type="button" className="fo-history-button" onClick={previousPage} disabled={loading || page === 1}>
            <Icon name="chevron-left" className="fo-icon--workout-nav" />
            Previous
          </button>
          <span aria-current="page">{page}</span>
          <button type="button" className="fo-history-button" onClick={nextPage} disabled={loading || !hasNext}>
            Next
            <Icon name="chevron-right" className="fo-icon--workout-nav" />
          </button>
        </div>
      </div>
    </section>
  );
}
