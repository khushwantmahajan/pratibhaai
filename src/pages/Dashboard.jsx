import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listSessions, deleteSession } from "../lib/store.js";
import { BENCHMARK_SOURCE_NOTE } from "../lib/benchmarks.js";
import { IconAlert } from "../components/icons.jsx";

const GRADE_TONE = {
  Advanced: "text-emerald-400",
  Intermediate: "text-amber",
  Developing: "text-sky-300",
  Beginner: "text-white/50",
};

export default function Dashboard() {
  const [sessions, setSessions] = useState(() => listSessions());
  const [gradeFilter, setGradeFilter] = useState("all");

  const filtered = useMemo(() => {
    if (gradeFilter === "all") return sessions;
    return sessions.filter((s) => s.grade === gradeFilter);
  }, [sessions, gradeFilter]);

  const grades = ["all", "Advanced", "Intermediate", "Developing", "Beginner"];

  function handleDelete(id) {
    deleteSession(id);
    setSessions(listSessions());
  }

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber">Coach view</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-white">Assessment leaderboard</h1>
        </div>
        <Link to="/assess" className="rounded-full bg-amber px-5 py-2 text-sm font-semibold text-navy-deep">
          + New test
        </Link>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-lg bg-white/[0.03] px-3 py-2 text-xs text-white/50">
        <IconAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Stored only in this browser (nothing leaves this device in the MVP). {BENCHMARK_SOURCE_NOTE}
        </span>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {grades.map((g) => (
          <button
            key={g}
            onClick={() => setGradeFilter(g)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
              gradeFilter === g ? "bg-amber text-navy-deep" : "bg-white/5 text-white/60"
            }`}
          >
            {g === "all" ? "All grades" : g}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-white/15 p-10 text-center text-white/50">
          <p>No saved assessments yet.</p>
          <Link to="/assess" className="mt-3 inline-block text-amber underline">
            Run the first test
          </Link>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3">Athlete</th>
                <th className="px-4 py-3">Age / Gender</th>
                <th className="px-4 py-3">Reps</th>
                <th className="px-4 py-3">Depth</th>
                <th className="px-4 py-3">Grade</th>
                <th className="px-4 py-3">Continuity</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered
                .sort((a, b) => b.reps - a.reps)
                .map((s) => (
                  <tr key={s.id} className="border-t border-white/5">
                    <td className="px-4 py-3 font-medium text-white">{s.profile?.name || "—"}</td>
                    <td className="px-4 py-3 text-white/60">
                      {s.profile?.age ?? "—"} / {s.profile?.gender ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-white/80">{s.reps}</td>
                    <td className="px-4 py-3 text-white/60">{s.depthScore}/100</td>
                    <td className={`px-4 py-3 font-semibold ${GRADE_TONE[s.grade] ?? "text-white"}`}>
                      {s.grade}
                    </td>
                    <td className="px-4 py-3">
                      {s.continuity?.passed ? (
                        <span className="text-emerald-400">passed</span>
                      ) : (
                        <span className="text-crimson">review</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-white/40">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="text-white/30 hover:text-crimson"
                        aria-label="Delete session"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
