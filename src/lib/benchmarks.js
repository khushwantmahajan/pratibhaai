// DEMO / ILLUSTRATIVE BENCHMARKS ONLY.
//
// These reps-in-45-seconds cutoffs are NOT sourced from SAI / Khelo India's
// actual age-gender fitness norm tables — they're placeholder bands so the
// results screen can demonstrate what benchmarked scoring looks like. Ship
// this to real users only after swapping in the real norms (see the judge
// Q&A in the strategy playbook, "where does your benchmark data come from").

export const BENCHMARK_SOURCE_NOTE =
  "Illustrative demo bands — not sourced from official SAI/Khelo India norms.";

// bands: reps threshold (>=) mapped to a grade, checked highest-first
const BANDS = [
  { min: 28, grade: "Advanced", tone: "advanced" },
  { min: 18, grade: "Intermediate", tone: "intermediate" },
  { min: 8, grade: "Developing", tone: "developing" },
  { min: 0, grade: "Beginner", tone: "beginner" },
];

export function gradeForReps(reps) {
  return BANDS.find((b) => reps >= b.min) ?? BANDS[BANDS.length - 1];
}

export function depthLabel(avgDepthScore) {
  if (avgDepthScore >= 85) return "Excellent depth";
  if (avgDepthScore >= 65) return "Good depth";
  if (avgDepthScore >= 45) return "Shallow — aim lower";
  return "Very shallow — form needs work";
}
