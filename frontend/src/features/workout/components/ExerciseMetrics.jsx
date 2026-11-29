import { CircleCheck, Minus, Scan, ShieldCheck, TriangleAlert } from "lucide-react";
import { BICEPS_CURL_LIMITS } from "../detectors/BicepsCurlDetector.js";
import { getRepProgress } from "./BicepsWorkoutHud.jsx";
import { isPushupRejected } from "./PushupWorkoutHud.jsx";

import { isShoulderPressRejected } from "./ShoulderPressWorkoutHud.jsx";

function FeedbackRow({ label, state, hint }) {
  const Icon = state === "good" ? CircleCheck : state === "warn" ? TriangleAlert : Minus;
  return (
    <div className={`fv-feedback-row ${state}`}>
      <Icon size={20} aria-hidden="true" />
      <div><strong>{label}</strong><small>{hint}</small></div>
      <span>{state === "good" ? "Good" : state === "warn" ? "Adjust" : "Waiting"}</span>
    </div>
  );
}

function SquatFeedback({ metrics, plan }) {
  const tracking = Boolean(metrics?.tracking);
  const movement = metrics?.movementStatus;
  const invalid = movement === "FOOT_LIFT" || movement === "LOWER_HIPS";
  const atDepth = tracking && metrics?.depthStatus === "GOOD DEPTH";
  const reached = getRepProgress(metrics?.reps, plan).reached;
  const footState = metrics?.footStatus === "MOVED" ? "warn"
    : metrics?.footStatus === "STEADY" ? "good" : "unknown";

  let message = "Keep legs visible.";
  let status = "Waiting";
  let type = "waiting";

  if (tracking) {
    status = "Tracking";
    if (movement === "FOOT_LIFT") {
      type = "error";
      message = "Keep feet down.";
      status = "Rep rejected";
    } else if (movement === "LOWER_HIPS") {
      type = "error";
      message = "Lower your hips.";
      status = "Rep rejected";
    } else if (movement === "STAND_TALL") {
      message = "Stand tall.";
    } else if (reached) {
      type = "success";
      message = "Target reached!";
      status = "Target reached";
    } else if (metrics?.stage === "waiting") {
      message = "Stand up first.";
      status = "Waiting";
    } else if (metrics?.stage === "down") {
      type = "success";
      message = "Rise slowly.";
    } else {
      message = "Squat down slowly.";
    }
  }

  return (
    <section className="fv-analysis fv-coach-panel" aria-label="Squat movement feedback">
      <div className={`fv-coach-message ${type}`}>
        <div className="fv-coach-heading">
          {type === "error" ? <TriangleAlert size={20} aria-hidden="true" />
            : type === "success" ? <CircleCheck size={20} aria-hidden="true" />
            : <Scan size={20} aria-hidden="true" />}
          <h3>AI Personal Coach</h3>
          <span className="fv-coach-status">{status}</span>
        </div>
        <p>{message}</p>
      </div>
      <div className="fv-feedback">
        <h3><ShieldCheck size={19} aria-hidden="true" /> AI Movement Feedback</h3>
        <FeedbackRow label="Squat depth" state={invalid ? "warn" : atDepth ? "good" : "unknown"}
          hint={invalid ? "Reset and stand up." : atDepth ? "Depth reached." : "Lower hips and bend knees."} />
        <FeedbackRow label="Foot stability" state={footState}
          hint={footState === "warn" ? "Keep feet down." : footState === "good" ? "Ankle position steady." : "Keep ankles visible."} />
      </div>
      <p className="fv-analysis-footer"><ShieldCheck size={15} aria-hidden="true" /> Private, on-device AI processing</p>
    </section>
  );
}

