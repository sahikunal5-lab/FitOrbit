import {
  Activity,
  ArrowUpDown,
  ShieldCheck,
  Scan,
} from "lucide-react";

import {
  BicepsRepBar,
  MetricCard,
} from "./BicepsWorkoutHud.jsx";

import { PUSHUP_LIMITS } from "../detectors/PushupDetector.js";


// ==========================================
// FORMAT ANGLE
// ==========================================

const angle = value =>
  Number.isFinite(value)
    ? `${value.toFixed(1)}°`
    : "Not Detected";


// ==========================================
// FORM VALIDATION
// ==========================================

const formWarnings = new Set([
  "GET_IN_PLANK",
  "HIP_SAG",
  "HIP_PIKE",
  "STRAIGHTEN_LEGS",
  "ALIGN_BODY",
  "ANCHOR_MOVED",
  "LOWER_CHEST",
]);

export const isPushupRejected = metrics =>
  formWarnings.has(metrics?.movementStatus);


// ==========================================
// PUSH-UP REPETITION BAR
// ==========================================

export function PushupRepBar({

  metrics,
  plan,
  durationSeconds = 0,

}) {

  return (

    <BicepsRepBar

      reps={metrics?.reps ?? 0}

      plan={plan}

      tracking={Boolean(metrics?.tracking)}

      correctForm={metrics?.isCorrectForm === true}

      cancelled={isPushupRejected(metrics)}

      durationSeconds={durationSeconds}

      ariaLabel="Push-up repetition counter"

    />

  );
}


// ==========================================
// LEFT SIDE METRICS
// ==========================================

export function PushupLeftMetrics({ metrics }) {

  const tracking = Boolean(metrics?.tracking);

  const hasBodyAngle =
    Number.isFinite(metrics?.bodyAngle);

  const aligned =
    tracking && metrics?.bodyAlignment === "Straight";


  return (

    <div
      className="fv-camera-metrics fv-camera-metrics--left"
      aria-label="Push-up joint angles"
    >

      <MetricCard

        icon={Activity}

        label="Elbow angle"

        value={angle(metrics?.elbowAngle)}

        hint={
          !tracking && Number.isFinite(metrics?.elbowAngle)
            ? "Estimate · counting paused"
            : `Down ≤ ${PUSHUP_LIMITS.downThreshold}° · Up ≥ ${PUSHUP_LIMITS.upThreshold}°`
        }

      />

      <MetricCard

        icon={ShieldCheck}

        label="Body alignment"

        value={angle(metrics?.bodyAngle)}

        state={
          tracking
            ? aligned
              ? "good"
              : "bad"
            : "neutral"
        }

        hint={
          tracking
            ? metrics.bodyAlignment
            : hasBodyAngle
              ? "Estimate · counting paused"
              : "Shoulder–hip–ankle angle"
        }

      />

    </div>

  );
}


// ==========================================
// RIGHT SIDE METRICS
// ==========================================

export function PushupRightMetrics({ metrics }) {

  const tracking = Boolean(metrics?.tracking);

  const stage =
    tracking && ["up", "down"].includes(metrics?.stage)
      ? metrics.stage.toUpperCase()
      : "Waiting";

  const hip = metrics?.hipStatus;


  return (

    <div
      className="fv-camera-metrics fv-camera-metrics--right"
      aria-label="Push-up movement metrics"
    >

      <MetricCard

        icon={ArrowUpDown}

        label="Movement stage"

        value={stage}

        hint={
          stage === "UP"
            ? "Top reached"
            : stage === "DOWN"
              ? "Depth reached"
              : "Start at the top"
        }

      />

      <MetricCard

        icon={Scan}

        label="Hip stability"

        value={
          hip === "LEVEL"
            ? "Level"
            : hip === "SAGGING"
              ? "Sagging"
              : hip === "PIKED UP"
                ? "Too high"
                : "Not Detected"
        }

        state={
          !tracking
            ? "neutral"
            : hip === "LEVEL"
              ? "good"
              : hip === "SAGGING" || hip === "PIKED UP"
                ? "bad"
                : "neutral"
        }

        hint={
          !tracking && hip && hip !== "N/A"
            ? "Estimate · counting paused"
            : hip === "SAGGING"
              ? "Lift your hips"
              : hip === "PIKED UP"
                ? "Lower your hips"
                : "Keep hips aligned"
        }

      />

    </div>

  );
}