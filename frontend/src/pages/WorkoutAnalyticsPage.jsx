import { useEffect, useState } from "react";

import {
    ChartNoAxesCombined,
    Dumbbell,
    Repeat,
    Timer,
    Target,
    CalendarDays,
    LoaderCircle,
    TriangleAlert,
    ClipboardList,
} from "lucide-react";

import {
    fetchWorkoutAnalytics,
} from "../services/authenticatedApi";

import WorkoutCharts from
    "../features/analytics/components/WorkoutCharts";

import WorkoutHistory from
    "../features/analytics/components/WorkoutHistory";

import WorkoutAchievements from
    "../features/analytics/components/WorkoutAchievements";

import "../styles/workout-analytics.css";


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

function formatDuration(totalSeconds) {

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds = totalSeconds % 60;

    const formattedMinutes =
        String(minutes).padStart(2, "0");

    const formattedSeconds =
        String(seconds).padStart(2, "0");

    if (hours > 0) {
        return (
            String(hours).padStart(2, "0") +
            ":" +
            formattedMinutes +
            ":" +
            formattedSeconds
        );
    }

    return formattedMinutes + ":" + formattedSeconds;
}


// ==========================================
// FORMAT DATE
// ==========================================

function formatDate(value) {

    if (!value) {
        return "";
    }

    return new Date(
        `${value}T00:00:00`
    ).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}


// ==========================================
// REUSABLE STATISTICS CARD
// ==========================================

function AnalyticsCard({
    icon: Icon,
    label,
    value,
    description,
}) {

    return (
        <div className="fo-analytics-card">

            <div className="fo-analytics-card-icon">
                <Icon size={23} />
            </div>

            <span>{label}</span>

            <strong>{value}</strong>

            <small>{description}</small>

        </div>
    );
}


// ==========================================
// WORKOUT ANALYTICS PAGE
// ==========================================

