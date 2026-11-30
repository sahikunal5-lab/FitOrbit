import {
  Activity,
  ArrowUpDown,
  Scan,
} from "lucide-react";

import {
  BicepsRepBar,
  MetricCard,
} from "./BicepsWorkoutHud.jsx";

import { SQUAT_LIMITS } from "../detectors/SquatDetector.js";


// ==========================================
// FORMAT ANGLE
// ==========================================

function formatAngle(value, tracking) {

  return tracking && Number.isFinite(value)
    ? `${value.toFixed(1)}°`
    : "Not Detected";
}


// ==========================================
// SQUAT REPETITION BAR
// ==========================================

export function SquatRepBar({

  metrics,
  plan,
  durationSeconds = 0,

}) {

  return (

    <BicepsRepBar

      reps={metrics?.reps ?? 0}

      plan={plan}

      tracking={Boolean(metrics?.tracking)}

      durationSeconds={durationSeconds}

      trackingOnly

    />

  );
}


// ==========================================
// LEFT SIDE METRICS
// ==========================================

export function SquatLeftMetrics({ metrics }) {

  const tracking = Boolean(metrics?.tracking);

  return (

    <div
      className="fv-camera-metrics fv-camera-metrics--left"
      aria-label="Squat joint angles"
    >

      <MetricCard

        icon={Activity}

        label="Knee angle"

        value={formatAngle(metrics?.kneeAngle, tracking)}

        hint={`Down ≤ ${SQUAT_LIMITS.downThreshold}° · Up ≥ ${SQUAT_LIMITS.upThreshold}°`}

      />

      <MetricCard

        icon={Activity}

        label="Back angle"

        value={formatAngle(metrics?.backAngle, tracking)}

        hint="Shoulder–hip–knee angle"

      />

    </div>

  );
}


// ==========================================
// RIGHT SIDE METRICS
// ==========================================

export function SquatRightMetrics({ metrics }) {

  const tracking = Boolean(metrics?.tracking);

  const stage =
    tracking && ["up", "down"].includes(metrics?.stage)
      ? metrics.stage.toUpperCase()
      : "Waiting";

  const depth =
    tracking ? metrics?.depthStatus : null;

  const goodDepth = depth === "GOOD DEPTH";

  const value =
    depth === "INVALID"
      ? "Adjust"
      : goodDepth
        ? "Good depth"
        : depth === "STANDING"
          ? "Standing"
          : depth === "INTERMEDIATE"
            ? "Intermediate"
            : "Not Detected";


  return (

    <div
      className="fv-camera-metrics fv-camera-metrics--right"
      aria-label="Squat movement metrics"
    >

      <MetricCard

        icon={ArrowUpDown}

        label="Movement stage"

        value={stage}

        hint={
          stage === "UP"
            ? "Standing reached"
            : stage === "DOWN"
              ? "Depth reached"
              : "Stand up to start"
        }

      />

      <MetricCard

        icon={Scan}

        label="Squat depth"

        value={value}

        state={
          depth === "INVALID"
            ? "bad"
            : goodDepth
              ? "good"
              : "neutral"
        }

        hint={
          goodDepth
            ? "Knee-angle target reached"
            : depth === "INVALID"
              ? "Reset and stand up"
              : `Depth target: ≤ ${SQUAT_LIMITS.downThreshold}°`
        }

      />

    </div>

  );
}