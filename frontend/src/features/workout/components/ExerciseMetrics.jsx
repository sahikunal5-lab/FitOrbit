import { CircleCheck, Minus, ShieldCheck, TriangleAlert } from "lucide-react";
import WorkoutCoach from "./WorkoutCoach.jsx";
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

function SquatFeedback({ metrics, plan, active, videoRef, sourceVersion }) {
  const tracking = Boolean(metrics?.tracking);
  const movement = metrics?.movementStatus;
  const invalid = movement === "FOOT_LIFT" || movement === "LOWER_HIPS";
  const atDepth = tracking && metrics?.depthStatus === "GOOD DEPTH";
  const reached = getRepProgress(metrics?.reps, plan).reached;
  const footState = metrics?.footStatus === "MOVED" ? "warn"
    : metrics?.footStatus === "STEADY" ? "good" : "unknown";

  let message = "Show both legs.";
  let status = "Waiting";
  let type = "waiting";

  if (tracking) {
    status = "Tracking";
    if (movement === "FOOT_LIFT") {
      type = "error";
      message = "Keep both feet on the floor.";
      status = "Rep rejected";
    } else if (movement === "LOWER_HIPS") {
      type = "error";
      message = "Bend your knees more.";
      status = "Rep rejected";
    } else if (movement === "STAND_TALL") {
      message = "Stand up straight.";
    } else if (reached) {
      type = "success";
      message = "Great job! Workout target reached.";
      status = "Target reached";
    } else if (metrics?.stage === "waiting") {
      message = "Stand up first.";
      status = "Waiting";
    } else if (metrics?.stage === "down") {
      type = "success";
      message = "Stand up slowly.";
    } else {
      message = "Bend your knees slowly.";
    }
  }

  return (
    <section className="fv-analysis fv-coach-panel" aria-label="Squat movement feedback">
      <WorkoutCoach message={message} type={type} status={status} active={active} videoRef={videoRef} sourceVersion={sourceVersion} />
      <div className="fv-feedback">
        <h3><ShieldCheck size={19} aria-hidden="true" /> AI Movement Feedback</h3>
        <FeedbackRow label="Squat depth" state={invalid ? "warn" : atDepth ? "good" : "unknown"}
          hint={invalid ? "Stand up and try again." : atDepth ? "Good squat depth." : "Bend your knees and lower your hips."} />
        <FeedbackRow label="Foot position" state={footState}
          hint={footState === "warn" ? "Keep both feet on the floor." : footState === "good" ? "Your feet are steady." : "Show both feet."} />
      </div>
      <p className="fv-analysis-footer"><ShieldCheck size={15} aria-hidden="true" /> Private, on-device AI processing</p>
    </section>
  );
}

