import { useState } from "react";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  ChartNoAxesColumn,
  ChartPie,
  ClipboardList,
} from "lucide-react";

import "../../../styles/workout-charts.css";


// ==========================================
// EXERCISE CONFIGURATION
// ==========================================

const exerciseNames = {
  biceps_curl: "Biceps Curl",
  squat: "Squat",
  pushup: "Push-up",
  shoulder_press: "Shoulder Press",
};

const exerciseColors = {
  biceps_curl: "#f97350",
  squat: "#eab54f",
  pushup: "#36b99a",
  shoulder_press: "#9b87f5",
};


// ==========================================
// FORMAT CHART DATE
// ==========================================

function formatChartDate(value, period) {

  const date = new Date(`${value}T00:00:00Z`);

  if (period === "all") {

    return date.toLocaleDateString("en-IN", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}


// ==========================================
// FORMAT DURATION
// ==========================================

function formatDuration(totalSeconds) {

  const hours = Math.floor(totalSeconds / 3600);

  const minutes = Math.floor(
    (totalSeconds % 3600) / 60
  );

  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }

  return `${minutes}m ${seconds}s`;
}


// ==========================================
// CUSTOM ACTIVITY TOOLTIP
// ==========================================

function ActivityTooltip({
  active,
  payload,
  label,
  metric,
  period,
  sourceMode,
}) {

  if (!active || !payload?.length) {
    return null;
  }

  const workout = payload[0].payload;

  return (

    <div className="fo-chart-tooltip">

      <strong>
        {formatChartDate(label, period)}
      </strong>

      {metric === "reps" && (
        <p>Repetitions: {workout.total_reps}</p>
      )}

      {metric === "sessions" && (
        <p>Sessions: {workout.total_workouts}</p>
      )}

      {metric === "duration" && (
        <p>
          {sourceMode === "live"
            ? "Workout time: "
            : "Analysis time: "}

          {formatDuration(
            workout.total_duration_seconds
          )}
        </p>
      )}

    </div>

  );
}


// ==========================================
// WORKOUT ACTIVITY BAR CHART
// ==========================================

function WorkoutActivityChart({
  activity,
  period,
  sourceMode,
}) {

  const [metric, setMetric] = useState("reps");

  let dataKey = "total_reps";

  if (metric === "sessions") {
    dataKey = "total_workouts";
  }

  if (metric === "duration") {
    dataKey = "duration_minutes";
  }


  // Convert duration from seconds to minutes
  // for displaying the chart.

  const chartData = activity.map(item => ({

    ...item,

    duration_minutes:
      item.total_duration_seconds / 60,

  }));


  return (

    <section className="fo-chart-panel">

      {/* Chart Header */}

      <div className="fo-chart-header">

        <div>

          <h2>Workout Activity</h2>

          <p>
            {period === "all"
              ? "Your monthly activity"
              : "Your daily activity"}
          </p>

        </div>

        <ChartNoAxesColumn size={24} />

      </div>


      {/* Activity Metric Filters */}

      <div
        className="fo-chart-filters"
        role="group"
        aria-label="Activity chart metric"
      >

        <button
          type="button"
          className={metric === "reps" ? "active" : ""}
          aria-pressed={metric === "reps"}
          onClick={() => setMetric("reps")}
        >
          Repetitions
        </button>

        <button
          type="button"
          className={metric === "sessions" ? "active" : ""}
          aria-pressed={metric === "sessions"}
          onClick={() => setMetric("sessions")}
        >
          Sessions
        </button>

        <button
          type="button"
          className={metric === "duration" ? "active" : ""}
          aria-pressed={metric === "duration"}
          onClick={() => setMetric("duration")}
        >
          Duration
        </button>

      </div>


      {/* Empty Chart State */}

      {chartData.length === 0 ? (

        <div className="fo-chart-empty">

          <ClipboardList size={36} />

          <h3>No Activity Yet</h3>

          <p>Save workouts to see your progress.</p>

        </div>

      ) : (

        <div className="fo-activity-chart">

          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
          >

            <BarChart
              data={chartData}
              margin={{
                top: 12,
                right: 8,
                left: 0,
                bottom: 5,
              }}
            >

              <CartesianGrid
                stroke="var(--fv-border, #444)"
                strokeDasharray="4 4"
                vertical={false}
              />


              <XAxis
                dataKey="date"
                tickFormatter={
                  value => formatChartDate(value, period)
                }
                tick={{
                  fill: "var(--fv-muted, #888)",
                  fontSize: 11,
                }}
                axisLine={false}
                tickLine={false}
                tickMargin={10}
                minTickGap={18}
              />


              <YAxis

                width={48}

                allowDecimals={metric === "duration"}

                domain={[0, "auto"]}

                tick={{
                  fill: "var(--fv-muted, #888)",
                  fontSize: 11,
                }}

                tickFormatter={
                  value => metric === "duration"
                    ? `${Number(value.toFixed(1))}m`
                    : value
                }

                axisLine={false}

                tickLine={false}

              />


              <Tooltip

                content={
                  <ActivityTooltip
                    metric={metric}
                    period={period}
                    sourceMode={sourceMode}
                  />
                }

                cursor={{
                  fill: "var(--fv-accent-soft, #333)",
                  opacity: 0.5,
                }}

              />


              <Bar
                dataKey={dataKey}
                fill="var(--fv-accent, #f97350)"
                radius={[6, 6, 0, 0]}
                maxBarSize={45}
                isAnimationActive={false}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      )}


      <div className="fo-chart-caption">

        <span className="fo-chart-indicator" />

        {metric === "reps"
          ? "Detected repetitions"
          : metric === "sessions"
            ? "Saved workout sessions"
            : sourceMode === "live"
              ? "Workout duration in minutes"
              : "Analysis duration in minutes"}

      </div>

    </section>

  );
}


// ==========================================
// CUSTOM DISTRIBUTION TOOLTIP
// ==========================================

function DistributionTooltip({
  active,
  payload,
}) {

  if (!active || !payload?.length) {
    return null;
  }

  const exercise = payload[0].payload;

  return (

    <div className="fo-chart-tooltip">

      <strong>{exercise.name}</strong>

      <p>Sessions: {exercise.sessions}</p>

      <p>Repetitions: {exercise.reps}</p>

      <p>Share: {exercise.percentage}%</p>

    </div>

  );
}


// ==========================================
// EXERCISE DISTRIBUTION DONUT CHART
// ==========================================

function ExerciseDistributionChart({
  exerciseStats,
}) {

  const totalSessions = exerciseStats.reduce(

    (total, exercise) =>

      total + exercise.total_workouts,

    0

  );


  const chartData = exerciseStats.map(exercise => ({

    exerciseId: exercise.exercise_id,

    name:
      exerciseNames[exercise.exercise_id] ??
      exercise.exercise_id,

    sessions: exercise.total_workouts,

    reps: exercise.total_reps,

    percentage: totalSessions > 0

      ? Number(
          (
            exercise.total_workouts /
            totalSessions * 100
          ).toFixed(1)
        )

      : 0,

    color:
      exerciseColors[exercise.exercise_id] ??
      "#f97350",

  }));


  return (

    <section className="fo-chart-panel">

      {/* Chart Header */}

      <div className="fo-chart-header">

        <div>

          <h2>Exercise Distribution</h2>

          <p>Share of saved sessions by exercise</p>

        </div>

        <ChartPie size={24} />

      </div>


      {totalSessions === 0 ? (

        <div className="fo-chart-empty">

          <ClipboardList size={36} />

          <h3>No Exercise Data</h3>

          <p>
            Save an exercise session to see its distribution.
          </p>

        </div>

      ) : (

        <>

          {/* Donut Chart */}

          <div className="fo-distribution-chart">

            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
            >

              <PieChart>

                <Pie

                  data={chartData}

                  dataKey="sessions"

                  nameKey="name"

                  cx="50%"

                  cy="50%"

                  innerRadius="62%"

                  outerRadius="90%"

                  paddingAngle={
                    chartData.length > 1 ? 3 : 0
                  }

                  stroke="none"

                  isAnimationActive={false}

                >

                  {chartData.map(exercise => (

                    <Cell

                      key={exercise.exerciseId}

                      fill={exercise.color}

                    />

                  ))}

                </Pie>


                <Tooltip
                  content={<DistributionTooltip />}
                />

              </PieChart>

            </ResponsiveContainer>


            {/* Donut Center */}

            <div className="fo-donut-center">

              <strong>{totalSessions}</strong>

              <span>
                {totalSessions === 1
                  ? "Session"
                  : "Sessions"}
              </span>

            </div>

          </div>


          {/* Distribution Legend */}

          <div className="fo-chart-legend">

            {chartData.map(exercise => (

              <div

                key={exercise.exerciseId}

                className="fo-chart-legend-item"

              >

                <span

                  className="fo-chart-legend-dot"

                  style={{
                    backgroundColor: exercise.color,
                  }}

                />

                <div className="fo-chart-legend-copy">

                  <strong>{exercise.name}</strong>

                  <small>

                    {exercise.sessions}

                    {exercise.sessions === 1
                      ? " session"
                      : " sessions"}

                  </small>

                </div>

                <strong className="fo-chart-share">

                  {exercise.percentage}%

                </strong>

              </div>

            ))}

          </div>

        </>

      )}

    </section>

  );
}


// ==========================================
// MAIN WORKOUT CHARTS COMPONENT
// ==========================================

export default function WorkoutCharts({
  activity,
  exerciseStats,
  period,
  sourceMode,
}) {

  return (

    <div className="fo-workout-charts-grid">

      <WorkoutActivityChart
        activity={activity}
        period={period}
        sourceMode={sourceMode}
      />

      <ExerciseDistributionChart
        exerciseStats={exerciseStats}
      />

    </div>

  );
}