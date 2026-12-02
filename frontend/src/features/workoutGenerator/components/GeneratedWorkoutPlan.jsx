import { useState } from "react";

import {
  CalendarCheck,
  Dumbbell,
  Coffee,
  Clock,
  ShieldCheck,
  Database,
} from "lucide-react";

import WorkoutDayCard from "./WorkoutDayCard";

import "../../../styles/generated-workout-plan.css";


// ==========================================
// WORKOUT SUMMARY CARD
// ==========================================

function SummaryCard({
  icon: Icon,
  label,
  value,
}) {

  return (

    <div className="fo-plan-summary-card">

      <Icon size={22} />

      <span>{label}</span>

      <strong>{value}</strong>

    </div>
  );
}


// ==========================================
// COMPLETE GENERATED WORKOUT PLAN
// ==========================================

export default function GeneratedWorkoutPlan({
  plan,
}) {

  const [selectedDay, setSelectedDay] = useState(1);


  // ========================================
  // PREPARE WEEKLY SCHEDULE
  // ========================================

  if (!plan || !plan.schedule?.length) {

    return null;
  }


  const schedule = [...plan.schedule].sort(

    (first, second) => first.day - second.day
  );


  const activeDay = schedule.find(

    (day) => day.day === selectedDay

  ) || schedule[0];


  const restDays = schedule.filter(

    (day) => day.is_rest_day

  ).length;


  // ========================================
  // COMPLETE PLAN UI
  // ========================================

  return (

    <section

      className="fo-generated-plan"

      aria-labelledby="generated-plan-heading"

    >

      {/* PLAN HEADER */}

      <div className="fo-plan-header">

        <div className="fo-plan-header-icon">

          <CalendarCheck size={27} />

        </div>

        <div>

          <h2 id="generated-plan-heading">

            Your Personalized Workout Plan

          </h2>

          <p>AI-generated weekly training schedule</p>

        </div>

      </div>


      {/* PLAN NAME AND DESCRIPTION */}

      <div className="fo-plan-overview">

        <h3>{plan.plan_name}</h3>

        <p>{plan.overview}</p>

      </div>


      {/* SUMMARY CARDS */}

      <div className="fo-plan-summary">

        <SummaryCard

          icon={Dumbbell}

          label="Training Days"

          value={plan.days_per_week}

        />

        <SummaryCard

          icon={Coffee}

          label="Recovery Days"

          value={restDays}

        />

        <SummaryCard

          icon={Clock}

          label="Session Duration"

          value={`${plan.duration_minutes} min`}

        />

      </div>


      {/* WEEKLY SCHEDULE */}

      <section className="fo-plan-week">

        <div className="fo-plan-section-heading">

          <CalendarCheck size={22} />

          <h3>Weekly Schedule</h3>

        </div>

        <p className="fo-plan-description">

          Select a day to view your workout
          and recovery instructions.

        </p>

        <div
          className="fo-plan-week-grid"
          role="group"
          aria-label="Select workout day"
        >

          {schedule.map((day) => (

            <button

              key={day.day}

              type="button"

              aria-pressed={
                activeDay.day === day.day
              }

              className={

                `fo-plan-day-button ${
                  activeDay.day === day.day
                    ? "selected"
                    : ""
                } ${
                  day.is_rest_day
                    ? "rest-day"
                    : "training-day"
                }`

              }

              onClick={() =>
                setSelectedDay(day.day)
              }

            >

              <span>Day {day.day}</span>

              {day.is_rest_day

                ? <Coffee size={23} />

                : <Dumbbell size={23} />

              }

              <small>

                {day.is_rest_day

                  ? "Recovery"

                  : "Training"}

              </small>

            </button>

          ))}

        </div>

      </section>


      {/* SELECTED DAY CONTENT */}

      <WorkoutDayCard

        key={activeDay.day}

        day={activeDay}

      />


      {/* SAFETY GUIDELINES */}

      <section className="fo-plan-safety">

        <div className="fo-plan-section-heading">

          <ShieldCheck size={23} />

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


      {/* CACHE INFORMATION */}

      <p className="fo-plan-cache-note">

        This plan reflects the preferences used
        during its last successful generation,
        not unsaved form changes.

      </p>

      <div className="fo-plan-cache">

        <Database size={16} />

        <span>

          Retained in temporary browser memory
          until refresh or logout.

        </span>

      </div>

    </section>
  );
}