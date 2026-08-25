import { Link } from "react-router-dom";
import { Badge, IconWifiOff, IconShield, IconActivity, IconUsers } from "../components/icons.jsx";

const DIFFERENTIATORS = [
  {
    icon: IconWifiOff,
    title: "Offline-first",
    desc: "Every rep is scored on your device — no upload, no signal required.",
  },
  {
    icon: IconShield,
    title: "Continuity check",
    desc: "Flags dropped tracking or a frozen/looped clip before you trust a score.",
  },
  {
    icon: IconActivity,
    title: "Explainable scoring",
    desc: "Every rep is counted from one visible number: the knee angle.",
  },
  {
    icon: IconUsers,
    title: "For every athlete",
    desc: "No camp, no travel, no certified assessor required to be seen.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-14">
      <p className="text-xs font-semibold tracking-[0.2em] text-amber uppercase">
        SIH25073 · Ministry of Youth Affairs &amp; Sports
      </p>
      <h1 className="mt-4 max-w-2xl font-display text-4xl font-semibold text-white sm:text-5xl">
        Every phone, a certified sports talent scout.
      </h1>
      <p className="mt-5 max-w-xl text-base text-white/70">
        PratibhaAI turns a phone camera into a fitness-test assessor. Point it
        at an athlete doing squats, and get a live, explainable score — scored
        entirely on this device, with zero internet required.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link
          to="/assess"
          className="rounded-full bg-amber px-6 py-3 font-semibold text-navy-deep transition hover:brightness-95"
        >
          Start a squat assessment
        </Link>
        <Link
          to="/dashboard"
          className="rounded-full border border-white/20 px-6 py-3 font-semibold text-white/80 transition hover:border-white/40 hover:text-white"
        >
          View coach dashboard
        </Link>
      </div>

      <div className="mt-16 grid gap-4 sm:grid-cols-2">
        {DIFFERENTIATORS.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
          >
            <Badge tone="navy" size={40}>
              <Icon className="h-5 w-5" />
            </Badge>
            <h3 className="mt-3 font-semibold text-white">{title}</h3>
            <p className="mt-1 text-sm text-white/60">{desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-14 rounded-2xl border border-amber/30 bg-amber/[0.06] p-5 text-sm text-amber/90">
        <strong className="font-semibold">This is an MVP.</strong> Scoring
        runs a rule-based angle check (not a trained classifier), the fraud
        check is a heuristic (not forensic-grade), and benchmark grades on
        the results screen are illustrative demo bands — not official SAI /
        Khelo India norms. See <code className="text-amber">README.md</code>{" "}
        for exactly what's real vs. simulated.
      </div>
    </div>
  );
}
