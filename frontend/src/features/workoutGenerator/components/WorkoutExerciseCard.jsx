import { Icon } from "../../../components/ui/Icons";

function formatLabel(value) {
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDuration(seconds) {
  if (seconds < 60) {
    return `${seconds} sec`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (remainingSeconds === 0) {
    return `${minutes} min`;
  }
  return `${minutes} min ${remainingSeconds} sec`;
}

export default function WorkoutExerciseCard({ exercise, index }) {
  const isTimedExercise = exercise.duration_seconds !== null;
  return (
    <article className="fo-plan-exercise">
      <div className="fo-plan-exercise-header">
        <div className="fo-plan-exercise-number">
          {String(index + 1).padStart(2, "0")}
        </div>
        <div className="fo-plan-exercise-title">
          <h4>{exercise.name}</h4>
          <p>
            {formatLabel(exercise.muscle_group)}
            {" · "}
            {formatLabel(exercise.equipment)}
          </p>
        </div>
        <Icon name="dumbbell" className="fo-icon--generator-panel fo-plan-exercise-icon" />
      </div>

      <div className="fo-plan-exercise-stats">
        <div>
          <span>Sets</span>
          <strong>{exercise.sets}</strong>
        </div>
        <div>
          <span>{isTimedExercise ? "Duration" : "Reps"}</span>
          <strong>
            {isTimedExercise ? formatDuration(exercise.duration_seconds) : exercise.reps}
          </strong>
        </div>
        <div>
          <span>Rest</span>
          <strong>{formatDuration(exercise.rest_seconds)}</strong>
        </div>
      </div>

      <div className="fo-plan-instruction">
        <Icon name="info" className="fo-icon--generator-inline" />
        <p>{exercise.instructions}</p>
      </div>
    </article>
  );
}
