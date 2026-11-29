import { LANDMARKS, getPoint, calculateAngle } from "../utils/poseGeometry.js";

export const PUSHUP_LIMITS = Object.freeze({
  downThreshold: 90,
  upThreshold: 160,
  minBodyAngle: 150,
  minKneeAngle: 150,
  maxBodyInclination: 40,
  maxHipDeviationRatio: 0.08,
  minShoulderDropRatio: 0.05,
  maxAnchorMovementRatio: 0.10,
  minVisibility: 0.6, // Required for counting.
  displayVisibility: 0.5, // Display estimates only; never used to count.
});
const SIDES = Object.fromEntries(["left", "right"].map(side => [side,
  ["SHOULDER", "ELBOW", "WRIST", "HIP", "KNEE", "ANKLE"].map(joint => LANDMARKS[`${side.toUpperCase()}_${joint}`])
]));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const EPS = 1e-9;

export default class PushupDetector {
  constructor() { this.reset(); }
  reset() {
    this.reps = 0;
    this.side = null;
    this.resetMovement();
  }
  resetMovement() {
    this.stage = "waiting";
    this.baseline = null;
  }
  process(landmarks, width, height) {
    const L = PUSHUP_LIMITS;
    // Read each metric independently for the UI. A missing knee should
    // not hide a reliable elbow angle, but must still prevent rep counting.
    const readPartial = (side, minVisibility) => {
      const ids = SIDES[side];
      const points = ids.map(id => getPoint(landmarks, id, width, height, minVisibility));
      const [shoulder, elbow, wrist, hip, knee, ankle] = points;
      const elbowAngle = calculateAngle(shoulder, elbow, wrist);
      const bodyAngle = calculateAngle(shoulder, hip, ankle);
      const kneeAngle = calculateAngle(hip, knee, ankle);
      const length = shoulder && ankle ? distance(shoulder, ankle) : null;
      let inclination = null, hipStatus = "N/A";
      if (shoulder && ankle && Number.isFinite(length) && length > EPS) {
        const dx = ankle.x - shoulder.x, dy = ankle.y - shoulder.y;
        inclination = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI;
        if (hip && Math.abs(dx) > EPS) {
          const deviation = ((dx * (hip.y - shoulder.y) - dy * (hip.x - shoulder.x)) * Math.sign(dx)) / (length * length);
          hipStatus = deviation > L.maxHipDeviationRatio ? "SAGGING" : deviation < -L.maxHipDeviationRatio ? "PIKED UP" : "LEVEL";
        }
      }
      const bodyAlignment = !Number.isFinite(bodyAngle) ? "N/A" : bodyAngle >= L.minBodyAngle - EPS ? "Straight" : bodyAngle >= 140 ? "Slight Bend" : "Poor Form";
      return { side, shoulder, wrist, ankle, elbowAngle, bodyAngle, kneeAngle, inclination, hipStatus, length, bodyAlignment,
        points, visibility: Math.min(...ids.filter((_, i) => i !== 4).map(id => landmarks?.[id]?.visibility ?? 0)),
        score: [elbowAngle, bodyAngle, kneeAngle].filter(Number.isFinite).length * 10 + points.filter(Boolean).length };
    };
    const read = side => {
      const p = readPartial(side, L.minVisibility);
      // Knee tracking is optional; all five core landmarks must be reliable.
      if (p.points.some((point, i) => i !== 4 && !point) || ![p.elbowAngle, p.bodyAngle, p.length].every(Number.isFinite) || p.length <= EPS) return null;
      return p;
    };
    const left = read("left"), right = read("right");
    const pose = (this.side === "left" ? left : this.side === "right" ? right : null)
      ?? (left && right ? (left.visibility >= right.visibility ? left : right) : left ?? right);
    if (!pose) {
      const leftPartial = readPartial("left", L.displayVisibility);
      const rightPartial = readPartial("right", L.displayVisibility);
      const partial = leftPartial.score >= rightPartial.score ? leftPartial : rightPartial;
      const reliable = readPartial(partial.side, L.minVisibility);
      const missingJoints = ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"].filter((_, i) => i !== 4 && !reliable.points[i]);
      this.side = null;
      this.resetMovement();
      return { reps: this.reps, stage: this.stage, side: partial.score ? partial.side : null,
        tracking: false, isCorrectForm: false, partialTracking: partial.score > 0,
        elbowAngle: partial.elbowAngle, bodyAngle: partial.bodyAngle, kneeAngle: partial.kneeAngle,
        bodyAlignment: partial.bodyAlignment, hipStatus: partial.hipStatus, missingJoints,
        movementStatus: "TRACKING_LOST" };
    }
    if (this.side !== pose.side) { this.resetMovement(); this.side = pose.side; }
    const { shoulder, wrist, ankle, length, elbowAngle, bodyAngle, kneeAngle, inclination, hipStatus } = pose;
    const top = elbowAngle >= L.upThreshold - EPS;
    const bottom = elbowAngle <= L.downThreshold + EPS;
    let movementStatus = "VALID";
    if (inclination > L.maxBodyInclination || shoulder.y >= wrist.y) movementStatus = "GET_IN_PLANK";
    else if (hipStatus === "SAGGING") movementStatus = "HIP_SAG";
    else if (hipStatus === "PIKED UP") movementStatus = "HIP_PIKE";
    else if (Number.isFinite(kneeAngle) && kneeAngle < L.minKneeAngle - EPS) movementStatus = "STRAIGHTEN_LEGS";
    else if (bodyAngle < L.minBodyAngle - EPS) movementStatus = "ALIGN_BODY";
    if (movementStatus !== "VALID") {
      // Do not allow an invalid movement to complete an armed repetition.
      this.resetMovement();
    } else if (!this.baseline) {
      if (top) {
        this.baseline = { shoulderY: shoulder.y - wrist.y, wrist, ankle, length };
        this.stage = "up";
      } else movementStatus = "START_AT_TOP";
    } else {
      const base = this.baseline;
      const drop = (shoulder.y - wrist.y - base.shoulderY) / base.length;
      if (Math.max(distance(wrist, base.wrist), distance(ankle, base.ankle)) / base.length > L.maxAnchorMovementRatio) {
        this.resetMovement();
        movementStatus = "ANCHOR_MOVED";
      } else if (bottom && this.stage === "up" && drop < L.minShoulderDropRatio - EPS) {
        this.resetMovement();
        movementStatus = "LOWER_CHEST";
      } else if (top) {
        if (this.stage === "down") this.reps += 1;
        this.stage = "up";
      } else if (bottom && this.stage === "up") this.stage = "down";
    }
    return { reps: this.reps, stage: this.stage, side: this.side, tracking: true,
      isCorrectForm: movementStatus === "VALID", elbowAngle, bodyAngle, kneeAngle,
      bodyInclination: inclination, bodyAlignment: bodyAngle >= L.minBodyAngle - EPS ? "Straight" : bodyAngle >= 140 ? "Slight Bend" : "Poor Form",
      hipStatus, movementStatus };
  }
}