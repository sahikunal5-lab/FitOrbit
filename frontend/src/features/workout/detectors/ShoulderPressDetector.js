import { LANDMARKS, getPoint, calculateAngle } from "../utils/poseGeometry.js";

export const SHOULDER_PRESS_LIMITS = Object.freeze({
  minDownAngle: 60, maxDownAngle: 100, upThreshold: 160,
  minVisibility: 0.6, displayVisibility: 0.5,
  maxAngleDifference: 35, maxTorsoLean: 20,
  maxWristHeightDifference: 0.35,
  minOutwardElbowSpread: 0.45,
  minOverheadElbowRise: 0.05, minOverheadWristRise: 0.45,
  minWristTravel: 0.25, minUpperArmElevation: 30,
});
const L = SHOULDER_PRESS_LIMITS;
const EPS = 1e-6;
const midpoint = (a,b) => a && b ? {x:(a.x+b.x)/2,y:(a.y+b.y)/2} : null;
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const SIDES = ["LEFT", "RIGHT"];

export default class ShoulderPressDetector {
  constructor() { this.reset(); }
  reset() { this.reps = 0; this.stage = "waiting"; this.bottomReference = null; }

  process(landmarks, width, height) {
    const read = visibility => SIDES.map(side => {
      const [shoulder, elbow, wrist, hip] = ["SHOULDER", "ELBOW", "WRIST", "HIP"]
        .map(j => getPoint(landmarks, LANDMARKS[`${side}_${j}`], width, height, visibility));
      return { shoulder, elbow, wrist, hip, angle: calculateAngle(shoulder, elbow, wrist) };
    });
    const display = read(L.displayVisibility);
    const arms = read(L.minVisibility);
    const shoulders = midpoint(arms[0].shoulder, arms[1].shoulder);
    const hips = midpoint(arms[0].hip, arms[1].hip);
    const torsoLength = shoulders && hips ? distance(shoulders, hips) : 0;
    const tracking = torsoLength > EPS && arms.every(a => Number.isFinite(a.angle));
    const torsoLean = tracking ? Math.atan2(Math.abs(shoulders.x-hips.x), hips.y-shoulders.y)*180/Math.PI : null;
    const leftAngle = display[0].angle, rightAngle = display[1].angle;
    const elbowAngle = Number.isFinite(leftAngle) && Number.isFinite(rightAngle) ? (leftAngle+rightAngle)/2 : null;
    let movementStatus = "SHOW_BODY", extensionStatus = "N/A", syncStatus = "N/A", torsoStatus = "N/A";
    let correct = false;
    if (tracking) {
      const shoulderWidth = Math.abs(arms[0].shoulder.x-arms[1].shoulder.x);
      const synced = Math.abs(arms[0].angle-arms[1].angle) <= L.maxAngleDifference + EPS &&
        Math.abs(arms[0].wrist.y-arms[1].wrist.y) <= L.maxWristHeightDifference*torsoLength;
      syncStatus = synced ? "SYNCED" : "UNEQUAL";
      torsoStatus = torsoLean <= L.maxTorsoLean ? "UPRIGHT" : "LEANING";
      // Front-view guard: avoid counting side-on overlap and ordinary curls.
      const front = shoulderWidth >= 0.35*torsoLength;
      const bottomCandidate = arms.every(a => a.angle >= L.minDownAngle-EPS && a.angle <= L.maxDownAngle+EPS &&
        a.elbow.y >= a.shoulder.y-0.35*torsoLength && a.elbow.y <= a.shoulder.y+0.45*torsoLength &&
        a.wrist.y <= a.elbow.y-0.10*torsoLength &&
        a.wrist.y >= a.shoulder.y-0.75*torsoLength && a.wrist.y <= a.shoulder.y+0.15*torsoLength);
      // Require each elbow to point outward, not just away from its own shoulder.
      // The sign is derived from image coordinates, so mirroring is harmless.
      const elbowsOut = arms.every(a =>
        (a.elbow.x-a.shoulder.x)*Math.sign(a.shoulder.x-shoulders.x) >=
          L.minOutwardElbowSpread*shoulderWidth-EPS);
      const down = bottomCandidate && elbowsOut;
      const extended = arms.every(a => a.angle >= L.upThreshold-EPS);
      const overheadGeometry = arms.every(a => a.angle >= L.upThreshold-EPS &&
        a.wrist.y <= a.shoulder.y-L.minOverheadWristRise*torsoLength && a.elbow.y <= a.shoulder.y-L.minOverheadElbowRise*torsoLength &&
        a.wrist.y < a.elbow.y && Math.abs(a.wrist.x-a.shoulder.x) <= 0.75*torsoLength);
      // Measure actual wrist rise relative to each shoulder, not head height.
      // Arm length from the valid bottom position normalizes the required travel.
      const upperArmsRaised = arms.every(a =>
        Math.atan2(a.shoulder.y-a.elbow.y, Math.abs(a.elbow.x-a.shoulder.x))*180/Math.PI >= L.minUpperArmElevation-EPS);
      const enoughTravel = Boolean(this.bottomReference) && arms.every((a,i) => {
        const reference = this.bottomReference[i];
        return (a.shoulder.y-a.wrist.y)-reference.wristHeight >= L.minWristTravel*reference.armLength-EPS;
      });
      const up = overheadGeometry && upperArmsRaised && enoughTravel;
      // A press must keep the wrists above the elbows; arms hanging down
      // or curling at the waist cannot arm or finish a repetition.
      const pressPath = arms.every(a => a.wrist.y <= a.elbow.y+0.05*torsoLength &&
        a.elbow.y <= a.shoulder.y+0.45*torsoLength);
      extensionStatus = up ? "FULL EXTENSION" : down ? "START POSITION" : extended ? "REACH HIGHER" : "PRESSING";
      if (!front) movementStatus = "FACE_CAMERA";
      else if (torsoStatus === "LEANING") movementStatus = "STAND_UPRIGHT";
      else if (!synced) movementStatus = "SYNC_ARMS";
      else if (!pressPath) movementStatus = "ARMS_IN_POSITION";
      else if (bottomCandidate && !elbowsOut) movementStatus = "ELBOWS_OUT";
      else {
        correct = true;
        movementStatus = "VALID";
        if (down) {
          if (this.stage === "up") this.reps++;
          this.stage = "down";
          // Holding the bottom position never counts a repetition.
          this.bottomReference = arms.map(a => ({
            wristHeight: a.shoulder.y-a.wrist.y,
            armLength: distance(a.shoulder,a.elbow)+distance(a.elbow,a.wrist),
          }));
        } else if (up && this.stage === "down") {
          this.stage = "up";
        } else if (extended && this.stage === "down") {
          // Stay armed; allow the user to finish the press, but never count
          // an incomplete overhead movement on the return to bottom.
          movementStatus = "PRESS_HIGHER";
        }
        if (this.stage === "waiting") movementStatus = "START_POSITION";
      }
    }
    // Discard only the incomplete movement, not completed repetitions.
    if (!correct) { this.stage = "waiting"; this.bottomReference = null; }
    return { reps:this.reps, stage:this.stage, tracking, isCorrectForm:correct,
      partialTracking: !tracking && (Number.isFinite(leftAngle)||Number.isFinite(rightAngle)),
      elbowAngle, leftAngle, rightAngle, torsoLean, torsoStatus, syncStatus, extensionStatus, movementStatus };
  }
}