function PushupFeedback({ metrics, plan }) {
  const tracking = Boolean(metrics?.tracking);
  const movement = metrics?.movementStatus;
  const rejected = isPushupRejected(metrics);
  const reached = getRepProgress(metrics?.reps, plan).reached;
  const messages = {
    GET_IN_PLANK: "Get into plank.", HIP_SAG: "Lift your hips.",
    HIP_PIKE: "Lower your hips.", STRAIGHTEN_LEGS: "Straighten your legs.",
    ALIGN_BODY: "Keep your body straight.", ANCHOR_MOVED: "Keep hands and feet steady.",
    LOWER_CHEST: "Lower your chest.", START_AT_TOP: "Start at the top.",
    RETURN_TO_TOP: "Extend your arms.",
  };
  const missing = metrics?.missingJoints ?? [];
  const trackingMessage = missing.some(joint => ["hip", "knee", "ankle"].includes(joint))
    ? "Show hips and legs." : missing.some(joint => ["shoulder", "elbow", "wrist"].includes(joint))
      ? "Show your arms." : "Keep your body visible.";
  const message = !tracking ? (metrics?.partialTracking ? trackingMessage : "Keep your body visible.") : messages[movement]
    ?? (reached ? "Target reached!" : metrics?.stage === "down" ? "Push up slowly." : "Lower slowly.");
  const type = rejected ? "error" : tracking && !messages[movement] ? "success" : "waiting";
  const status = !tracking ? (metrics?.partialTracking ? "Counting paused" : "Waiting") : rejected ? "Rep rejected" : messages[movement]
    ? "Counting paused" : reached ? "Target reached" : "Counting enabled";
  const bodyState = !tracking ? "unknown" : ["GET_IN_PLANK", "STRAIGHTEN_LEGS", "ALIGN_BODY"].includes(movement)
    || metrics?.bodyAlignment !== "Straight" ? "warn" : "good";
  const hipState = !tracking ? "unknown" : metrics?.hipStatus === "LEVEL" ? "good" : "warn";
  return (
    <section className="fv-analysis fv-coach-panel" aria-label="Push-up form feedback">
      <div className={`fv-coach-message ${type}`}>
        <div className="fv-coach-heading">
          {type === "error" ? <TriangleAlert size={20} aria-hidden="true" />
            : type === "success" ? <CircleCheck size={20} aria-hidden="true" />
            : <Scan size={20} aria-hidden="true" />}
          <h3>AI Personal Coach</h3><span className="fv-coach-status">{status}</span>
        </div><p>{message}</p>
      </div>
      <div className="fv-feedback">
        <h3><ShieldCheck size={19} aria-hidden="true" /> AI Form Feedback</h3>
        <FeedbackRow label="Body alignment" state={bodyState}
          hint={bodyState === "good" ? "Body aligned." : bodyState === "warn" ? "Keep your body straight." : "Keep your body visible."} />
        <FeedbackRow label="Hip stability" state={hipState}
          hint={metrics?.hipStatus === "SAGGING" ? "Lift your hips." : metrics?.hipStatus === "PIKED UP" ? "Lower your hips." : hipState === "good" ? "Hips aligned." : "Keep hips visible."} />
      </div>
      <p className="fv-analysis-footer"><ShieldCheck size={15} aria-hidden="true" /> Private, on-device AI processing</p>
    </section>
  );
}

function ShoulderPressFeedback({ metrics, plan }) {
  const tracking = Boolean(metrics?.tracking);
  const rejected = isShoulderPressRejected(metrics);
  const reached = getRepProgress(metrics?.reps, plan).reached;
  const messages = { FACE_CAMERA: "Face the camera.", STAND_UPRIGHT: "Keep your body straight.", SYNC_ARMS: "Move both hands together.", ARMS_IN_POSITION: "Bring hands to shoulder level.", ELBOWS_OUT: "Move your elbows wider.", START_POSITION: "Move your elbows wider.", PRESS_HIGHER: "Raise both hands higher." };
  const movement = metrics?.movementStatus;
  const waiting = !tracking || ["START_POSITION", "PRESS_HIGHER"].includes(movement);
  const message = !tracking ? "Keep both arms and hips visible." : messages[movement] ?? (reached ? "Target reached!" : metrics?.stage === "up" ? "Lower both hands slowly." : "Raise both hands.");
  const type = rejected ? "error" : waiting ? "waiting" : "success";
  const status = !tracking ? "Waiting" : rejected ? "Rep not counted" : movement === "PRESS_HIGHER" ? "Raise hands higher" : waiting ? "Counting paused" : reached ? "Target reached" : "Counting enabled";
  const sync = !tracking ? "unknown" : metrics.syncStatus === "SYNCED" ? "good" : "warn";
  const torso = !tracking ? "unknown" : metrics.torsoStatus === "UPRIGHT" ? "good" : "warn";
  const Icon = rejected ? TriangleAlert : waiting ? Scan : CircleCheck;
  return <section className="fv-analysis fv-coach-panel" aria-label="Shoulder press form feedback">
    <div className={`fv-coach-message ${type}`}>
      <div className="fv-coach-heading"><Icon size={20} aria-hidden="true" /><h3>AI Personal Coach</h3><span className="fv-coach-status">{status}</span></div>
      <p>{message}</p>
    </div>
    <div className="fv-feedback"><h3><ShieldCheck size={19} aria-hidden="true" /> AI Form Feedback</h3>
      <FeedbackRow label="Both hands" state={sync} hint={sync === "good" ? "Good hand movement." : sync === "warn" ? "Move both hands together." : "Show both arms."} />
      <FeedbackRow label="Body position" state={torso} hint={torso === "good" ? "Body is straight." : torso === "warn" ? "Keep your body straight." : "Keep hips visible."} />
      <FeedbackRow label="Hand height" state={movement === "PRESS_HIGHER" ? "warn" : metrics?.stage === "up" ? "good" : "unknown"} hint={movement === "PRESS_HIGHER" ? "Raise both hands higher." : metrics?.stage === "up" ? "Good hand height." : "Raise both hands up."} />
    </div>
    <p className="fv-analysis-footer"><ShieldCheck size={15} aria-hidden="true" /> Private, on-device AI processing</p>
  </section>;
}

