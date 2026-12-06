import { Icon } from "../../../components/ui/Icons";
import WorkoutExerciseCard from "./WorkoutExerciseCard";

function MovementSection({ title, icon: iconName, items }) {
  if (!items.length) {
    return null;
  }
  return (
    <section className="fo-plan-movement">
      <div className="fo-plan-section-heading">
        <Icon name={iconName} className="fo-icon--generator-panel" />
        <h3>{title}</h3>
      </div>
      <ul className="fo-plan-movement-list">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default function WorkoutDayCard({ day }) {
  if (day.is_rest_day) {
    return (
      <section className="fo-plan-rest-day">
        <div className="fo-plan-rest-icon">
          <Icon name="coffee" className="fo-icon--generator-rest" />
        </div>
        <span>Day {day.day}</span>
        <h2>Rest & Recovery</h2>
        <p>{day.focus}</p>
        <div className="fo-plan-recovery">
          <Icon name="heart-pulse" className="fo-icon--generator-panel" />
          <div>
            <h3>Recovery Advice</h3>
            <p>{day.recovery_advice}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="fo-plan-day-card">
      <div className="fo-plan-day-header">
        <div>
          <span className="fo-plan-day-label">Day {day.day} · Training Day</span>
          <h2>{day.focus}</h2>
        </div>
        <div className="fo-plan-duration">
          <Icon name="timer" className="fo-icon--generator-inline" />
          {day.estimated_minutes} min
        </div>
      </div>

      <MovementSection title="Warm-up" icon="flame" items={day.warmup} />

      <section className="fo-plan-exercises">
        <div className="fo-plan-section-heading">
          <Icon name="dumbbell" className="fo-icon--generator-panel" />
          <h3>Workout Exercises</h3>
          <span className="fo-plan-exercise-count">{day.exercises.length} exercises</span>
        </div>
        <div className="fo-plan-exercise-grid">
          {day.exercises.map((exercise, index) => (
            <WorkoutExerciseCard key={index} exercise={exercise} index={index} />
          ))}
        </div>
      </section>

      <MovementSection title="Cooldown" icon="wind" items={day.cooldown} />

      {day.recovery_advice && (
        <div className="fo-plan-recovery">
          <Icon name="heart-pulse" className="fo-icon--generator-panel" />
          <div>
            <h3>Recovery Advice</h3>
            <p>{day.recovery_advice}</p>
          </div>
        </div>
      )}
    </section>
  );
}
