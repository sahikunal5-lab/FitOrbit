import { Dumbbell, Info } from "lucide-react";


// ==========================================
// FORMAT LABELS
// ==========================================

function formatLabel(value) {

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}


// ==========================================
// FORMAT DURATION
// ==========================================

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


// ==========================================
// EXERCISE CARD
// ==========================================

export default function WorkoutExerciseCard({
  exercise,
  index,
}) {

  const isTimedExercise =
    exercise.duration_seconds !== null;


  return (

    <article className="fo-plan-exercise">

      {/* EXERCISE HEADER */}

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

        <Dumbbell
          size={21}
          className="fo-plan-exercise-icon"
        />

      </div>


      {/* EXERCISE STATISTICS */}

      <div className="fo-plan-exercise-stats">

        <div>

          <span>Sets</span>

          <strong>{exercise.sets}</strong>

        </div>

        <div>

          <span>

            {isTimedExercise ? "Duration" : "Reps"}

          </span>

          <strong>

            {isTimedExercise

              ? formatDuration(
                  exercise.duration_seconds
                )

              : exercise.reps}

          </strong>

        </div>

        <div>

          <span>Rest</span>

          <strong>

            {formatDuration(exercise.rest_seconds)}

          </strong>

        </div>

      </div>


      {/* EXERCISE INSTRUCTIONS */}

      <div className="fo-plan-instruction">

        <Info size={17} />

        <p>{exercise.instructions}</p>

      </div>

    </article>
  );
}