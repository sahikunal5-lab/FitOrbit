import { useRef, useState } from "react";

import {
  ClipboardCheck,
  Dumbbell,
  Layers,
  Timer,
  CalendarDays,
  CircleCheck,
  Save,
  ShieldCheck,
  LoaderCircle,
  X,
} from "lucide-react";

import {
  saveWorkoutSession,
} from "../../../services/authenticatedApi";

import "../../../styles/workout-summary.css";


// ==========================================
// EXERCISE NAMES
// ==========================================

const exerciseNames = {
  biceps_curl: "Biceps Curl",
  squat: "Squat",
  pushup: "Push-up",
  shoulder_press: "Shoulder Press",
};


// ==========================================
// FORMAT DURATION
// ==========================================

function formatDuration(duration) {

  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0")
  );
}


// ==========================================
// WORKOUT SUMMARY COMPONENT
// ==========================================

export default function WorkoutSummary({
  summary,
  onClose,
}) {

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const savingRef = useRef(false);


  // ==========================================
  // WORKOUT STATISTICS
  // ==========================================

  const targetReps =
    summary.target_sets *
    summary.target_reps_per_set;

  const completedReps = summary.completed_reps;

  const remainingReps = Math.max(
    0,
    targetReps - completedReps
  );

  const completedSets = Math.min(
    summary.target_sets,
    Math.floor(
      completedReps / summary.target_reps_per_set
    )
  );

  const completion = targetReps > 0
    ? Math.min(
        100,
        Math.round(completedReps / targetReps * 100)
      )
    : 0;

  const exerciseName =
    exerciseNames[summary.exercise_id] ??
    summary.exercise_id;

  const duration =
    formatDuration(summary.duration_seconds);

  const sourceMode =
    summary.source_mode === "live"
      ? "Live Camera"
      : "Uploaded Video";

  const durationLabel =
    summary.source_mode === "live"
      ? "Workout duration"
      : "Analysis duration";

  const workoutDate = new Date(
    summary.started_at
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });


  // ==========================================
  // SAVE WORKOUT TO SUPABASE
  // ==========================================

  async function handleSaveWorkout() {

    if (savingRef.current || saved) {
      return;
    }

    savingRef.current = true;

    setSaving(true);
    setError("");

    try {

      await saveWorkoutSession(summary);

      setSaved(true);

    } catch (err) {

      setError(
        err.message || "Failed to save workout."
      );

    } finally {

      savingRef.current = false;

      setSaving(false);
    }
  }


  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (

    <section className="fo-workout-summary">

      {/* Summary Header */}

      <div className="fo-summary-header">

        <div className="fo-summary-heading">

          <div className="fo-summary-icon">

            <ClipboardCheck size={26} />

          </div>

          <div>

            <h2>Workout Summary</h2>

            <p>
              {exerciseName} · {sourceMode}
            </p>

          </div>

        </div>

        <span
          className={`fo-summary-status ${
            saved ? "saved" : ""
          }`}
        >

          {saved
            ? "Workout Saved"
            : saving
              ? "Saving..."
              : "Ready to save"}

        </span>

      </div>


      {/* Workout Completion */}

      <div className="fo-summary-completion">

        <div className="fo-summary-completion-copy">

          <p>WORKOUT COMPLETION</p>

          <div className="fo-summary-reps">

            <strong>{completedReps}</strong>

            <span>/ {targetReps} reps</span>

          </div>

          <small>

            {remainingReps === 0
              ? "Workout target achieved!"
              : `${remainingReps} repetitions remaining`}

          </small>

        </div>


        {/* Circular Progress */}

        <div

          className="fo-summary-ring"

          style={{
            "--summary-progress": `${completion}%`,
          }}

          role="img"

          aria-label={`${completion}% of repetition target completed`}

        >

          <div className="fo-summary-ring-inner">

            <strong>{completion}%</strong>

            <small>Completed</small>

          </div>

        </div>

      </div>


      {/* Workout Statistics */}

      <div className="fo-summary-grid">

        <div className="fo-summary-card">

          <span>
            <Layers size={18} />
            Target sets
          </span>

          <strong>
            {summary.target_sets}
          </strong>

        </div>


        <div className="fo-summary-card">

          <span>
            <CircleCheck size={18} />
            Completed sets
          </span>

          <strong>
            {completedSets} / {summary.target_sets}
          </strong>

        </div>


        <div className="fo-summary-card">

          <span>
            <Dumbbell size={18} />
            Reps per set
          </span>

          <strong>
            {summary.target_reps_per_set}
          </strong>

        </div>


        <div className="fo-summary-card">

          <span>
            <Timer size={18} />
            {durationLabel}
          </span>

          <strong>{duration}</strong>

        </div>

      </div>


      {/* Workout Date */}

      <div className="fo-summary-date">

        <span>

          <CalendarDays size={17} />

          {workoutDate}

        </span>

        <span>{sourceMode}</span>

      </div>


      {/* Error Message */}

      {error && (

        <p
          className="fo-summary-error"
          role="alert"
        >

          {error}

        </p>

      )}


      {/* Success Message */}

      {saved && (

        <div
          className="fo-summary-success"
          role="status"
        >

          <CircleCheck size={20} />

          Workout saved successfully!

        </div>

      )}


      {/* Action Buttons */}

      <div className="fo-summary-actions">

        <button

          type="button"

          className="secondary-button"

          onClick={onClose}

          disabled={saving}

        >

          <X size={18} />

          {saved ? "Close" : "Discard"}

        </button>


        <button

          type="button"

          className="primary-button"

          onClick={handleSaveWorkout}

          disabled={saving || saved}

        >

          {saving ? (

            <LoaderCircle
              size={18}
              className="fo-summary-spinner"
            />

          ) : saved ? (

            <CircleCheck size={18} />

          ) : (

            <Save size={18} />

          )}

          {saving
            ? "Saving..."
            : saved
              ? "Workout Saved"
              : "Save Workout"}

        </button>

      </div>


      {/* Privacy Information */}

      <p className="fo-summary-privacy">

        <ShieldCheck size={16} />

        Only workout statistics are saved.
        Your videos stay on your device.

      </p>

    </section>

  );
}