function PushupFeedback({ metrics, plan, active, videoRef, sourceVersion }) {
  const tracking = Boolean(metrics?.tracking);
  const movement = metrics?.movementStatus;
  const rejected = isPushupRejected(metrics);
  const reached = getRepProgress(metrics?.reps, plan).reached;
  const messages = {
    GET_IN_PLANK: "Start in push-up position.", HIP_SAG: "Lift your hips a little.",
    HIP_PIKE: "Lower your hips a little.", STRAIGHTEN_LEGS: "Straighten your legs.",
    ALIGN_BODY: "Keep your body straight.", ANCHOR_MOVED: "Do not move your hands or feet.",
    LOWER_CHEST: "Bring your chest closer to the floor.", START_AT_TOP: "Start with straight arms.",
    RETURN_TO_TOP: "Straighten both arms.",
  };
  const missing = metrics?.missingJoints ?? [];
  const trackingMessage = missing.some(joint => ["hip", "knee", "ankle"].includes(joint))
    ? "Show your hips and legs." : missing.some(joint => ["shoulder", "elbow", "wrist"].includes(joint))
      ? "Show your arms." : "Show your full body.";
  const message = !tracking ? (metrics?.partialTracking ? trackingMessage : "Show your full body.") : messages[movement]
    ?? (reached ? "Great job! Workout target reached." : metrics?.stage === "down" ? "Push up slowly." : "Go down slowly.");
  const type = rejected ? "error" : tracking && !messages[movement] ? "success" : "waiting";
  const status = !tracking ? (metrics?.partialTracking ? "Counting paused" : "Waiting") : rejected ? "Rep rejected" : messages[movement]
    ? "Counting paused" : reached ? "Target reached" : "Counting enabled";
  const bodyState = !tracking ? "unknown" : ["GET_IN_PLANK", "STRAIGHTEN_LEGS", "ALIGN_BODY"].includes(movement)
    || metrics?.bodyAlignment !== "Straight" ? "warn" : "good";
  const hipState = !tracking ? "unknown" : metrics?.hipStatus === "LEVEL" ? "good" : "warn";
  return (
    <section className="fv-analysis fv-coach-panel" aria-label="Push-up form feedback">
      <WorkoutCoach message={message} type={type} status={status} active={active} videoRef={videoRef} sourceVersion={sourceVersion} />
      <div className="fv-feedback">
        <h3><ShieldCheck size={19} aria-hidden="true" /> AI Form Feedback</h3>
        <FeedbackRow label="Body position" state={bodyState}
          hint={bodyState === "good" ? "Your body is straight." : bodyState === "warn" ? "Keep your body straight." : "Show your full body."} />
        <FeedbackRow label="Hip position" state={hipState}
          hint={metrics?.hipStatus === "SAGGING" ? "Lift your hips a little." : metrics?.hipStatus === "PIKED UP" ? "Lower your hips a little." : hipState === "good" ? "Good hip position." : "Show your hips."} />
      </div>
      <p className="fv-analysis-footer"><ShieldCheck size={15} aria-hidden="true" /> Private, on-device AI processing</p>
    </section>
  );
}

function ShoulderPressFeedback({ metrics, plan, active, videoRef, sourceVersion }) {
  const tracking = Boolean(metrics?.tracking);
  const rejected = isShoulderPressRejected(metrics);
  const reached = getRepProgress(metrics?.reps, plan).reached;
  const messages = { FACE_CAMERA: "Face the camera.", STAND_UPRIGHT: "Keep your body straight.", SYNC_ARMS: "Move both hands at the same time.", ARMS_IN_POSITION: "Keep your hands near your shoulders.", ELBOWS_OUT: "Move your elbows out.", START_POSITION: "Move your elbows out.", PRESS_HIGHER: "Raise both hands a little higher." };
  const movement = metrics?.movementStatus;
  const waiting = !tracking || ["START_POSITION", "PRESS_HIGHER"].includes(movement);
  const message = !tracking ? "Show your arms and upper body." : messages[movement] ?? (reached ? "Great job! Workout target reached." : metrics?.stage === "up" ? "Bring both hands down slowly." : "Raise both hands up.");
  const type = rejected ? "error" : waiting ? "waiting" : "success";
  const status = !tracking ? "Waiting" : rejected ? "Rep not counted" : movement === "PRESS_HIGHER" ? "Raise hands higher" : waiting ? "Counting paused" : reached ? "Target reached" : "Counting enabled";
  const sync = !tracking ? "unknown" : metrics.syncStatus === "SYNCED" ? "good" : "warn";
  const torso = !tracking ? "unknown" : metrics.torsoStatus === "UPRIGHT" ? "good" : "warn";
  return <section className="fv-analysis fv-coach-panel" aria-label="Shoulder press form feedback">
    <WorkoutCoach message={message} type={type} status={status} active={active} videoRef={videoRef} sourceVersion={sourceVersion} />
    <div className="fv-feedback"><h3><ShieldCheck size={19} aria-hidden="true" /> AI Form Feedback</h3>
      <FeedbackRow label="Both hands" state={sync} hint={sync === "good" ? "Both hands are moving together." : sync === "warn" ? "Move both hands at the same time." : "Show both arms."} />
      <FeedbackRow label="Body position" state={torso} hint={torso === "good" ? "Your body is straight." : torso === "warn" ? "Keep your body straight." : "Show your hips."} />
      <FeedbackRow label="Hand height" state={movement === "PRESS_HIGHER" ? "warn" : metrics?.stage === "up" ? "good" : "unknown"} hint={movement === "PRESS_HIGHER" ? "Raise both hands a little higher." : metrics?.stage === "up" ? "Good hand height." : "Raise both hands up."} />
    </div>
    <p className="fv-analysis-footer"><ShieldCheck size={15} aria-hidden="true" /> Private, on-device AI processing</p>
  </section>;
}

