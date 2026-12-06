import { useState } from "react";
import { Icon } from "../../../components/ui/Icons";
import WorkoutDayCard from "./WorkoutDayCard";
import "../../../styles/generated-workout-plan.css";

function SummaryCard({ icon: iconName, label, value }) {
  return (
    <div className="fo-plan-summary-card">
      <Icon name={iconName} className="fo-icon--generator-summary" />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default function GeneratedWorkoutPlan({ plan }) {
  const [selectedDay, setSelectedDay] = useState(1);

  if (!plan || !plan.schedule?.length) {
    return null;
  }
  const schedule = [...plan.schedule].sort(
    (first, second) => first.day - second.day
  );
  const activeDay = schedule.find(
    (day) => day.day === selectedDay
  ) || schedule[0];
  const restDays = schedule.filter((day) => day.is_rest_day).length;

  return (
    <section className="fo-generated-plan" aria-labelledby="generated-plan-heading">
      <div className="fo-plan-header">
        <div className="fo-plan-header-icon">
          <Icon name="calendar-check" className="fo-icon--generator-heading" />
        </div>
        <div>
          <h2 id="generated-plan-heading">Your Personalized Workout Plan</h2>
          <p>AI-generated weekly training schedule</p>
        </div>
      </div>

      <div className="fo-plan-overview">
        <h3>{plan.plan_name}</h3>
        <p>{plan.overview}</p>
      </div>

      <div className="fo-plan-summary">
        <SummaryCard icon="dumbbell" label="Training Days" value={plan.days_per_week} />
        <SummaryCard icon="coffee" label="Recovery Days" value={restDays} />
        <SummaryCard icon="timer" label="Session Duration" value={`${plan.duration_minutes} min`} />
      </div>

      <section className="fo-plan-week">
        <div className="fo-plan-section-heading">
          <Icon name="calendar-check" className="fo-icon--generator-panel" />
          <h3>Weekly Schedule</h3>
        </div>
        <p className="fo-plan-description">
          Select a day to view your workout
          and recovery instructions.
        </p>
        <div className="fo-plan-week-grid" role="group" aria-label="Select workout day">
          {schedule.map((day) => (
            <button
              key={day.day}
              type="button"
              aria-pressed={activeDay.day === day.day}
              className={`fo-plan-day-button ${activeDay.day === day.day ? "selected" : ""} ${day.is_rest_day ? "rest-day" : "training-day"}`}
              onClick={() => setSelectedDay(day.day)}
            >
              <span>Day {day.day}</span>
              {day.is_rest_day ? <Icon name="coffee" className="fo-icon--generator-day" /> : <Icon name="dumbbell" className="fo-icon--generator-day" />}
              <small>{day.is_rest_day ? "Recovery" : "Training"}</small>
            </button>
          ))}
        </div>
      </section>

      <WorkoutDayCard key={activeDay.day} day={activeDay} />

      <section className="fo-plan-safety">
        <div className="fo-plan-section-heading">
          <Icon name="shield-check" className="fo-icon--generator-panel" />
          <h3>Safety & Training Guidelines</h3>
        </div>
        <ul>
          {plan.safety_notes.map((note, index) => (
            <li key={index}>{note}</li>
          ))}
        </ul>
        <p>
          AI-generated plans are general fitness
          guidance, not medical advice. Adjust
          exercises to your abilities and consult
          a qualified professional when necessary.
        </p>
      </section>
    </section>
  );
}