// Coach remains below the camera. Rep and joint cards moved to the HUD.
export default function ExerciseMetrics({ exerciseId, metrics, plan }) {
  if (exerciseId === "shoulder_press") {
    return <ShoulderPressFeedback metrics={metrics} plan={plan} />;
  }

  if (exerciseId === "pushup") {
    return <PushupFeedback metrics={metrics} plan={plan} />;
  }

  if (exerciseId === "squat") {
    return <SquatFeedback metrics={metrics} plan={plan} />;
  }

  if (exerciseId !== "biceps_curl") {
    return <p className="phase-note">Automatic tracking for this exercise is coming soon.</p>;
  }

  const tracking = Boolean(metrics?.tracking);
  const elbow = !tracking ? "unknown" : metrics?.shoulderStatus === "STABLE"
    ? "good" : metrics?.shoulderStatus === "ELBOW DRIFTING" ? "warn" : "unknown";
  const torso = !tracking ? "unknown" : metrics?.swingStatus === "NO SWING"
    ? "good" : metrics?.swingStatus === "SWINGING" ? "warn" : "unknown";
  const countingEnabled = tracking && metrics?.isCorrectForm === true;
  const limits = BICEPS_CURL_LIMITS;
  const cancelled = (metrics?.badFormFrames ?? 0) >= limits.badFormFrameLimit;
  const targetReached = getRepProgress(metrics?.reps, plan).reached;
  const rawAngle = metrics?.elbowAngle;

  // Keep the short coach messages; form warnings take priority over celebration.
  let formType = "waiting";
  let formMessage = "Keep your arm visible.";
  if (tracking && elbow === "warn" && torso === "warn") {
    formType = "error";
    formMessage = "Stand upright. Keep elbows still.";
  } else if (tracking && elbow === "warn") {
    formType = "error";
    formMessage = "Keep your elbows still.";
  } else if (tracking && torso === "warn") {
    formType = "error";
    formMessage = "Stand upright.";
  } else if (targetReached) {
    formType = "success";
    formMessage = "Great job! Target reached.";
  } else if (!tracking) {
    formMessage = "Keep your arm visible.";
  } else if (torso === "unknown") {
    formMessage = "Keep your torso visible.";
  } else if (!countingEnabled) {
    formMessage = "Correct your position.";
  } else if (metrics?.stage === "waiting") {
    formMessage = "Extend your arm.";
  } else if (metrics?.stage === "down") {
    formType = "success";
    formMessage = "Curl up slowly.";
    if (Number.isFinite(rawAngle) && rawAngle < limits.minUpAngle) {
      formType = "waiting";
      formMessage = "Relax your curl slightly.";
    }
  } else if (metrics?.stage === "up") {
    formType = "success";
    formMessage = "Lower your arm slowly.";
  }

  const status = formType === "error" ? (cancelled ? "Movement rejected" : "Counting paused")
    : targetReached ? "Target reached" : !tracking ? "Waiting"
    : countingEnabled ? "Counting enabled" : "Counting paused";

  return (
    <section className="fv-analysis fv-coach-panel" aria-label="Biceps curl form feedback">
      <div className={`fv-coach-message ${formType}`}>
        <div className="fv-coach-heading">
          {formType === "error" ? <TriangleAlert size={20} aria-hidden="true" />
            : formType === "success" ? <CircleCheck size={20} aria-hidden="true" />
            : <Scan size={20} aria-hidden="true" />}
          <h3>AI Personal Coach</h3>
          <span className="fv-coach-status">{status}</span>
        </div>
        <p>{formMessage}</p>
      </div>
      <div className="fv-feedback">
        <h3><ShieldCheck size={19} aria-hidden="true" /> AI Form Feedback</h3>
        <FeedbackRow label="Elbow alignment" state={elbow}
          hint={elbow === "warn" ? "Keep your elbows still." : elbow === "good" ? "Good elbow position." : "Keep your arm visible."} />
        <FeedbackRow label="Torso posture" state={torso}
          hint={torso === "warn" ? "Stand upright." : torso === "good" ? "Good torso posture." : "Keep your torso visible."} />
      </div>
      <p className="fv-analysis-footer"><ShieldCheck size={15} aria-hidden="true" /> Private, on-device AI processing</p>
    </section>
  );
}