// Coach remains below the camera. Rep and joint cards moved to the HUD.
export default function ExerciseMetrics({ exerciseId, metrics, plan, active, videoRef, sourceVersion }) {
  if (exerciseId === "shoulder_press") {
    return <ShoulderPressFeedback metrics={metrics} plan={plan} active={active} videoRef={videoRef} sourceVersion={sourceVersion} />;
  }

  if (exerciseId === "pushup") {
    return <PushupFeedback metrics={metrics} plan={plan} active={active} videoRef={videoRef} sourceVersion={sourceVersion} />;
  }

  if (exerciseId === "squat") {
    return <SquatFeedback metrics={metrics} plan={plan} active={active} videoRef={videoRef} sourceVersion={sourceVersion} />;
  }

  if (exerciseId !== "biceps_curl") {
    return <p className="phase-note">Automatic tracking is not available for this exercise.</p>;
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
  let formMessage = "Show your arm.";
  if (tracking && elbow === "warn" && torso === "warn") {
    formType = "error";
    formMessage = "Keep your body straight and elbow still.";
  } else if (tracking && elbow === "warn") {
    formType = "error";
    formMessage = "Do not move your elbow.";
  } else if (tracking && torso === "warn") {
    formType = "error";
    formMessage = "Keep your body straight.";
  } else if (targetReached) {
    formType = "success";
    formMessage = "Great job! Workout target reached.";
  } else if (!tracking) {
    formMessage = "Show your arm.";
  } else if (torso === "unknown") {
    formMessage = "Show your upper body.";
  } else if (!countingEnabled) {
    formMessage = "Keep your body and elbow still.";
  } else if (metrics?.stage === "waiting") {
    formMessage = "Straighten your arm.";
  } else if (metrics?.stage === "down") {
    formType = "success";
    formMessage = "Raise your hand slowly.";
    if (Number.isFinite(rawAngle) && rawAngle < limits.minUpAngle) {
      formType = "waiting";
      formMessage = "Lower your hand a little.";
    }
  } else if (metrics?.stage === "up") {
    formType = "success";
    formMessage = "Lower your hand slowly.";
  }

  const status = formType === "error" ? (cancelled ? "Movement rejected" : "Counting paused")
    : targetReached ? "Target reached" : !tracking ? "Waiting"
    : countingEnabled ? "Counting enabled" : "Counting paused";

  return (
    <section className="fv-analysis fv-coach-panel" aria-label="Biceps curl form feedback">
      <WorkoutCoach message={formMessage} type={formType} status={status} active={active} videoRef={videoRef} sourceVersion={sourceVersion} />
      <div className="fv-feedback">
        <h3><ShieldCheck size={19} aria-hidden="true" /> AI Form Feedback</h3>
        <FeedbackRow label="Elbow position" state={elbow}
          hint={elbow === "warn" ? "Do not move your elbow." : elbow === "good" ? "Good elbow position." : "Show your arm."} />
        <FeedbackRow label="Body position" state={torso}
          hint={torso === "warn" ? "Keep your body straight." : torso === "good" ? "Your body is straight." : "Show your upper body."} />
      </div>
      <p className="fv-analysis-footer"><ShieldCheck size={15} aria-hidden="true" /> Private, on-device AI processing</p>
    </section>
  );
}