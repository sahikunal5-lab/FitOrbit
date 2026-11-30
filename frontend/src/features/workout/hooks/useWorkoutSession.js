import { useEffect, useRef, useState } from "react";

export default function useWorkoutSession() {

  const sessionRef = useRef(null);

  const [workoutSummary, setWorkoutSummary] = useState(null);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);


  // ==========================================
  // CALCULATE WORKOUT DURATION
  // ==========================================

  function getDuration(session) {

    let totalTime = session.accumulatedTime;

    if (session.startTime !== null) {

      totalTime += performance.now() - session.startTime;
    }

    return Math.floor(totalTime / 1000);
  }


  // ==========================================
  // START OR RESUME WORKOUT SESSION
  // ==========================================

  function startSession(plan, mode) {

    const session = sessionRef.current;

    // Resume an existing paused session.

    if (session !== null) {

      if (session.startTime === null) {

        session.startTime = performance.now();
      }

      return;
    }

    // Start a new workout session.

    sessionRef.current = {
      exercise_id: plan.exerciseId,
      target_sets: plan.sets,
      target_reps_per_set: plan.repsPerSet,
      source_mode: mode,
      started_at: new Date().toISOString(),

      startTime: performance.now(),
      accumulatedTime: 0,
    };

    setElapsedSeconds(0);
    setIsSessionActive(true);
  }


  // ==========================================
  // PAUSE WORKOUT TIMER
  // ==========================================

  function pauseSession() {

    const session = sessionRef.current;

    if (session === null || session.startTime === null) {
      return;
    }

    session.accumulatedTime +=
      performance.now() - session.startTime;

    session.startTime = null;

    setElapsedSeconds(getDuration(session));
  }


  // ==========================================
  // REAL-TIME WORKOUT TIMER
  // ==========================================

  useEffect(() => {

    if (!isSessionActive) {
      return;
    }

    const timer = setInterval(() => {

      const session = sessionRef.current;

      if (session === null || session.startTime === null) {
        return;
      }

      setElapsedSeconds(getDuration(session));

    }, 1000);

    return () => {
      clearInterval(timer);
    };

  }, [isSessionActive]);


  // ==========================================
  // FINISH WORKOUT SESSION
  // ==========================================

  function finishSession(completedReps) {

    const session = sessionRef.current;

    if (session === null) {
      return;
    }

    const duration = getDuration(session);

    const summary = {
      exercise_id: session.exercise_id,
      target_sets: session.target_sets,
      target_reps_per_set: session.target_reps_per_set,
      completed_reps: completedReps,
      duration_seconds: duration,
      source_mode: session.source_mode,
      started_at: session.started_at,
      ended_at: new Date().toISOString(),
    };

    sessionRef.current = null;

    setIsSessionActive(false);
    setElapsedSeconds(duration);
    setWorkoutSummary(summary);
  }


  // ==========================================
  // DISCARD WORKOUT SESSION
  // ==========================================

  function discardSession() {

    sessionRef.current = null;

    setIsSessionActive(false);
    setElapsedSeconds(0);
  }


  // ==========================================
  // CLEAR WORKOUT SUMMARY
  // ==========================================

  function clearSummary() {

    setWorkoutSummary(null);
  }


  return {
    workoutSummary,
    isSessionActive,
    elapsedSeconds,
    startSession,
    pauseSession,
    finishSession,
    discardSession,
    clearSummary,
  };
}