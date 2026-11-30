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


// ==========================================
// FORMAT ANGLE
// ==========================================

const angle = value =>
  Number.isFinite(value)
    ? `${value.toFixed(1)}°`
    : "—";


// ==========================================
// FORM VALIDATION
// ==========================================

export const isShoulderPressRejected = metrics => [

  "FACE_CAMERA",
  "STAND_UPRIGHT",
  "SYNC_ARMS",
  "ARMS_IN_POSITION",
  "ELBOWS_OUT",

].includes(metrics?.movementStatus);


// ==========================================
// SHOULDER PRESS REPETITION BAR
// ==========================================

export function ShoulderPressRepBar({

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

      cancelled={isShoulderPressRejected(metrics)}

      durationSeconds={durationSeconds}

      ariaLabel="Shoulder press repetition counter"

    />

  );
}


// ==========================================
// LEFT SIDE METRICS
// ==========================================

export function ShoulderPressLeftMetrics({ metrics }) {

  const extension = metrics?.extensionStatus;


  return (

    <div
      className="fv-camera-metrics fv-camera-metrics--left"
      aria-label="Shoulder press arm metrics"
    >

      <MetricCard

        icon={Activity}

        label="Elbow angles"

        value={`${angle(metrics?.leftAngle)} / ${angle(metrics?.rightAngle)}`}

        hint="Left / Right · Down 60–100° · Up ≥160°"

      />

      <MetricCard

        icon={Scan}

        label="Arm position"

        value={
          extension === "FULL EXTENSION"
            ? "Arms straight"
            : extension === "START POSITION"
              ? "Ready"
              : extension === "REACH HIGHER"
                ? "Hands higher"
                : extension === "PRESSING"
                  ? "Moving"
                  : "Waiting"
        }

        state={
          extension === "FULL EXTENSION"
            ? "good"
            : "neutral"
        }

        hint="Raise both hands"

      />

    </div>

  );
}


// ==========================================
// RIGHT SIDE METRICS
// ==========================================

export function ShoulderPressRightMetrics({ metrics }) {

  const stage = metrics?.stage;

  const posture = metrics?.torsoStatus;


  return (

    <div
      className="fv-camera-metrics fv-camera-metrics--right"
      aria-label="Shoulder press movement metrics"
    >

      <MetricCard

        icon={ArrowUpDown}

        label="Movement stage"

        value={
          stage === "up"
            ? "UP"
            : stage === "down"
              ? "DOWN"
              : "Waiting"
        }

        hint={
          stage === "up"
            ? "Lower both hands"
            : stage === "down"
              ? "Raise both hands"
              : "Move elbows wider"
        }

      />

      <MetricCard

        icon={ShieldCheck}

        label="Body position"

        value={
          posture === "UPRIGHT"
            ? "Straight"
            : posture === "LEANING"
              ? "Leaning"
              : "Waiting"
        }

        state={
          posture === "UPRIGHT"
            ? "good"
            : posture === "LEANING"
              ? "bad"
              : "neutral"
        }

        hint="Keep body straight"

      />

    </div>

  );
}