export default function WorkoutAnalyticsPage() {

    // ==========================================
    // FILTER STATE
    // ==========================================

    const [period, setPeriod] = useState("week");

    const [sourceMode, setSourceMode] = useState("live");

    const [exerciseId, setExerciseId] = useState("");

    const [refreshCount, setRefreshCount] = useState(0);


    // ==========================================
    // API RESPONSE STATE
    // ==========================================

    const [result, setResult] = useState(null);


    // ==========================================
    // USER TIMEZONE
    // ==========================================

    const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone ||
        "UTC";


    // ==========================================
    // IDENTIFY CURRENT REQUEST
    // ==========================================

    const requestKey = [
        period,
        sourceMode,
        exerciseId,
        timezone,
        refreshCount,
    ].join("|");

    const loading = result?.key !== requestKey;

    const data = loading ? null : result.data;

    const error = loading ? "" : result.error;


    // ==========================================
    // FETCH ANALYTICS DATA
    // ==========================================

    useEffect(() => {

        const controller = new AbortController();

        async function loadAnalytics() {

            try {

                const response = await fetchWorkoutAnalytics(
                    period,
                    sourceMode,
                    exerciseId,
                    timezone,
                    controller.signal
                );

                if (!controller.signal.aborted) {

                    setResult({
                        key: requestKey,
                        data: response,
                        error: "",
                    });
                }

            } catch (err) {

                if (!controller.signal.aborted) {

                    setResult({
                        key: requestKey,
                        data: null,
                        error:
                            err.message ||
                            "Failed to load workout analytics.",
                    });
                }
            }
        }

        loadAnalytics();

        return () => {
            controller.abort();
        };

    }, [
        period,
        sourceMode,
        exerciseId,
        timezone,
        refreshCount,
        requestKey,
    ]);


    // ==========================================
    // RETRY FAILED API REQUEST
    // ==========================================

    function refreshAnalytics() {

        setRefreshCount(
            previous => previous + 1
        );
    }


    // ==========================================
    // UPDATE DATE FILTER
    // ==========================================

    function changePeriod(nextPeriod) {

        if (nextPeriod === period) {
            return;
        }

        setResult(null);
        setPeriod(nextPeriod);
    }


    // ==========================================
    // UPDATE WORKOUT MODE
    // ==========================================

    function changeSourceMode(nextMode) {

        if (nextMode === sourceMode) {
            return;
        }

        setResult(null);
        setSourceMode(nextMode);
    }


    // ==========================================
    // UPDATE EXERCISE FILTER
    // ==========================================

    function changeExercise(nextExercise) {

        if (nextExercise === exerciseId) {
            return;
        }

        setResult(null);
        setExerciseId(nextExercise);
    }


    // ==========================================
    // WORKOUT SUMMARY
    // ==========================================

    const summary = data?.summary;


    // ==========================================
    // USER INTERFACE
    // ==========================================

    return (

        <section className="fo-analytics-page">

            {/* =====================================
                DASHBOARD HEADER
            ===================================== */}

            <header className="fo-analytics-header">

                <div className="fo-analytics-heading">

                    <div className="fo-analytics-heading-icon">

                        <ChartNoAxesCombined size={30} />

                    </div>

                    <div>

                        <h1>Workout Analytics</h1>

                        <p>
                            Track your performance. Build better habits.
                        </p>

                    </div>

                </div>

            </header>


            {/* =====================================
                ANALYTICS FILTERS
            ===================================== */}

            <div className="fo-analytics-filters">

                {/* Date Range Filters */}

                <div
                    className="fo-analytics-periods"
                    role="group"
                    aria-label="Analytics date range"
                >

                    <button
                        type="button"
                        className={
                            period === "week" ? "active" : ""
                        }
                        aria-pressed={period === "week"}
                        onClick={() => changePeriod("week")}
                    >
                        Last 7 Days
                    </button>

                    <button
                        type="button"
                        className={
                            period === "month" ? "active" : ""
                        }
                        aria-pressed={period === "month"}
                        onClick={() => changePeriod("month")}
                    >
                        This Month
                    </button>

                    <button
                        type="button"
                        className={
                            period === "all" ? "active" : ""
                        }
                        aria-pressed={period === "all"}
                        onClick={() => changePeriod("all")}
                    >
                        All Time
                    </button>

                </div>


                {/* Workout Mode and Exercise Filters */}

                <div className="fo-analytics-selects">

                    <div className="fo-analytics-field">

                        <label htmlFor="analytics-mode">
                            Workout Mode
                        </label>

                        <select
                            id="analytics-mode"
                            value={sourceMode}
                            onChange={
                                event => changeSourceMode(event.target.value)
                            }
                        >

                            <option value="live">
                                Live Workouts
                            </option>

                            <option value="upload">
                                Video Analysis
                            </option>

                        </select>

                    </div>


                    <div className="fo-analytics-field">

                        <label htmlFor="analytics-exercise">
                            Exercise
                        </label>

                        <select
                            id="analytics-exercise"
                            value={exerciseId}
                            onChange={
                                event => changeExercise(event.target.value)
                            }
                        >

                            <option value="">
                                All Exercises
                            </option>

                            <option value="biceps_curl">
                                Biceps Curl
                            </option>

                            <option value="squat">
                                Squat
                            </option>

                            <option value="pushup">
                                Push-up
                            </option>

                            <option value="shoulder_press">
                                Shoulder Press
                            </option>

                        </select>

                    </div>

                </div>


                {/* Selected Date Range */}

                {data && (

                    <div className="fo-analytics-date">

                        <CalendarDays size={17} />

                        <span>

                            {data.start_date

                                ? `${formatDate(data.start_date)} – ${formatDate(data.end_date)}`

                                : `All recorded history through ${formatDate(data.end_date)}`}

                        </span>

                    </div>

                )}

            </div>


            {/* =====================================
                LOADING STATE
            ===================================== */}

            {loading && (

                <div
                    className="fo-analytics-state"
                    role="status"
                >

                    <LoaderCircle
                        size={35}
                        className="fo-analytics-spinner"
                    />

                    <h3>Loading Analytics</h3>

                    <p>
                        Retrieving your workout statistics...
                    </p>

                </div>

            )}


            {/* =====================================
                ERROR STATE
            ===================================== */}

            {!loading && error && (

                <div
                    className="fo-analytics-state error"
                    role="alert"
                >

                    <TriangleAlert size={36} />

                    <h3>Unable to Load Analytics</h3>

                    <p>{error}</p>

                    <button
                        type="button"
                        className="fo-analytics-retry"
                        onClick={refreshAnalytics}
                    >
                        Try Again
                    </button>

                </div>

            )}


            {/* =====================================
                ANALYTICS DATA
            ===================================== */}

            {!loading && !error && summary && (

                <>

                    {/* Statistics Cards */}

                    <div className="fo-analytics-grid">

                        <AnalyticsCard
                            icon={Dumbbell}
                            label={
                                sourceMode === "live"
                                    ? "Total Workouts"
                                    : "Video Sessions"
                            }
                            value={
                                summary.total_workouts.toLocaleString("en-IN")
                            }
                            description="Total saved sessions"
                        />

                        <AnalyticsCard
                            icon={Repeat}
                            label="Total Repetitions"
                            value={
                                summary.total_reps.toLocaleString("en-IN")
                            }
                            description="Total detected repetitions"
                        />

                        <AnalyticsCard
                            icon={Timer}
                            label={
                                sourceMode === "live"
                                    ? "Workout Duration"
                                    : "Analysis Duration"
                            }
                            value={
                                formatDuration(
                                    summary.total_duration_seconds
                                )
                            }
                            description="Total recorded time"
                        />

                        <AnalyticsCard
                            icon={Target}
                            label="Target Completion"
                            value={
                                `${summary.completion_percentage}%`
                            }
                            description="Repetition goals achieved across sessions"
                        />

                    </div>


                    {/* =====================================
                        INTERACTIVE WORKOUT CHARTS
                    ===================================== */}

                    <WorkoutCharts
                        activity={data.activity}
                        exerciseStats={data.exercise_stats}
                        period={period}
                        sourceMode={sourceMode}
                    />


                    {/* =====================================
                        EXERCISE PERFORMANCE
                    ===================================== */}

                    <section className="fo-analytics-panel">

                        <div className="fo-analytics-panel-header">

                            <div>

                                <h2>Exercise Performance</h2>

                                <p>
                                    Monitor your exercise-specific progress.
                                </p>

                            </div>

                            <Target size={24} />

                        </div>


                        {/* Empty State */}

                        {data.exercise_stats.length === 0 && (

                            <div className="fo-analytics-empty">

                                <ClipboardList size={38} />

                                <h3>No Workouts Found</h3>

                                <p>
                                    No saved sessions match your selected
                                    filters. Try another date range or
                                    complete and save a workout.
                                </p>

                            </div>

                        )}


                        {/* Individual Exercise Performance */}

                        {data.exercise_stats.map(exercise => (

                            <div
                                className="fo-analytics-exercise"
                                key={exercise.exercise_id}
                            >

                                <div className="fo-analytics-exercise-heading">

                                    <div className="fo-analytics-exercise-icon">
                                        <Dumbbell size={21} />
                                    </div>

                                    <div className="fo-analytics-exercise-copy">

                                        <h3>
                                            {exerciseNames[exercise.exercise_id] ??
                                                exercise.exercise_id}
                                        </h3>

                                        <p>

                                            {exercise.total_workouts}

                                            {exercise.total_workouts === 1
                                                ? " session"
                                                : " sessions"}

                                            {" · "}

                                            {exercise.total_reps} reps

                                            {" · "}

                                            {formatDuration(
                                                exercise.total_duration_seconds
                                            )}

                                        </p>

                                    </div>

                                    <strong className="fo-analytics-percentage">
                                        {exercise.completion_percentage}%
                                    </strong>

                                </div>


                                <progress
                                    className="fo-analytics-progress"
                                    max={100}
                                    value={exercise.completion_percentage}
                                    aria-label={
                                        `${exerciseNames[exercise.exercise_id]} target completion`
                                    }
                                />


                                <div className="fo-analytics-exercise-footer">

                                    <span>
                                        Target: {exercise.total_target_reps} reps
                                    </span>

                                    <span>
                                        Best session: {exercise.best_reps} reps
                                    </span>

                                </div>

                            </div>

                        ))}

                    </section>

                </>

            )}


            {/* =====================================
                WORKOUT ACHIEVEMENTS
            ===================================== */}

            <WorkoutAchievements
                key={`${timezone}-${refreshCount}`}
                timezone={timezone}
            />


            {/* =====================================
                WORKOUT HISTORY
            ===================================== */}

            <WorkoutHistory key={refreshCount} />

        </section>

    );
}