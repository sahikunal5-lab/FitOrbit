import {
  Dumbbell,
  Clock,
  Coffee,
  Flame,
  Wind,
  HeartPulse,
} from "lucide-react";

import WorkoutExerciseCard from "./WorkoutExerciseCard";


// ==========================================
// WARMUP AND COOLDOWN COMPONENT
// ==========================================

function MovementSection({
  title,
  icon: Icon,
  items,
}) {

  if (!items.length) {
    return null;
  }

  return (

    <section className="fo-plan-movement">

      <div className="fo-plan-section-heading">

        <Icon size={21} />

        <h3>{title}</h3>

      </div>

      <ul className="fo-plan-movement-list">

        {items.map((item, index) => (

          <li key={index}>

            {item}

          </li>

        ))}

      </ul>

    </section>
  );
}


// ==========================================
// WORKOUT DAY CARD
// ==========================================

export default function WorkoutDayCard({ day }) {


  // ========================================
  // REST DAY UI
  // ========================================

  if (day.is_rest_day) {

    return (

      <section className="fo-plan-rest-day">

        <div className="fo-plan-rest-icon">

          <Coffee size={38} />

        </div>

        <span>Day {day.day}</span>

        <h2>Rest & Recovery</h2>

        <p>{day.focus}</p>

        <div className="fo-plan-recovery">

          <HeartPulse size={22} />

          <div>

            <h3>Recovery Advice</h3>

            <p>{day.recovery_advice}</p>

          </div>

        </div>

      </section>
    );
  }


  // ========================================
  // TRAINING DAY UI
  // ========================================

  return (

    <section className="fo-plan-day-card">

      {/* DAY HEADER */}

      <div className="fo-plan-day-header">

        <div>

          <span className="fo-plan-day-label">

            Day {day.day} · Training Day

          </span>

          <h2>{day.focus}</h2>

        </div>

        <div className="fo-plan-duration">

          <Clock size={19} />

          {day.estimated_minutes} min

        </div>

      </div>


      {/* WARM-UP */}

      <MovementSection

        title="Warm-up"

        icon={Flame}

        items={day.warmup}

      />


      {/* EXERCISES */}

      <section className="fo-plan-exercises">

        <div className="fo-plan-section-heading">

          <Dumbbell size={22} />

          <h3>Workout Exercises</h3>

          <span className="fo-plan-exercise-count">

            {day.exercises.length} exercises

          </span>

        </div>

        <div className="fo-plan-exercise-grid">

          {day.exercises.map((exercise, index) => (

            <WorkoutExerciseCard

              key={index}

              exercise={exercise}

              index={index}

            />

          ))}

        </div>

      </section>


      {/* COOLDOWN */}

      <MovementSection

        title="Cooldown"

        icon={Wind}

        items={day.cooldown}

      />


      {/* RECOVERY ADVICE */}

      {day.recovery_advice && (

        <div className="fo-plan-recovery">

          <HeartPulse size={22} />

          <div>

            <h3>Recovery Advice</h3>

            <p>{day.recovery_advice}</p>

          </div>

        </div>
      )}

    </section>
  );
}