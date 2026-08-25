// Small hand-drawn icon set — kept dependency-free and visually consistent
// with the strategy deck (thin-stroke, single-color, sits inside a colored
// circle badge).
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export function IconCamera(props) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...props}>
      <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.2" />
    </svg>
  );
}

export function IconActivity(props) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...props}>
      <path d="M2 12h4l2.5-7 4 14 2.5-7H22" />
    </svg>
  );
}

export function IconUsers(props) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M15.5 14a4.7 4.7 0 0 1 5.5 4.6" />
    </svg>
  );
}

export function IconShield(props) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...props}>
      <path d="M12 3 5 6v6c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9V6Z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

export function IconWifiOff(props) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...props}>
      <path d="M2 2l20 20" />
      <path d="M8.5 16.5a5 5 0 0 1 7 0" />
      <path d="M5 12.9a10 10 0 0 1 3.5-2.3" />
      <path d="M12.5 8.3A10 10 0 0 1 19 12.9" />
      <path d="M2 8.8a15 15 0 0 1 4-2.8" />
      <path d="M17 5.6A15 15 0 0 1 22 8.8" />
      <circle cx="12" cy="20" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconCheck(props) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.3 2.3 4.7-5" />
    </svg>
  );
}

export function IconAlert(props) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...props}>
      <path d="M12 3 2 20h20Z" />
      <path d="M12 10v4" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconDashboard(props) {
  return (
    <svg viewBox="0 0 24 24" {...base} {...props}>
      <rect x="3" y="3" width="8" height="8" rx="1.2" />
      <rect x="13" y="3" width="8" height="5" rx="1.2" />
      <rect x="13" y="10" width="8" height="11" rx="1.2" />
      <rect x="3" y="13" width="8" height="8" rx="1.2" />
    </svg>
  );
}

export function Badge({ children, size = 44, tone = "navy", className = "" }) {
  const tones = {
    navy: "bg-navy text-white",
    amber: "bg-amber text-navy-deep",
    panel: "bg-panel text-navy",
  };
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full ${tones[tone]} ${className}`}
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}
