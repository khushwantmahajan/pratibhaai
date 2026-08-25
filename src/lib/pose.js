import { PoseLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

// MediaPipe BlazePose landmark indices we care about for a squat test.
export const LM = {
  L_SHOULDER: 11,
  R_SHOULDER: 12,
  L_HIP: 23,
  R_HIP: 24,
  L_KNEE: 25,
  R_KNEE: 26,
  L_ANKLE: 27,
  R_ANKLE: 28,
};

// Pose connections drawn for the on-screen skeleton overlay (a small,
// readable subset — not the full 33-point mesh).
export const SKELETON_EDGES = [
  [11, 12], // shoulders
  [11, 23],
  [12, 24], // torso sides
  [23, 24], // hips
  [23, 25],
  [25, 27], // left leg
  [24, 26],
  [26, 28], // right leg
  [11, 13],
  [13, 15], // left arm (upper+forearm) — optional, ignored if not visible
  [12, 14],
  [14, 16],
];

let landmarkerPromise = null;

/**
 * Loads the MediaPipe PoseLandmarker once (subsequent calls reuse the same
 * loading promise). Model + wasm are fetched from Google/jsdelivr's public
 * CDNs at runtime — nothing is bundled — and the app's service worker
 * (vite-plugin-pwa) caches both so a repeat visit works fully offline.
 */
export async function loadPoseLandmarker(onProgress) {
  if (landmarkerPromise) return landmarkerPromise;

  landmarkerPromise = (async () => {
    onProgress?.("Loading vision runtime…");
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    onProgress?.("Loading pose model…");
    const landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
    });
    onProgress?.("Ready");
    return landmarker;
  })();

  return landmarkerPromise;
}

/** Angle (degrees) at point b, formed by rays b->a and b->c. */
export function angleAt(a, b, c) {
  const abx = a.x - b.x,
    aby = a.y - b.y;
  const cbx = c.x - b.x,
    cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const magA = Math.hypot(abx, aby);
  const magC = Math.hypot(cbx, cby);
  if (magA === 0 || magC === 0) return null;
  const cos = Math.min(1, Math.max(-1, dot / (magA * magC)));
  return (Math.acos(cos) * 180) / Math.PI;
}

const UP_THRESHOLD = 158; // degrees — standing
const DOWN_THRESHOLD = 115; // degrees — counts as "in the squat"
const MIN_VISIBILITY = 0.5;

/**
 * Stateful squat-rep counter. Feed it landmarks every frame; it tracks the
 * up/down phase itself and reports a completed rep (with a depth score)
 * the moment the athlete returns to standing after going low enough.
 *
 * This is intentionally a transparent, rule-based state machine — not a
 * trained classifier — so every score can be explained by a single number
 * (the knee angle) rather than a black box.
 */
export class SquatRepCounter {
  constructor() {
    this.phase = "up";
    this.reps = 0;
    this.repDepths = []; // best (lowest) knee angle reached, per rep
    this.currentMin = 180;
    this.lastGoodAngle = null;
  }

  /** landmarks: normalized MediaPipe landmark array (33 points) */
  update(landmarks) {
    if (!landmarks) return { angle: this.lastGoodAngle, repJustCounted: false };

    const usable = (i) => landmarks[i] && (landmarks[i].visibility ?? 1) >= MIN_VISIBILITY;

    let angle = null;
    const leftOk = usable(LM.L_HIP) && usable(LM.L_KNEE) && usable(LM.L_ANKLE);
    const rightOk = usable(LM.R_HIP) && usable(LM.R_KNEE) && usable(LM.R_ANKLE);

    if (leftOk && rightOk) {
      const l = angleAt(landmarks[LM.L_HIP], landmarks[LM.L_KNEE], landmarks[LM.L_ANKLE]);
      const r = angleAt(landmarks[LM.R_HIP], landmarks[LM.R_KNEE], landmarks[LM.R_ANKLE]);
      if (l != null && r != null) angle = (l + r) / 2;
    } else if (leftOk) {
      angle = angleAt(landmarks[LM.L_HIP], landmarks[LM.L_KNEE], landmarks[LM.L_ANKLE]);
    } else if (rightOk) {
      angle = angleAt(landmarks[LM.R_HIP], landmarks[LM.R_KNEE], landmarks[LM.R_ANKLE]);
    }

    if (angle == null) {
      return { angle: this.lastGoodAngle, repJustCounted: false };
    }
    this.lastGoodAngle = angle;

    let repJustCounted = false;

    if (this.phase === "up" && angle < DOWN_THRESHOLD) {
      this.phase = "down";
      this.currentMin = angle;
    } else if (this.phase === "down") {
      this.currentMin = Math.min(this.currentMin, angle);
      if (angle > UP_THRESHOLD) {
        this.phase = "up";
        this.reps += 1;
        this.repDepths.push(this.currentMin);
        repJustCounted = true;
      }
    }

    return { angle, repJustCounted, phase: this.phase, reps: this.reps };
  }

  /** 0-100: deeper average squat (lower knee angle) scores higher. */
  averageDepthScore() {
    if (this.repDepths.length === 0) return 0;
    const avgAngle = this.repDepths.reduce((a, b) => a + b, 0) / this.repDepths.length;
    // 70deg (deep) -> 100, 130deg (shallow) -> 40, clamped
    const score = 100 - ((avgAngle - 70) / (130 - 70)) * 60;
    return Math.max(20, Math.min(100, Math.round(score)));
  }
}

/**
 * Lightweight, explainable continuity/fraud heuristic — NOT forensic-grade
 * deepfake detection. It answers the one question every coach asks about a
 * remote self-submitted clip: "was a real person continuously in frame for
 * the whole test?" It tracks two signals across the session:
 *   1. trackingDropRate — fraction of frames where pose tracking was lost
 *   2. motionVariance   — whether the frame actually changed over time
 *      (guards against a frozen/looped video being played to the camera)
 */
export class ContinuityTracker {
  constructor() {
    this.totalFrames = 0;
    this.trackedFrames = 0;
    this.brightnessSamples = [];
  }

  recordFrame({ tracked, brightness }) {
    this.totalFrames += 1;
    if (tracked) this.trackedFrames += 1;
    if (typeof brightness === "number") this.brightnessSamples.push(brightness);
  }

  result() {
    const dropRate =
      this.totalFrames === 0 ? 1 : 1 - this.trackedFrames / this.totalFrames;

    let variance = 0;
    if (this.brightnessSamples.length > 2) {
      const mean =
        this.brightnessSamples.reduce((a, b) => a + b, 0) / this.brightnessSamples.length;
      variance =
        this.brightnessSamples.reduce((a, b) => a + (b - mean) ** 2, 0) /
        this.brightnessSamples.length;
    }

    const flags = [];
    if (dropRate > 0.35) {
      flags.push("Tracking dropped often — retake in better light/framing for a valid score.");
    }
    if (this.brightnessSamples.length > 2 && variance < 0.4) {
      flags.push("Unusually little frame-to-frame motion detected — flagged for manual review.");
    }

    return {
      dropRate: Math.round(dropRate * 100) / 100,
      variance: Math.round(variance * 100) / 100,
      flags,
      passed: flags.length === 0,
    };
  }
}
