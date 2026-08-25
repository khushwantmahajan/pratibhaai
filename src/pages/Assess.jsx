import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  loadPoseLandmarker,
  SquatRepCounter,
  ContinuityTracker,
  SKELETON_EDGES,
} from "../lib/pose.js";
import { saveSession } from "../lib/store.js";
import { gradeForReps, depthLabel, BENCHMARK_SOURCE_NOTE } from "../lib/benchmarks.js";
import { IconActivity, IconCheck, IconAlert } from "../components/icons.jsx";

const TEST_SECONDS = 45;
const MIN_VIS = 0.5;

// phases: profile -> loading -> ready -> countdown -> testing -> results
export default function Assess() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState("profile");
  const [loadMsg, setLoadMsg] = useState("Loading vision runtime…");
  const [profile, setProfile] = useState({ name: "", age: "16", gender: "female" });
  const [facing, setFacing] = useState("user");
  const [countdown, setCountdown] = useState(3);
  const [timeLeft, setTimeLeft] = useState(TEST_SECONDS);
  const [liveReps, setLiveReps] = useState(0);
  const [liveAngle, setLiveAngle] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const sampleCanvasRef = useRef(document.createElement("canvas"));
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const rafRef = useRef(null);
  const counterRef = useRef(new SquatRepCounter());
  const continuityRef = useRef(new ContinuityTracker());
  const timerRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setPhase("loading");
    setError(null);
    try {
      const [landmarker] = await Promise.all([
        loadPoseLandmarker(setLoadMsg),
        startCamera(),
      ]);
      landmarkerRef.current = landmarker;
      setPhase("ready");
    } catch (err) {
      console.error(err);
      setError(
        err?.name === "NotAllowedError"
          ? "Camera permission was denied — allow camera access and try again."
          : "Couldn't start the camera or load the model. Check your connection and try again."
      );
      setPhase("profile");
    }
  }

  async function startCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 960 } },
      audio: false,
    });
    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    }
  }

  function beginCountdown() {
    counterRef.current = new SquatRepCounter();
    continuityRef.current = new ContinuityTracker();
    setLiveReps(0);
    setLiveAngle(null);
    setCountdown(3);
    setPhase("countdown");

    const iv = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(iv);
          beginTesting();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }

  function beginTesting() {
    setPhase("testing");
    setTimeLeft(TEST_SECONDS);
    runDetectionLoop();

    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          finishTest();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  function runDetectionLoop() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const sampleCanvas = sampleCanvasRef.current;
    if (!video || !canvas) return;

    const tick = () => {
      if (video.readyState >= 2 && landmarkerRef.current) {
        const w = video.clientWidth || 360;
        const h = video.clientHeight || 480;
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;

        const nowMs = performance.now();
        const result = landmarkerRef.current.detectForVideo(video, nowMs);
        const landmarks = result?.landmarks?.[0] ?? null;

        // continuity: how visible/confident is the tracked pose this frame
        let trackedOk = false;
        if (landmarks) {
          const visSamples = [23, 24, 25, 26].map((i) => landmarks[i]?.visibility ?? 0);
          trackedOk = visSamples.filter((v) => v >= MIN_VIS).length >= 3;
        }

        // cheap brightness sample for the freeze/loop heuristic
        sampleCanvas.width = 16;
        sampleCanvas.height = 12;
        const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
        sctx.drawImage(video, 0, 0, 16, 12);
        const { data } = sctx.getImageData(0, 0, 16, 12);
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
        const brightness = sum / (data.length / 4) / 255;
        continuityRef.current.recordFrame({ tracked: trackedOk, brightness });

        const { angle, repJustCounted } = counterRef.current.update(landmarks);
        setLiveAngle(angle);
        if (repJustCounted) setLiveReps(counterRef.current.reps);

        drawOverlay(canvas, landmarks, w, h);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function drawOverlay(canvas, landmarks, w, h) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    if (!landmarks) return;

    ctx.strokeStyle = "#E8A33D";
    ctx.lineWidth = 3;
    SKELETON_EDGES.forEach(([a, b]) => {
      const pa = landmarks[a],
        pb = landmarks[b];
      if (!pa || !pb) return;
      if ((pa.visibility ?? 1) < MIN_VIS || (pb.visibility ?? 1) < MIN_VIS) return;
      ctx.beginPath();
      ctx.moveTo(pa.x * w, pa.y * h);
      ctx.lineTo(pb.x * w, pb.y * h);
      ctx.stroke();
    });

    ctx.fillStyle = "#ffffff";
    [11, 12, 23, 24, 25, 26, 27, 28].forEach((i) => {
      const p = landmarks[i];
      if (!p || (p.visibility ?? 1) < MIN_VIS) return;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function finishTest() {
    stopCamera();
    const counter = counterRef.current;
    const continuity = continuityRef.current.result();
    const depthScore = counter.averageDepthScore();
    const grade = gradeForReps(counter.reps);

    const sessionResult = {
      profile: { ...profile, age: Number(profile.age) || null },
      test: "squat_45s",
      reps: counter.reps,
      depthScore,
      grade: grade.grade,
      continuity,
    };
    setResult(sessionResult);
    setPhase("results");
  }

  function handleSave() {
    saveSession(result);
    navigate("/dashboard");
  }

  function retake() {
    setResult(null);
    setPhase("ready");
    startCamera().catch(() => setError("Camera reconnect failed — refresh and try again."));
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-10">
      {phase === "profile" && (
        <ProfileForm
          profile={profile}
          setProfile={setProfile}
          facing={facing}
          setFacing={setFacing}
          onSubmit={handleProfileSubmit}
          error={error}
        />
      )}

      {phase === "loading" && (
        <div className="flex flex-col items-center gap-3 py-24 text-center text-white/70">
          <IconActivity className="h-8 w-8 animate-pulse text-amber" />
          <p>{loadMsg}</p>
          <p className="max-w-sm text-xs text-white/40">
            First load fetches the pose model (a few MB) — it's cached after
            that, so the next test can run fully offline.
          </p>
        </div>
      )}

      {(phase === "ready" || phase === "countdown" || phase === "testing") && (
        <div>
          <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-3xl bg-navy-panel">
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              playsInline
              muted
            />
            <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

            {phase === "countdown" && (
              <div className="absolute inset-0 flex items-center justify-center bg-navy-deep/50">
                <span className="font-display text-8xl font-semibold text-white">
                  {countdown}
                </span>
              </div>
            )}

            {phase === "testing" && (
              <>
                <div className="absolute left-3 top-3 rounded-full bg-navy-deep/80 px-3 py-1 text-xs font-semibold text-amber">
                  {timeLeft}s left
                </div>
                <div className="absolute right-3 top-3 rounded-full bg-amber px-3 py-1 text-xs font-bold text-navy-deep">
                  {liveReps} reps
                </div>
                {liveAngle != null && (
                  <div className="absolute bottom-3 left-3 rounded-full bg-navy-deep/80 px-3 py-1 text-[11px] text-white/70">
                    knee angle {Math.round(liveAngle)}°
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-6 flex flex-col items-center gap-3 text-center">
            {phase === "ready" && (
              <>
                <p className="max-w-sm text-sm text-white/60">
                  Stand back so your hips, knees and ankles are all in frame,
                  side-on or facing the camera. {TEST_SECONDS} seconds, as
                  many good squats as you can.
                </p>
                <button
                  onClick={beginCountdown}
                  className="rounded-full bg-amber px-8 py-3 font-semibold text-navy-deep"
                >
                  Start test
                </button>
              </>
            )}
            {phase === "testing" && (
              <button
                onClick={finishTest}
                className="rounded-full border border-white/20 px-6 py-2 text-sm text-white/70 hover:border-white/40"
              >
                Stop &amp; see results
              </button>
            )}
          </div>
        </div>
      )}

      {phase === "results" && result && <Results result={result} onSave={handleSave} onRetake={retake} />}
    </div>
  );
}

function ProfileForm({ profile, setProfile, facing, setFacing, onSubmit, error }) {
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm">
      <h1 className="font-display text-2xl font-semibold text-white">Before you start</h1>
      <p className="mt-2 text-sm text-white/60">
        This stays on your device — nothing is uploaded anywhere.
      </p>

      <label className="mt-6 block text-sm text-white/70">
        Name
        <input
          required
          value={profile.name}
          onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
          className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none focus:border-amber"
          placeholder="Athlete's name"
        />
      </label>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block text-sm text-white/70">
          Age
          <input
            required
            type="number"
            min="8"
            max="99"
            value={profile.age}
            onChange={(e) => setProfile((p) => ({ ...p, age: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none focus:border-amber"
          />
        </label>
        <label className="block text-sm text-white/70">
          Gender
          <select
            value={profile.gender}
            onChange={(e) => setProfile((p) => ({ ...p, gender: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white outline-none focus:border-amber"
          >
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </select>
        </label>
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm text-white/70">Camera</legend>
        <div className="mt-1 flex gap-2">
          {[
            ["user", "Front"],
            ["environment", "Back"],
          ].map(([val, label]) => (
            <button
              type="button"
              key={val}
              onClick={() => setFacing(val)}
              className={`rounded-full px-4 py-1.5 text-sm ${
                facing === val ? "bg-amber text-navy-deep" : "bg-white/5 text-white/60"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      {error && (
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-crimson/10 px-3 py-2 text-sm text-crimson">
          <IconAlert className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <button
        type="submit"
        className="mt-6 w-full rounded-full bg-amber px-6 py-3 font-semibold text-navy-deep"
      >
        Continue to camera
      </button>
    </form>
  );
}

function Results({ result, onSave, onRetake }) {
  const { reps, depthScore, grade, continuity, profile } = result;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber">Test complete</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-white">
        {profile.name || "Athlete"}'s result
      </h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Stat label="Reps" value={reps} />
        <Stat label="Depth score" value={`${depthScore}/100`} />
        <Stat label="Grade" value={grade} accent />
      </div>

      <p className="mt-2 text-sm text-white/50">{depthLabel(depthScore)}</p>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          {continuity.passed ? (
            <IconCheck className="h-4 w-4 text-emerald-400" />
          ) : (
            <IconAlert className="h-4 w-4 text-crimson" />
          )}
          Continuity check — {continuity.passed ? "passed" : "review recommended"}
        </div>
        {continuity.flags.length > 0 ? (
          <ul className="mt-2 space-y-1 text-sm text-white/60">
            {continuity.flags.map((f) => (
              <li key={f}>• {f}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-white/50">
            Tracking held for the full test with normal frame-to-frame motion.
          </p>
        )}
      </div>

      <p className="mt-4 text-xs text-white/40">{BENCHMARK_SOURCE_NOTE}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        <button onClick={onSave} className="rounded-full bg-amber px-6 py-3 font-semibold text-navy-deep">
          Save to coach dashboard
        </button>
        <button
          onClick={onRetake}
          className="rounded-full border border-white/20 px-6 py-3 font-semibold text-white/80 hover:border-white/40"
        >
          Retake
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs uppercase tracking-wide text-white/40">{label}</p>
      <p className={`mt-1 font-display text-2xl font-semibold ${accent ? "text-amber" : "text-white"}`}>
        {value}
      </p>
    </div>
  );
}
