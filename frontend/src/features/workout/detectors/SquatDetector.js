import { LANDMARKS, getPoint, calculateAngle } from "../utils/poseGeometry.js";

export const SQUAT_LIMITS = Object.freeze({
  downThreshold: 90,
  upThreshold: 160,
  minVisibility: 0.7,
  minHipDropRatio: 0.20,
  maxAnkleMovementRatio: 0.10,
  maxStandingHipDropRatio: 0.12,
});

const LEGS = {
  left: [LANDMARKS.LEFT_SHOULDER, LANDMARKS.LEFT_HIP,
    LANDMARKS.LEFT_KNEE, LANDMARKS.LEFT_ANKLE],
  right: [LANDMARKS.RIGHT_SHOULDER, LANDMARKS.RIGHT_HIP,
    LANDMARKS.RIGHT_KNEE, LANDMARKS.RIGHT_ANKLE],
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const EPS = 1e-9;

export default class SquatDetector {
  constructor() { this.reset(); }

  reset() {
    this.reps = 0;
    this.resetMovement();
  }

  resetMovement() {
    this.stage = "waiting";
    this.side = null;
    this.baseline = null;
  }

  process(landmarks, width, height) {
    const limits = SQUAT_LIMITS;
    const point = id => getPoint(landmarks, id, width, height, limits.minVisibility);
    const readLeg = side => {
      const [s, h, k, a] = LEGS[side];
      const hip = point(h), knee = point(k), ankle = point(a);
      const kneeAngle = calculateAngle(hip, knee, ankle);
      if (!Number.isFinite(kneeAngle)) return null;
      const length = distance(hip, knee) + distance(knee, ankle);
      if (!Number.isFinite(length) || length <= EPS) return null;
      return { side, hip, ankle, length, kneeAngle,
        backAngle: calculateAngle(point(s), hip, knee),
        visibility: Math.min(...[h, k, a].map(id => landmarks[id].visibility)) };
    };
    const left = readLeg("left"), right = readLeg("right");
    const leg = (this.side === "left" ? left : this.side === "right" ? right : null)
      ?? (left && right ? (left.visibility >= right.visibility ? left : right) : left ?? right);

    if (!leg) {
      this.resetMovement();
      return { reps: this.reps, stage: this.stage, side: null,
        kneeAngle: null, backAngle: null, depthStatus: "N/A", tracking: false,
        movementStatus: "TRACKING_LOST", hipDropRatio: null, footStatus: "N/A" };
    }
    if (leg.side !== this.side) {
      this.resetMovement();
      this.side = leg.side;
    }

    const otherAnkle = point(LEGS[leg.side === "left" ? "right" : "left"][3]);
    const standing = leg.kneeAngle >= limits.upThreshold - EPS;
    const atDepth = leg.kneeAngle <= limits.downThreshold + EPS;
    let hipDropRatio = null;
    let footStatus = "N/A";
    let movementStatus = "WAITING";
    let depthStatus = "INTERMEDIATE";

    // Record the standing position once per tracking session/side.
    // Retain it during rejected movements so a lifted foot cannot re-anchor mid-rep.
    if (!this.baseline && standing) {
      this.baseline = { hipY: leg.hip.y, ankleY: leg.ankle.y,
        otherAnkleY: otherAnkle?.y ?? null, length: leg.length };
    }

    if (this.baseline) {
      const base = this.baseline;
      const ankleMovement = Math.abs(leg.ankle.y - base.ankleY) / base.length;
      const otherMovement = otherAnkle && base.otherAnkleY !== null
        ? Math.abs(otherAnkle.y - base.otherAnkleY) / base.length : 0;
      hipDropRatio = ((leg.hip.y - leg.ankle.y) - (base.hipY - base.ankleY)) / base.length;
      const footMoved = Math.max(ankleMovement, otherMovement) > limits.maxAnkleMovementRatio + EPS;
      const lowered = hipDropRatio >= limits.minHipDropRatio - EPS;
      const returned = Math.abs(hipDropRatio) <= limits.maxStandingHipDropRatio + EPS;
      footStatus = footMoved ? "MOVED" : "STEADY";

      if (footMoved) {
        this.stage = "waiting";
        movementStatus = "FOOT_LIFT";
        depthStatus = "INVALID";
      } else if (atDepth && !lowered) {
        this.stage = "waiting";
        movementStatus = "LOWER_HIPS";
        depthStatus = "INVALID";
      } else if (standing && returned) {
        if (this.stage === "down") this.reps += 1;
        this.stage = "up";
        movementStatus = "VALID";
        depthStatus = "STANDING";
      } else if (standing) {
        movementStatus = "STAND_TALL";
      } else if (atDepth && lowered && this.stage === "up") {
        this.stage = "down";
        movementStatus = "VALID";
        depthStatus = "GOOD DEPTH";
      } else if (atDepth && lowered && this.stage === "down") {
        movementStatus = "VALID";
        depthStatus = "GOOD DEPTH";
      } else if (this.stage !== "waiting") {
        movementStatus = "VALID";
      }
    }

    return { reps: this.reps, stage: this.stage, side: this.side,
      kneeAngle: leg.kneeAngle, backAngle: leg.backAngle, depthStatus,
      tracking: true, movementStatus, hipDropRatio, footStatus };
  }
}
